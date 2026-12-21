package spectre.camerateste;

import java.io.ByteArrayOutputStream;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * Teste no PC do empacotador RTP (Rtp.java), sem celular: lê um vídeo .h264/.h265 em Annex B,
 * junta as unidades de cada quadro e manda pela rede local para um ffmpeg receber.
 * Uso: java RtpTeste <arquivo> <h264|h265> <porta> <fps>   (ver teste/rtp-teste.sh)
 */
public class RtpTeste {
    public static void main(String[] a) throws Exception {
        byte[] d = Files.readAllBytes(Paths.get(a[0]));
        boolean hevc = a[1].equals("h265");
        int porta = Integer.parseInt(a[2]), fps = Integer.parseInt(a[3]);
        DatagramSocket s = new DatagramSocket();
        Rtp rtp = new Rtp(s, InetAddress.getLoopbackAddress(), porta, hevc);
        ByteArrayOutputStream au = new ByteArrayOutputStream();
        long pts = 0;
        int quadros = 0, i = 0, ini = -1;
        // percorre as unidades; cada unidade de imagem fecha um quadro (um slice por quadro no teste)
        while (true) {
            int prox = proximoInicio(d, i);
            if (ini >= 0) {
                int fim = prox < 0 ? d.length : prox;
                au.write(d, ini, fim - ini);
                int off = ini + (d[ini + 2] == 1 ? 3 : 4);
                int tipo = hevc ? (d[off] >> 1) & 0x3f : d[off] & 0x1f;
                boolean imagem = hevc ? tipo < 32 : (tipo >= 1 && tipo <= 5);
                if (imagem) {
                    rtp.enviarUnidade(au.toByteArray(), pts);
                    au.reset();
                    pts += 1_000_000 / fps;
                    quadros++;
                    Thread.sleep(1000 / fps);
                }
            }
            if (prox < 0) break;
            ini = prox;
            i = prox + 3;
        }
        System.out.println("enviados " + quadros + " quadros em " + rtp.pacotes + " pacotes");
    }

    static int proximoInicio(byte[] d, int de) {
        for (int i = de; i + 3 <= d.length; i++) {
            if (d[i] == 0 && d[i + 1] == 0) {
                if (d[i + 2] == 1) return i;
                if (i + 3 < d.length && d[i + 2] == 0 && d[i + 3] == 1) return i;
            }
        }
        return -1;
    }
}
