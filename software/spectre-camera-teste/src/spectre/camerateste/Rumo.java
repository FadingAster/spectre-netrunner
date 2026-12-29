package spectre.camerateste;

/**
 * Para onde o aparelho apontava em cada instante: guarda as últimas leituras do sensor de rotação e responde a do meio
 * da exposição de um quadro. O sensor é o "de jogo", sem a bússola: perto dos motores ela mente. Por isso a inclinação é
 * a do mundo, mas o norte é um qualquer, que a estação acerta (pc/mundo.mjs).
 * Sem dependência do Android, para ser testado no PC (teste/RumoTeste.java).
 */
class Rumo {
    private static final int N = 512; // mais de 1 s a 400 Hz
    /** Leitura mais longe que isso do instante pedido não vale. */
    private static final long LONGE = 60_000_000L;
    private final long[] t = new long[N];
    private final float[][] q = new float[N][4];
    private int prox, quantas;

    /** Uma leitura, na ordem do tempo. x, y, z: como em TYPE_GAME_ROTATION_VECTOR; w: a parte real. */
    synchronized void leitura(long ns, float w, float x, float y, float z) {
        t[prox] = ns;
        float[] a = q[prox];
        a[0] = w; a[1] = x; a[2] = y; a[3] = z;
        prox = (prox + 1) % N;
        if (quantas < N) quantas++;
    }

    /** O quatérnio {w, x, y, z} no instante pedido, ou null se não há leitura por perto. */
    synchronized double[] em(long ns) {
        int depois = -1;
        for (int k = 0; k < quantas; k++) { // da mais nova para a mais velha
            int i = (prox - 1 - k + N) % N;
            if (t[i] > ns) { depois = i; continue; }
            if (depois < 0) return ns - t[i] <= LONGE ? misturar(q[i], q[i], 0) : null;
            if (ns - t[i] > LONGE || t[depois] - ns > LONGE) return null;
            return misturar(q[i], q[depois], (ns - t[i]) / (double) (t[depois] - t[i]));
        }
        return null;
    }

    /** Entre duas leituras a poucos ms uma da outra, misturar e acertar o tamanho dá o mesmo que girar de uma à outra. */
    private static double[] misturar(float[] a, float[] b, double f) {
        double sinal = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, soma = 0;
        double[] r = new double[4];
        for (int i = 0; i < 4; i++) { r[i] = a[i] * (1 - f) + sinal * b[i] * f; soma += r[i] * r[i]; }
        soma = Math.sqrt(soma);
        if (soma < 1e-6) return null;
        for (int i = 0; i < 4; i++) r[i] /= soma;
        return r;
    }

    /**
     * O que vai no cabeçalho do vídeo (Rtp.extRumo), ou null.
     * @param focal  distância focal em larguras da imagem
     * @param graus  SENSOR_ORIENTATION: quanto girar a imagem para ela ficar em pé
     */
    static byte[] empacotar(double[] r, double focal, int graus) {
        if (r == null || !(focal > 0 && focal < 6)) return null;
        byte[] b = new byte[11];
        for (int i = 0; i < 4; i++) por(b, 2 * i, (int) Math.round(r[i] * 32767));
        por(b, 8, (int) Math.round(focal * 10_000));
        b[10] = (byte) ((graus / 90) & 3);
        return b;
    }

    private static void por(byte[] b, int i, int v) { b[i] = (byte) (v >> 8); b[i + 1] = (byte) v; }
}
