package spectre.camerateste;

/**
 * Acha os quadros que a câmera não entregou, pelo horário de captação de cada um.
 * Sem dependência do Android, para ser testado no PC (teste/PerdasTeste.java).
 */
final class Perdas {
    /** A câmera sempre pula algum quadro ao arrancar; isso não conta como perda. */
    private static final long ARRANQUE = 500_000_000L;

    private final double passo;
    private long primeiro, anterior, numero, antes;
    private boolean comecou;
    private int pulados;
    private volatile int total, arranque;

    Perdas(int fps) { passo = 1e9 / fps; }

    /**
     * @param t início da captação (ns)
     * @param n número do pedido (onCaptureStarted)
     * @return quantos quadros faltaram logo antes deste
     */
    int quadro(long t, long n) {
        if (!comecou) { comecou = true; primeiro = t; anterior = t; numero = n; return 0; }
        double passos = (t - anterior) / passo;
        int faltou = passos > 1.5 ? (int) Math.round(passos) - 1 : 0;
        pulados = (int) (n - numero - 1);
        antes = anterior;
        anterior = t;
        numero = n;
        if (antes - primeiro < ARRANQUE) arranque += faltou; else total += faltou;
        return faltou;
    }

    int total() { return total; }
    int arranque() { return arranque; }
    /** Pedidos que a câmera recebeu e não atendeu antes do último quadro. 0 numa perda = o pedido nem chegou a tempo a ela. */
    int pulados() { return pulados; }
    /** Segundo da gravação do último quadro bom antes do último recebido. */
    double segundo() { return (antes - primeiro) / 1e9; }
}
