package spectre.camerateste;

import java.io.PrintWriter;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Faixas no PC, sem Android: divisão da altura, recorte da textura, junção das faixas de um quadro e envio.
 *   contas                                         confere as contas (não usa rede)
 *   alturas <altura> <n>                           imprime a divisão, para comparar com a do receptor
 *   ltr <porta> <porta comandos> <quadros> <fps> <saida>   duas faixas com o compressor falso do LtrTeste
 *   enviar <faixa0.h264> <faixa1.h264> <porta> <fps> <ms>  vídeo do x264; a faixa 1 sai <ms> depois da faixa 0
 */
public class FaixasTeste {
    static int falhas;

    static void conferir(String nome, boolean ok) {
        System.out.println((ok ? "  ok     " : "  FALHOU ") + nome);
        if (!ok) falhas++;
    }

    public static void main(String[] a) throws Exception {
        switch (a[0]) {
            case "contas": contas(); break;
            case "alturas": System.out.println(Arrays.toString(Faixas.dividir(Integer.parseInt(a[1]), Integer.parseInt(a[2])))); break;
            case "ltr": ltr(Integer.parseInt(a[1]), Integer.parseInt(a[2]), Integer.parseInt(a[3]), Integer.parseInt(a[4]), a[5]); break;
            case "enviar": enviar(a[1], a[2], Integer.parseInt(a[3]), Integer.parseInt(a[4]), Integer.parseInt(a[5])); break;
            default: throw new IllegalArgumentException(a[0]);
        }
        System.exit(falhas == 0 ? 0 : 1);
    }

    static void contas() {
        // Múltiplos de 16 em todas menos a última: o compressor não precisa inventar linhas no meio da imagem.
        conferir("720 em 2 = 368 + 352", Arrays.equals(Faixas.dividir(720, 2), new int[]{368, 352}));
        conferir("720 em 4 = 192 + 3 x 176", Arrays.equals(Faixas.dividir(720, 4), new int[]{192, 176, 176, 176}));
        conferir("1080 em 2 = 544 + 536", Arrays.equals(Faixas.dividir(1080, 2), new int[]{544, 536}));
        conferir("1 faixa = quadro inteiro", Arrays.equals(Faixas.dividir(720, 1), new int[]{720}));

        // Cada linha de cada faixa tem de vir da linha certa da imagem. Na textura crua, 0 é a primeira linha da memória (em cima).
        for (int n : new int[]{2, 4}) {
            int[] h = Faixas.dividir(720, n);
            boolean certo = true;
            for (int i = 0, antes = 0; i < n; antes += h[i++]) {
                float[] v = Faixas.recorte(h, i); // {embaixo, em cima} na textura
                for (int linha = 0; linha < h[i]; linha++) {
                    double deCima = (linha + 0.5) / h[i];
                    double naTextura = v[1] + (v[0] - v[1]) * deCima;
                    double linhaDaCamera = naTextura * 720;
                    if (Math.abs(linhaDaCamera - (antes + linha + 0.5)) > 0.01) certo = false;
                }
            }
            conferir(n + " faixas pegam as linhas certas, de cima para baixo", certo);
        }

        // Junção: o quadro só conta quando todas as faixas saíram; o que ficou para trás é incompleto.
        List<String> saiu = new ArrayList<>();
        Faixas.Juncao j = new Faixas.Juncao(2, (pts, primeira, comprimido, enviado, bytes, pacotes) ->
                saiu.add(pts + ":" + primeira + "," + comprimido + "," + enviado + "," + bytes + "," + pacotes));
        j.saiu(0, 1000, 10, 11, 500, 1);
        conferir("meia imagem não conta", saiu.isEmpty());
        j.saiu(0, 2000, 20, 21, 500, 1);
        j.saiu(1, 1000, 22, 23, 700, 2);
        conferir("junta por horário, mesmo intercalado", saiu.equals(Arrays.asList("1000:10,22,23,1200,3")));
        j.saiu(1, 3000, 30, 31, 1, 1);
        j.saiu(0, 3000, 32, 33, 1, 1);
        conferir("a ordem das faixas não importa", saiu.size() == 2 && saiu.get(1).equals("3000:30,32,33,2,2"));
        conferir("o quadro 2000, sem a faixa 1, é incompleto", j.incompletos == 1);
        j.saiu(1, 2000, 40, 41, 1, 1);
        conferir("faixa atrasada de quadro já descartado é ignorada", saiu.size() == 2 && j.incompletos == 1);
        Faixas.Juncao u = new Faixas.Juncao(1, (p, pr, c, e, b, k) -> saiu.add("uma"));
        u.saiu(0, 5, 1, 1, 1, 1);
        conferir("com 1 faixa, passa direto", saiu.get(saiu.size() - 1).equals("uma"));
    }

    /** Duas faixas, cada uma com compressor, leitor e LTR próprios, pela mesma porta. */
    static void ltr(int porta, int portaCmd, int total, int fps, String saida) throws Exception {
        DatagramSocket s = new DatagramSocket();
        InetAddress pc = InetAddress.getLoopbackAddress();
        LtrTeste.Falso[] cod = {new LtrTeste.Falso(true), new LtrTeste.Falso(true)};
        cod[1].rnd.setSeed(99); // conteúdo diferente do da faixa 0
        H264[] leitor = {new H264(), new H264()};
        Rtp[] rtp = {new Rtp(s, pc, porta, false, 0), new Rtp(s, pc, porta, false, 1)};
        Ltr[] ltr = new Ltr[2];
        for (int i = 0; i < 2; i++) { int k = i; ltr[i] = new Ltr(cod[i], 15, System::nanoTime, m -> System.out.println("  faixa " + k + ": " + m)); }
        Comandos cmd = new Comandos(portaCmd, pc, portaCmd + 1, new Comandos.Executor() {
            public String gravar(boolean l) { return null; }
            public java.util.Map<String, String> estado() { return null; }
        });
        cmd.retorno = Faixas.retorno(ltr);
        long t0 = System.nanoTime();
        try (PrintWriter w0 = new PrintWriter(saida); PrintWriter w1 = new PrintWriter(saida + ".f1")) {
            PrintWriter[] w = {w0, w1};
            for (int k = 0; k < total; k++) {
                for (int i = 0; i < 2; i++) {
                    int n = (65400 + k + 7 * i) & 0xffff;
                    byte[] au = cod[i].quadro(n);
                    H264.Quadro q = leitor[i].ler(au, n);
                    rtp[i].ext = true;
                    rtp[i].extQuadro = n;
                    rtp[i].extRef = q.ref & 0xffff;
                    rtp[i].extSemRef = q.semRef;
                    rtp[i].enviarUnidade(au, k * 1_000_000L / fps);
                    ltr[i].aoSair(q, n);
                    StringBuilder h = new StringBuilder();
                    for (byte b : MessageDigest.getInstance("MD5").digest(cod[i].cena)) h.append(String.format("%02x", b));
                    w[i].println(n + " " + h);
                }
                long falta = t0 + (k + 1) * 1_000_000_000L / fps - System.nanoTime();
                if (falta > 0) Thread.sleep(falta / 1_000_000, (int) (falta % 1_000_000));
            }
        }
        cmd.parar();
        for (int i = 0; i < 2; i++) System.out.println("celular falso, faixa " + i + ": " + ltr[i].texto());
    }

    /** Separa um arquivo do x264 (com AUD) em quadros. */
    static List<byte[]> quadros(String nome) throws Exception {
        byte[] d = Files.readAllBytes(Paths.get(nome));
        List<byte[]> r = new ArrayList<>();
        int ini = 0;
        for (int i = 4; i <= d.length; i++)
            if (i == d.length || (i + 5 <= d.length && d[i] == 0 && d[i + 1] == 0 && d[i + 2] == 0 && d[i + 3] == 1 && (d[i + 4] & 31) == 9)) {
                r.add(Arrays.copyOfRange(d, ini, i));
                ini = i;
            }
        return r;
    }

    static void enviar(String f0, String f1, int porta, int fps, int atraso) throws Exception {
        List<List<byte[]>> v = Arrays.asList(quadros(f0), quadros(f1));
        DatagramSocket s = new DatagramSocket();
        InetAddress pc = InetAddress.getLoopbackAddress();
        Telemetria tele = new Telemetria(s, pc, porta + 1, System::nanoTime);
        Rtp[] rtp = {new Rtp(s, pc, porta, false, 0), new Rtp(s, pc, porta, false, 1)};
        H264[] leitor = {new H264(), new H264()};
        int[] conta = {0};
        long ms = 1_000_000L;
        // Horários inventados: 8 ms de exposição, 7 de leitura, 13 de processamento e 12 até a primeira faixa sair.
        Faixas.Juncao j = new Faixas.Juncao(2, (pts, primeira, comprimido, enviado, bytes, pacotes) ->
                tele.quadro(++conta[0], Rtp.carimbo(pts), primeira - 40 * ms, 8 * ms, 7 * ms, primeira - 12 * ms, comprimido, enviado, bytes, pacotes, 0, 0));
        Thread.sleep(700); // acerto de relógio
        int total = Math.min(v.get(0).size(), v.get(1).size());
        long t0 = System.nanoTime();
        for (int k = 0; k < total; k++) {
            long pts = k * 1_000_000L / fps;
            for (int i = 0; i < 2; i++) {
                if (i == 1) Thread.sleep(atraso);
                byte[] au = v.get(i).get(k);
                long comprimido = System.nanoTime();
                H264.Quadro q = leitor[i].ler(au, k);
                rtp[i].ext = true;
                rtp[i].extQuadro = k;
                rtp[i].extRef = q.ref & 0xffff;
                rtp[i].extSemRef = q.semRef;
                int p = rtp[i].enviarUnidade(au, pts);
                j.saiu(i, pts, comprimido, System.nanoTime(), au.length, p);
            }
            long falta = t0 + (k + 1) * 1_000_000_000L / fps - System.nanoTime();
            if (falta > 0) Thread.sleep(falta / ms, (int) (falta % ms));
        }
        Thread.sleep(300);
        System.out.println("enviados " + total + " quadros em 2 faixas; juntados " + conta[0]);
        if (conta[0] != total) falhas++;
    }
}
