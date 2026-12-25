package spectre.camerateste;

import java.io.BufferedWriter;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/**
 * Arquivo de texto que sobrevive a uma queda de energia: a cada `cadaMs` o que foi escrito vai de verdade para a memória
 * do celular (fsync), numa linha de execução separada, para não atrasar quem escreve. Perde no máximo esse intervalo.
 */
class Seguro {
    private static final ScheduledExecutorService DISCO = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "anotacoes");
        t.setDaemon(true);
        return t;
    });

    private final FileOutputStream f;
    private final BufferedWriter w;
    private final ScheduledFuture<?> tarefa;
    private boolean aberto = true, novo;

    Seguro(File arquivo, String cabecalho, long cadaMs) throws IOException {
        f = new FileOutputStream(arquivo);
        w = new BufferedWriter(new OutputStreamWriter(f, StandardCharsets.UTF_8), 1 << 16);
        linha(cabecalho);
        tarefa = DISCO.scheduleWithFixedDelay(this::garantir, cadaMs, cadaMs, TimeUnit.MILLISECONDS);
    }

    synchronized void linha(String s) {
        if (!aberto) return;
        try { w.write(s); w.write('\n'); novo = true; } catch (IOException ignored) { } // disco cheio: quem avisa é a gravação
    }

    void garantir() {
        try {
            synchronized (this) { if (!aberto || !novo) return; w.flush(); novo = false; }
            f.getFD().sync(); // fora da trava: pode demorar
        } catch (IOException ignored) { }
    }

    void fechar() {
        tarefa.cancel(false);
        garantir();
        synchronized (this) {
            if (!aberto) return;
            aberto = false;
            try { w.close(); } catch (IOException ignored) { }
        }
    }
}
