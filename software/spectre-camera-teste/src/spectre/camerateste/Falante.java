package spectre.camerateste;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.MediaCodec;
import android.media.MediaFormat;
import android.os.Build;
import android.os.Process;
import android.os.SystemClock;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

/**
 * Toca no alto-falante do celular a voz de quem está na estação, em tempo real: FilaVoz (ordem e perdas), Opus do
 * próprio Android e Voz (tira os graves e segura os picos). Nada daqui atrapalha o vídeo: roda em linha própria, e um
 * erro só cala a voz e aparece no estado.
 */
final class Falante implements Comandos.Audio {
    interface Log { void L(String s); }

    private static final int TAXA = 48000, QUADRO = TAXA / 50;

    private final Log log;
    private final AudioManager am;
    private final FilaVoz fila = new FilaVoz(3);
    private final Thread linha;
    private volatile boolean ativo = true, tocando;
    private volatile String falha;
    private int tocados, perdidos;

    Falante(Context c, Log log) {
        this.log = log;
        am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        linha = new Thread(this::rodar, "falante");
        linha.setDaemon(true);
        linha.start();
    }

    @Override public void aoReceber(byte[] b, int n) {
        if (fila.chegou(b, n, SystemClock.elapsedRealtime())) synchronized (fila) { fila.notifyAll(); }
    }

    boolean tocando() { return tocando; }
    String falha() { return falha; }
    /** Volume do celular, em %. Em zero, a estação fala e ninguém ouve. */
    int volume() { return 100 * am.getStreamVolume(AudioManager.STREAM_MUSIC) / Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)); }

    void parar() {
        ativo = false;
        linha.interrupt();
        try { linha.join(1000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    private void rodar() {
        Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
        while (ativo) {
            MediaCodec dec = null;
            AudioTrack alto = null;
            try {
                // Abre antes de alguém falar: abrir na hora atrasaria a fala toda, e um defeito só apareceria no meio do voo.
                dec = decodificador();
                alto = altoFalante();
                falha = null;
                while (ativo) { esperar(); falar(dec, alto); }
            } catch (InterruptedException e) {
                break;
            } catch (Exception e) {
                falha = e.getClass().getSimpleName();
                log.L("Voz parou: " + e);
                SystemClock.sleep(2000);
            } finally {
                tocando = false;
                if (dec != null) dec.release();
                if (alto != null) alto.release();
            }
        }
    }

    private byte[] guardado;

    private void esperar() throws InterruptedException {
        while ((guardado = fila.proximo(0, SystemClock.elapsedRealtime())) == null) synchronized (fila) { fila.wait(20); }
    }

    /** Uma fala inteira, até a estação parar de mandar. */
    private void falar(MediaCodec dec, AudioTrack alto) throws Exception {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        Voz voz = new Voz(TAXA);
        voz.ganhoDb(6);
        short[] pcm = new short[QUADRO * 6];
        byte toc = 0;
        long escritas = 0, pts = 0;
        tocados = perdidos = 0;
        alto.play();
        tocando = true;
        byte[] p = guardado;
        while (ativo && p != null) {
            if (p == FilaVoz.ESPERE) {
                Thread.sleep(3);
            } else {
                if (p == FilaVoz.PERDIDO) {
                    perdidos++;
                    p = new byte[]{toc}; // pacote Opus sem conteúdo: o decodificador disfarça a falha (RFC 6716, 3.2.1 e 4.4)
                } else {
                    tocados++;
                    toc = (byte) (p[0] & 0xfc);
                }
                int i = dec.dequeueInputBuffer(20_000);
                if (i >= 0) {
                    ByteBuffer b = dec.getInputBuffer(i);
                    b.clear();
                    b.put(p);
                    dec.queueInputBuffer(i, 0, p.length, pts, 0);
                    pts += 20_000;
                }
                for (int o = dec.dequeueOutputBuffer(info, 10_000); o >= 0 || o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED; o = dec.dequeueOutputBuffer(info, 0)) {
                    if (o < 0) continue;
                    ByteBuffer b = dec.getOutputBuffer(o);
                    b.position(info.offset).limit(info.offset + info.size);
                    int n = Math.min(pcm.length, info.size / 2);
                    b.order(ByteOrder.nativeOrder()).asShortBuffer().get(pcm, 0, n);
                    dec.releaseOutputBuffer(o, false);
                    voz.processar(pcm, 0, n);
                    int r = alto.write(pcm, 0, n, AudioTrack.WRITE_BLOCKING);
                    if (r < 0) throw new IllegalStateException("alto-falante recusou o som: " + r);
                    escritas += r;
                }
            }
            long folga = 1000 * (escritas - (alto.getPlaybackHeadPosition() & 0xffffffffL)) / TAXA;
            p = fila.proximo(folga, SystemClock.elapsedRealtime());
        }
        alto.stop(); // toca o que falta e zera a contagem
        tocando = false;
        log.L("Voz: " + tocados + " quadros de 20 ms tocados, " + perdidos + " disfarçados.");
    }

    private static MediaCodec decodificador() throws Exception {
        MediaFormat f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_OPUS, TAXA, 1);
        ByteBuffer cab = ByteBuffer.allocate(19).order(ByteOrder.LITTLE_ENDIAN); // OpusHead: mono, 312 amostras de preparo
        cab.put("OpusHead".getBytes(StandardCharsets.US_ASCII)).put((byte) 1).put((byte) 1).putShort((short) 312).putInt(TAXA).putShort((short) 0).put((byte) 0);
        cab.flip();
        f.setByteBuffer("csd-0", cab);
        f.setByteBuffer("csd-1", nanos(312 * 1_000_000_000L / TAXA));
        f.setByteBuffer("csd-2", nanos(80_000_000L));
        if (Build.VERSION.SDK_INT >= 30) f.setInteger(MediaFormat.KEY_LOW_LATENCY, 1);
        MediaCodec c = MediaCodec.createDecoderByType(MediaFormat.MIMETYPE_AUDIO_OPUS);
        try { c.configure(f, null, null, 0); c.start(); } catch (RuntimeException e) { c.release(); throw e; }
        return c;
    }

    private static ByteBuffer nanos(long v) {
        ByteBuffer b = ByteBuffer.allocateDirect(8).order(ByteOrder.nativeOrder());
        b.putLong(v).flip();
        return b;
    }

    private AudioTrack altoFalante() {
        AudioFormat f = new AudioFormat.Builder().setSampleRate(TAXA).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
        int min = AudioTrack.getMinBufferSize(TAXA, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        AudioTrack t = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(f).setBufferSizeInBytes(Math.max(min, 2 * 3 * QUADRO)).setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY).build();
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) t.setPreferredDevice(d);
        if (Build.VERSION.SDK_INT >= 31) t.setStartThresholdInFrames(QUADRO); // senão só começa com a memória cheia
        return t;
    }
}
