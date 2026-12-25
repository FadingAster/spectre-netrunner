package spectre.camerateste;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Divide a gravação em arquivos curtos, para uma queda de energia ou uma trava só levar o último.
 *
 * Um MP4 só abre depois de fechado. Aqui o compressor não para: a cada `duracaoUs`, no próximo quadro inteiro (chave), os
 * quadros passam a ir para um arquivo novo, e o anterior é fechado noutra linha de execução. Nenhum quadro some na troca.
 *
 * Sem dependência do Android, para ser testado no PC (teste/PedacosTeste.java).
 */
class Pedacos {
    interface Arquivo {
        void escrever(ByteBuffer dados, long ptsUs, boolean chave) throws IOException;
        /** Só volta quando o arquivo está pronto e guardado de verdade na memória. */
        void fechar() throws IOException;
    }
    /** @param n número do pedaço, a partir de 1 */
    interface Fabrica { Arquivo abrir(int n) throws IOException; }
    /** Chamado depois de cada fechamento, na linha que fecha os arquivos; erro == null se o pedaço está salvo. */
    interface Aviso { void fechado(int n, long primeiroUs, long ultimoUs, int quadros, IOException erro); }

    private final long duracaoUs;
    private final Fabrica fabrica;
    private final Aviso aviso;
    private final ExecutorService fechador = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "fecha-pedaco");
        t.setDaemon(true);
        return t;
    });

    private Arquivo atual;
    private int n, quadros;
    private long primeiro, ultimo;
    private boolean parado;
    private volatile String falha;
    private volatile long escritos;

    Pedacos(long duracaoUs, Fabrica fabrica, Aviso aviso) {
        this.duracaoUs = duracaoUs;
        this.fabrica = fabrica;
        this.aviso = aviso;
    }

    /** Um quadro comprimido, na ordem em que sai do compressor. */
    synchronized void quadro(ByteBuffer dados, long ptsUs, boolean chave) {
        if (parado || falha != null) return;
        if (atual == null && !chave) return; // um arquivo que começa no meio não abre
        try {
            if (chave && (atual == null || ptsUs - primeiro >= duracaoUs)) {
                fecharAtual();
                atual = fabrica.abrir(++n);
                primeiro = ptsUs;
                quadros = 0;
            }
            atual.escrever(dados, ptsUs, chave);
            ultimo = ptsUs;
            quadros++;
            escritos++;
        } catch (IOException | RuntimeException e) {
            falha = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            fecharAtual();
        }
    }

    private void fecharAtual() {
        if (atual == null) return;
        final Arquivo a = atual;
        final int num = n, q = quadros;
        final long de = primeiro, ate = ultimo;
        atual = null;
        fechador.execute(() -> {
            IOException erro = null;
            try { a.fechar(); } catch (IOException e) { erro = e; } catch (RuntimeException e) { erro = new IOException(String.valueOf(e.getMessage()), e); }
            if (erro != null && falha == null) falha = String.valueOf(erro.getMessage());
            aviso.fechado(num, de, ate, q, erro);
        });
    }

    /** Fecha o último pedaço e espera todos ficarem prontos. */
    void parar() {
        synchronized (this) {
            if (parado) return;
            parado = true;
            fecharAtual();
        }
        fechador.shutdown();
        try {
            if (!fechador.awaitTermination(15, TimeUnit.SECONDS) && falha == null) falha = "o último pedaço não fechou em 15 s";
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    /** Motivo de a gravação ter parado sozinha, ou null. */
    String falha() { return falha; }
    /** Quadros já entregues aos arquivos (se parar de subir, a gravação travou). */
    long escritos() { return escritos; }
}
