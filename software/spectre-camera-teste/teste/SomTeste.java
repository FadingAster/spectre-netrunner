package spectre.camerateste;

import java.io.File;
import java.net.InetAddress;
import java.nio.ByteBuffer;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/** Fila da voz que chega da estação (FilaVoz.java), arquivo de som (Wav.java) e a passagem pelo canal de comandos. */
public class SomTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }

    /** Pacote da estação: SPV1, fluxo, número, tamanho do atual, atual, anterior. */
    static byte[] pacote(int fluxo, int n, boolean comAnterior) {
        byte[] a = quadro(n), b = comAnterior ? quadro(n - 1) : new byte[0];
        return ByteBuffer.allocate(14 + a.length + b.length).put(new byte[]{'S', 'P', 'V', '1'}).putInt(fluxo).putInt(n).putShort((short) a.length).put(a).put(b).array();
    }
    static byte[] quadro(int n) { return new byte[]{0x48, (byte) (n >> 8), (byte) n}; }
    static boolean chega(FilaVoz f, byte[] p, long t) { return f.chegou(p, p.length, t); }
    static String nome(byte[] p) { return p == null ? "nada" : p == FilaVoz.ESPERE ? "espere" : p == FilaVoz.PERDIDO ? "perdido" : String.valueOf((p[1] & 255) << 8 | p[2] & 255); }

    public static void main(String[] a) throws Exception {
        if (a.length > 0 && a[0].equals("receber")) { receber(Integer.parseInt(a[1]), Integer.parseInt(a[2])); return; }
        FilaVoz f = new FilaVoz(3);
        conferir("lixo não é voz", !f.chegou("SPC1 C 1 gravar=1".getBytes(), 17, 0) && !f.chegou(new byte[]{'S', 'P', 'V', '1', 0}, 5, 0) && nome(f.proximo(0, 0)).equals("nada"));
        byte[] torto = pacote(7, 1, true); torto[12] = 0x7f;
        conferir("tamanho mentiroso é recusado", !chega(f, torto, 0));

        chega(f, pacote(7, 0, false), 0);
        conferir("espera juntar 3 antes de falar", nome(f.proximo(0, 1)).equals("nada"));
        chega(f, pacote(7, 1, true), 20); chega(f, pacote(7, 2, true), 40);
        StringBuilder s = new StringBuilder(); for (int i = 0; i < 3; i++) s.append(nome(f.proximo(0, 41))).append(' ');
        conferir("toca na ordem: " + s, s.toString().equals("0 1 2 "));

        conferir("com som ainda no alto-falante, espera o atrasado", nome(f.proximo(40, 60)).equals("espere"));
        chega(f, pacote(7, 4, true), 80); // o 3 se perdeu, mas o 4 traz uma cópia
        s = new StringBuilder(); for (int i = 0; i < 2; i++) s.append(nome(f.proximo(0, 80))).append(' ');
        conferir("perda de um é recuperada pelo seguinte: " + s, s.toString().equals("3 4 "));
        chega(f, pacote(7, 7, true), 140); // 5 perdido de vez
        s = new StringBuilder(); for (int i = 0; i < 3; i++) s.append(nome(f.proximo(0, 140))).append(' ');
        conferir("perda de dois avisa o decodificador só do que faltou: " + s, s.toString().equals("perdido 6 7 "));
        chega(f, pacote(7, 5, false), 150);
        conferir("atrasado demais não toca fora de hora", nome(f.proximo(0, 150)).equals("perdido"));

        for (int i = 0; i < 10; i++) f.proximo(0, 200);
        conferir("quando a pessoa para de falar, a fila descansa", nome(f.proximo(0, 200)).equals("nada") && !f.tocando());
        chega(f, pacote(7, 20, false), 5000);
        conferir("frase curta sai mesmo sem juntar 3", nome(f.proximo(0, 5010)).equals("nada") && nome(f.proximo(0, 5061)).equals("20"));

        f = new FilaVoz(3);
        for (int i = 0; i < 60; i++) chega(f, pacote(9, i, true), i);
        int primeiro = Integer.parseInt(nome(f.proximo(0, 60)));
        conferir("rajada atrasada não vira atraso permanente (começa no " + primeiro + ")", primeiro >= 60 - 16);
        for (int i = 0; i < 3; i++) chega(f, pacote(10, i, i > 0), 70);
        conferir("estação reiniciada: a voz nova entra no lugar da velha", nome(f.proximo(0, 71)).equals("0"));

        f = new FilaVoz(3);
        for (int i = 0; i < 3; i++) chega(f, pacote(1, i, i > 0), i);
        for (int i = 0; i < 3; i++) f.proximo(0, 3);
        for (int i = 100; i < 103; i++) chega(f, pacote(1, i, false), 50);
        s = new StringBuilder(); for (int i = 0; i < 7; i++) s.append(nome(f.proximo(0, 50))).append(' ');
        conferir("buraco grande é pulado, não preenchido com 97 silêncios: " + s, s.toString().contains("100 101"));

        // Voz e comandos no mesmo canal: um não atrapalha o outro.
        List<String> pedidos = Collections.synchronizedList(new ArrayList<>());
        Comandos c = new Comandos(5624, InetAddress.getByName("127.0.0.1"), 5625, new Comandos.Executor() {
            public String gravar(boolean l) { pedidos.add("gravar=" + l); return null; }
            public Map<String, String> estado() { return null; }
        });
        final FilaVoz fv = new FilaVoz(3); final int[] vozes = {0};
        c.voz = (b, n) -> { if (fv.chegou(b, n, 0)) vozes[0]++; };
        try (java.net.DatagramSocket k = new java.net.DatagramSocket()) {
            InetAddress eu = InetAddress.getByName("127.0.0.1");
            for (int i = 0; i < 5; i++) { byte[] p = pacote(3, i, i > 0); k.send(new java.net.DatagramPacket(p, p.length, eu, 5624)); }
            byte[] g = "SPC1 C 5 gravar=1".getBytes(); k.send(new java.net.DatagramPacket(g, g.length, eu, 5624));
            Thread.sleep(300);
        }
        c.parar();
        conferir("canal de comandos entrega a voz e continua obedecendo", vozes[0] == 5 && pedidos.equals(Collections.singletonList("gravar=true")));

        // Som: um arquivo cortado pela falta de energia tem de abrir igual (o .sh confere com o ffprobe).
        short[] tom = new short[48000];
        for (int i = 0; i < tom.length; i++) tom[i] = (short) (8000 * Math.sin(2 * Math.PI * 440 * i / 48000));
        ByteBuffer bb = ByteBuffer.allocate(96000).order(java.nio.ByteOrder.LITTLE_ENDIAN); for (short x : tom) bb.putShort(x);
        File dir = new File(a[0]); Wav cortado = new Wav(new File(dir, "cortado.wav"), 48000), inteiro = new Wav(new File(dir, "inteiro.wav"), 48000);
        for (int i = 0; i < 96000; i += 9600) { byte[] p = java.util.Arrays.copyOfRange(bb.array(), i, i + 9600); cortado.escrever(p, p.length); inteiro.escrever(p, p.length); }
        cortado.garantir(); inteiro.fechar(); inteiro.fechar();
        byte[] x = Files.readAllBytes(new File(dir, "inteiro.wav").toPath());
        conferir("arquivo de som fechado tem o tamanho certo no cabeçalho", x.length == 96044 && ByteBuffer.wrap(x).order(java.nio.ByteOrder.LITTLE_ENDIAN).getInt(40) == 96000);
        System.out.println(falhas == 0 ? "som (Java): APROVADO" : "som (Java): REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }

    /** Celular falso para pc/voz.mjs: recebe pelo canal de comandos e toca num relógio de 20 ms. */
    static void receber(int porta, int segundos) throws Exception {
        final FilaVoz f = new FilaVoz(3);
        Comandos c = new Comandos(porta, InetAddress.getByName("127.0.0.1"), porta + 1, new Comandos.Executor() {
            public String gravar(boolean l) { return null; }
            public Map<String, String> estado() { return null; }
        });
        c.voz = (b, n) -> f.chegou(b, n, System.nanoTime() / 1_000_000);
        int bons = 0, perdidos = 0; long bytes = 0, fim = System.nanoTime() + segundos * 1_000_000_000L, prox = System.nanoTime();
        while (System.nanoTime() < fim) {
            byte[] p = f.proximo(0, System.nanoTime() / 1_000_000);
            if (p == FilaVoz.PERDIDO) perdidos++; else if (p != null && p != FilaVoz.ESPERE) { bons++; bytes += p.length; }
            prox += 20_000_000L; long falta = prox - System.nanoTime(); if (falta > 0) Thread.sleep(falta / 1_000_000, (int) (falta % 1_000_000));
        }
        c.parar();
        System.out.println("RECEBIDO bons=" + bons + " perdidos=" + perdidos + " bytes_por_quadro=" + (bons == 0 ? 0 : bytes / bons));
        System.exit(0);
    }
}
