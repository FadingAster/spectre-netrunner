package spectre.camerateste;

import java.util.Locale;
import java.util.Map;

/**
 * O que a tela do app escreve em cada linha, e quando avisa. Lê o mesmo estado que vai para a estação ("SPC1 E"), com os
 * mesmos limites dela (pc/avisos.mjs), para as duas telas não se contradizerem.
 *
 * Sem dependência do Android, para ser testado no PC (teste/ResumoTeste.java).
 */
final class Resumo {
    static final int BOM = 0, RUIM = 1, PIOR = 2;
    private static final int SEM_IMAGEM = 2000, RESPONDENDO = 3000, POUCO_GB = 10;
    private static final double BARRA_CHEIA = 50; // °C

    static final class Linha {
        final String texto;
        final int nivel;
        /** De 0 a 1. */
        final double barra;
        Linha(String texto, int nivel, double barra) { this.texto = texto; this.nivel = nivel; this.barra = barra; }
        Linha(String texto, int nivel) { this(texto, nivel, 0); }
        @Override public String toString() { return texto + (nivel == RUIM ? " [ruim]" : nivel == PIOR ? " [pior]" : ""); }
    }

    private Resumo() { }

    /** @param semQuadro há quantos ms saiu o último quadro; negativo = nenhum ainda
     *  @param tentativa quantas vezes já se tentou ligar (Vigia.falhas)
     *  @param real quadros por segundo que saíram nos últimos segundos; negativo = ainda não medido */
    static Linha video(boolean ligado, long semQuadro, int tentativa, double real, Map<String, String> e) {
        if (!ligado) return new Linha("parado", BOM);
        if ("0".equals(e.get("piloto"))) return new Linha("parado pela estação", BOM);
        if (e.containsKey("trocando")) return new Linha("trocando", BOM);
        if (semQuadro < 0) return tentativa > 1 ? new Linha("não abre, tentativa " + tentativa, RUIM) : new Linha("abrindo", BOM);
        if (semQuadro > SEM_IMAGEM) return new Linha("sem imagem", RUIM);
        Double pedido = numero(e.get("fps"));
        if (real >= 0 && pedido != null && real < pedido * 0.85) return new Linha(Math.round(real) + " de " + e.get("fps") + " fps", RUIM);
        return new Linha(e.get("fps") + " fps, " + ("h265".equals(e.get("formato")) ? "H.265" : "H.264"), BOM);
    }

    /** @param ha há quantos ms a estação falou; negativo = nunca. Não é aviso: sem o retorno do vídeo (LTR), ela só fala quando comanda. */
    static Linha notebook(boolean ligado, long ha) {
        if (!ligado) return new Linha("—", BOM);
        if (ha < 0) return new Linha("ainda não respondeu", BOM);
        if (ha < RESPONDENDO) return new Linha("respondendo", BOM);
        return new Linha("calado há " + (ha < 60_000 ? ha / 1000 + " s" : ha / 60_000 + " min"), BOM);
    }

    static Linha filmagem(Map<String, String> e) {
        String falha = e.get("falha") != null ? e.get("falha") : e.get("erro");
        if ("abrindo".equals(falha)) return new Linha("abrindo", BOM);
        if ("calor".equals(falha) || e.getOrDefault("calor", "").contains("filme_parado")) return new Linha("parada pelo calor", RUIM);
        if (falha != null && falha.startsWith("CAMERA_")) return new Linha("a câmera não abriu", PIOR); // CameraAccessException
        if (falha != null) return new Linha("falhou: " + falha.replace('_', ' ').replace("camera", "câmera").replace("espaco", "espaço"), PIOR);
        if (!"1".equals(e.get("gravar"))) return new Linha("parada", BOM);
        Double seg = numero(e.get("seg"));
        return new Linha("gravando " + relogio(seg == null ? 0 : seg.longValue()), BOM);
    }

    static Linha calor(Map<String, String> e) {
        Double graus = numero(e.get("bat_c")), termico = numero(e.get("termico"));
        double t = termico == null ? 0 : termico;
        int nivel = t >= 5 ? PIOR : t >= 2 || e.containsKey("calor") ? RUIM : BOM;
        return new Linha(graus == null ? "—" : Math.round(graus) + " °C", nivel, graus == null ? 0 : Math.max(0, Math.min(1, graus / BARRA_CHEIA)));
    }

    static Linha espaco(Map<String, String> e) {
        Double gb = numero(e.get("livre_gb"));
        if (gb == null) return new Linha("—", BOM);
        return gb < POUCO_GB ? new Linha(String.format(Locale.US, "%.1f GB", gb).replace('.', ','), RUIM) : new Linha((long) Math.floor(gb) + " GB", BOM);
    }

    /** Para onde o vídeo vai com este endereço, dito antes de alguém tocar em começar. */
    static String destino(String endereco) {
        String s = endereco.trim();
        return s.isEmpty() ? "falta o endereço" : transmite(s) ? "pelo rádio: TRANSMITE" : s.startsWith("wfb:") ? "pelo Wi-Fi, ar simulado" : "pelo Wi-Fi";
    }

    static boolean transmite(String endereco) { return endereco.trim().startsWith("radio"); }

    /** O vídeo de pilotar só aceita 30, 60 e 120 (Piloto.java). */
    static String fps(String guardado) { return "30".equals(guardado) || "120".equals(guardado) ? guardado : "60"; }

    /** O fim do registro, começando numa linha inteira. O registro completo fica no arquivo resultado.txt. */
    static String cortar(String s, int max) {
        if (s.length() <= max) return s;
        int de = s.length() - max, linha = s.indexOf('\n', de);
        return s.substring(linha >= 0 && linha + 1 < s.length() ? linha + 1 : de);
    }

    private static String relogio(long s) {
        return (s >= 3600 ? s / 3600 + ":" : "") + String.format(Locale.US, "%02d:%02d", s / 60 % 60, s % 60);
    }

    private static Double numero(String s) {
        try { return s == null ? null : Double.valueOf(s); } catch (NumberFormatException e) { return null; }
    }
}
