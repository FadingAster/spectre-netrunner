package spectre.camerateste;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;

/** Testa Rumo.java no PC e escreve, em hexadecimal, os pacotes de vídeo com o rumo dentro (rumo-teste.sh os lê em Node). */
public class RumoTeste {
    private static void confere(boolean ok, String oque) { if (!ok) { System.err.println("FALHOU  " + oque); System.exit(1); } }
    /** Aparelho girado g graus em torno do eixo vertical. */
    private static double[] giro(double g) { return new double[]{Math.cos(Math.toRadians(g / 2)), 0, 0, Math.sin(Math.toRadians(g / 2))}; }
    private static double graus(double[] a, double[] b) {
        double s = 0;
        for (int i = 0; i < 4; i++) s += a[i] * b[i];
        return Math.toDegrees(2 * Math.acos(Math.min(1, Math.abs(s))));
    }

    public static void main(String[] args) throws Exception {
        Rumo r = new Rumo();
        confere(r.em(1000) == null, "sem leitura, sem rumo");
        // 300 graus por segundo, uma leitura a cada 5 ms, com o sinal do quatérnio trocado de vez em quando, como o Android pode fazer
        for (int k = 0; k < 2000; k++) {
            double[] q = giro(300 * k * 0.005);
            int s = k % 7 < 3 ? -1 : 1;
            r.leitura(k * 5_000_000L, (float) (s * q[0]), 0, 0, (float) (s * q[3]));
        }
        double pior = 0;
        for (long t = 7_600_000_000L; t < 9_995_000_000L; t += 1_234_567L) pior = Math.max(pior, graus(r.em(t), giro(300 * t / 1e9)));
        confere(pior < 0.1, "entre duas leituras: " + pior + " graus");
        confere(graus(r.em(9_995_000_000L + 30_000_000L), giro(300 * 9.995)) < 0.1, "um pouco depois da última, vale a última");
        confere(r.em(9_995_000_000L + 100_000_000L) == null, "leitura velha não vale");
        confere(r.em(1_000_000_000L) == null, "antes do que está guardado não vale");
        r.leitura(12_000_000_000L, 1, 0, 0, 0);
        confere(r.em(11_000_000_000L) == null, "num buraco do sensor não vale");
        confere(Rumo.empacotar(null, 1, 90) == null && Rumo.empacotar(giro(0), 0, 90) == null && Rumo.empacotar(giro(0), Double.NaN, 90) == null, "sem dado, nada é mandado");

        byte[] rumo = Rumo.empacotar(new double[]{0.5, -0.5, 0.1, -Math.sqrt(0.49)}, 0.3906, 270);
        try (DatagramSocket chega = new DatagramSocket(0, InetAddress.getLoopbackAddress()); DatagramSocket sai = new DatagramSocket()) {
            chega.setReceiveBufferSize(1 << 20);
            chega.setSoTimeout(2000);
            for (int modo = 0; modo < 4; modo++) { // com e sem o LTR; com e sem o rumo
                Rtp rtp = new Rtp(sai, InetAddress.getLoopbackAddress(), chega.getLocalPort(), false);
                rtp.ext = (modo & 1) != 0;
                rtp.extQuadro = 77;
                rtp.extRef = 76;
                rtp.extRumo = (modo & 2) != 0 ? rumo : null;
                byte[] au = new byte[4 + 3000];
                for (int i = 5; i < au.length; i++) au[i] = (byte) (1 + i % 200);
                au[3] = 1;
                au[4] = 0x65;
                int n = rtp.enviarUnidade(au, 1000);
                for (int i = 0; i < n; i++) {
                    DatagramPacket p = new DatagramPacket(new byte[2000], 2000);
                    chega.receive(p);
                    StringBuilder s = new StringBuilder(modo + " ");
                    for (int k = 0; k < p.getLength(); k++) s.append(String.format("%02x", p.getData()[k]));
                    System.out.println(s);
                }
            }
        }
    }
}
