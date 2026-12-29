package spectre.camerateste;

import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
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

    /**
     * Ajustes para comparar caminhos de baixo atraso, digitados como palavras separadas por espaço:
     *  ir=N         intra-refresh: renova a imagem em faixas ao longo de N quadros, sem quadro-chave grande
     *               (quadro-chave a cada 10 s, só para quem entra no meio);
     *  preview      pede com o modelo de pré-visualização em vez do de gravação (outro caminho no ISP);
     *  semlote      acima de 60 fps, sessão normal em vez da de alta velocidade (que entrega em lotes);
     *  ltr, ltr=N   recuperação de perdas por referência de longo prazo, guardando um quadro a cada N (padrão 15).
     *               O receptor do PC precisa de -Ltr (ver Ltr.java);
     *  fatias=N     divide cada quadro em ~N fatias, para uma perda estragar só uma faixa. O driver do 12 Pro
     *               ignora acima de 60 fps declarados;
     *  decl=60      declara outro fps ao compressor, sem mexer na taxa de bits (HIPÓTESE para ter fatias
     *               alimentando 120 fps). O driver do 12 Pro mede os horários e informa o fps real ao compressor;
     *               em outro aparelho a taxa pode sair diferente: conferir a medida no receptor;
     *  faixas=N     corta a imagem em N faixas (2 a 4) na placa de vídeo e comprime cada uma como um vídeo próprio.
     *               A de cima sai antes das outras, e uma perda só estraga a faixa dela. O receptor do PC precisa
     *               de -Faixas N (ver Faixas.java e Cortador.java);
     *  mbps=N       taxa de bits do vídeo (padrão: 8; 12 acima de 60 fps no Wi-Fi direto);
     *  foco=X       foco da câmera de filmar: "auto", "longe" ou a distância em metros (padrão: travado longe);
     *  cam=ID       usa esta câmera em vez da traseira mais aberta (em alguns celulares só a principal passa de 30 fps);
     *  v:chave=N    parâmetro de fornecedor no codificador, com o nome completo que o inventário listou
     *               (ex.: v:vendor.qti-ext-enc-...=0). Se o codificador recusar, tenta sem eles.
     */
    static class Opcoes {
        int intraRefresh, ltr, fatias, mbps, fpsDeclarado, faixas = 1;
        boolean preview, semLote;
        /** null = a câmera traseira de maior ângulo. */
        String camera;
        /** Câmera que olha para o chão; null = achar pelo ângulo (Lentes.java). */
        String chao;
        /** Dioptrias (1/metros) para a câmera de filmar; NaN = decidir sozinho; negativo = automático (ver Foco.java). */
        float foco = Float.NaN;
        final Map<String, Integer> fornecedor = new java.util.LinkedHashMap<>();

        static Opcoes ler(String s) {
            Opcoes o = new Opcoes();
            if (s == null) return o;
            for (String t : s.trim().split("\\s+")) {
                if (t.isEmpty()) continue;
                try {
                    if (t.startsWith("ir=")) o.intraRefresh = Integer.parseInt(t.substring(3));
                    else if (t.equals("ltr")) o.ltr = 15;
                    else if (t.startsWith("ltr=")) o.ltr = positivo(t.substring(4));
                    else if (t.startsWith("fatias=")) o.fatias = positivo(t.substring(7));
                    else if (t.startsWith("mbps=")) o.mbps = positivo(t.substring(5));
                    else if (t.equals("foco=auto")) o.foco = -1;
                    else if (t.equals("foco=longe")) o.foco = 0;
                    else if (t.startsWith("foco=")) {
                        float m = Float.parseFloat(t.substring(5).replace(',', '.'));
                        if (!(m > 0)) throw new IllegalArgumentException(t);
                        o.foco = 1 / m;
                    }
                    else if (t.startsWith("cam=") && t.length() > 4) o.camera = t.substring(4);
                    else if (t.startsWith("chao=") && t.length() > 5) o.chao = t.substring(5);
                    else if (t.startsWith("faixas=")) {
                        o.faixas = positivo(t.substring(7));
                        if (o.faixas > 4) throw new IllegalArgumentException(t);
                    }
                    else if (t.startsWith("decl=")) o.fpsDeclarado = positivo(t.substring(5));
                    else if (t.equals("preview")) o.preview = true;
                    else if (t.equals("semlote")) o.semLote = true;
                    else if (t.startsWith("v:") && t.indexOf('=') > 2)
                        o.fornecedor.put(t.substring(2, t.lastIndexOf('=')), Integer.parseInt(t.substring(t.lastIndexOf('=') + 1)));
                    else throw new IllegalArgumentException(t);
                } catch (RuntimeException e) {
                    throw new IllegalArgumentException("opção não entendida: " + t);
                }
            }
            return o;
        }

        private static int positivo(String s) {
            int n = Integer.parseInt(s);
            if (n < 1) throw new IllegalArgumentException(s);
            return n;
        }

        @Override public String toString() {
            return (faixas > 1 ? faixas + " faixas, " : "") + (ltr > 0 ? "LTR a cada " + ltr + " quadros, " : "") + (fatias > 0 ? fatias + " fatias, " : "")
                    + (fpsDeclarado > 0 ? "declara " + fpsDeclarado + " fps, " : "")
                    + (intraRefresh > 0 ? "intra-refresh " + intraRefresh + " quadros, " : "")
                    + (preview ? "modelo PREVIEW" : "modelo RECORD") + (semLote ? ", sessão normal" : "")
                    + (fornecedor.isEmpty() ? "" : ", fornecedor " + fornecedor);
        }
    }

    private Opcoes op = new Opcoes();

    static final String LTR_QUANTOS = "vendor.qti-ext-enc-ltr-count.num-ltr-frames";
    static final String LTR_GUARDAR = "vendor.qti-ext-enc-ltr.mark-frame";
    static final String LTR_USAR = "vendor.qti-ext-enc-ltr.use-frame";
    static final String FATIA_MB = "vendor.qti-ext-enc-slice.spacing";

    /** Um pedaço da imagem com compressor, pacotes e LTR próprios. Sem a opção "faixas", há um só, a imagem inteira. */
    private static class Faixa {
        final int i, altura;
        /** Taxa de bits normal. */
        int bitrate;
        Leitor leitor;
        MediaCodec codec;
        Surface entrada;
        Rtp rtp;
        Ltr ltr;
        int nQuadro;
        /** Unidades que não saíram desde a última que saiu: sem rede seria uma linha no registro por quadro. */
        int semEnviar;
        long ptsAnterior = Long.MIN_VALUE;
        Faixa(int i, int altura) { this.i = i; this.altura = altura; }
    }

    private Faixa[] faixas = new Faixa[0];
    private Cortador cortador;
    private Faixas.Juncao juncao;
    private int fatiasSoma, fatiasQuadros, refsMax;
    private boolean avisouDuvida;

    /** Retorno do receptor ("SPC1 V"), ou null se o LTR não está ligado. */
    Comandos.Retorno retorno() {
        Ltr[] l = new Ltr[faixas.length];
        for (int i = 0; i < l.length; i++) if ((l[i] = faixas[i].ltr) == null) return null;
        return l.length == 0 ? null : Faixas.retorno(l);
    }

    private final CameraManager cm;
    private final Executor camExec;
    private final Handler camHandler;
    private final Log log;

    private HandlerThread encThread;
    private CameraDevice dev;
    private CameraCaptureSession sessao;
    private DatagramSocket sock;
    private boolean hevc;
    private boolean relogioRealtime;
    private BufferedWriter csv;
    private Telemetria tele;
    private long periodoNs;

    /** Quadros que o sistema de câmera já terminou, pelo início da exposição: {pronto, exposição, leitura}. */
    private final ConcurrentSkipListMap<Long, long[]> prontos = new ConcurrentSkipListMap<>();
    private long sensorAnterior;
    private int puladosCamera, perdidosCompressor;
    /** Lotes: quadros que a câmera entrega "colados" no anterior (menos de 1/4 do período). */
    private long chegadaAnterior;
    private int chegadas, coladas, profSoma, profN;
    /** Quadros B: saída do compressor com horário menor que o do quadro anterior da mesma faixa. */
    private int foraDeOrdem;

    // estatísticas
    private final Object trava = new Object();
    private int quadros, quadrosTotal;
    private long bytes;
    private final Est estSensor = new Est(), estProc = new Est(), estComp = new Est(), estTotal = new Est(), estPrimeira = new Est();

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

    private boolean avisouRelogio;

    /** Para onde a câmera aponta, para os pontos na imagem da estação. Sem o sensor, o vídeo vai igual, sem isso. */
    private final Rumo rumo = new Rumo();
    private volatile SensorManager sensores;
    private double focal;
    private int giroDoSensor;
    private long meioDoQuadro;
    private final SensorEventListener aoGirar = new SensorEventListener() {
        @Override public void onSensorChanged(SensorEvent e) {
            // O sensor usa o relógio que continua contando com o celular dormindo; a câmera, às vezes, o outro.
            long t = relogioRealtime ? e.timestamp : e.timestamp - (SystemClock.elapsedRealtimeNanos() - System.nanoTime());
            float w = e.values.length > 3 ? e.values[3] : (float) Math.sqrt(Math.max(0, 1 - e.values[0] * e.values[0] - e.values[1] * e.values[1] - e.values[2] * e.values[2]));
            rumo.leitura(t, w, e.values[0], e.values[1], e.values[2]);
        }
        @Override public void onAccuracyChanged(Sensor s, int a) { }
    };

    /**
     * Começa a mandar, em cada quadro, para onde a câmera aponta. Chamar depois de iniciar().
     * @param anguloH ângulo que a lente enxerga na horizontal, em graus
     * @param graus   SENSOR_ORIENTATION da câmera
     */
    void apontar(SensorManager sm, double anguloH, int graus) {
        Sensor s = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR);
        if (s == null || !(anguloH > 0)) { log.L("   sem sensor de rotação ou ângulo da lente: a estação fica sem os pontos na imagem"); return; }
        focal = 0.5 / Math.tan(Math.toRadians(anguloH / 2));
        giroDoSensor = graus;
        sensores = sm;
        sm.registerListener(aoGirar, s, 5000, camHandler); // 200 por segundo, o máximo sem permissão extra
    }

    /** O que vai no cabeçalho do quadro que começou a ser exposto em "sensor" (ns), ou null. */
    private byte[] rumoDoQuadro(long sensor) {
        if (sensores == null) return null;
        Map.Entry<Long, long[]> e = prontos.ceilingEntry(sensor - 1_000_000L);
        if (e != null && Math.abs(e.getKey() - sensor) <= 1_000_000L) meioDoQuadro = (e.getValue()[1] + e.getValue()[2]) / 2;
        return Rumo.empacotar(rumo.em(sensor + meioDoQuadro), focal, giroDoSensor);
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
            // Quantas etapas do pipeline o quadro atravessou (cada uma costuma ser um quadro de espera).
            Byte prof = res.get(CaptureResult.REQUEST_PIPELINE_DEPTH);
            prontos.put(ts, new long[]{t, exp == null ? 0 : exp, skew == null ? 0 : skew, prof == null ? -1 : prof});
            synchronized (trava) {
                if (chegadaAnterior > 0) {
                    chegadas++;
                    if (t - chegadaAnterior < periodoNs / 4) coladas++;
                }
                chegadaAnterior = t;
                if (prof != null) { profSoma += prof; profN++; }
            }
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
     * @param hostHorarios PC que recebe os horários (porta + 1); o mesmo do vídeo, menos no ar simulado
     * @param exposicaoUs exposição fixa em microssegundos (0 = automática)
     */
    void iniciar(String abrirId, String fisica, Float zoom, int w, int h, int fps, boolean altaVelocidade,
                 boolean usarHevc, int bitrate, String host, String hostHorarios, int porta, boolean realtime, File pasta,
                 int exposicaoUs, int iso, Opcoes opcoes) throws Exception {
        if (opcoes != null) this.op = opcoes;
        this.hevc = usarHevc;
        this.relogioRealtime = realtime;
        sock = new DatagramSocket();
        sock.setTrafficClass(0x10); // IPTOS_LOWDELAY
        sock.setSendBufferSize(1 << 20);
        tele = new Telemetria(sock, InetAddress.getByName(hostHorarios), porta + 1, this::agora);
        periodoNs = 1_000_000_000L / fps;
        csv = new BufferedWriter(new FileWriter(new File(pasta, "wifi-atraso-por-quadro.csv")));
        csv.write("quadro,pts_us,exposicao_ms,leitura_ms,processamento_ms,compressor_ms,saida_ms,camera_ate_compressor_ms,bytes,pacotes,prof_pipeline,camera_ate_1a_faixa_ms\n");

        encThread = new HandlerThread("codificador", android.os.Process.THREAD_PRIORITY_URGENT_DISPLAY);
        encThread.start();
        int[] alturas = Faixas.dividir(h, op.faixas);
        faixas = new Faixa[alturas.length];
        juncao = new Faixas.Juncao(alturas.length, this::quadroPronto);
        Surface[] entradas = new Surface[alturas.length];
        for (int i = 0; i < alturas.length; i++) {
            Faixa x = faixas[i] = new Faixa(i, alturas[i]);
            x.rtp = new Rtp(sock, InetAddress.getByName(host), porta, usarHevc, i);
            x.leitor = usarHevc ? new H265() : new H264();
            x.bitrate = (int) ((long) bitrate * alturas[i] / h);
            criarCodificador(x, w, fps, x.bitrate);
            entradas[i] = x.entrada = x.codec.createInputSurface();
            x.codec.start();
        }
        if (alturas.length > 1) {
            cortador = new Cortador(w, alturas, entradas, log::L);
            log.L("   " + alturas.length + " faixas de " + java.util.Arrays.toString(alturas) + " linhas");
        }
        Surface entrada = cortador == null ? entradas[0] : cortador.entrada();

        dev = abrir(abrirId);
        OutputConfiguration oc = new OutputConfiguration(entrada);
        if (fisica != null) oc.setPhysicalCameraId(fisica);
        // Horário original do sensor em qualquer saída. Por padrão o Android converte o que vai para um compressor para o
        // relógio que para enquanto o celular dorme, e o atraso saía errado em horas depois da primeira soneca.
        if (Build.VERSION.SDK_INT >= 33) oc.setTimestampBase(OutputConfiguration.TIMESTAMP_BASE_SENSOR);
        // Dica ao sistema de que esta saída é de chamada de vídeo (pede o caminho de menor atraso), se ele aceitar.
        if (Build.VERSION.SDK_INT >= 33) {
            long[] usos = cm.getCameraCharacteristics(abrirId).get(CameraCharacteristics.SCALER_AVAILABLE_STREAM_USE_CASES);
            boolean tem = false;
            if (usos != null) for (long u : usos) if (u == CameraMetadata.SCALER_AVAILABLE_STREAM_USE_CASES_VIDEO_CALL) tem = true;
            if (tem && !altaVelocidade) { oc.setStreamUseCase(CameraMetadata.SCALER_AVAILABLE_STREAM_USE_CASES_VIDEO_CALL); log.L("   uso da saída: chamada de vídeo"); }
        }
        List<OutputConfiguration> outs = new ArrayList<>();
        outs.add(oc);
        CaptureRequest.Builder b = dev.createCaptureRequest(op.preview ? CameraDevice.TEMPLATE_PREVIEW : CameraDevice.TEMPLATE_RECORD);
        b.addTarget(entrada);
        b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
        // Parâmetros de sessão: o CHI da Qualcomm lê a faixa de fps daqui ao montar o caminho e escolhe o modo
        // do sensor nesse momento (pedido >= 90 fps -> modo de alta velocidade do sensor). Sem eles, cai no
        // "fps padrão" e o 120 pedido depois, quadro a quadro, já não muda o modo. Lido do com.qti.chi.override.so.
        CaptureRequest.Builder sp = dev.createCaptureRequest(op.preview ? CameraDevice.TEMPLATE_PREVIEW : CameraDevice.TEMPLATE_RECORD);
        sp.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
        sessao = criarSessao(dev, altaVelocidade ? SessionConfiguration.SESSION_HIGH_SPEED : SessionConfiguration.SESSION_REGULAR, outs, sp.build());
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
        log.L(String.format(Locale.US, "Transmitindo %dx%d a %d fps (%s, %.1f Mbps) para %s:%d — câmera %s%s%s — %s%s",
                w, h, fps, hevc ? "H.265" : "H.264", bitrate / 1e6, host, porta, abrirId,
                fisica != null ? " / física " + fisica : "", zoom != null ? " / zoom " + zoom : "", op,
                altaVelocidade ? ", sessão de alta velocidade" : ""));

        tStats = SystemClock.elapsedRealtime();
        relogioStats = new Handler(encThread.getLooper());
        relogioStats.postDelayed(this::relatar, 1000);
    }

    private void criarCodificador(Faixa x, int w, int fps, int bitrate) throws IOException {
        int h = x.altura;
        String mime = hevc ? MediaFormat.MIMETYPE_VIDEO_HEVC : MediaFormat.MIMETYPE_VIDEO_AVC;
        Exception ultimo = null;
        for (int tentativa = 0; tentativa < 2; tentativa++) {
            MediaCodec c = MediaCodec.createEncoderByType(mime);
            MediaFormat f = MediaFormat.createVideoFormat(mime, w, h);
            f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            f.setInteger(MediaFormat.KEY_BIT_RATE, bitrate);
            f.setInteger(MediaFormat.KEY_BITRATE_MODE, MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR);
            f.setInteger(MediaFormat.KEY_FRAME_RATE, op.fpsDeclarado > 0 ? op.fpsDeclarado : fps);
            if (op.intraRefresh > 0) {
                // Renovação em faixas: sem o quadro-chave grande, que ocupa muitos pacotes de uma vez e atrasa os seguintes.
                f.setInteger(MediaFormat.KEY_INTRA_REFRESH_PERIOD, op.intraRefresh);
                f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 10);
            } else if (op.ltr > 0) {
                f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 10); // a perda é resolvida pelo LTR ou por pedido
            } else {
                f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
            }
            f.setInteger(MediaFormat.KEY_PRIORITY, 0);
            f.setInteger(MediaFormat.KEY_OPERATING_RATE, fps);
            if (Build.VERSION.SDK_INT >= 29) {
                f.setInteger(MediaFormat.KEY_MAX_B_FRAMES, 0);
                f.setInteger(MediaFormat.KEY_PREPEND_HEADER_TO_SYNC_FRAMES, 1);
            }
            if (tentativa == 0) {
                if (Build.VERSION.SDK_INT >= 30) f.setInteger(MediaFormat.KEY_LATENCY, 1);
                f.setInteger("vendor.qti-ext-enc-low-latency.enable", 1);
                if (op.fatias > 0) {
                    // Em macroblocos de 16x16, arredondado para linhas inteiras.
                    int linhas = (h + 15) / 16;
                    f.setInteger(FATIA_MB, ((linhas + op.fatias - 1) / op.fatias) * ((w + 15) / 16));
                }
                if (op.ltr > 0) f.setInteger(LTR_QUANTOS, 2);
                conferirChaves(c);
                for (Map.Entry<String, Integer> v : op.fornecedor.entrySet()) f.setInteger(v.getKey(), v.getValue());
            }
            try {
                c.setCallback(new Saida(x), new Handler(encThread.getLooper()));
                c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
                x.ltr = op.ltr > 0 && tentativa == 0 ? new Ltr(new PedidosLtr(c), op.ltr, System::nanoTime, log::L) : null;
                x.rtp.ext = x.ltr != null;
                x.codec = c;
                if (op.ltr > 0 && x.ltr == null) log.L("   LTR DESLIGADO: o codificador recusou as opções extras");
                log.L("   codificador: " + c.getName() + (tentativa == 0 ? " (com dicas de baixo atraso)" : " (sem as dicas extras)"));
                return;
            } catch (Exception e) {
                ultimo = e;
                c.release();
            }
        }
        throw new IOException("codificador não configurou: " + ultimo);
    }

    /** Avisa quais chaves pedidas o codificador deste aparelho não anuncia (ele as ignoraria calado). */
    private void conferirChaves(MediaCodec c) {
        if (Build.VERSION.SDK_INT < 31) return;
        List<String> pedidas = new ArrayList<>();
        for (String k : op.fornecedor.keySet()) if (k.startsWith("vendor.")) pedidas.add(k);
        if (op.fatias > 0) pedidas.add(FATIA_MB);
        if (op.ltr > 0) Collections.addAll(pedidas, LTR_QUANTOS, LTR_GUARDAR, LTR_USAR);
        List<String> tem = c.getSupportedVendorParameters();
        for (String p : pedidas) log.L("   " + p + ": " + (tem.contains(p) ? "anunciada" : "NÃO anunciada por " + c.getName()));
    }

    /** Metade dos dados por segundo, ou a taxa normal, com o vídeo no ar: nem os quadros por segundo nem a sessão mudam. */
    void qualidade(boolean menor) {
        for (Faixa x : faixas) {
            if (x == null || x.codec == null) continue;
            android.os.Bundle b = new android.os.Bundle();
            b.putInt(MediaCodec.PARAMETER_KEY_VIDEO_BITRATE, menor ? x.bitrate / 2 : x.bitrate);
            try { x.codec.setParameters(b); } catch (IllegalStateException ignored) { } // parando
        }
    }

    /** Pedidos do LTR ao codificador da Qualcomm; valem para um dos próximos quadros. */
    private static class PedidosLtr implements Ltr.Compressor {
        private final MediaCodec c;
        PedidosLtr(MediaCodec c) { this.c = c; }
        @Override public void marcar(int posicao) { mandar(LTR_GUARDAR, posicao); }
        @Override public void usar(int mascara) { mandar(LTR_USAR, mascara); }
        @Override public void quadroChave() { mandar(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0); }
        private void mandar(String chave, int valor) {
            android.os.Bundle b = new android.os.Bundle();
            b.putInt(chave, valor);
            try { c.setParameters(b); } catch (IllegalStateException ignored) { } // parando
        }
    }

    private class Saida extends MediaCodec.Callback {
        private final Faixa x;
        Saida(Faixa x) { this.x = x; }

        @Override public void onInputBufferAvailable(MediaCodec c, int i) { }

        @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo info) {
            long comprimido = agora();
            byte[] dados = null;
            try {
                ByteBuffer bb = c.getOutputBuffer(i);
                if (bb != null && info.size > 0) {
                    dados = new byte[info.size];
                    bb.position(info.offset);
                    bb.get(dados, 0, info.size);
                }
                c.releaseOutputBuffer(i, false);
            } catch (IllegalStateException e) { return; } // parar() fechou o compressor com este quadro na fila; sem isto, o app caía
            if (dados == null) return;
            boolean config = (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0;
            int pacotes = 0;
            int nq = x.nQuadro & 0xffff;
            H264.Quadro q = x.leitor.ler(dados, nq);
            if (q.imagem) {
                x.nQuadro++;
                x.rtp.extQuadro = nq;
                x.rtp.extRef = q.ref & 0xffff;
                x.rtp.extSemRef = q.semRef;
                if (x.ltr != null && q.duvida && !avisouDuvida) { avisouDuvida = true; log.L("LTR: cabeçalho do vídeo não entendido; referência suposta."); }
                synchronized (trava) { fatiasSoma += q.fatias; fatiasQuadros++; refsMax = Math.max(refsMax, q.refsAtivas); }
            }
            x.rtp.ext = x.ltr != null && q.imagem; // parâmetros soltos vão sem número de quadro
            x.rtp.extRumo = q.imagem && x.i == 0 ? rumoDoQuadro(info.presentationTimeUs * 1000L) : null;
            try {
                pacotes = x.rtp.enviarUnidade(dados, info.presentationTimeUs);
                if (x.semEnviar > 0) { log.L("envio voltou; não saíram: " + x.semEnviar); x.semEnviar = 0; }
            } catch (IOException e) {
                if (x.semEnviar++ == 0) log.L("envio parou: " + e);
            }
            long enviado = agora();
            if (x.ltr != null) x.ltr.aoSair(q, nq);
            if (config) return;
            synchronized (trava) {
                if (info.presentationTimeUs < x.ptsAnterior) foraDeOrdem++;
                x.ptsAnterior = Math.max(x.ptsAnterior, info.presentationTimeUs);
            }
            juncao.saiu(x.i, info.presentationTimeUs, comprimido, enviado, dados.length, pacotes);
        }

        @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { log.L("codificador: " + e); caiu = true; }

        @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat f) { }
    }

    /** O quadro inteiro (todas as faixas) já saiu: mede e manda os horários. Roda na linha do codificador. */
    private void quadroPronto(long pts, long primeira, long comprimido, long enviado, int tamanho, int pacotes) {
        // O horário do quadro no compressor é o início da exposição (em µs); acha o mesmo quadro na câmera.
        long sensor = pts * 1000L;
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
        double msTotal = (comprimido - sensor) / 1e6, msPrimeira = (primeira - sensor) / 1e6;
        if (!avisouRelogio && (msTotal < 0 || msTotal > 5000)) {
            avisouRelogio = true;
            log.L(String.format(Locale.US, "ATENÇÃO: atraso de %.0f ms não existe: o relógio dos quadros não é o esperado. Ignore os atrasos desta rodada.", msTotal));
        }
        synchronized (trava) {
            quadros++;
            quadrosTotal++;
            bytes += tamanho;
            if (cam != null) { estSensor.por(msSensor); estProc.por(msProc); estComp.por(msComp); }
            estTotal.por(msTotal);
            if (faixas.length > 1) estPrimeira.por(msPrimeira);
        }
        tele.quadro(quadrosTotal, Rtp.carimbo(pts), sensor, exp, skew, pronto, comprimido, enviado,
                tamanho, pacotes, puladosCamera, perdidosCompressor);
        try {
            csv.write(String.format(Locale.US, "%d,%d,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,%d,%d,%d,%.2f\n", quadrosTotal, pts,
                    exp / 1e6, skew / 1e6, msProc, msComp, (enviado - comprimido) / 1e6, msTotal, tamanho, pacotes,
                    cam == null ? -1 : cam[3], msPrimeira));
        } catch (IOException ignored) { }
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
            // Lote estimado: em lotes de N, N-1 de cada N chegadas vêm coladas -> N = 1 / (1 - coladas/chegadas).
            double fr = chegadas == 0 ? 0 : coladas / (double) chegadas;
            t += String.format(Locale.US, "%n   pipeline %s etapas · câmera entrega %s · fora de ordem (quadros B) %d",
                    profN == 0 ? "?" : String.format(Locale.US, "%.1f", profSoma / (double) profN),
                    chegadas == 0 ? "?" : fr < 0.1 ? "um a um" : String.format(Locale.US, "em lotes de ~%.1f", 1 / Math.max(0.01, 1 - fr)),
                    foraDeOrdem);
            if (fatiasQuadros > 0) t += String.format(Locale.US, " · fatias por quadro %.1f · referências ativas %d",
                    fatiasSoma / (double) fatiasQuadros, refsMax);
            Cortador corte = cortador; // parar() pode zerar o campo no meio
            if (corte != null) t += String.format(Locale.US, "%n   faixas: câmera→1ª faixa %s · %s · quadros sem alguma faixa %d",
                    estPrimeira.texto(), corte.texto(), juncao.incompletos);
            fatiasSoma = 0; fatiasQuadros = 0; refsMax = 0;
            quadros = 0; bytes = 0; chegadas = 0; coladas = 0; profSoma = 0; profN = 0;
        }
        for (Faixa x : faixas) if (x.ltr != null) t += "\n   " + (faixas.length > 1 ? "faixa " + x.i + ": " : "") + x.ltr.texto();
        log.L(t);
        Handler relogio = relogioStats; // parar() pode zerar o campo no meio
        if (relogio != null) relogio.postDelayed(this::relatar, 1000);
    }

    // ---------------------------------------------------------------- câmera

    private CameraDevice abrir(String id) throws Exception {
        final CameraDevice[] d = new CameraDevice[1];
        final String[] erro = new String[1];
        final CountDownLatch ok = new CountDownLatch(1);
        cm.openCamera(id, camExec, new CameraDevice.StateCallback() {
            @Override public void onOpened(CameraDevice x) { d[0] = x; ok.countDown(); }
            @Override public void onDisconnected(CameraDevice x) { caiu = true; erro[0] = "desconectada"; x.close(); ok.countDown(); }
            @Override public void onError(CameraDevice x, int e) { caiu = true; erro[0] = "erro " + e; x.close(); ok.countDown(); }
        });
        if (!ok.await(8, TimeUnit.SECONDS) || d[0] == null) throw new Exception("câmera " + id + " não abriu: " + erro[0]);
        return d[0];
    }

    private CameraCaptureSession criarSessao(CameraDevice d, int tipo, List<OutputConfiguration> outs,
                                             CaptureRequest parametros) throws Exception {
        final CameraCaptureSession[] s = new CameraCaptureSession[1];
        final CountDownLatch ok = new CountDownLatch(1);
        SessionConfiguration cfg = new SessionConfiguration(tipo, outs, camExec, new CameraCaptureSession.StateCallback() {
            @Override public void onConfigured(CameraCaptureSession x) { s[0] = x; ok.countDown(); }
            @Override public void onConfigureFailed(CameraCaptureSession x) { ok.countDown(); }
        });
        if (parametros != null) cfg.setSessionParameters(parametros);
        d.createCaptureSession(cfg);
        if (!ok.await(8, TimeUnit.SECONDS) || s[0] == null) throw new Exception("o sistema recusou a sessão");
        return s[0];
    }

    /** O sistema avisou que a câmera ou o compressor caiu. */
    private volatile boolean caiu;
    boolean caiu() { return caiu; }
    /** Quadros comprimidos e enviados até agora. */
    long total() { synchronized (trava) { return quadrosTotal; } }

    void parar() {
        relogioStats = null;
        if (tele != null) tele.parar();
        if (sensores != null) { sensores.unregisterListener(aoGirar); sensores = null; }
        try { if (sessao != null) { sessao.stopRepeating(); sessao.close(); } } catch (Exception ignored) { }
        try { if (dev != null) dev.close(); } catch (Exception ignored) { }
        if (cortador != null) cortador.parar(); // antes dos compressores: ele desenha nas entradas deles
        for (Faixa x : faixas) {
            if (x == null) continue;
            try { if (x.codec != null) { x.codec.stop(); x.codec.release(); } } catch (Exception ignored) { }
            if (x.entrada != null) x.entrada.release();
        }
        if (encThread != null) { // o último quadro ainda pode estar sendo enviado: espera antes de fechar o que ele usa
            encThread.quitSafely();
            try { encThread.join(500); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }
        if (sock != null) sock.close();
        try { if (csv != null) csv.close(); } catch (IOException ignored) { }
        sessao = null; dev = null; faixas = new Faixa[0]; cortador = null; sock = null; csv = null; encThread = null;
        log.L("Transmissão parada.");
    }
}
