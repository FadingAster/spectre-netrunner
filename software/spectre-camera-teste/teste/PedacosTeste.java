package spectre.camerateste;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.*;

/** Gravação em pedaços, com um compressor e um disco falsos (roda no PC: teste/pedacos-teste.sh). */
public class PedacosTeste {
    static int falhas;
    static void confere(boolean ok, String o) { System.out.println((ok ? "ok    " : "FALHOU ") + o); if (!ok) falhas++; }

    /** Arquivo na memória, que guarda os horários dos quadros. */
    static class Falso implements Pedacos.Arquivo {
        final List<Long> pts = new ArrayList<>(); boolean comecouComChave, fechado; int limite = Integer.MAX_VALUE; long demora;
        @Override public void escrever(ByteBuffer d, long p, boolean chave) throws IOException {
            if (fechado) throw new IOException("escreveu depois de fechar");
            if (pts.size() >= limite) throw new IOException("disco cheio");
            if (pts.isEmpty()) comecouComChave = chave; pts.add(p);
        }
        @Override public void fechar() throws IOException { try { Thread.sleep(demora); } catch (InterruptedException ignored) { } fechado = true; }
    }
    static final ByteBuffer DADO = ByteBuffer.allocate(8);
    /** 60 quadros por segundo com quadro-chave a cada segundo, a partir do quadro `de`. */
    static void filmar(Pedacos p, int de, int n) { for (int i = de; i < de + n; i++) p.quadro(DADO, 1_000_000L + i * 1_000_000L / 60, i % 60 == 0); }

    static class Cena {
        final List<Falso> arq = Collections.synchronizedList(new ArrayList<>()); final List<String> avisos = Collections.synchronizedList(new ArrayList<>()); long demora; int cheioNo = -1, naoAbreNo = -1; final Pedacos p;
        Cena(long seg) {
            p = new Pedacos(seg * 1_000_000L, n -> {
                if (n == naoAbreNo) throw new IOException("sem espaço");
                Falso f = new Falso(); f.demora = demora; if (n == cheioNo) f.limite = 30; arq.add(f); return f;
            }, (n, a, b, q, e) -> avisos.add(n + ":" + q + ":" + (e == null ? "ok" : e.getMessage())));
        }
        int total() { int s = 0; for (Falso f : arq) s += f.pts.size(); return s; }
    }

    public static void main(String[] a) throws Exception {
        Cena c = new Cena(10); filmar(c.p, 0, 25 * 60); c.p.parar();
        confere(c.arq.size() == 3 && c.total() == 1500, "25 s viram 3 pedaços e nenhum quadro some ou repete (" + c.arq.size() + ", " + c.total() + ")");
        boolean chave = true, fechado = true; long antes = -1; boolean ordem = true;
        for (Falso f : c.arq) { chave &= f.comecouComChave; fechado &= f.fechado; for (long t : f.pts) { ordem &= t > antes; antes = t; } }
        confere(chave, "todo pedaço começa num quadro inteiro, então abre sozinho"); confere(fechado && ordem, "todos fechados e na ordem");
        confere(c.arq.get(0).pts.size() == 600, "cada pedaço tem 10 s");
        confere(c.avisos.equals(Arrays.asList("1:600:ok", "2:600:ok", "3:300:ok")), "avisa cada pedaço pronto: " + c.avisos);

        c = new Cena(10); filmar(c.p, 0, 25 * 60); // sem parar(): a energia acabou aos 25 s
        long fim = System.nanoTime() + 2_000_000_000L; while (c.avisos.size() < 2 && System.nanoTime() < fim) Thread.sleep(5);
        confere(c.arq.get(0).fechado && c.arq.get(1).fechado && !c.arq.get(2).fechado, "sem energia aos 25 s: os 20 primeiros já estão salvos");

        c = new Cena(10); c.demora = 300; long t0 = System.nanoTime(); filmar(c.p, 0, 25 * 60); double ms = (System.nanoTime() - t0) / 1e6;
        confere(ms < 150, String.format(Locale.US, "disco lento para fechar não segura a câmera (%.0f ms)", ms)); c.p.parar(); confere(c.avisos.size() == 3 && c.total() == 1500, "e parar() espera os arquivos ficarem prontos");

        c = new Cena(10); filmar(c.p, 7, 25 * 60); c.p.parar();
        confere(c.arq.get(0).comecouComChave && c.total() == 1500 - 53, "o que chega antes do primeiro quadro inteiro é descartado (" + c.total() + ")");

        c = new Cena(10); c.cheioNo = 2; filmar(c.p, 0, 25 * 60); c.p.parar();
        confere("disco cheio".equals(c.p.falha()) && c.arq.get(0).fechado && c.arq.get(1).fechado && c.arq.size() == 2, "disco cheio: fecha o que deu, guarda o motivo e não abre mais (" + c.p.falha() + ")");
        c = new Cena(10); c.naoAbreNo = 2; filmar(c.p, 0, 25 * 60); c.p.parar();
        confere("sem espaço".equals(c.p.falha()) && c.arq.size() == 1 && c.arq.get(0).fechado, "não conseguiu abrir o próximo: o anterior fica salvo");
        c = new Cena(10); c.p.parar(); confere(c.arq.isEmpty() && c.p.falha() == null, "parar sem nenhum quadro não cria arquivo");

        File f = File.createTempFile("seguro", ".csv"); Seguro s = new Seguro(f, "quadro,inicio_ns", 50);
        for (int i = 0; i < 100; i++) s.linha(i + ",1"); Thread.sleep(80); s.linha("100,1"); Thread.sleep(150);
        List<String> l = Files.readAllLines(f.toPath(), StandardCharsets.US_ASCII);
        confere(l.size() == 102 && l.get(0).equals("quadro,inicio_ns"), "as anotações vão para o disco durante a gravação, sem esperar o fim (" + l.size() + " linhas)");
        s.linha("101,1"); s.fechar(); s.linha("102,1"); s.fechar(); confere(Files.readAllLines(f.toPath()).size() == 103, "fechar guarda o resto, e linha depois disso é ignorada"); f.delete();
        System.out.println(falhas == 0 ? "PEDAÇOS: tudo certo" : "PEDAÇOS: " + falhas + " falha(s)"); System.exit(falhas == 0 ? 0 : 1);
    }
}
