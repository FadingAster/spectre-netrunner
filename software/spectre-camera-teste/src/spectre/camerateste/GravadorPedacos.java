package spectre.camerateste;

import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Size;
import android.view.Surface;

import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** Quem recebe a imagem da câmera e grava. */
interface Gravacao {
    Surface surface();
    void iniciar();
    void parar();
}

/**
 * Grava em MP4 de ~`segundos` cada, sem parar o compressor (ver Pedacos.java). Arquivos: <nome>-hevc-p001.mp4, p002...
 * O que está sendo gravado tem a terminação ".parcial"; ao fechar, vai para a memória (fsync) e ganha o nome final.
 * <nome>-pedacos.csv lista os prontos. No PC, software/spectre-pos/lib/juntar.mjs emenda sem recomprimir.
 */
class GravadorPedacos implements Gravacao {
    interface Log { void L(String s); }

    private final Log log;
    private final File pasta;
    private final String nome, tipo;
    private final MediaCodec codec;
    private final Surface entrada;
    private final HandlerThread linha = new HandlerThread("compressor-filme");
    private final CountDownLatch fim = new CountDownLatch(1);
    private final Pedacos pedacos;
    private final Seguro lista;
    private volatile MediaFormat formato;
    private volatile String erroCodec;
    private volatile int prontos;
    private boolean rodando;

    GravadorPedacos(File pasta, String nome, Size tam, int fps, int bitrate, int segundos, Log log) throws Exception {
        this.pasta = pasta;
        this.nome = nome;
        this.log = log;
        linha.start();
        MediaCodec c = null;
        String t = null;
        Exception ultimo = null;
        for (String mime : new String[]{MediaFormat.MIMETYPE_VIDEO_HEVC, MediaFormat.MIMETYPE_VIDEO_AVC}) {
            try {
                c = MediaCodec.createEncoderByType(mime);
                c.setCallback(new Saida(), new Handler(linha.getLooper()));
                MediaFormat f = MediaFormat.createVideoFormat(mime, tam.getWidth(), tam.getHeight());
                f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
                f.setInteger(MediaFormat.KEY_BIT_RATE, bitrate);
                f.setInteger(MediaFormat.KEY_BITRATE_MODE, MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_VBR);
                f.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
                f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
                f.setInteger(MediaFormat.KEY_MAX_B_FRAMES, 0); // cada pedaço tem de se bastar
                f.setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709);
                f.setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO);
                f.setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED);
                c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
                t = mime.equals(MediaFormat.MIMETYPE_VIDEO_HEVC) ? "hevc" : "h264";
                break;
            } catch (Exception e) {
                ultimo = e;
                if (c != null) c.release();
                c = null;
            }
        }
        if (c == null) { linha.quitSafely(); throw new Exception("gravador " + nome + " não preparou: " + ultimo); }
        codec = c;
        tipo = t;
        entrada = c.createInputSurface();
        lista = new Seguro(new File(pasta, nome + "-pedacos.csv"), "arquivo,primeiro_us,ultimo_us,quadros", 1000);
        pedacos = new Pedacos(segundos * 1_000_000L, Mp4::new, (n, de, ate, q, erro) -> {
            if (erro != null) { log.L("   pedaço " + n + " perdido: " + erro.getMessage()); return; }
            prontos++;
            lista.linha(arquivo(n).getName() + "," + de + "," + ate + "," + q);
            log.L(String.format(Locale.US, "   salvo %s: %d quadros, %.1f s, %.1f MB", arquivo(n).getName(), q, (ate - de) / 1e6, arquivo(n).length() / 1e6));
        });
    }

    private File arquivo(int n) { return new File(pasta, String.format(Locale.US, "%s-%s-p%03d.mp4", nome, tipo, n)); }

    @Override public Surface surface() { return entrada; }

    @Override public void iniciar() { codec.start(); rodando = true; }

    @Override public void parar() {
        if (rodando) {
            rodando = false;
            try {
                codec.signalEndOfInputStream();
                if (!fim.await(3, TimeUnit.SECONDS)) log.L("   " + nome + ": o compressor não avisou o fim");
            } catch (Exception e) { log.L("   " + nome + ": fim do compressor: " + e); }
            try { codec.stop(); } catch (RuntimeException ignored) { }
        }
        codec.release();
        entrada.release();
        linha.quitSafely();
        pedacos.parar();
        lista.fechar();
        log.L(String.format(Locale.US, "   %s: %d quadros em %d pedaço(s)%s", nome, pedacos.escritos(), prontos, falha() == null ? "" : "; PAROU SOZINHA: " + falha()));
    }

    /** Motivo de a gravação ter parado sozinha, ou null. */
    String falha() { return erroCodec != null ? erroCodec : pedacos.falha(); }
    long quadros() { return pedacos.escritos(); }
    int prontos() { return prontos; }

    private class Saida extends MediaCodec.Callback {
        @Override public void onInputBufferAvailable(MediaCodec c, int i) { }
        @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat f) { formato = f; }
        @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { erroCodec = "compressor_" + e.getErrorCode(); fim.countDown(); }
        @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo info) {
            try {
                if (info.size > 0 && (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) {
                    ByteBuffer b = c.getOutputBuffer(i);
                    if (b != null) {
                        b.position(info.offset).limit(info.offset + info.size);
                        pedacos.quadro(b, info.presentationTimeUs, (info.flags & MediaCodec.BUFFER_FLAG_KEY_FRAME) != 0);
                    }
                }
                c.releaseOutputBuffer(i, false);
            } catch (IllegalStateException ignored) { } // compressor já parado
            if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) fim.countDown();
        }
    }

    /** Um pedaço em MP4. */
    private class Mp4 implements Pedacos.Arquivo {
        private final File parcial, pronto;
        private final RandomAccessFile raf;
        private final MediaMuxer mux;
        private final int faixa;
        private final MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();

        Mp4(int n) throws IOException {
            if (formato == null) throw new IOException("compressor sem formato");
            pronto = arquivo(n);
            parcial = new File(pasta, pronto.getName() + ".parcial");
            raf = new RandomAccessFile(parcial, "rw");
            MediaMuxer m = null;
            try {
                m = new MediaMuxer(raf.getFD(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
                faixa = m.addTrack(formato);
                m.start();
            } catch (IOException | RuntimeException e) {
                if (m != null) m.release();
                raf.close();
                throw e;
            }
            mux = m;
        }

        @Override public void escrever(ByteBuffer d, long pts, boolean chave) {
            info.set(d.position(), d.remaining(), pts, chave ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0);
            mux.writeSampleData(faixa, d, info);
        }

        @Override public void fechar() throws IOException {
            try {
                try { mux.stop(); } finally { mux.release(); }
                raf.getFD().sync();
            } finally { raf.close(); }
            if (!parcial.renameTo(pronto)) throw new IOException("não renomeou " + parcial.getName());
        }
    }
}
