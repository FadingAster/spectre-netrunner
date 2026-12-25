package spectre.camerateste;

import java.util.TreeMap;

/**
 * Faixas: a imagem é cortada em N pedaços horizontais e cada um vira um vídeo independente. A de cima pode sair
 * para o rádio enquanto as outras ainda são comprimidas, e uma perda só estraga a faixa dela.
 * Todas vão pela mesma porta; o tipo de carga do RTP (96 + faixa) diz de qual é cada pacote.
 * Sem dependência do Android (teste/FaixasTeste.java). O corte em si está em Cortador.java.
 */
class Faixas {

    /** Altura de cada faixa, de cima para baixo: linhas inteiras de blocos de 16, com a sobra nas primeiras. */
    static int[] dividir(int altura, int n) {
        int linhas = (altura + 15) / 16;
        if (n < 1 || n > linhas) throw new IllegalArgumentException("faixas=" + n);
        int[] h = new int[n];
        int resto = altura;
        for (int i = 0; i < n; i++) {
            h[i] = i == n - 1 ? resto : 16 * (linhas / n + (i < linhas % n ? 1 : 0));
            resto -= h[i];
        }
        return h;
    }

    /**
     * Fim e começo da faixa i na textura crua {embaixo, em cima}: 0 = primeira linha da imagem, 1 = última.
     * Não usa a matriz que o Android dá com a textura: além de virar o eixo, ela pode trazer a rotação do sensor (90°),
     * que o compressor ligado direto na câmera ignora. Assim a imagem sai na mesma posição com e sem faixas.
     */
    static float[] recorte(int[] alturas, int i) {
        int total = 0, antes = 0;
        for (int k = 0; k < alturas.length; k++) { total += alturas[k]; if (k < i) antes += alturas[k]; }
        return new float[]{(antes + alturas[i]) / (float) total, antes / (float) total};
    }

    /** Entrega o retorno do receptor ("SPC1 V ... faixa=N") ao LTR da faixa certa. */
    static Comandos.Retorno retorno(Ltr[] ltr) {
        return campos -> {
            String f = campos.get("faixa");
            int i;
            try { i = f == null ? 0 : Integer.parseInt(f); } catch (NumberFormatException e) { return; }
            if (i >= 0 && i < ltr.length) ltr[i].aoReceber(campos);
        };
    }

    /** Junta as faixas do mesmo quadro (mesmo horário). Usar sempre da mesma linha de execução. */
    static class Juncao {
        interface Pronto {
            /**
             * @param primeira   quando a primeira faixa saiu do compressor
             * @param comprimido quando a última saiu
             * @param enviado    quando a última terminou de ser enviada
             */
            void quadro(long pts, long primeira, long comprimido, long enviado, int bytes, int pacotes);
        }

        private final int n;
        private final Pronto pronto;
        /** horário -> {faixas que chegaram (bits), primeira, comprimido, enviado, bytes, pacotes} */
        private final TreeMap<Long, long[]> abertos = new TreeMap<>();
        private long ultimo = Long.MIN_VALUE;
        /** Quadros em que faltou alguma faixa. */
        int incompletos;

        Juncao(int n, Pronto pronto) { this.n = n; this.pronto = pronto; }

        void saiu(int faixa, long pts, long comprimido, long enviado, int bytes, int pacotes) {
            if (n == 1) { pronto.quadro(pts, comprimido, comprimido, enviado, bytes, pacotes); return; }
            if (pts <= ultimo) return;
            long[] q = abertos.get(pts);
            if (q == null) abertos.put(pts, q = new long[]{0, comprimido, 0, 0, 0, 0});
            q[0] |= 1L << faixa;
            q[1] = Math.min(q[1], comprimido);
            q[2] = Math.max(q[2], comprimido);
            q[3] = Math.max(q[3], enviado);
            q[4] += bytes;
            q[5] += pacotes;
            if (q[0] != (1L << n) - 1) return;
            ultimo = pts;
            incompletos += abertos.headMap(pts).size();
            abertos.headMap(pts, true).clear();
            pronto.quadro(pts, q[1], q[2], q[3], (int) q[4], (int) q[5]);
        }
    }
}
