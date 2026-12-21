package spectre.camerateste;

import java.io.ByteArrayOutputStream;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * "Celular falso" para testar no PC, sem aparelho, o mesmo código de envio do app (Rtp.java e
 * Telemetria.java): lê um vídeo .h264/.h265 em Annex B, manda quadro a quadro pela rede local e,
 * com a opção de horários, manda também horários inventados de cada etapa, para o receptor do PC
 * (pc/receber.mjs) ter de achar exatamente esses valores.
 * Uso: java RtpTeste <arquivo> <h264|h265> <porta> <fps> [descartarCada] [com-horarios]
 */
public class RtpTeste {
    // etapas inventadas (ms): exposição 8, leitura 7, processamento 13, compressor 12
    static final long EXP = 8_000_000L, LEIT = 7_000_000L, PROC = 13_000_000L, COMP = 12_000_000L;

    public static void main(String[] a) throws Exception {
        byte[] d = Files.readAllBytes(Paths.get(a[0]));
        boolean hevc = a[1].equals("h265");
        int porta = Integer.parseInt(a[2]), fps = Integer.parseInt(a[3]);
        int descartar = a.length > 4 ? Integer.parseInt(a[4]) : 0;
        boolean horarios = a.length > 5 && a[5].equals("com-horarios");
        DatagramSocket s = new DatagramSocket();
        InetAddress pc = InetAddress.getLoopbackAddress();
        Rtp rtp = new Rtp(s, pc, porta, hevc);
        rtp.descartarCada = descartar;
        Telemetria tele = horarios ? new Telemetria(s, pc, porta + 1, System::nanoTime) : null;
        if (tele != null) Thread.sleep(700); // deixa o relógio acertar
        ByteArrayOutputStream au = new ByteArrayOutputStream();
        long ptsFixo = 0;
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
                    long comprimido = System.nanoTime();
                    long sensor = comprimido - COMP - PROC - LEIT - EXP;
                    long pts = horarios ? sensor / 1000 : ptsFixo;
                    int pac = rtp.enviarUnidade(au.toByteArray(), pts);
                    long enviado = System.nanoTime();
                    quadros++;
                    if (tele != null) tele.quadro(quadros, Rtp.carimbo(pts), sensor, EXP, LEIT, comprimido - COMP, comprimido,
                            enviado, au.size(), pac, 0, 0);
                    au.reset();
                    ptsFixo += 1_000_000 / fps;
                    Thread.sleep(1000 / fps);
                }
            }
            if (prox < 0) break;
            ini = prox;
            i = prox + 3;
        }
        System.out.println("enviados " + quadros + " quadros em " + rtp.pacotes + " pacotes"
                + (descartar > 0 ? " (1 de cada " + descartar + " jogado fora de propósito)" : ""));
        if (tele != null) { Thread.sleep(300); tele.parar(); }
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
