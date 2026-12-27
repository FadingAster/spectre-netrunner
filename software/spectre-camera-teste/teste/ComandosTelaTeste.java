package spectre.camerateste;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.LinkedHashMap;
import java.util.Map;

/** O que a tela do app lê do canal de comandos sem pedir nada à câmera (Comandos.java). */
public class ComandosTelaTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }

    public static void main(String[] a) throws Exception {
        InetAddress aqui = InetAddress.getByName("127.0.0.1");
        try (DatagramSocket est = new DatagramSocket(5665, aqui)) {
            Comandos c = new Comandos(5664, aqui, 5665, new Comandos.Executor() {
                @Override public String gravar(boolean l) { return l ? "sem_camera" : null; }
                @Override public Map<String, String> estado() { Map<String, String> m = new LinkedHashMap<>(); m.put("bat_c", "31.4"); return m; }
            });
            conferir("sem mensagem, a estação nunca falou", c.haQuantoOuviu() == -1);
            Thread.sleep(200);
            conferir("a tela lê o último estado: " + c.ultimo(), "0".equals(c.ultimo().get("gravar")) && "31.4".equals(c.ultimo().get("bat_c")));
            mandar(est, "lixo");
            Thread.sleep(100);
            conferir("o que não é da estação não conta", c.haQuantoOuviu() == -1);
            mandar(est, "SPC1 V 1 visto=3 bom=3 mapa=7");
            Thread.sleep(100);
            long ha = c.haQuantoOuviu();
            conferir("o retorno do vídeo conta como resposta: há " + ha + " ms", ha >= 0 && ha < 1000);
            mandar(est, "SPC1 C 1 gravar=1");
            Thread.sleep(900);
            conferir("o erro de gravar aparece: " + c.ultimo(), "sem_camera".equals(c.ultimo().get("erro")));
            c.parar();
        }
        System.out.println(falhas == 0 ? "canal para a tela: APROVADO" : "canal para a tela: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
    static void mandar(DatagramSocket s, String t) throws Exception {
        byte[] b = t.getBytes("US-ASCII");
        s.send(new DatagramPacket(b, b.length, InetAddress.getByName("127.0.0.1"), 5664));
    }
}
