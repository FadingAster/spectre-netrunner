package spectre.camerateste;

/**
 * Decide, a cada quadro, quando limitar o borrão e quando travar a cor da câmera de filmar. O brilho segue automático.
 *
 * Borrão: se a câmera quiser expor por mais tempo que o limite, pede o tempo fixo com sensibilidade automática; quando a
 * cena clareia tanto que nem a menor sensibilidade basta, devolve tudo ao automático (senão a imagem estoura no sol).
 * Cor: espera o balanço de branco assentar e trava. medirCor() solta e trava de novo.
 *
 * Sem dependência do Android, para ser testado no PC (teste/LuzTeste.java).
 */
final class Luz {
    /** CONTROL_AWB_STATE_CONVERGED. */
    private static final int ASSENTOU = 2;
    private static final long S = 1_000_000_000L;
    /** Folga para não ficar indo e voltando com a luz no limite: entra com 25% de excesso, sai com 10% de sobra. */
    private static final double ENTRA = 1.25, SAI = 1.1;

    private final int isoMin;
    private long limite, fixa, mudou = Long.MIN_VALUE / 2, corDesde = -1;
    private boolean travar, travada, ignorou;
    private int seguidos, assentados;

    /** @param limiteNs tempo máximo de exposição; 0 = sem limite */
    Luz(long limiteNs, boolean travarCor, int isoMin) { limite = limiteNs; travar = travarCor; this.isoMin = isoMin; }

    /** Resultado de um quadro. Devolve true se o pedido à câmera tem de ser refeito. */
    synchronized boolean resultado(long t, long exposicao, int iso, int estadoDaCor) {
        return borrao(t, exposicao, iso) | cor(t, estadoDaCor);
    }

    private boolean borrao(long t, long exposicao, int iso) {
        if (limite == 0 || ignorou || t - mudou < S / 2) return false; // o último pedido ainda está chegando à câmera
        boolean passou = exposicao > limite * ENTRA;
        if (!(fixa == 0 ? passou : passou || iso <= isoMin * SAI)) { seguidos = 0; return false; }
        if (++seguidos < (fixa > 0 && passou ? 15 : 5)) return false;
        if (fixa > 0 && passou) ignorou = true; // pedi e ela continua expondo demais
        fixa = fixa == 0 ? limite : 0;
        mudou = t;
        seguidos = 0;
        return true;
    }

    private boolean cor(long t, int estado) {
        if (!travar || travada) return false;
        if (corDesde < 0) corDesde = t;
        assentados = estado == ASSENTOU ? assentados + 1 : 0;
        if (!(assentados >= 10 && t - corDesde > 7 * S / 10) && t - corDesde < 3 * S) return false;
        travada = true;
        return true;
    }

    /** Ajuste mudado durante a gravação; o pedido à câmera tem de ser refeito em seguida. */
    synchronized void limitar(long limiteNs) { limite = limiteNs; fixa = 0; ignorou = false; seguidos = 0; }
    synchronized void travarCor(boolean sim) { travar = sim; medirCor(); }
    /** Solta a cor, espera assentar e trava de novo (se a trava estiver pedida). */
    synchronized void medirCor() { travada = false; corDesde = -1; assentados = 0; }
    /** A câmera nem conhece o ajuste. */
    synchronized void naoAceita() { ignorou = true; fixa = 0; }

    /** Tempo a pedir com sensibilidade automática (ns); 0 = tudo automático. */
    synchronized long exposicaoFixa() { return fixa; }
    synchronized boolean corTravada() { return travada; }
    synchronized boolean ignorou() { return ignorou; }
}
