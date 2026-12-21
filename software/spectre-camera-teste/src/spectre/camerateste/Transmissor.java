package spectre.camerateste;

import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraConstrainedHighSpeedCaptureSession;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.CaptureResult;
import android.hardware.camera2.TotalCaptureResult;
import android.hardware.camera2.params.OutputConfiguration;
import android.hardware.camera2.params.SessionConfiguration;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.util.Range;
import android.view.Surface;

import java.io.BufferedWriter;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.Map;

/**
 * Núcleo do vídeo de pilotar: câmera -> codificador do chip (sem cópia) -> RTP/UDP.
 *
 * Mede, quadro a quadro, o atraso "câmera -> codificador" (do instante em que o sensor começou o quadro
 * até o codificador entregar o quadro comprimido). No drone, o envio por UDP é trocado pelo EU2;
 * o resto fica igual.
 *
 * Técnicas de baixo atraso: superfície do codificador ligada direto na câmera, sem quadros B,
 * KEY_LATENCY/KEY_PRIORITY/KEY_OPERATING_RATE, dica de baixo atraso da Qualcomm, cabeçalho
 * repetido a cada quadro-chave, pacotes RTP de até 1200 bytes (RFC 6184/7798) e IPTOS_LOWDELAY.
 */
class Transmissor {

    interface Log { void L(String s); }

    private final CameraManager cm;
    private final Executor camExec;
    private final Handler camHandler;
    private final Log log;

    private HandlerThread encThread;
    private MediaCodec codec;
    private Surface entrada;
    private CameraDevice dev;
    private CameraCaptureSession sessao;
    private DatagramSocket sock;
    private Rtp rtp;
    private boolean hevc;
    private boolean relogioRealtime;
    private BufferedWriter csv;
    private Telemetria tele;
    private long periodoNs;

    /** Quadros que o sistema de câmera já terminou, pelo início da exposição: {pronto, exposição, leitura}. */
    private final ConcurrentSkipListMap<Long, long[]> prontos = new ConcurrentSkipListMap<>();
    private long sensorAnterior;
    private int puladosCamera, perdidosCompressor;

    // estatísticas
    private final Object trava = new Object();
    private int quadros, quadrosTotal;
    private long bytes;
    private final Est estSensor = new Est(), estProc = new Est(), estComp = new Est(), estTotal = new Est();

    /** Média e 95% de uma etapa no último segundo. */
    static class Est {
        final List<Double> v = new ArrayList<>();
        void por(double ms) { if (ms > -500 && ms < 2000) v.add(ms); }
        String texto() {
            if (v.isEmpty()) return "?";
            List<Double> a = new ArrayList<>(v);
            Collections.sort(a);
            double soma = 0;
            for (double x : a) soma += x;
            v.clear();
            return String.format(Locale.US, "%.1f (95%%: %.1f)", soma / a.size(), a.get((int) (a.size() * 0.95)));
        }
    }

    private long agora() { return relogioRealtime ? SystemClock.elapsedRealtimeNanos() : System.nanoTime(); }

    /** Guarda quando a câmera terminou cada quadro, com a exposição e a leitura do sensor. */
    private final CameraCaptureSession.CaptureCallback aoTerminar = new CameraCaptureSession.CaptureCallback() {
        @Override public void onCaptureCompleted(CameraCaptureSession s, CaptureRequest r, TotalCaptureResult res) {
            long t = agora();
            Long ts = res.get(CaptureResult.SENSOR_TIMESTAMP);
            if (ts == null) return;
            Long exp = res.get(CaptureResult.SENSOR_EXPOSURE_TIME);
            Long skew = res.get(CaptureResult.SENSOR_ROLLING_SHUTTER_SKEW);
            prontos.put(ts, new long[]{t, exp == null ? 0 : exp, skew == null ? 0 : skew});
        }
    };
    private Handler relogioStats;
    private long tStats;

    Transmissor(CameraManager cm, Handler camHandler, Executor camExec, Log log) {
        this.cm = cm;
        this.camHandler = camHandler;
        this.camExec = camExec;
        this.log = log;
    }

    /**
     * @param abrirId    câmera a abrir (pode ser a lógica)
     * @param fisica     saída física quando aberta pela lógica (ou null)
     * @param zoom       razão de zoom pedida (ex.: 0,6 para cair na grande-angular pela lógica) ou null
     * @param realtime   relógio dos quadros é REALTIME (senão, monotônico)
     * @param exposicaoUs exposição fixa em microssegundos (0 = automática)
     */
    void iniciar(String abrirId, String fisica, Float zoom, int w, int h, int fps, boolean altaVelocidade,
                 boolean usarHevc, int bitrate, String host, int porta, boolean realtime, File pasta,
                 int exposicaoUs, int iso) throws Exception {
        this.hevc = usarHevc;
        this.relogioRealtime = realtime;
        sock = new DatagramSocket();
        sock.setTrafficClass(0x10); // IPTOS_LOWDELAY
        sock.setSendBufferSize(1 << 20);
        rtp = new Rtp(sock, InetAddress.getByName(host), porta, usarHevc);
        tele = new Telemetria(sock, InetAddress.getByName(host), porta + 1, this::agora);
        periodoNs = 1_000_000_000L / fps;
        csv = new BufferedWriter(new FileWriter(new File(pasta, "wifi-atraso-por-quadro.csv")));
        csv.write("quadro,pts_us,exposicao_ms,leitura_ms,processamento_ms,compressor_ms,saida_ms,camera_ate_compressor_ms,bytes,pacotes\n");

        encThread = new HandlerThread("codificador", android.os.Process.THREAD_PRIORITY_URGENT_DISPLAY);
        encThread.start();
        codec = criarCodificador(w, h, fps, bitrate);
        entrada = codec.createInputSurface();
        codec.start();

        dev = abrir(abrirId);
        OutputConfiguration oc = new OutputConfiguration(entrada);
        if (fisica != null) oc.setPhysicalCameraId(fisica);
        // Dica ao sistema de que esta saída é de chamada de vídeo (pede o caminho de menor atraso), se ele aceitar.
        if (Build.VERSION.SDK_INT >= 33) {
            long[] usos = cm.getCameraCharacteristics(abrirId).get(CameraCharacteristics.SCALER_AVAILABLE_STREAM_USE_CASES);
            boolean tem = false;
            if (usos != null) for (long u : usos) if (u == CameraMetadata.SCALER_AVAILABLE_STREAM_USE_CASES_VIDEO_CALL) tem = true;
            if (tem && !altaVelocidade) { oc.setStreamUseCase(CameraMetadata.SCALER_AVAILABLE_STREAM_USE_CASES_VIDEO_CALL); log.L("   uso da saída: chamada de vídeo"); }
        }
        List<OutputConfiguration> outs = new ArrayList<>();
        outs.add(oc);
        sessao = criarSessao(dev, altaVelocidade ? SessionConfiguration.SESSION_HIGH_SPEED : SessionConfiguration.SESSION_REGULAR, outs);
        CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
        b.addTarget(entrada);
        b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
        if (zoom != null && Build.VERSION.SDK_INT >= 30) b.set(CaptureRequest.CONTROL_ZOOM_RATIO, zoom);
        // Menos processamento por quadro = menos quadros parados dentro do processador de imagem.
        // A estabilização eletrônica guarda quadros "do futuro" para decidir o corte: fora, no vídeo de pilotar.
        b.set(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE_OFF);
        b.set(CaptureRequest.NOISE_REDUCTION_MODE, CaptureRequest.NOISE_REDUCTION_MODE_FAST);
        b.set(CaptureRequest.EDGE_MODE, CaptureRequest.EDGE_MODE_FAST);
        if (exposicaoUs > 0) {
            // Exposição fixa e curta: o quadro "nasce" mais rápido e borra menos com a vibração.
            b.set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_OFF);
            b.set(CaptureRequest.SENSOR_EXPOSURE_TIME, exposicaoUs * 1000L);
            b.set(CaptureRequest.SENSOR_SENSITIVITY, iso);
            b.set(CaptureRequest.SENSOR_FRAME_DURATION, 1_000_000_000L / fps);
            log.L("   exposição fixa " + exposicaoUs + " µs, ISO " + iso);
        }
        if (altaVelocidade) {
            List<CaptureRequest> burst = ((CameraConstrainedHighSpeedCaptureSession) sessao).createHighSpeedRequestList(b.build());
            sessao.setRepeatingBurst(burst, aoTerminar, camHandler);
        } else {
            sessao.setRepeatingRequest(b.build(), aoTerminar, camHandler);
        }
        log.L(String.format(Locale.US, "Transmitindo %dx%d a %d fps (%s, %.1f Mbps) para %s:%d — câmera %s%s%s",
                w, h, fps, hevc ? "H.265" : "H.264", bitrate / 1e6, host, porta, abrirId,
                fisica != null ? " / física " + fisica : "", zoom != null ? " / zoom " + zoom : ""));

        tStats = SystemClock.elapsedRealtime();
        relogioStats = new Handler(encThread.getLooper());
        relogioStats.postDelayed(this::relatar, 1000);
    }

    private MediaCodec criarCodificador(int w, int h, int fps, int bitrate) throws IOException {
        String mime = hevc ? MediaFormat.MIMETYPE_VIDEO_HEVC : MediaFormat.MIMETYPE_VIDEO_AVC;
        Exception ultimo = null;
        for (int tentativa = 0; tentativa < 2; tentativa++) {
            MediaCodec c = MediaCodec.createEncoderByType(mime);
            MediaFormat f = MediaFormat.createVideoFormat(mime, w, h);
            f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            f.setInteger(MediaFormat.KEY_BIT_RATE, bitrate);
            f.setInteger(MediaFormat.KEY_BITRATE_MODE, MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR);
            f.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
            f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
            f.setInteger(MediaFormat.KEY_PRIORITY, 0);
            f.setInteger(MediaFormat.KEY_OPERATING_RATE, fps);
            if (Build.VERSION.SDK_INT >= 29) {
                f.setInteger(MediaFormat.KEY_MAX_B_FRAMES, 0);
                f.setInteger(MediaFormat.KEY_PREPEND_HEADER_TO_SYNC_FRAMES, 1);
            }
            if (tentativa == 0) {
                if (Build.VERSION.SDK_INT >= 30) f.setInteger(MediaFormat.KEY_LATENCY, 1);
                f.setInteger("vendor.qti-ext-enc-low-latency.enable", 1);
            }
            try {
                c.setCallback(new Saida(), new Handler(encThread.getLooper()));
                c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
                log.L("   codificador: " + c.getName() + (tentativa == 0 ? " (com dicas de baixo atraso)" : " (sem as dicas extras)"));
                return c;
            } catch (Exception e) {
                ultimo = e;
                c.release();
            }
        }
        throw new IOException("codificador não configurou: " + ultimo);
    }

    private class Saida extends MediaCodec.Callback {
        @Override public void onInputBufferAvailable(MediaCodec c, int i) { }

        @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo info) {
            long comprimido = agora();
            ByteBuffer bb = c.getOutputBuffer(i);
            byte[] dados = null;
            if (bb != null && info.size > 0) {
                dados = new byte[info.size];
                bb.position(info.offset);
                bb.get(dados, 0, info.size);
            }
            c.releaseOutputBuffer(i, false);
            if (dados == null) return;
            boolean config = (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0;
            int pacotes = 0;
            try {
                pacotes = rtp.enviarUnidade(dados, info.presentationTimeUs);
            } catch (IOException e) {
                log.L("envio: " + e);
            }
            long enviado = agora();
            if (config) return;

            // O horário do quadro no compressor é o início da exposição (em µs); acha o mesmo quadro na câmera.
            long sensor = info.presentationTimeUs * 1000L;
            long[] cam = null;
            Map.Entry<Long, long[]> e = prontos.ceilingEntry(sensor - 1_000_000L);
            if (e != null && Math.abs(e.getKey() - sensor) <= 1_000_000L) { cam = e.getValue(); sensor = e.getKey(); }
            // Os que ficaram para trás entraram na câmera e não saíram do compressor.
            Map<Long, long[]> velhos = prontos.headMap(sensor - periodoNs / 2);
            perdidosCompressor += velhos.size();
            velhos.clear();
            prontos.remove(sensor);
            if (sensorAnterior > 0) {
                long pulo = Math.round((sensor - sensorAnterior) / (double) periodoNs) - 1;
                if (pulo > 0) puladosCamera += (int) pulo;
            }
            sensorAnterior = sensor;

            long exp = cam == null ? 0 : cam[1], skew = cam == null ? 0 : cam[2], pronto = cam == null ? 0 : cam[0];
            double msSensor = (exp + skew) / 1e6;
            double msProc = pronto == 0 ? Double.NaN : (pronto - sensor - exp - skew) / 1e6;
            double msComp = pronto == 0 ? Double.NaN : (comprimido - pronto) / 1e6;
            double msTotal = (comprimido - sensor) / 1e6;
            synchronized (trava) {
                quadros++;
                quadrosTotal++;
                bytes += dados.length;
                if (cam != null) { estSensor.por(msSensor); estProc.por(msProc); estComp.por(msComp); }
                estTotal.por(msTotal);
            }
            tele.quadro(quadrosTotal, Rtp.carimbo(info.presentationTimeUs), sensor, exp, skew, pronto, comprimido, enviado,
                    dados.length, pacotes, puladosCamera, perdidosCompressor);
            try {
                csv.write(String.format(Locale.US, "%d,%d,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,%d,%d\n", quadrosTotal, info.presentationTimeUs,
                        exp / 1e6, skew / 1e6, msProc, msComp, (enviado - comprimido) / 1e6, msTotal, dados.length, pacotes));
            } catch (IOException ignored) { }
        }

        @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { log.L("codificador: " + e); }

        @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat f) { }
    }

    private void relatar() {
        long agora = SystemClock.elapsedRealtime();
        double dt = (agora - tStats) / 1000.0;
        tStats = agora;
        String t;
        synchronized (trava) {
            t = String.format(Locale.US, "%.0f fps · %.1f Mbps · ms: sensor %s, processamento %s, compressor %s = câmera→compressor %s · pulados %d, perdidos %d",
                    quadros / dt, bytes * 8 / dt / 1e6, estSensor.texto(), estProc.texto(), estComp.texto(), estTotal.texto(),
                    puladosCamera, perdidosCompressor);
            quadros = 0; bytes = 0;
        }
        log.L(t);
        if (relogioStats != null) relogioStats.postDelayed(this::relatar, 1000);
    }

    // ---------------------------------------------------------------- câmera

    private CameraDevice abrir(String id) throws Exception {
        final CameraDevice[] d = new CameraDevice[1];
        final String[] erro = new String[1];
        final CountDownLatch ok = new CountDownLatch(1);
        cm.openCamera(id, camExec, new CameraDevice.StateCallback() {
            @Override public void onOpened(CameraDevice x) { d[0] = x; ok.countDown(); }
            @Override public void onDisconnected(CameraDevice x) { erro[0] = "desconectada"; x.close(); ok.countDown(); }
            @Override public void onError(CameraDevice x, int e) { erro[0] = "erro " + e; x.close(); ok.countDown(); }
        });
        if (!ok.await(8, TimeUnit.SECONDS) || d[0] == null) throw new Exception("câmera " + id + " não abriu: " + erro[0]);
        return d[0];
    }

    private CameraCaptureSession criarSessao(CameraDevice d, int tipo, List<OutputConfiguration> outs) throws Exception {
        final CameraCaptureSession[] s = new CameraCaptureSession[1];
        final CountDownLatch ok = new CountDownLatch(1);
        d.createCaptureSession(new SessionConfiguration(tipo, outs, camExec, new CameraCaptureSession.StateCallback() {
            @Override public void onConfigured(CameraCaptureSession x) { s[0] = x; ok.countDown(); }
            @Override public void onConfigureFailed(CameraCaptureSession x) { ok.countDown(); }
        }));
        if (!ok.await(8, TimeUnit.SECONDS) || s[0] == null) throw new Exception("o sistema recusou a sessão");
        return s[0];
    }

    void parar() {
        relogioStats = null;
        if (tele != null) tele.parar();
        try { if (sessao != null) { sessao.stopRepeating(); sessao.close(); } } catch (Exception ignored) { }
        try { if (dev != null) dev.close(); } catch (Exception ignored) { }
        try { if (codec != null) { codec.stop(); codec.release(); } } catch (Exception ignored) { }
        if (entrada != null) entrada.release();
        if (sock != null) sock.close();
        try { if (csv != null) csv.close(); } catch (IOException ignored) { }
        if (encThread != null) encThread.quitSafely();
        sessao = null; dev = null; codec = null; entrada = null; sock = null; csv = null; encThread = null;
        log.L("Transmissão parada.");
    }
}
