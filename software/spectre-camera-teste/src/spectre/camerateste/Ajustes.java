package spectre.camerateste;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * O que a estação pode mudar em voo, sem ninguém tocar na tela. Imutável: com() devolve outro.
 *
 *   foco=auto|longe|<metros>   câmera de filmar; "longe" é o ponto em que tudo fica nítido até o fundo (Foco.java)
 *   quali=4k|4k30|1080         melhor vídeo até esse limite; vale a partir da próxima gravação
 *   cor=auto|travada          travada: espera o branco assentar e segura; pedir de novo mede outra vez
 *   borrao=auto|60|120|250    tempo máximo de exposição, em 1/N s (Luz.java)
 *   filma=frente|chao         câmera que filma: a principal ou a de zoom, que olha para baixo (Lentes.java)
 *   vol=0..100                 alto-falante; sem ele, fica o volume em que o celular está
 *
 * O app guarda o texto de toString(), para valer também depois de reiniciar. Sem dependência do Android, para ser
 * testado no PC (teste/AjustesTeste.java).
 */
final class Ajustes {
    final String foco, qualidade, cor, borrao, filma;
    /** -1 = não mexer. */
    final int volume;

    Ajustes() { this("longe", "4k", "auto", "auto", "frente", -1); }
    private Ajustes(String foco, String qualidade, String cor, String borrao, String filma, int volume) {
        this.foco = foco; this.qualidade = qualidade; this.cor = cor; this.borrao = borrao; this.filma = filma; this.volume = volume;
    }

    /** Lê o que o app guardou; se estiver estragado, volta ao de fábrica. */
    static Ajustes ler(String texto) {
        Map<String, String> m = new LinkedHashMap<>();
        for (String p : (texto == null ? "" : texto).trim().split("\\s+")) {
            int k = p.indexOf('=');
            if (k > 0) m.put(p.substring(0, k), p.substring(k + 1));
        }
        try { return new Ajustes().com(m); } catch (IllegalArgumentException e) { return new Ajustes(); }
    }

    /** Aplica os pedidos por cima destes. Se um estiver errado, nenhum vale: lança IllegalArgumentException com o nome dele. */
    Ajustes com(Map<String, String> pedidos) {
        String f = foco, q = qualidade, c = cor, b = borrao, l = filma;
        int v = volume;
        for (Map.Entry<String, String> p : pedidos.entrySet()) {
            String nome = p.getKey(), valor = p.getValue();
            if (nome.startsWith("_")) continue; // número da mensagem (Comandos.campos)
            try {
                switch (nome) {
                    case "foco": f = valor.equals("auto") || valor.equals("longe") ? valor : metros(valor); break;
                    case "quali":
                        q = um(valor, "4k", "4k30", "1080");
                        break;
                    case "cor": c = um(valor, "auto", "travada"); break;
                    case "borrao": b = um(valor, "auto", "60", "120", "250"); break;
                    case "filma": l = um(valor, "frente", "chao"); break;
                    case "vol":
                        v = Integer.parseInt(valor);
                        if (v < 0 || v > 100) throw new IllegalArgumentException(nome);
                        break;
                    default: throw new IllegalArgumentException(nome);
                }
            } catch (RuntimeException e) { throw new IllegalArgumentException(nome); }
        }
        return new Ajustes(f, q, c, b, l, v);
    }

    private static String um(String valor, String... aceitos) {
        for (String a : aceitos) if (a.equals(valor)) return a;
        throw new IllegalArgumentException(valor);
    }

    /**
     * O que vale ao começar o vídeo. Quem aperta o botão manda no foco que digitou; quando o app volta sozinho depois de
     * cair, o texto da tela é velho e fica o que a estação mandou.
     * @param focoDaTela Transmissor.Opcoes.foco: NaN = nada digitado, negativo = automático, 0 = longe, senão 1/metros
     */
    Ajustes aoLigar(float focoDaTela, boolean sozinho) {
        if (sozinho || Float.isNaN(focoDaTela)) return this;
        return com(java.util.Collections.singletonMap("foco", focoDaTela < 0 ? "auto" : focoDaTela == 0 ? "longe" : String.valueOf(Math.round(100 / focoDaTela) / 100f)));
    }

    private static String metros(String s) {
        float m = Float.parseFloat(s.replace(',', '.'));
        if (!(m >= 0.05f && m <= 1000)) throw new IllegalArgumentException(s);
        return m == Math.rint(m) ? String.valueOf((int) m) : String.valueOf(m);
    }

    /** Como Foco.escolher espera: negativo = automático, NaN = longe, senão 1/metros. */
    float dioptrias() { return foco.equals("auto") ? -1 : foco.equals("longe") ? Float.NaN : 1 / Float.parseFloat(foco); }

    boolean chao() { return filma.equals("chao"); }
    boolean corTravada() { return cor.equals("travada"); }
    /** Tempo máximo de exposição (ns); 0 = sem limite. */
    long limiteNs() { return borrao.equals("auto") ? 0 : 1_000_000_000L / Integer.parseInt(borrao); }

    /** Este tamanho de vídeo está dentro do limite pedido? */
    boolean serve(int altura, int fps) { return qualidade.equals("4k") || (qualidade.equals("4k30") ? altura < 2160 || fps <= 30 : altura <= 1080); }

    @Override public String toString() { return "foco=" + foco + " quali=" + qualidade + " cor=" + cor + " borrao=" + borrao + " filma=" + filma + (volume >= 0 ? " vol=" + volume : ""); }
}
