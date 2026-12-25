package spectre.camerateste;

import java.util.*;

/** O vídeo de pilotar mandado pela estação: só as decisões (roda no PC: teste/sozinho-teste.sh). */
public class PilotoTeste {
    static int falhas;
    static void confere(boolean ok, String o) { System.out.println((ok ? "ok    " : "FALHOU ") + o); if (!ok) falhas++; }
    static Map<String, String> p(String s) { Map<String, String> m = new LinkedHashMap<>(); for (String x : s.split(" ")) m.put(x.substring(0, x.indexOf('=')), x.substring(x.indexOf('=') + 1)); return m; }

    public static void main(String[] a) {
        Piloto v = new Piloto(60, false);
        confere(v.proxima(true) == Piloto.Acao.NADA && v.texto().equals("piloto=1 fps=60 formato=h264") && !v.provando(), "começa como a tela do app mandou: " + v.texto());

        confere("fps".equals(v.pedir(p("piloto=0 fps=240"))) && v.ligado() && v.proxima(true) == Piloto.Acao.NADA, "um valor errado: nada do pedido vale");
        confere("formato".equals(v.pedir(p("formato=av1"))) && "piloto".equals(v.pedir(p("piloto=talvez"))) && "fps".equals(v.pedir(p("fps="))), "diz qual está errado");

        confere(v.pedir(p("piloto=0")) == null && v.proxima(true) == Piloto.Acao.PARAR && v.proxima(false) == Piloto.Acao.NADA, "parar: fecha a câmera uma vez e fica quieto");
        confere(v.pedir(p("fps=120")) == null && v.proxima(false) == Piloto.Acao.NADA && !v.provando(), "trocar os quadros com o vídeo parado não liga a câmera");
        confere(v.pedir(p("piloto=1")) == null && v.proxima(false) == Piloto.Acao.LIGAR && v.fps() == 120 && v.provando(), "ligar de novo já usa o que foi pedido, ainda sem prova");
        confere(!v.viu(3) && v.provando() && v.viu(30) && !v.provando() && !v.viu(40), "só vale depois de alguns quadros, e avisa uma vez para guardar");
        confere(v.proxima(true) == Piloto.Acao.NADA && v.pedir(p("fps=120 piloto=1")) == null && v.proxima(true) == Piloto.Acao.NADA, "pedir o que já está valendo não corta a imagem");

        v.pedir(p("formato=h265")); v.proxima(true);
        confere(v.estado().equals(p("piloto=1 fps=120 formato=h265 trocando=1")), "enquanto não prova, a estação sabe que está trocando " + v.estado());
        confere(v.voltar() && v.fps() == 120 && !v.hevc() && !v.provando() && v.estado().equals(p("piloto=1 fps=120 formato=h264 piloto_falha=120_h265")), "não deu imagem: volta ao que funcionava e diz o que falhou " + v.estado());
        confere(!v.voltar(), "uma queda comum não troca nada: quem religa é o Vigia");
        v.pedir(p("fps=30")); confere(!v.estado().containsKey("piloto_falha"), "um pedido novo apaga a falha antiga");
        v.proxima(true); v.pedir(p("fps=60")); confere(v.proxima(true) == Piloto.Acao.LIGAR && v.voltar() && v.fps() == 120, "mudou de ideia no meio: se falhar, volta ao último que deu imagem");

        v.pedir(p("fps=60")); v.proxima(true); v.pedir(p("piloto=0")); v.proxima(true); confere(!v.provando() && !v.estado().containsKey("trocando"), "parado não fica \"trocando\"");
        v.pedir(p("piloto=1")); v.proxima(false); confere(v.provando() && v.voltar() && v.fps() == 120, "e ao ligar, o que não foi provado continua podendo voltar atrás");

        confere(Piloto.meu("fps") && Piloto.meu("piloto") && Piloto.meu("formato") && !Piloto.meu("foco"), "separa o que é dele do que é da câmera de filmar");
        long t0 = System.nanoTime(); final Piloto w = new Piloto(60, false); new Thread(() -> { try { Thread.sleep(100); } catch (InterruptedException e) { } w.pedir(p("fps=30")); }).start();
        try { w.esperar(3000); } catch (InterruptedException e) { } long ms = (System.nanoTime() - t0) / 1_000_000; confere(ms < 1000, "um pedido acorda quem toma conta do vídeo, sem esperar a volta dele (" + ms + " ms)");
        System.out.println(falhas == 0 ? "PILOTO: tudo certo" : "PILOTO: " + falhas + " falha(s)"); System.exit(falhas == 0 ? 0 : 1);
    }
}
