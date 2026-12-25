package spectre.camerateste;

import java.util.*;

/** Religar sozinho e travar o foco: só as decisões, com relógio falso (roda no PC: teste/sozinho-teste.sh). */
public class SozinhoTeste {
    static int falhas;
    static void confere(boolean ok, String o) { System.out.println((ok ? "ok    " : "FALHOU ") + o); if (!ok) falhas++; }
    interface Fonte { long em(long t); }

    /** Olha a cada 0,5 s e devolve "instante:ação". `demora` é quanto cada tentativa de religar segura a linha. */
    static List<String> rodar(Vigia v, long ate, long demora, Fonte quadros) {
        List<String> l = new ArrayList<>(); v.ligou(0);
        for (long t = 0; t <= ate; t += 500) { Vigia.Acao a = v.olhar(t, quadros.em(t)); if (a != Vigia.Acao.NADA) { l.add(t + ":" + a); if (a == Vigia.Acao.REINICIAR) break; t += demora; v.ligou(t); } }
        return l;
    }
    static long[] tempos(List<String> l) { return l.stream().mapToLong(s -> Long.parseLong(s.split(":")[0])).toArray(); }

    public static void main(String[] a) throws Exception {
        final List<Boolean> pedidos = Collections.synchronizedList(new ArrayList<>());
        Comandos c = new Comandos(5634, java.net.InetAddress.getLoopbackAddress(), 5635, new Comandos.Executor() {
            @Override public String gravar(boolean liga) { pedidos.add(liga); return null; }
            @Override public Map<String, String> estado() { return null; }
        });
        c.pedir(true); for (int i = 0; i < 100 && !c.gravando(); i++) Thread.sleep(10); boolean voltou = c.gravando(); c.parar();
        confere(voltou && pedidos.equals(Arrays.asList(true)), "depois de cair, a gravação volta sem a estação pedir, e a estação vê que está gravando " + pedidos);

        confere(rodar(new Vigia(), 600_000, 0, t -> t * 60 / 1000).isEmpty(), "dez minutos de vídeo bom: não mexe em nada");
        confere(rodar(new Vigia(), 60_000, 0, t -> (t < 20_000 ? t : t < 21_500 ? 20_000 : t) * 60 / 1000).isEmpty(), "engasgo de 1,5 s: espera, não derruba o vídeo");
        List<String> l = rodar(new Vigia(), 30_000, 0, t -> Math.min(t, 20_000) * 60 / 1000);
        confere(!l.isEmpty() && tempos(l)[0] > 21_500 && tempos(l)[0] <= 23_000, "câmera parou aos 20 s: religa em até 3 s (" + l.get(0) + ")");
        l = rodar(new Vigia(), 30_000, 0, t -> t < 20_000 ? t : -1); confere(tempos(l)[0] == 20_000, "queda avisada pelo sistema: religa na hora (" + l.get(0) + ")");
        confere(rodar(new Vigia(), 7_500, 0, t -> 0).isEmpty(), "a primeira imagem pode demorar 8 s para abrir");

        l = rodar(new Vigia(), 200_000, 0, t -> -1); long[] t = tempos(l); boolean cresce = true; for (int i = 2; i < t.length; i++) cresce &= t[i] - t[i - 1] >= Math.min(8_000, t[i - 1] - t[i - 2]);
        confere(cresce && l.get(l.size() - 1).endsWith("REINICIAR") && l.size() == Vigia.TENTATIVAS + 1, "não volta de jeito nenhum: tenta cada vez mais espaçado e depois reinicia o app " + l);
        confere(t[t.length - 1] < 45_000, "e tudo isso em menos de 45 s");
        Vigia v = new Vigia(); for (int k = 0; k < 20; k++) { final long de = k * 60_000L; v.ligou(de); for (long s = 500; s < 59_000; s += 500) v.olhar(de + s, de + s); if (v.olhar(de + 59_500, -1) != Vigia.Acao.RELIGAR) { confere(false, "queda " + k + " não religou"); break; } }
        confere(v.falhas() == 1, "quedas separadas por um minuto bom contam do zero, sem chegar a reiniciar (" + v.falhas() + ")");

        confere(Vigia.retomar(1_000_000, 960_000), "o app caiu gravando há 40 s: volta gravando"); confere(!Vigia.retomar(1_000_000, 900_000), "faz mais de um minuto: não grava sozinho");
        confere(!Vigia.retomar(1_000, 900_000) && !Vigia.retomar(1_000_000, 0), "relógio perdido ou nunca gravou: não grava sozinho");

        confere(Foco.escolher(true, 10f, 0.2f, Float.NaN) == 0.2f, "foco manual: usa a distância em que tudo de longe fica nítido");
        confere(Foco.escolher(true, 10f, null, Float.NaN) == 0f, "a câmera não sabe essa distância: trava em 'longe'");
        confere(Float.isNaN(Foco.escolher(true, 0f, 0.2f, Float.NaN)), "foco fixo de fábrica: nada a travar"); confere(Float.isNaN(Foco.escolher(true, null, 0.2f, 1f)), "sem a informação: nada a travar");
        confere(Float.isNaN(Foco.escolher(false, 10f, 0.2f, 1f)), "fabricante não liberou: fica no automático");
        confere(Foco.escolher(true, 10f, 0.2f, 0.5f) == 0.5f && Foco.escolher(true, 10f, 0.2f, 50f) == 10f, "distância pedida vale, até o limite da lente"); confere(Float.isNaN(Foco.escolher(true, 10f, 0.2f, -1f)), "foco=auto desliga a trava");
        System.out.println(falhas == 0 ? "SOZINHO: tudo certo" : "SOZINHO: " + falhas + " falha(s)"); System.exit(falhas == 0 ? 0 : 1);
    }
}
