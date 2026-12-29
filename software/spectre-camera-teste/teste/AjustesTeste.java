package spectre.camerateste;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Ajustes mandados pela estação (Ajustes.java) e a passagem deles pelo canal de comandos. */
public class AjustesTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }
    static Map<String, String> mapa(String s) { Map<String, String> m = new LinkedHashMap<>(); for (String p : s.split(" ")) m.put(p.substring(0, p.indexOf('=')), p.substring(p.indexOf('=') + 1)); return m; }
    static String erro(Ajustes a, String s) { try { a.com(mapa(s)); return null; } catch (IllegalArgumentException e) { return e.getMessage(); } }

    public static void main(String[] a) throws Exception {
        if (a.length > 0 && a[0].equals("celular")) { celular(Integer.parseInt(a[1]), Integer.parseInt(a[2]), Integer.parseInt(a[3])); return; }
        Ajustes z = new Ajustes();
        conferir("de fábrica: foco longe, melhor qualidade e volume do jeito que está: " + z, z.toString().equals("foco=longe quali=4k cor=auto borrao=auto filma=frente") && z.volume < 0);
        Ajustes b = z.com(mapa("foco=3 vol=80"));
        conferir("muda só o que foi pedido: " + b, b.toString().equals("foco=3 quali=4k cor=auto borrao=auto filma=frente vol=80") && Math.abs(b.dioptrias() - 1 / 3f) < 1e-6 && z.toString().equals("foco=longe quali=4k cor=auto borrao=auto filma=frente"));
        conferir("vai e volta pelo texto guardado", Ajustes.ler(b.toString()).toString().equals(b.toString()) && Ajustes.ler(null).toString().equals(z.toString()));
        conferir("guardado estragado volta ao de fábrica, sem derrubar o app", Ajustes.ler("foco=banana").toString().equals(z.toString()));
        conferir("foco automático e com vírgula", z.com(mapa("foco=auto")).dioptrias() < 0 && z.com(mapa("foco=2,5")).toString().startsWith("foco=2.5 "));
        conferir("recusa e diz qual: " + erro(z, "foco=0") + ", " + erro(z, "vol=150") + ", " + erro(z, "quali=8k") + ", " + erro(z, "cor=azul"),
                "foco".equals(erro(z, "foco=0")) && "vol".equals(erro(z, "vol=150")) && "quali".equals(erro(z, "quali=8k")) && "cor".equals(erro(z, "cor=azul")) && "vol".equals(erro(z, "vol=-1")) && "foco".equals(erro(z, "foco=NaN")));
        conferir("um valor errado não deixa o pedido pela metade", erro(z, "foco=3 vol=999") != null && z.toString().equals("foco=longe quali=4k cor=auto borrao=auto filma=frente"));
        Ajustes luz = z.com(mapa("cor=travada borrao=120"));
        conferir("cor e borrão: " + luz, luz.toString().equals("foco=longe quali=4k cor=travada borrao=120 filma=frente") && luz.corTravada() && luz.limiteNs() == 1_000_000_000L / 120
                && z.limiteNs() == 0 && !z.corTravada() && "borrao".equals(erro(z, "borrao=5")) && "cor".equals(erro(z, "cor=1")));
        conferir("guardado por uma versão antiga, sem cor nem borrão, continua valendo", Ajustes.ler("foco=3 quali=1080 vol=40").toString().equals("foco=3 quali=1080 cor=auto borrao=auto filma=frente vol=40"));
        Ajustes chao = z.com(mapa("filma=chao"));
        conferir("câmera do chão: " + chao, chao.chao() && !z.chao() && Ajustes.ler(chao.toString()).chao() && "filma".equals(erro(z, "filma=lado")) && !chao.com(mapa("filma=frente")).chao());
        int[][] tam = {{3840, 2160, 60}, {3840, 2160, 30}, {1920, 1080, 60}, {1920, 1080, 30}};
        StringBuilder s = new StringBuilder();
        for (String q : new String[]{"4k", "4k30", "1080"}) { Ajustes x = z.com(mapa("quali=" + q)); for (int[] t : tam) if (x.serve(t[1], t[2])) { s.append(t[1]).append('p').append(t[2]).append(' '); break; } }
        conferir("qualidade escolhe o primeiro tamanho certo: " + s, s.toString().equals("2160p60 2160p30 1080p60 "));

        conferir("foco real da lente em metros: " + Foco.lente(1 / 3f) + " " + Foco.lente(0.116f) + " " + Foco.lente(0f) + " " + Foco.lente(null),
                Foco.lente(1 / 3f).equals("3.0") && Foco.lente(0.116f).equals("8.6") && Foco.lente(0f).equals("inf") && Foco.lente(null) == null);

        Ajustes voo = z.com(mapa("foco=5 vol=80"));
        conferir("quem liga na tela manda no foco; sem foco digitado, fica o que estava", voo.aoLigar(1 / 3f, false).toString().equals("foco=3 quali=4k cor=auto borrao=auto filma=frente vol=80")
                && voo.aoLigar(0, false).foco.equals("longe") && voo.aoLigar(-1, false).foco.equals("auto") && voo.aoLigar(Float.NaN, false).foco.equals("5"));
        conferir("voltando sozinho depois de cair, vale o que a estação mandou", voo.aoLigar(1 / 3f, true).toString().equals(voo.toString()));

        // O pedido repetido pela estação é aplicado uma vez só, e a resposta se repete.
        List<String> feitos = Collections.synchronizedList(new ArrayList<>());
        Comandos c = novo(5644, 5645, feitos, 200);
        try (DatagramSocket k = new DatagramSocket()) {
            k.setSoTimeout(1500);
            for (int i = 0; i < 5; i++) { manda(k, "SPC1 J 100 foco=3", 5644); Thread.sleep(30); }
            String r1 = resposta(k); Thread.sleep(250); manda(k, "SPC1 J 100 foco=3", 5644); String r2 = resposta(k);
            conferir("repetido só aplica uma vez: " + feitos + " / " + r1, feitos.size() == 1 && r1.equals("SPC1 R 100 ok foco=3 quali=4k cor=auto borrao=auto filma=frente") && r2.equals(r1));
            manda(k, "SPC1 J 99 foco=longe", 5644); Thread.sleep(300);
            conferir("pedido antigo que chega atrasado não desfaz o novo", feitos.size() == 1);
            manda(k, "SPC1 J 101 vol=999", 5644); String r3 = resposta(k);
            conferir("erro volta com o motivo: " + r3, r3.equals("SPC1 R 101 erro:vol foco=3 quali=4k cor=auto borrao=auto filma=frente"));
            manda(k, "SPC1 J 102 foco=5", 5644); manda(k, "SPC1 C 7 gravar=1", 5644); String r4 = resposta(k), r5 = resposta(k);
            conferir("ajustar não atrapalha gravar: " + r4 + " / " + r5, (r4 + r5).contains("SPC1 A 7 gravar=1 ok") && (r4 + r5).contains("SPC1 R 102 ok foco=5"));
        }
        c.parar();
        System.out.println(falhas == 0 ? "ajustes (Java): APROVADO" : "ajustes (Java): REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }

    static Ajustes atual = new Ajustes();
    static Comandos novo(int porta, int estacao, List<String> feitos, int demora) throws Exception {
        Comandos c = new Comandos(porta, InetAddress.getLoopbackAddress(), estacao, new Comandos.Executor() {
            public String gravar(boolean l) { return null; }
            public Map<String, String> estado() { return mapa(atual.toString()); }
        });
        c.ajuste = new Comandos.Ajuste() {
            public String ajustar(Map<String, String> p) {
                try { Thread.sleep(demora); } catch (InterruptedException ignored) { }
                try { atual = atual.com(p); } catch (IllegalArgumentException e) { return e.getMessage(); }
                feitos.add(p.toString());
                return null;
            }
            public String atuais() { return atual.toString(); }
        };
        return c;
    }
    static void manda(DatagramSocket k, String s, int porta) throws Exception { byte[] b = s.getBytes("US-ASCII"); k.send(new DatagramPacket(b, b.length, InetAddress.getLoopbackAddress(), porta)); }
    static String resposta(DatagramSocket k) throws Exception { DatagramPacket p = new DatagramPacket(new byte[512], 512); k.receive(p); return new String(p.getData(), 0, p.getLength(), "US-ASCII"); }

    /** Celular falso para pc/comandos.mjs --ajustar. */
    static void celular(int porta, int estacao, int segundos) throws Exception {
        List<String> feitos = Collections.synchronizedList(new ArrayList<>());
        Comandos c = novo(porta, estacao, feitos, 50);
        Thread.sleep(segundos * 1000L);
        c.parar();
        System.out.println("APLICADOS " + feitos.size() + " | " + atual);
        System.exit(0);
    }
}
