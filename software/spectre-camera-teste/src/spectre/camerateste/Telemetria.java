package spectre.camerateste;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Locale;

/**
 * Horários de cada quadro, do celular para o PC, para dividir o atraso por etapa.
 *
 * Os dois relógios não batem; então, a cada 200 ms, o celular manda "S t1", o PC responde "R t1 t2"
 * na hora, e o celular calcula a diferença dos relógios pela ida e volta mais rápida dos últimos
 * 3 s (a mais curta é a que menos ficou parada na fila do Wi-Fi). Erro esperado: metade da diferença
 * entre ida e volta, normalmente bem abaixo de 1 ms numa rede boa.
 *
 * Por quadro, o celular manda uma linha "Q ..." com os horários no relógio dele e a diferença
 * de relógio atual; o PC (pc/receber.mjs) junta com a hora em que o quadro chegou.
 * Sem dependência do Android, para ser testado no PC (teste/RtpTeste.java).
 */
class Telemetria {

    interface Relogio { long agora(); }

    private final DatagramSocket sock;
    private final InetAddress pc;
    private final int porta;
    private final Relogio rel;
    private volatile boolean ativo = true;

    /** Relógio do PC menos relógio do celular, em ns, e a ida e volta da medida usada. */
    volatile long diferenca, idaVolta = -1;
    private final ArrayDeque<long[]> amostras = new ArrayDeque<>();

    Telemetria(DatagramSocket sock, InetAddress pc, int porta, Relogio rel) {
        this.sock = sock;
        this.pc = pc;
        this.porta = porta;
        this.rel = rel;
        Thread rx = new Thread(this::receber, "telemetria-rx");
        rx.setDaemon(true);
        rx.start();
        Thread tx = new Thread(this::sincronizarSempre, "telemetria-sinc");
        tx.setDaemon(true);
        tx.start();
    }

    private void sincronizarSempre() {
        while (ativo) {
            mandar("S " + rel.agora());
            try { Thread.sleep(200); } catch (InterruptedException e) { return; }
        }
    }

    private void receber() {
        byte[] b = new byte[256];
        DatagramPacket p = new DatagramPacket(b, b.length);
        while (ativo) {
            try {
                sock.receive(p);
            } catch (IOException e) {
                return; // soquete fechado
            }
            long t3 = rel.agora();
            String s = new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII);
            if (!s.startsWith("R ")) continue;
            String[] x = s.trim().split(" ");
            if (x.length < 3) continue;
            long t1, t2;
            try { t1 = Long.parseLong(x[1]); t2 = Long.parseLong(x[2]); } catch (NumberFormatException e) { continue; }
            long rtt = t3 - t1;
            if (rtt < 0 || rtt > 1_000_000_000L) continue;
            synchronized (amostras) {
                amostras.addLast(new long[]{t3, rtt, t2 - (t1 + t3) / 2});
                while (!amostras.isEmpty() && t3 - amostras.peekFirst()[0] > 3_000_000_000L) amostras.removeFirst();
                long[] melhor = null;
                for (long[] a : amostras) if (melhor == null || a[1] < melhor[1]) melhor = a;
                if (melhor != null) { idaVolta = melhor[1]; diferenca = melhor[2]; }
            }
        }
    }

    /**
     * @param rtpTs     carimbo RTP do quadro (liga a linha aos pacotes de vídeo)
     * @param sensor    início da exposição (ns, relógio do celular)
     * @param exposicao tempo de exposição (ns)
     * @param leitura   tempo de leitura do sensor, da primeira à última linha (ns)
     * @param pronto    quando o sistema de câmera terminou o quadro (ns), 0 se desconhecido
     * @param comprimido quando o compressor entregou (ns)
     * @param enviado   quando o último pacote saiu do app (ns)
     * @param pacotes   quantos pacotes RTP o quadro ocupou
     * @param puladosCamera  quadros que o sensor pulou desde o anterior
     * @param perdidosCompressor quadros que entraram e não saíram do compressor (total)
     */
    void quadro(long n, int rtpTs, long sensor, long exposicao, long leitura, long pronto, long comprimido,
                long enviado, int bytes, int pacotes, int puladosCamera, int perdidosCompressor) {
        mandar(String.format(Locale.US, "Q %d %d %d %d %d %d %d %d %d %d %d %d %d %d",
                n, rtpTs & 0xffffffffL, sensor, exposicao, leitura, pronto, comprimido, enviado, bytes, pacotes,
                puladosCamera, perdidosCompressor, diferenca, idaVolta));
    }

    private void mandar(String s) {
        byte[] b = s.getBytes(StandardCharsets.US_ASCII);
        try {
            sock.send(new DatagramPacket(b, b.length, pc, porta));
        } catch (IOException ignored) { }
    }

    void parar() { ativo = false; }
}
