package spectre.camerateste;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Teste do canal de comandos no PC, sem celular.
 *   java ... ComandosTeste interno                       estação em Java, 30% de perda nos dois sentidos
 *   java ... ComandosTeste drone <porta> <portaEstacao> <s>   só o celular falso, para o teste com pc/comandos.mjs
 *   java ... ComandosTeste droneradio <porta> <portaEstado> <s>  idem, com as respostas no endereço fixo (modo rádio)
 * O celular falso demora 300 ms para "abrir a câmera" e conta quantas vezes a gravação mudou de fato.
 */
public class ComandosTeste {

    static final AtomicInteger mudancas = new AtomicInteger();

    static Comandos celularFalso(int porta, int portaEstacao, boolean falhar) throws Exception {
        return celularFalso(porta, portaEstacao, falhar, false);
    }

    static Comandos celularFalso(int porta, int portaEstacao, boolean falhar, boolean respostaFixa) throws Exception {
        return new Comandos(porta, InetAddress.getLoopbackAddress(), portaEstacao, respostaFixa, new Comandos.Executor() {
            boolean g;
            public String gravar(boolean ligar) {
                try { Thread.sleep(300); } catch (InterruptedException ignored) { }
                if (falhar && ligar) return "camera_ocupada";
                if (g != ligar) mudancas.incrementAndGet();
                g = ligar;
                return null;
            }
            public Map<String, String> estado() {
                Map<String, String> m = new LinkedHashMap<>();
                m.put("termico", "0");
                m.put("bat_c", "31.5");
                return m;
            }
        });
    }

    public static void main(String[] a) throws Exception {
        if (a.length > 0 && (a[0].equals("drone") || a[0].equals("droneradio"))) {
            Comandos c = celularFalso(Integer.parseInt(a[1]), Integer.parseInt(a[2]), false, a[0].equals("droneradio"));
            Thread.sleep(Long.parseLong(a[3]) * 1000);
            c.parar();
            System.out.println("celular falso: a gravação mudou " + mudancas.get() + " vezes");
            System.exit(mudancas.get() == 2 ? 0 : 1);
        }
        boolean ok = true;
        // 1) Liga e desliga com perda: tem de chegar, e a gravação só pode mudar 2 vezes (os reenvios não repetem).
        Comandos c = celularFalso(5612, 5613, false);
        Estacao e = new Estacao(5613, 5612, 0.3);
        long t1 = e.pedirEEsperar(true), t2 = e.pedirEEsperar(false);
        System.out.println("com 30% de perda: ligar " + t1 + " ms, desligar " + t2 + " ms, mudanças reais " + mudancas.get()
                + ", estados recebidos " + e.estados + ", último: " + e.ultimo);
        ok &= t1 >= 0 && t2 >= 0 && mudancas.get() == 2 && e.ultimo.contains("termico=0");
        // 2) Pedidos rápidos em sequência (liga e desliga antes de a câmera abrir): o fim tem de ser "parado".
        mudancas.set(0);
        e.pedir(true);
        Thread.sleep(50);
        long t3 = e.pedirEEsperar(false);
        System.out.println("liga e desliga em seguida: confirmado parado em " + t3 + " ms, mudanças reais " + mudancas.get());
        ok &= t3 >= 0 && !c.gravando() && mudancas.get() % 2 == 0;
        c.parar();
        e.fechar();
        // 3) Erro: a resposta traz o motivo e o celular não fica tentando de novo a cada reenvio.
        mudancas.set(0);
        Comandos f = celularFalso(5616, 5617, true);
        Estacao e2 = new Estacao(5617, 5616, 0.0);
        e2.pedir(true);
        Thread.sleep(1500);
        System.out.println("erro: resposta '" + e2.resposta + "', gravando=" + f.gravando() + ", respostas " + e2.respostas);
        ok &= e2.resposta != null && e2.resposta.contains("erro:camera_ocupada") && !f.gravando();
        f.parar();
        e2.fechar();
        System.out.println(ok ? "comandos (estação em Java): APROVADO" : "comandos (estação em Java): REPROVADO");
        System.exit(ok ? 0 : 1);
    }

    /** Estação mínima em Java, com perda simulada nos dois sentidos. */
    static class Estacao {
        final DatagramSocket s;
        final int portaCel;
        final double perda;
        final Random rnd = new Random(42);
        volatile long seq = 1000;
        volatile boolean desejado, pendente;
        volatile String ultimo = "", resposta;
        volatile int estados, respostas;

        Estacao(int local, int portaCel, double perda) throws Exception {
            s = new DatagramSocket(local);
            this.portaCel = portaCel;
            this.perda = perda;
            Thread rx = new Thread(() -> {
                byte[] b = new byte[512];
                DatagramPacket p = new DatagramPacket(b, b.length);
                while (!s.isClosed()) {
                    try { s.receive(p); } catch (Exception x) { return; }
                    if (rnd.nextDouble() < perda) continue;
                    String m = new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII);
                    if (m.startsWith("SPC1 E ")) { ultimo = m; estados++; }
                    if (m.startsWith("SPC1 A " + seq + " ")) {
                        resposta = m;
                        respostas++;
                        if (m.contains(" erro:") || m.contains("gravar=" + (desejado ? 1 : 0))) pendente = false;
                    }
                }
            });
            rx.setDaemon(true);
            rx.start();
            Thread tx = new Thread(() -> {
                while (!s.isClosed()) {
                    if (pendente) mandar();
                    try { Thread.sleep(100); } catch (InterruptedException x) { return; }
                }
            });
            tx.setDaemon(true);
            tx.start();
        }

        void mandar() {
            if (rnd.nextDouble() < perda) return;
            byte[] b = ("SPC1 C " + seq + " gravar=" + (desejado ? 1 : 0)).getBytes(StandardCharsets.US_ASCII);
            try { s.send(new DatagramPacket(b, b.length, InetAddress.getLoopbackAddress(), portaCel)); } catch (Exception ignored) { }
        }

        void pedir(boolean g) { desejado = g; seq++; pendente = true; mandar(); }

        /** Pede e espera o estado confirmar; devolve o tempo em ms ou -1 depois de 8 s. */
        long pedirEEsperar(boolean g) throws InterruptedException {
            pedir(g);
            long t0 = System.currentTimeMillis();
            String alvo = "gravar=" + (g ? 1 : 0);
            while (System.currentTimeMillis() - t0 < 8000) {
                if (!pendente && ultimo.contains(alvo)) return System.currentTimeMillis() - t0;
                Thread.sleep(10);
            }
            return -1;
        }

        void fechar() { s.close(); }
    }
}
