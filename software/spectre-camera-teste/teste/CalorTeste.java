package spectre.camerateste;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** A escada do calor (Calor.java), com relógio e temperatura falsos. */
public class CalorTeste {
    static int falhas;
    static void confere(boolean ok, String o) { System.out.println((ok ? "ok    " : "FALHOU ") + o); if (!ok) falhas++; }
    interface Termico { int em(long t); }

    /** Olha a cada 0,5 s, com `menores` degraus de qualidade disponíveis na filmagem. Devolve "segundo:ação". */
    static List<String> rodar(Calor c, int segundos, int menores, boolean gravando, Termico h) {
        List<String> l = new ArrayList<>();
        for (long t = 0; t <= segundos * 1000L; t += 500) {
            Calor.Acao a = c.olhar(t, h.em(t), gravando && !c.parouFilme(), c.degraus() < menores);
            if (a != Calor.Acao.NADA) l.add(t / 1000 + ":" + a);
        }
        return l;
    }

    public static void main(String[] x) {
        confere(rodar(new Calor(), 600, 2, true, t -> 2).isEmpty(), "morno por 10 min: não mexe em nada");
        confere(rodar(new Calor(), 60, 2, true, t -> t > 10_000 && t < 14_000 ? 3 : 1).isEmpty(), "pico de 4 s: não mexe em nada");
        List<String> l = rodar(new Calor(), 900, 2, true, t -> 3);
        confere(l.equals(Arrays.asList("5:FILME_MENOR", "50:FILME_MENOR", "95:PILOTO_MENOR")), "quente sem parar: diminui o filme duas vezes, depois o piloto, e não para nada " + l);
        l = rodar(new Calor(), 300, 2, true, t -> 4);
        confere(l.equals(Arrays.asList("2:FILME_MENOR", "12:FILME_MENOR", "22:PILOTO_MENOR", "32:PARAR_FILME")), "muito quente: desce a escada depressa e só no fim para de filmar " + l);
        l = rodar(new Calor(), 300, 0, false, t -> 4);
        confere(l.equals(Arrays.asList("2:PILOTO_MENOR")), "sem filmar, só resta a qualidade do piloto " + l);
        Calor c = new Calor();
        l = rodar(c, 400, 2, true, t -> t < 60_000 ? 4 : 0);
        confere(l.subList(4, l.size()).equals(Arrays.asList("120:RETOMAR_FILME", "180:PILOTO_NORMAL")) && c.degraus() == 2, "esfriou por 1 min: volta a filmar, menor; depois o piloto volta ao normal " + l);
        c = new Calor();
        rodar(c, 10, 2, true, t -> 3);
        c.novaGravacao(11_000);
        confere(c.degraus() == 1, "gravação nova ainda quente: continua menor");
        rodar(c, 80, 2, false, t -> 0);
        c.novaGravacao(80_000);
        confere(c.degraus() == 0, "gravação nova depois de esfriar: volta à qualidade pedida");
        l = rodar(new Calor(), 400, 2, true, t -> t % 40_000 < 20_000 ? 3 : 1);
        confere(l.size() == 3 && l.stream().noneMatch(s -> s.contains("NORMAL")), "vai e vem de temperatura: desce, e não fica subindo e descendo " + l);

        int[][] xiaomi = {{3840, 2160, 60}, {3840, 2160, 30}, {1920, 1080, 60}, {1920, 1080, 30}, {1280, 720, 30}}, moto = {{3840, 2160, 30}, {1920, 1080, 30}, {1280, 720, 30}};
        confere(Calor.escolher(xiaomi, 0)[2] == 60 && Calor.escolher(xiaomi, 1)[2] == 30 && Calor.escolher(xiaomi, 1)[1] == 2160 && Calor.escolher(xiaomi, 2)[1] == 1080, "no 12 Pro: 4K a 60, 4K a 30, 1080p");
        confere(Calor.menores(xiaomi) == 3 && Calor.menores(moto) == 1 && Calor.escolher(moto, 1)[1] == 1080 && Calor.escolher(moto, 9)[1] == 1080, "no Motorola: 4K e 1080p; nunca abaixo de 1080p");
        confere(Calor.menores(new int[][]{{1280, 720, 30}}) == 0 && Calor.escolher(new int[][]{{1280, 720, 30}}, 3)[1] == 720 && Calor.escolher(new int[0][], 0) == null, "câmera que só tem 720p, ou nada, não quebra");
        System.out.println(falhas == 0 ? "calor: APROVADO" : "calor: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
