package spectre.camerateste;

import java.io.ByteArrayOutputStream;
import java.io.PrintWriter;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.Random;

/**
 * Celular falso para o LTR: um compressor H.264 mínimo (blocos sem perda ou copiados da referência) que obedece a
 * "guardar" e "usar" com atraso de 2 quadros, com o H264, o Ltr, o Rtp e o Comandos de verdade do app.
 *   java ... LtrTeste <obedece|desobedece|semltr> <porta vídeo> <porta comandos> <quadros> <fps> <saida.txt> [num4|poc4|hevc|hevcmsb]
 * num4: número do quadro com só 4 bits e ordem de exibição tirada dele, como o compressor do Motorola. poc4: contador de
 * exibição próprio com só 4 bits. hevc: H.265 (FalsoHevc). Os dois primeiros confundem o decodificador quando um buraco passa da volta do contador.
 * Escreve "número md5" da imagem original de cada quadro, para comparar com o que o ffmpeg decodificar.
 */
public class LtrTeste {
    static final int LM = 10, AM = 6, L = LM * 16, A = AM * 16;

    public static void main(String[] a) throws Exception {
        String modo = a[0];
        if (modo.equals("arquivo")) { arquivo(a[1], Integer.parseInt(a[2]), a.length > 3); return; }
        int porta = Integer.parseInt(a[1]), portaCmd = Integer.parseInt(a[2]), total = Integer.parseInt(a[3]), fps = Integer.parseInt(a[4]);
        DatagramSocket s = new DatagramSocket();
        InetAddress pc = InetAddress.getLoopbackAddress();
        String tipo = a.length > 6 ? a[6] : "";
        boolean hevc = tipo.startsWith("hevc"), obedece = !modo.equals("desobedece");
        Rtp rtp = new Rtp(s, pc, porta, hevc);
        Falso cod = hevc ? new FalsoHevc(obedece, tipo.equals("hevcmsb")) : new Falso(obedece, tipo);
        Leitor leitor = hevc ? new H265() : new H264();
        Ltr ltr = new Ltr(cod, 15, System::nanoTime, m -> System.out.println("  " + m));
        Comandos cmd = new Comandos(portaCmd, pc, portaCmd + 1, new Comandos.Executor() {
            public String gravar(boolean l) { return null; }
            public java.util.Map<String, String> estado() { return null; }
        });
        if (!modo.equals("semltr")) cmd.retorno = ltr::aoReceber;
        int erros = 0;
        long t0 = System.nanoTime();
        try (PrintWriter w = new PrintWriter(a[5])) {
            for (int k = 0; k < total; k++) {
                int n = (65400 + k) & 0xffff; // passa pela volta dos 16 bits
                byte[] au = cod.quadro(n);
                H264.Quadro q = leitor.ler(au, n);
                // O leitor tem de achar exatamente a referência e a marca que o compressor usou.
                if (q.duvida || q.idr != cod.idr || (!q.idr && q.ref != cod.refReal) || q.marcaLtr != cod.marcaReal) {
                    if (erros++ < 5) System.out.println("leitor errou em " + n + ": ref " + q.ref + " x " + cod.refReal
                            + ", marca " + q.marcaLtr + " x " + cod.marcaReal + ", dúvida " + q.duvida);
                }
                rtp.ext = true;
                rtp.extQuadro = n;
                rtp.extRef = q.ref & 0xffff;
                rtp.extSemRef = q.semRef;
                rtp.enviarUnidade(au, k * 1_000_000L / fps);
                if (!modo.equals("semltr")) ltr.aoSair(q, n);
                StringBuilder h = new StringBuilder();
                for (byte b : MessageDigest.getInstance("MD5").digest(cod.cena)) h.append(String.format("%02x", b));
                w.println(n + " " + h);
                long falta = t0 + (k + 1) * 1_000_000_000L / fps - System.nanoTime();
                if (falta > 0) Thread.sleep(falta / 1_000_000, (int) (falta % 1_000_000));
            }
        }
        cmd.parar();
        System.out.println("celular falso (" + modo + "): " + total + " quadros, leitor " + (hevc ? "H.265" : "H.264") + " errou " + erros + " · " + ltr.texto());
        System.exit(erros == 0 ? 0 : 1);
    }

    /** Vídeo de um compressor de verdade (x264 ou x265 com AUD): cada quadro se apoia no anterior. */
    private static void arquivo(String nome, int fatias, boolean hevc) throws Exception {
        byte[] d = java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(nome));
        Leitor leitor = hevc ? new H265() : new H264();
        int n = 0, erros = 0, idrs = 0, ini = 0;
        for (int i = 4; i <= d.length; i++) {
            boolean corte = i == d.length || (i + 5 <= d.length && d[i] == 0 && d[i + 1] == 0 && d[i + 2] == 0 && d[i + 3] == 1 && (hevc ? (d[i + 4] >> 1 & 63) == 35 : (d[i + 4] & 31) == 9));
            if (!corte) continue;
            H264.Quadro q = leitor.ler(java.util.Arrays.copyOfRange(d, ini, i), n);
            ini = i;
            if (q.idr) idrs++;
            if (!q.imagem || q.duvida || q.fatias != fatias || (!q.semRef && q.ref != n - 1)) erros++;
            n++;
        }
        System.out.println((hevc ? "x265, " : "x264, ") + fatias + " fatias: " + n + " quadros, " + idrs + " quadros-chave, erros do leitor " + erros);
        System.exit(erros == 0 && n > 100 && idrs > 1 ? 0 : 1);
    }

    /** Compressor: IDR com blocos I_PCM; P com blocos copiados (skip) ou I_PCM onde a cena difere da referência. */
    static class Falso implements Ltr.Compressor {
        final boolean obedece, poc4;
        final int bitsNum;
        final Random rnd = new Random(7);
        final byte[] cena = new byte[L * A * 3 / 2];
        final byte[][] longas = new byte[2][];
        final int[] nLongas = {-1, -1};
        byte[] curta;
        int nCurta = -1, num, idrId, ordem;
        // pedidos com atraso: {quadro em que vale, valor}
        final ArrayDeque<int[]> guardar = new ArrayDeque<>(), usar = new ArrayDeque<>(), chave = new ArrayDeque<>();
        int k, ultimaMarca = -1;
        boolean idr;
        int refReal, marcaReal;

        Falso(boolean obedece) { this(obedece, ""); }
        Falso(boolean obedece, String contador) { this.obedece = obedece; poc4 = contador.equals("poc4"); bitsNum = contador.equals("num4") ? 4 : 8; for (int i = 0; i < cena.length; i++) cena[i] = (byte) (16 + rnd.nextInt(200)); }

        public synchronized void marcar(int p) { guardar.add(new int[]{k + 2, p}); }
        public synchronized void usar(int m) { usar.add(new int[]{k + 2, m == 1 ? 0 : 1}); }
        public synchronized void quadroChave() { chave.add(new int[]{k + 2, 1}); }

        int tirar(ArrayDeque<int[]> f) {
            int v = -1;
            while (!f.isEmpty() && f.peek()[0] <= k) v = f.poll()[1];
            return v;
        }

        synchronized byte[] quadro(int n) {
            for (int i = 0; i < 4; i++) sortearBloco(rnd.nextInt(24));
            int pg = tirar(guardar), pu = tirar(usar);
            idr = k == 0 || tirar(chave) > 0;
            k++;
            if (!obedece) pu = -1;
            Bits b = new Bits();
            ByteArrayOutputStream au = new ByteArrayOutputStream();
            byte[] ref = null;
            int reordena = -1;
            marcaReal = -1;
            if (idr) { num = 0; ordem = 0; curta = null; longas[0] = longas[1] = null; nLongas[0] = nLongas[1] = -1; pg = -1; refReal = -1; sps(au, poc4, bitsNum); }
            else {
                // Depois de guardar um quadro, a referência normal é esse guardado (ele deixa de ser "curto").
                int usa = pu >= 0 && longas[pu] != null ? pu : ultimaMarca;
                if (usa >= 0) { reordena = usa; ref = longas[usa]; refReal = nLongas[usa]; }
                else { ref = curta; refReal = nCurta; }
            }
            b.ue(0); b.ue(idr ? 7 : 5); b.ue(0); b.u(num, bitsNum);
            if (idr) b.ue(idrId++ & 1);
            if (poc4) { b.u(ordem & 15, 4); ordem += 2; }
            if (!idr) {
                b.u(0, 1);
                b.u(reordena >= 0 ? 1 : 0, 1);
                if (reordena >= 0) { b.ue(2); b.ue(reordena); b.ue(3); }
            }
            if (idr) b.u(0, 2);
            else {
                b.u(pg >= 0 ? 1 : 0, 1);
                if (pg >= 0) { b.ue(4); b.ue(2); b.ue(6); b.ue(pg); b.ue(0); }
            }
            b.ue(0); // slice_qp_delta
            b.ue(1); // sem filtro de bloco
            int pulados = 0;
            for (int mb = 0; mb < LM * AM; mb++) {
                if (!idr && igual(ref, mb)) { pulados++; continue; }
                if (!idr) { b.ue(pulados); pulados = 0; }
                b.ue(idr ? 25 : 30);
                b.alinhar();
                bloco(b, mb);
            }
            if (pulados > 0) b.ue(pulados);
            nal(au, idr ? 0x65 : 0x41, b);
            byte[] img = cena.clone();
            if (pg >= 0) { longas[pg] = img; nLongas[pg] = n; marcaReal = pg; ultimaMarca = pg; }
            else { curta = img; nCurta = n; ultimaMarca = -1; }
            num = (num + 1) & ((1 << bitsNum) - 1);
            return au.toByteArray();
        }

        void sortearBloco(int mb) {
            int x = mb % LM * 16, y = mb / LM * 16;
            for (int j = 0; j < 16; j++) for (int i = 0; i < 16; i++) cena[(y + j) * L + x + i] = (byte) (16 + rnd.nextInt(200));
        }

        boolean igual(byte[] r, int mb) {
            int x = mb % LM * 16, y = mb / LM * 16;
            for (int j = 0; j < 16; j++) for (int i = 0; i < 16; i++) if (r[(y + j) * L + x + i] != cena[(y + j) * L + x + i]) return false;
            return true;
        }

        void bloco(Bits b, int mb) {
            int x = mb % LM * 16, y = mb / LM * 16;
            for (int j = 0; j < 16; j++) for (int i = 0; i < 16; i++) b.u(cena[(y + j) * L + x + i] & 255, 8);
            for (int c = 0; c < 2; c++) for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++)
                b.u(cena[L * A + c * L * A / 4 + (y / 2 + j) * L / 2 + x / 2 + i] & 255, 8);
        }

        private static void sps(ByteArrayOutputStream au, boolean poc4, int bitsNum) {
            Bits b = new Bits();
            b.u(66, 8); b.u(0, 8); b.u(30, 8);
            b.ue(0); b.ue(bitsNum - 4); b.ue(poc4 ? 0 : 2); if (poc4) b.ue(0); b.ue(3); b.u(1, 1); b.ue(LM - 1); b.ue(AM - 1);
            b.u(1, 1); b.u(1, 1); b.u(0, 1); b.u(0, 1);
            nal(au, 0x67, b);
            b = new Bits();
            b.ue(0); b.ue(0); b.u(0, 1); b.u(0, 1); b.ue(0); b.ue(0); b.ue(0); b.u(0, 1); b.u(0, 2);
            b.ue(0); b.ue(0); b.ue(0); b.u(1, 1); b.u(0, 1); b.u(0, 1);
            nal(au, 0x68, b);
        }

        private static void nal(ByteArrayOutputStream au, int cab, Bits b) {
            b.u(1, 1);
            b.alinhar();
            au.write(0); au.write(0); au.write(0); au.write(1); au.write(cab);
            int z = 0;
            for (byte x : b.o.toByteArray()) {
                if (z >= 2 && (x & 255) <= 3) { au.write(3); z = 0; }
                au.write(x);
                z = x == 0 ? z + 1 : 0;
            }
        }
    }

    static class Bits {
        final ByteArrayOutputStream o = new ByteArrayOutputStream();
        int v, n;
        void u(int x, int bits) { for (int i = bits - 1; i >= 0; i--) { v = (v << 1) | ((x >> i) & 1); if (++n == 8) { o.write(v); v = 0; n = 0; } } }
        void ue(int x) { int t = 32 - Integer.numberOfLeadingZeros(x + 1); u(0, t - 1); u(x + 1, t); }
        void alinhar() { while (n != 0) u(0, 1); }
    }
}
