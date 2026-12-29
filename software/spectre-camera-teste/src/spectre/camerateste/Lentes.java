package spectre.camerateste;

import java.util.List;

/**
 * Qual câmera traseira olha para o chão: a de zoom, montada embaixo do drone. O Android não diz "teleobjetiva"; dá para
 * saber pelo ângulo, bem mais fechado que o da principal (no 12 Pro, ~48° contra ~84° na diagonal).
 *
 * Sem dependência do Android, para ser testado no PC (teste/LentesTeste.java).
 */
final class Lentes {
    private Lentes() { }

    static final class Lente {
        final String id;
        final boolean traseira, logica;
        /** Diagonal, em graus; 0 = a câmera não informou. */
        final double angulo;
        Lente(String id, boolean traseira, boolean logica, double angulo) { this.id = id; this.traseira = traseira; this.logica = logica; this.angulo = angulo; }
    }

    /** Uma câmera de macro ou de profundidade tem ângulo parecido com o da principal, e não pode passar por zoom. */
    private static final double FECHADA = 0.75, SEM_PRINCIPAL = 60;

    /** @return o id, ou null se nenhuma câmera traseira tem zoom de verdade. */
    static String chao(List<Lente> todas, String pilotar, String filmar) {
        double limite = SEM_PRINCIPAL;
        for (Lente l : todas) if (l.id.equals(filmar) && l.angulo > 0) limite = l.angulo * FECHADA;
        Lente melhor = null;
        for (Lente l : todas) {
            if (!l.traseira || l.logica || l.id.equals(pilotar) || l.id.equals(filmar) || !(l.angulo > 0) || l.angulo > limite) continue;
            if (melhor == null || l.angulo < melhor.angulo) melhor = l;
        }
        return melhor == null ? null : melhor.id;
    }
}
