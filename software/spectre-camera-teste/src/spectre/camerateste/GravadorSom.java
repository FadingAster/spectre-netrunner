package spectre.camerateste;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.AudioTimestamp;
import android.media.MediaRecorder;
import android.os.Process;
import android.os.SystemClock;

import java.io.File;
import java.io.IOException;

/**
 * Som do microfone durante a filmagem, em arquivo separado: <nome>-som.wav e <nome>-som.csv (a que horas, no relógio da
 * câmera e do giroscópio, foi captada a amostra N). O PC junta ao vídeo se for pedido (software/spectre-pos, --som).
 * Fica separado para que nenhuma falha do som derrube a filmagem: aqui nada lança erro, só anota em estado().
 */
final class GravadorSom {
    interface Log { void L(String s); }

    private static final int TAXA = 48000;

    private final String nome;
    private final Log log;
    private AudioRecord mic;
    private Wav wav;
    private Seguro tempos;
    private Thread linha, disco;
    private volatile boolean ativo;
    private volatile String falha;
    private volatile long amostras, tOuviu;

    @SuppressLint("MissingPermission")
    GravadorSom(Context c, File pasta, String nome, Log log) {
        this.nome = nome;
        this.log = log;
        if (c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { falhou("sem_permissao"); return; }
        try {
            AudioFormat f = new AudioFormat.Builder().setSampleRate(TAXA).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_IN_MONO).build();
            // 2 s de memória: aguenta o celular ocupado gravando o vídeo sem perder som.
            mic = new AudioRecord.Builder().setAudioSource(MediaRecorder.AudioSource.CAMCORDER).setAudioFormat(f).setBufferSizeInBytes(2 * 2 * TAXA).build();
            mic.startRecording();
            if (mic.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IOException("microfone ocupado");
            wav = new Wav(new File(pasta, nome + "-som.wav"), TAXA);
            tempos = new Seguro(new File(pasta, nome + "-som.csv"), "amostra,t_ns", 2000);
        } catch (IOException | RuntimeException e) {
            falhou(String.valueOf(e.getMessage()));
            parar();
            return;
        }
        ativo = true;
        tOuviu = SystemClock.elapsedRealtime();
        linha = new Thread(this::gravar, "microfone");
        linha.start();
        disco = new Thread(this::guardar, "microfone-disco");
        disco.start();
    }

    private void falhou(String motivo) {
        falha = motivo.replaceAll("[^A-Za-z0-9_.:-]+", "_");
        log.L("   sem som em " + nome + " (o vídeo continua): " + motivo);
    }

    private void gravar() {
        Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO);
        byte[] b = new byte[2 * TAXA / 20];
        AudioTimestamp ts = new AudioTimestamp();
        long anotado = -TAXA;
        try {
            while (ativo) {
                int n = mic.read(b, 0, b.length);
                if (n < 0) { falhou("microfone_" + n); return; }
                wav.escrever(b, n);
                amostras += n / 2;
                for (int i = 0; i < n; i++) if (b[i] != 0) { tOuviu = SystemClock.elapsedRealtime(); break; }
                if (amostras - anotado >= TAXA && mic.getTimestamp(ts, AudioTimestamp.TIMEBASE_BOOTTIME) == AudioRecord.SUCCESS) {
                    tempos.linha(ts.framePosition + "," + ts.nanoTime);
                    anotado = amostras;
                }
            }
        } catch (IOException e) { falhou(String.valueOf(e.getMessage())); }
    }

    private void guardar() {
        while (ativo) {
            try { Thread.sleep(2000); wav.garantir(); } catch (InterruptedException | IOException e) { return; }
        }
    }

    /** "1" se está gravando de verdade; senão, o motivo. */
    String estado() { return falha != null ? falha : SystemClock.elapsedRealtime() - tOuviu > 3000 ? "mudo" : "1"; }

    void parar() {
        ativo = false;
        try {
            if (linha != null) linha.join(1000);
            if (disco != null) { disco.interrupt(); disco.join(1000); }
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        if (mic != null) { try { mic.stop(); } catch (IllegalStateException ignored) { } mic.release(); mic = null; }
        if (tempos != null) { tempos.fechar(); tempos = null; }
        if (wav == null) return;
        try { wav.fechar(); } catch (IOException e) { falhou(String.valueOf(e.getMessage())); }
        wav = null;
        log.L(String.format(java.util.Locale.US, "   som: %.1f s em %s-som.wav%s", amostras / (double) TAXA, nome, falha == null ? "" : "; PAROU: " + falha));
    }
}
