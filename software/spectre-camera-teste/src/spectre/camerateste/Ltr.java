package spectre.camerateste;

import java.util.Map;

/**
 * Recuperação de perdas por referência de longo prazo (LTR).
 *
 * De tempos em tempos o compressor guarda um quadro numa de duas posições. O receptor diz, pelo SPC1, quais
 * quadros ele tem inteiros e com a referência boa. Quando algo se perde, o próximo quadro é comprimido a partir
 * do último guardado que o receptor CONFIRMOU, e a imagem volta sem um quadro-chave grande.
 *
 *   receptor -> celular   SPC1 V <seq> visto=<n> bom=<0|1> mapa=<hex>
 *     visto  último quadro encerrado no receptor (número de 16 bits, vai na extensão do RTP)
 *     bom    0 = a imagem está quebrada agora
 *     mapa   bit i = o quadro visto-i ficou bom (64 bits)
 *     chave=1  (opcional) o receptor não tem nenhum quadro: acabou de ligar ou reiniciou. Só quadro-chave resolve
 *
 * Regras: a posição confirmada mais nova nunca é sobrescrita; enquanto a imagem está quebrada, nada novo é
 * guardado; sem posição confirmada, pede quadro-chave; se o compressor não obedecer duas vezes, fica só com
 * quadro-chave. Sem dependência do Android (teste/LtrTeste.java).
 */
class Ltr {

    interface Compressor {
        void marcar(int posicao);
        /** Máscara de bits: 1 = posição 0, 2 = posição 1. */
        void usar(int mascara);
        void quadroChave();
    }

    interface Log { void L(String s); }

    /** Quanto esperar o compressor obedecer (ns): o pedido vale para um quadro que ainda vai entrar. */
    static final long ESPERA = 200_000_000L;

    private final Compressor c;
    private final Log log;
    private final Telemetria.Relogio rel;
    private final int intervalo;

    /** Número do quadro guardado em cada posição (-1 = vazia) e se o receptor confirmou. */
    private final int[] guardado = {-1, -1};
    private final boolean[] confirmado = new boolean[2];
    private int desdeMarca, marcasSemEfeito;
    private boolean marcaPedida;

    private boolean quebrado, pedida, saiu;
    private int posPedida = -1, quadroDaRecuperacao;
    private long quandoPedida, seqVisto = -1;
    private int desobedeceu;
    private boolean serve = true;

    int marcas, usos, chaves, quebras;

    Ltr(Compressor c, int intervalo, Telemetria.Relogio rel, Log log) {
        this.c = c;
        this.intervalo = Math.max(2, intervalo);
        this.desdeMarca = this.intervalo;
        this.rel = rel;
        this.log = log;
    }

    /** Diferença entre números de 16 bits, com a volta. */
    static int dif(int a, int b) { return (short) (a - b); }

    /** Cada quadro que sai do compressor, já lido pelo H264 ou H265. */
    synchronized void aoSair(H264.Quadro q, int n) {
        if (!q.imagem) return;
        for (int k = 0; k < 2; k++) {
            int g = q.guardados[k] < 0 ? -1 : q.guardados[k] & 0xffff;
            if (g == guardado[k]) continue;
            guardado[k] = g;
            confirmado[k] = false;
            if (g < 0) continue;
            marcas++;
            marcaPedida = false;
            marcasSemEfeito = 0;
        }
        if (pedida && (q.idr || (posPedida >= 0 && q.usaLtr == posPedida))) {
            pedida = false;
            saiu = true;
            quadroDaRecuperacao = n;
            if (q.idr) chaves++; else { usos++; desobedeceu = 0; }
        } else if (pedida && rel.agora() - quandoPedida > ESPERA) {
            if (posPedida >= 0 && ++desobedeceu >= 2 && serve) {
                serve = false;
                log.L("LTR: o compressor não usou a referência pedida; seguindo só com quadro-chave.");
            }
            pedir(-1);
        }
        desdeMarca++;
        if (serve && !quebrado && !pedida && desdeMarca >= intervalo) {
            if (marcaPedida && ++marcasSemEfeito == 3) log.L("LTR: o compressor não está guardando os quadros pedidos.");
            int melhor = melhor();
            c.marcar(melhor == 0 ? 1 : 0);
            marcaPedida = true;
            desdeMarca = 0;
        }
    }

    /** Mensagem "SPC1 V" do receptor, já separada em campos. */
    synchronized void aoReceber(Map<String, String> m) {
        long seq, mapa;
        int visto;
        boolean bom;
        try {
            seq = Long.parseLong(m.get("_n"));
            visto = Integer.parseInt(m.get("visto")) & 0xffff;
            bom = "1".equals(m.get("bom"));
            mapa = Long.parseUnsignedLong(m.get("mapa"), 16);
        } catch (RuntimeException e) { return; }
        if (seq <= seqVisto) return; // atrasada ou repetida
        seqVisto = seq;
        for (int k = 0; k < 2; k++) {
            if (guardado[k] < 0 || confirmado[k]) continue;
            int d = dif(visto, guardado[k]);
            if (d >= 0 && d < 64 && ((mapa >>> d) & 1) == 1) confirmado[k] = true;
        }
        // O que outro receptor confirmou não existe neste: sem isto, uma estação reiniciada em voo ficaria sem imagem.
        if ("1".equals(m.get("chave"))) confirmado[0] = confirmado[1] = false;
        if (bom) { quebrado = false; saiu = false; return; }
        if (!quebrado) { quebrado = true; quebras++; }
        if (pedida) return;                                             // já a caminho do compressor
        if (saiu && dif(visto, quadroDaRecuperacao) < 0) return;        // já saiu; o receptor ainda não chegou nele
        pedir(serve ? melhor() : -1);
    }

    /** Posição confirmada com o quadro mais novo, ou -1. */
    private int melhor() {
        int r = -1;
        for (int k = 0; k < 2; k++)
            if (guardado[k] >= 0 && confirmado[k] && (r < 0 || dif(guardado[k], guardado[r]) > 0)) r = k;
        return r;
    }

    private void pedir(int pos) {
        posPedida = pos;
        pedida = true;
        saiu = false;
        quandoPedida = rel.agora();
        if (pos >= 0) c.usar(1 << pos); else c.quadroChave();
    }

    synchronized String texto() {
        return "LTR: guardados " + marcas + ", quebras " + quebras + ", recuperou por LTR " + usos + " e por quadro-chave "
                + chaves + (quebrado ? " (quebrado agora)" : "") + (serve ? "" : " [compressor não obedece]");
    }
}
