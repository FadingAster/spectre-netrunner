package spectre.camerateste;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;

/**
 * Canal de comandos e estado entre a NETRUNNER e o celular do Spectre (protocolo "SPC1", texto, um
 * datagrama UDP por mensagem). No teste pelo Wi-Fi vai direto na rede; no drone, pelo mesmo enlace do
 * vídeo (WFB-ng nos dois sentidos, HIPÓTESE a confirmar na montagem). O ELRS não passa por aqui.
 *
 * O comando é um ESTADO DESEJADO, não um evento: "gravar=1" repetido não começa duas gravações.
 * Por isso a estação pode reenviar até receber a confirmação, sem risco, e uma perda de pacotes só
 * atrasa a mudança. Se o enlace cair, o celular continua no último estado (a gravação não para).
 *
 *   estação -> celular   SPC1 C <seq> gravar=<0|1>
 *   celular -> estação   SPC1 A <seq> gravar=<0|1> ok|erro:<motivo>      (resposta ao comando)
 *   estação -> celular   SPC1 J <seq> foco= quali= vol=                  (ajustes, só os que mudam; ver Ajustes.java)
 *   celular -> estação   SPC1 R <seq> ok|erro:<motivo> foco= quali= ...  (resposta, com o que está valendo)
 *   receptor -> celular  SPC1 V <n> visto= bom= mapa=                   (quadros que chegaram bons; ver Ltr.java)
 *   celular -> estação   SPC1 E <n> gravar=<0|1> chave=valor ...         (estado, a cada 500 ms)
 *   estação -> celular   SPV1 ...                                        (voz, binário; ver FilaVoz.java)
 *
 * Sem dependência do Android, para ser testado no PC (teste/ComandosTeste.java e pc/comandos.mjs).
 */
class Comandos {

    /** O que o celular faz ao receber um comando; roda numa linha própria (abrir câmera demora). */
    interface Executor {
        /** Muda a gravação; devolve null se deu certo ou o motivo do erro (sem espaços). */
        String gravar(boolean ligar);
        /** Valores extras para a mensagem de estado (ex.: temperatura, MB gravados). */
        Map<String, String> estado();
    }

    /** Quem trata o retorno do vídeo ("SPC1 V"); roda na linha de recepção, então tem de ser rápido. */
    interface Retorno { void aoReceber(Map<String, String> campos); }

    /** Muda foco, qualidade, volume (Ajustes.java). Roda numa linha própria e pode demorar. */
    interface Ajuste {
        /** Devolve null se deu certo ou o motivo do erro (sem espaços). */
        String ajustar(Map<String, String> pedidos);
        /** O que está valendo, como "foco=3 quali=4k". */
        String atuais();
    }

    /** null = recusa os ajustes. */
    volatile Ajuste ajuste;

    /** Quem toca a voz da estação (FilaVoz.java); roda na linha de recepção, então só guarda e volta. */
    interface Audio { void aoReceber(byte[] b, int n); }

    /** null = ignora a voz. */
    volatile Audio voz;

    /** null = ignora o retorno do vídeo. */
    volatile Retorno retorno;

    static final String VERSAO = "SPC1";

    private final DatagramSocket sock;
    private final InetAddress estacao;
    private final int portaEstacao;
    private final boolean respostaFixa;
    private final Executor ex;
    private volatile boolean ativo = true;

    private final Object trava = new Object();
    private boolean desejado, atual, ocupado;
    private long seqPedido = -1, seqFalhou = -1;
    private String ultimoErro;
    private InetAddress respAddr;
    private int respPorta;
    private long nEstado;
    private volatile Map<String, String> ultimo = new LinkedHashMap<>();
    /** System.nanoTime() da última mensagem da estação; 0 = nenhuma. */
    private volatile long ouviu;

    /**
     * @param portaLocal  onde o celular escuta os comandos (5604 no teste pelo Wi-Fi; 5600 é o vídeo, 5601 os horários e 5602 o repasse ao ffplay no PC)
     * @param estacao     para onde vai o estado (o PC ou o computador da maleta)
     */
    Comandos(int portaLocal, InetAddress estacao, int portaEstacao, Executor ex) throws SocketException {
        this(portaLocal, estacao, portaEstacao, false, ex);
    }

    /**
     * @param respostaFixa as respostas também vão para estacao:portaEstacao, e não para quem mandou o comando.
     *                     É o caso do rádio WFB-ng: o comando chega do decifrador local (127.0.0.1, porta
     *                     qualquer) e a resposta tem que ir para a entrada do transmissor (127.0.0.1:5605).
     */
    Comandos(int portaLocal, InetAddress estacao, int portaEstacao, boolean respostaFixa, Executor ex) throws SocketException {
        this.respostaFixa = respostaFixa;
        this.sock = new DatagramSocket(portaLocal);
        this.sock.setTrafficClass(0x10);
        this.estacao = estacao;
        this.portaEstacao = portaEstacao;
        this.ex = ex;
        iniciarLinha(this::receber, "comandos-rx");
        iniciarLinha(this::executar, "comandos-exec");
        iniciarLinha(this::informar, "comandos-estado");
    }

    private static void iniciarLinha(Runnable r, String nome) {
        Thread t = new Thread(r, nome);
        t.setDaemon(true);
        t.start();
    }

    /** Lê "chave=valor" de uma mensagem; devolve null se não for do protocolo. */
    static Map<String, String> campos(String s, String tipo) {
        String[] x = s.trim().split(" ");
        if (x.length < 3 || !x[0].equals(VERSAO) || !x[1].equals(tipo)) return null;
        Map<String, String> m = new LinkedHashMap<>();
        m.put("_n", x[2]);
        for (int i = 3; i < x.length; i++) {
            int k = x[i].indexOf('=');
            if (k > 0) m.put(x[i].substring(0, k), x[i].substring(k + 1));
            else m.put("_" + x[i], "");
        }
        return m;
    }

    private void receber() {
        byte[] b = new byte[2048];
        DatagramPacket p = new DatagramPacket(b, b.length);
        while (ativo) {
            try {
                sock.receive(p);
            } catch (IOException e) {
                return; // soquete fechado
            }
            if (p.getLength() > 4 && b[0] == 'S' && b[1] == 'P' && b[2] == 'V') { // voz: não mexe no endereço de resposta
                ouviu = System.nanoTime();
                Audio a = voz;
                if (a != null) a.aoReceber(b, p.getLength());
                continue;
            }
            String txt = new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII);
            Map<String, String> v = campos(txt, "V");
            if (v != null) {
                // Não mexe no endereço de resposta: o receptor do vídeo pode ser outro programa.
                ouviu = System.nanoTime();
                Retorno r = retorno;
                if (r != null) r.aoReceber(v);
                continue;
            }
            Map<String, String> j = campos(txt, "J");
            if (j != null) { ouviu = System.nanoTime(); pedirAjuste(j, p.getAddress(), p.getPort()); continue; }
            Map<String, String> m = campos(txt, "C");
            if (m == null || !m.containsKey("gravar")) continue;
            long seq;
            try { seq = Long.parseLong(m.get("_n")); } catch (NumberFormatException e) { continue; }
            ouviu = System.nanoTime();
            boolean quer = "1".equals(m.get("gravar"));
            boolean responderJa;
            synchronized (trava) {
                respAddr = p.getAddress();
                respPorta = p.getPort();
                if (seq == seqFalhou) {
                    // Reenvio de um pedido que já falhou: repete a resposta de erro, sem tentar de novo.
                    responderJa = true;
                } else {
                    seqPedido = seq;
                    desejado = quer;
                    // Já está como pedido e nada em andamento: responde na hora (é o caso dos reenvios).
                    responderJa = !ocupado && atual == quer;
                    if (!responderJa) trava.notifyAll();
                }
            }
            if (responderJa) responder();
        }
    }

    private final ExecutorService ajustador = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "comandos-ajuste");
        t.setDaemon(true);
        return t;
    });
    private volatile long ultimoAjuste = -1;
    private volatile String respostaAjuste;

    /** Cada número é aplicado uma vez só; o reenvio recebe a mesma resposta. Só a linha de recepção chama. */
    private void pedirAjuste(Map<String, String> pedidos, InetAddress de, int porta) {
        final long seq;
        try { seq = Long.parseLong(pedidos.remove("_n")); } catch (NumberFormatException e) { return; }
        final InetAddress a = respostaFixa ? estacao : de;
        final int pt = respostaFixa ? portaEstacao : porta;
        if (seq == ultimoAjuste) {
            String r = respostaAjuste;
            if (r != null) mandar(r, a, pt);
            return;
        }
        if (seq < ultimoAjuste && ultimoAjuste - seq < 1000) return; // atrasado: já veio um mais novo
        ultimoAjuste = seq;
        respostaAjuste = null;
        final Ajuste quem = ajuste;
        try {
            ajustador.execute(() -> {
                String erro;
                try { erro = quem == null ? "sem_suporte" : quem.ajustar(pedidos); } catch (RuntimeException e) { erro = e.getClass().getSimpleName(); }
                String r = VERSAO + " R " + seq + " " + (erro == null ? "ok" : "erro:" + erro.replace(' ', '_')) + (quem == null ? "" : " " + quem.atuais());
                if (seq == ultimoAjuste) respostaAjuste = r;
                mandar(r, a, pt);
            });
        } catch (RejectedExecutionException ignored) { } // parando
    }

    private void executar() {
        while (ativo) {
            boolean quer;
            synchronized (trava) {
                while (ativo && desejado == atual) {
                    try { trava.wait(); } catch (InterruptedException e) { return; }
                }
                if (!ativo) return;
                quer = desejado;
                ocupado = true;
            }
            String erro;
            try {
                erro = ex.gravar(quer);
            } catch (RuntimeException e) {
                erro = e.getClass().getSimpleName();
            }
            boolean fim;
            synchronized (trava) {
                ocupado = false;
                if (erro == null) { atual = quer; ultimoErro = null; }
                else if (desejado == quer) {
                    // Com erro, para de tentar até chegar um pedido novo (senão repetiria a cada reenvio).
                    ultimoErro = erro;
                    desejado = atual;
                    seqFalhou = seqPedido;
                }
                // Se o pedido mudou durante a execução, segue para o novo sem responder: a resposta
                // só sai no estado pedido (ou com erro), para a estação não confirmar o estado errado.
                fim = desejado == atual;
            }
            if (fim) responder();
        }
    }

    private void responder() {
        String s;
        InetAddress a;
        int porta;
        synchronized (trava) {
            if (respAddr == null) return;
            s = VERSAO + " A " + seqPedido + " gravar=" + (atual ? 1 : 0) + " "
                    + (ultimoErro == null ? "ok" : "erro:" + ultimoErro.replace(' ', '_'));
            a = respostaFixa ? estacao : respAddr;
            porta = respostaFixa ? portaEstacao : respPorta;
        }
        mandar(s, a, porta);
    }

    private void informar() {
        while (ativo) {
            StringBuilder s = new StringBuilder();
            Map<String, String> m = new LinkedHashMap<>();
            synchronized (trava) {
                s.append(VERSAO).append(" E ").append(nEstado++);
                m.put("gravar", atual ? "1" : "0");
                if (ultimoErro != null) m.put("erro", ultimoErro);
            }
            try {
                Map<String, String> e = ex.estado();
                if (e != null) m.putAll(e);
            } catch (RuntimeException ignored) { }
            for (Map.Entry<String, String> v : m.entrySet())
                s.append(' ').append(v.getKey()).append('=').append(String.valueOf(v.getValue()).replace(' ', '_'));
            ultimo = m;
            mandar(s.toString(), estacao, portaEstacao);
            try { Thread.sleep(500); } catch (InterruptedException e) { return; }
        }
    }

    private void mandar(String s, InetAddress a, int porta) {
        byte[] b = s.getBytes(StandardCharsets.US_ASCII);
        try {
            sock.send(new DatagramPacket(b, b.length, a, porta));
        } catch (IOException ignored) { }
    }

    /** Pedido do próprio celular: o app caiu gravando e voltou. */
    void pedir(boolean gravar) { synchronized (trava) { desejado = gravar; trava.notifyAll(); } }

    /** O último estado mandado à estação, para a tela do app. Só para ler. */
    Map<String, String> ultimo() { return ultimo; }

    /** Há quantos ms chegou uma mensagem da estação; -1 = nenhuma ainda. */
    long haQuantoOuviu() { long t = ouviu; return t == 0 ? -1 : (System.nanoTime() - t) / 1_000_000; }

    boolean gravando() { synchronized (trava) { return atual; } }

    void parar() {
        ativo = false;
        ajustador.shutdown();
        synchronized (trava) { trava.notifyAll(); }
        sock.close();
    }
}
