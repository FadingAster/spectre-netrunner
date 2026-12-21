package spectre.camerateste;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Rect;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraConstrainedHighSpeedCaptureSession;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.CaptureResult;
import android.hardware.camera2.TotalCaptureResult;
import android.hardware.camera2.params.OutputConfiguration;
import android.hardware.camera2.params.SessionConfiguration;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.util.Range;
import android.util.Size;
import android.util.SizeF;
import android.view.Surface;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.BufferedWriter;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;
import android.content.SharedPreferences;
import android.net.wifi.WifiManager;
import android.os.PowerManager;
import android.text.InputType;
import android.widget.CheckBox;
import android.widget.EditText;

/**
 * Spectre: teste das câmeras do Xiaomi 12 Pro.
 *
 * Roda em sequência, sem mexer em nada do sistema:
 *  0. inventário: todas as câmeras (inclusive físicas e ocultas), ângulo, fps, estabilizador;
 *  1. câmera de pilotar sozinha: 720p a 120 fps (alta velocidade) e a 60 fps;
 *  2. câmera de filmar sozinha: 4K a 60 fps com o estabilizador ligado e desligado;
 *  3. as duas juntas pela câmera lógica (4K + 720p) a 60 e a 30 fps;
 *  4. as duas como câmeras separadas (se o sistema permitir), com fps diferentes.
 * Cada gravação salva o vídeo, os horários de cada quadro e o giroscópio/acelerômetro (CSV),
 * na pasta do app: Android/data/spectre.camerateste/files/<execução>/.
 */
public class MainActivity extends Activity {

    private TextView tela;
    private File pasta;
    private BufferedWriter log;
    private CameraManager cm;
    private Handler camHandler;
    private Executor camExec;
    private final Map<String, Info> cams = new LinkedHashMap<>();
    private Transmissor tx;
    private WifiManager.WifiLock wifiLock;
    private PowerManager.WakeLock wakeLock;
    private Button btWifi;

    /** Dados de uma câmera (listada, física ou oculta). */
    static class Info {
        String id, origem;
        CameraCharacteristics ch;
        int facing = -1;
        float focal;
        double fovDiag, fovH, fovV;
        boolean oisOn, oisOff;
        List<String> fisicas = new ArrayList<>();
    }

    interface Passo { void rodar() throws Exception; }

    // ---------------------------------------------------------------- interface

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        Button bt = new Button(this);
        bt.setText("Rodar todos os testes (~2 min)");
        tela = new TextView(this);
        tela.setTextIsSelectable(true);
        tela.setTextSize(11);
        ScrollView sv = new ScrollView(this);
        sv.addView(tela);
        col.addView(bt);
        col.addView(linhaWifi());
        col.addView(sv);
        setContentView(col);

        cm = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        HandlerThread ht = new HandlerThread("camera");
        ht.start();
        camHandler = new Handler(ht.getLooper());
        camExec = camHandler::post;

        bt.setOnClickListener(v -> {
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
                return;
            }
            v.setEnabled(false);
            new Thread(this::rodarTudo, "testes").start();
        });
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
        }
        escreverTela("Pronto. Toque no botão. O celular deve ficar parado e apontado para algo com detalhes.\n");
    }

    // ---------------------------------------------------------------- atraso pelo Wi-Fi

    private EditText edIp, edFps, edExp;
    private CheckBox cbHevc, cbZoom;

    private LinearLayout linhaWifi() {
        SharedPreferences p = getSharedPreferences("wifi", MODE_PRIVATE);
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.HORIZONTAL);
        edIp = new EditText(this);
        edIp.setHint("IP do PC");
        edIp.setText(p.getString("ip", ""));
        edIp.setInputType(InputType.TYPE_CLASS_PHONE);
        edIp.setEms(8);
        edFps = new EditText(this);
        edFps.setText(p.getString("fps", "60"));
        edFps.setInputType(InputType.TYPE_CLASS_NUMBER);
        edFps.setEms(3);
        edExp = new EditText(this);
        edExp.setHint("exp µs");
        edExp.setText(p.getString("exp", ""));
        edExp.setInputType(InputType.TYPE_CLASS_NUMBER);
        edExp.setEms(4);
        cbHevc = new CheckBox(this);
        cbHevc.setText("H.265");
        cbHevc.setChecked(p.getBoolean("hevc", false));
        cbZoom = new CheckBox(this);
        cbZoom.setText("pela lógica (zoom 0,6)");
        btWifi = new Button(this);
        btWifi.setText("Wi-Fi: começar");
        l.addView(edIp);
        l.addView(edFps);
        l.addView(edExp);
        l.addView(cbHevc);
        l.addView(cbZoom);
        l.addView(btWifi);
        btWifi.setOnClickListener(v -> {
            if (tx != null) { pararWifi(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
                return;
            }
            final String ip = edIp.getText().toString().trim();
            final int fps;
            try { fps = Integer.parseInt(edFps.getText().toString().trim()); } catch (NumberFormatException e) { escreverTela("fps inválido\n"); return; }
            if (ip.isEmpty()) { escreverTela("Digite o IP do PC (o receber.ps1 mostra qual é).\n"); return; }
            final boolean hevc = cbHevc.isChecked(), zoom = cbZoom.isChecked();
            final String expTxt = edExp.getText().toString().trim();
            final int exp;
            try { exp = expTxt.isEmpty() ? 0 : Integer.parseInt(expTxt); } catch (NumberFormatException e) { escreverTela("exposição inválida\n"); return; }
            p.edit().putString("ip", ip).putString("fps", String.valueOf(fps)).putBoolean("hevc", hevc).putString("exp", expTxt).apply();
            btWifi.setText("Wi-Fi: parar");
            new Thread(() -> comecarWifi(ip, fps, hevc, zoom, exp), "wifi").start();
        });
        return l;
    }

    private void comecarWifi(String ip, int fps, boolean hevc, boolean pelaLogica, int expUs) {
        String nome = "wifi-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(new Date());
        pasta = new File(getExternalFilesDir(null), nome);
        //noinspection ResultOfMethodCallIgnored
        pasta.mkdirs();
        try {
            log = new BufferedWriter(new FileWriter(new File(pasta, "resultado.txt")));
        } catch (IOException e) {
            escreverTela("Não consegui criar o arquivo de resultado: " + e + "\n");
        }
        L("Atraso pelo Wi-Fi — " + nome + " — " + Build.MODEL + ", Android " + Build.VERSION.RELEASE);
        try {
            if (cams.isEmpty()) preencherSemDescrever();
            String piloto = escolherPiloto();
            if (piloto == null) throw new Exception("não achei a câmera de pilotar");
            Info c = cams.get(piloto);
            String abrir = piloto, fisica = null;
            Float zoom = null;
            if (pelaLogica) {
                // Caminho sem as câmeras físicas: abre a lógica e pede zoom < 1, como o app da Xiaomi faz.
                abrir = "0";
                zoom = 0.6f;
                L("Pela câmera lógica 0 com zoom 0,6 (cai na grande-angular se o sistema deixar)");
            } else {
                // Câmera que não aparece na lista só abre por dentro da lógica que a contém.
                String logica = acharLogica(piloto, piloto);
                if (!Arrays.asList(cm.getCameraIdList()).contains(piloto) && logica != null) {
                    abrir = logica; fisica = piloto;
                }
            }
            Integer ts = c.ch.get(CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE);
            boolean realtime = ts != null && ts == CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE_REALTIME;
            L(String.format(Locale.US, "Câmera de pilotar: %s (%.0f° diagonal), relógio %s", piloto, c.fovDiag, realtime ? "REALTIME" : "UNKNOWN"));
            boolean alta = fps > 60;
            int bitrate = alta ? 12_000_000 : 8_000_000;
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            wifiLock = wm.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "spectre");
            wifiLock.acquire();
            wakeLock = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "spectre:wifi");
            wakeLock.acquire(30 * 60 * 1000L);
            tx = new Transmissor(cm, camHandler, camExec, this::L);
            tx.iniciar(abrir, fisica, zoom, 1280, 720, fps, alta, hevc, bitrate, ip, 5600, realtime, pasta, expUs, 800);
            L("Abra no PC: software\\spectre-camera-teste\\pc\\receber.ps1" + (hevc ? " -Hevc" : ""));
        } catch (Throwable e) {
            L("ERRO: " + e);
            pararWifi();
        }
    }

    private void pararWifi() {
        if (tx != null) { tx.parar(); tx = null; }
        if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        wifiLock = null; wakeLock = null;
        try { if (log != null) log.close(); } catch (IOException ignored) { }
        log = null;
        runOnUiThread(() -> btWifi.setText("Wi-Fi: começar"));
    }

    @Override
    protected void onDestroy() {
        pararWifi();
        super.onDestroy();
    }

    /** Mesma lista do inventário, sem escrever a descrição de cada câmera. */
    private void preencherSemDescrever() throws Exception {
        for (String id : cm.getCameraIdList()) adicionar(id, "listada");
        for (String id : new ArrayList<>(cams.keySet())) {
            for (String f : cams.get(id).fisicas) if (!cams.containsKey(f)) adicionar(f, "física de " + id);
        }
        for (int i = 0; i < 20; i++) {
            String id = String.valueOf(i);
            if (cams.containsKey(id)) continue;
            try { adicionar(id, "oculta"); } catch (Exception ignored) { }
        }
    }

    private void escreverTela(String s) {
        runOnUiThread(() -> tela.append(s));
    }

    private synchronized void L(String s) {
        escreverTela(s + "\n");
        try {
            if (log != null) { log.write(s); log.newLine(); log.flush(); }
        } catch (IOException ignored) { }
    }

    private void passo(String nome, Passo p) {
        L("\n=== " + nome);
        long t0 = SystemClock.elapsedRealtime();
        try {
            p.rodar();
        } catch (Throwable e) {
            L("ERRO: " + e);
            StackTraceElement[] st = e.getStackTrace();
            for (int i = 0; i < Math.min(4, st.length); i++) L("   em " + st[i]);
        }
        L(String.format(Locale.US, "(%.1f s)", (SystemClock.elapsedRealtime() - t0) / 1000.0));
    }

    // ---------------------------------------------------------------- sequência

    private void rodarTudo() {
        String nome = new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(new Date());
        pasta = new File(getExternalFilesDir(null), nome);
        //noinspection ResultOfMethodCallIgnored
        pasta.mkdirs();
        try {
            log = new BufferedWriter(new FileWriter(new File(pasta, "resultado.txt")));
        } catch (IOException e) {
            escreverTela("Não consegui criar o arquivo de resultado: " + e + "\n");
        }
        L("Spectre câmeras — " + nome);
        L("Aparelho: " + Build.MANUFACTURER + " " + Build.MODEL + " (" + Build.DEVICE + "), Android " + Build.VERSION.RELEASE
                + ", SDK " + Build.VERSION.SDK_INT + ", build " + Build.DISPLAY);
        L("Pasta: " + pasta.getAbsolutePath());

        passo("0. Inventário das câmeras", this::inventario);

        final String piloto = escolherPiloto();
        final String filmar = escolherFilmagem();
        final String logica = acharLogica(piloto, filmar);
        L("\nEscolhas: pilotar = " + piloto + ", filmar = " + filmar + ", lógica com as duas = " + logica);

        if (piloto != null) {
            passo("1a. Pilotar sozinha: 1280x720 a 120 fps (alta velocidade)", () ->
                    sessao("pilotar-720p120", piloto, null, piloto, new Size(1280, 720), 120, 20_000_000,
                            true, null, 8));
            passo("1b. Pilotar sozinha: 1280x720 a 60 fps", () ->
                    sessao("pilotar-720p60", piloto, null, piloto, new Size(1280, 720), 60, 12_000_000,
                            false, null, 8));
            if (logica != null && !logica.equals(piloto)) {
                passo("1c. Pilotar pela câmera lógica " + logica + " (saída física " + piloto + "): 720p a 60 fps", () ->
                        sessao("pilotar-720p60-logica", logica, piloto, piloto, new Size(1280, 720), 60, 12_000_000,
                                false, null, 8));
            }
        }
        if (filmar != null) {
            Info f = cams.get(filmar);
            passo("2a. Filmar sozinha: 3840x2160 a 60 fps, estabilizador mecânico LIGADO", () ->
                    sessao("filmar-4k60-ois-ligado", filmar, null, filmar, new Size(3840, 2160), 60, 60_000_000,
                            false, CaptureRequest.LENS_OPTICAL_STABILIZATION_MODE_ON, 6));
            if (f != null && f.oisOff) {
                passo("2b. Filmar sozinha: 3840x2160 a 60 fps, estabilizador mecânico DESLIGADO", () ->
                        sessao("filmar-4k60-ois-desligado", filmar, null, filmar, new Size(3840, 2160), 60, 60_000_000,
                                false, CaptureRequest.LENS_OPTICAL_STABILIZATION_MODE_OFF, 6));
            } else {
                L("\n=== 2b. O sistema não anuncia o estabilizador DESLIGADO para esta câmera; pulado.");
            }
        }
        if (logica != null && piloto != null && filmar != null) {
            for (int fps : new int[]{60, 30}) {
                passo("3. As duas juntas pela câmera lógica " + logica + ": 4K + 720p a " + fps + " fps", () ->
                        juntasLogica("juntas-" + fps, logica, filmar, piloto, fps, 8));
            }
        } else {
            L("\n=== 3. Não achei uma câmera lógica que contenha as duas; pulado.");
        }
        passo("4. As duas como câmeras separadas (abertas ao mesmo tempo)", () -> separadas(piloto, filmar));

        L("\nFIM. Copie a pasta para o PC com:\n  adb pull " + pasta.getAbsolutePath());
        try { if (log != null) log.close(); } catch (IOException ignored) { }
        log = null;
    }

    // ---------------------------------------------------------------- 0. inventário

    private void inventario() throws Exception {
        String[] lista = cm.getCameraIdList();
        L("Listadas: " + Arrays.toString(lista));
        for (String id : lista) adicionar(id, "listada");
        for (String id : new ArrayList<>(cams.keySet())) {
            for (String f : cams.get(id).fisicas) if (!cams.containsKey(f)) adicionar(f, "física de " + id);
        }
        for (int i = 0; i < 20; i++) {
            String id = String.valueOf(i);
            if (cams.containsKey(id)) continue;
            try {
                adicionar(id, "oculta (não listada)");
            } catch (Exception ignored) { }
        }
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                Set<Set<String>> conc = cm.getConcurrentCameraIds();
                L("Combinações de câmeras que abrem ao mesmo tempo (getConcurrentCameraIds): " + conc);
            } catch (Exception e) {
                L("getConcurrentCameraIds: " + e);
            }
        }
        for (Info c : cams.values()) descrever(c);
    }

    private void adicionar(String id, String origem) throws Exception {
        CameraCharacteristics ch = cm.getCameraCharacteristics(id);
        Info c = new Info();
        c.id = id;
        c.origem = origem;
        c.ch = ch;
        Integer fac = ch.get(CameraCharacteristics.LENS_FACING);
        c.facing = fac == null ? -1 : fac;
        float[] fl = ch.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS);
        c.focal = fl != null && fl.length > 0 ? fl[0] : 0;
        SizeF fis = ch.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
        Size px = ch.get(CameraCharacteristics.SENSOR_INFO_PIXEL_ARRAY_SIZE);
        Rect at = ch.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE);
        if (fis != null && px != null && at != null && c.focal > 0) {
            double w = fis.getWidth() * at.width() / (double) px.getWidth();
            double h = fis.getHeight() * at.height() / (double) px.getHeight();
            c.fovH = Math.toDegrees(2 * Math.atan(w / (2 * c.focal)));
            c.fovV = Math.toDegrees(2 * Math.atan(h / (2 * c.focal)));
            c.fovDiag = Math.toDegrees(2 * Math.atan(Math.hypot(w, h) / (2 * c.focal)));
        }
        int[] ois = ch.get(CameraCharacteristics.LENS_INFO_AVAILABLE_OPTICAL_STABILIZATION);
        if (ois != null) for (int o : ois) {
            if (o == CameraCharacteristics.LENS_OPTICAL_STABILIZATION_MODE_ON) c.oisOn = true;
            if (o == CameraCharacteristics.LENS_OPTICAL_STABILIZATION_MODE_OFF) c.oisOff = true;
        }
        c.fisicas.addAll(ch.getPhysicalCameraIds());
        cams.put(id, c);
    }

    private void descrever(Info c) {
        CameraCharacteristics ch = c.ch;
        String lado = c.facing == CameraCharacteristics.LENS_FACING_BACK ? "traseira"
                : c.facing == CameraCharacteristics.LENS_FACING_FRONT ? "frontal" : "outra";
        L(String.format(Locale.US, "\n-- Câmera %s (%s), %s, focal %.2f mm, ângulo: %.1f° diagonal, %.1f° H x %.1f° V (4:3 inteiro)",
                c.id, c.origem, lado, c.focal, c.fovDiag, c.fovH, c.fovV));
        L("   sensor físico " + ch.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE) + " mm, matriz "
                + ch.get(CameraCharacteristics.SENSOR_INFO_PIXEL_ARRAY_SIZE) + ", ativa "
                + ch.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE));
        L("   estabilizador mecânico: " + (c.oisOn ? "tem" : "não tem") + (c.oisOff ? ", pode desligar" : ", não anuncia desligar"));
        L("   estabilização eletrônica: " + Arrays.toString(ch.get(CameraCharacteristics.CONTROL_AVAILABLE_VIDEO_STABILIZATION_MODES)));
        L("   faixas de fps do automático: " + Arrays.toString(ch.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES)));
        int[] cap = ch.get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES);
        L("   capacidades: " + nomesCapacidades(cap));
        if (!c.fisicas.isEmpty()) L("   câmeras físicas dentro dela: " + c.fisicas);
        Range<Float> zoom = Build.VERSION.SDK_INT >= 30 ? ch.get(CameraCharacteristics.CONTROL_ZOOM_RATIO_RANGE) : null;
        if (zoom != null) L("   zoom: " + zoom);
        Integer ts = ch.get(CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE);
        L("   relógio dos quadros: " + (ts != null && ts == CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE_REALTIME
                ? "REALTIME (mesmo do giroscópio)" : "UNKNOWN (sincronizar pelo movimento)"));
        StreamConfigurationMap map = ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
        if (map == null) { L("   (sem mapa de saídas)"); return; }
        for (Size s : new Size[]{new Size(1280, 720), new Size(1920, 1080), new Size(3840, 2160), new Size(4096, 2160)}) {
            long d = 0;
            try { d = map.getOutputMinFrameDuration(MediaRecorder.class, s); } catch (Exception ignored) { }
            L(String.format(Locale.US, "   vídeo %s: %s", s, d > 0 ? String.format(Locale.US, "até %.1f fps", 1e9 / d) : "não oferecido"));
        }
        Size[] hs = map.getHighSpeedVideoSizes();
        if (hs != null && hs.length > 0) {
            StringBuilder sb = new StringBuilder("   alta velocidade:");
            for (Size s : hs) sb.append(" ").append(s).append(Arrays.toString(map.getHighSpeedVideoFpsRangesFor(s)));
            L(sb.toString());
        } else {
            L("   alta velocidade: nenhuma");
        }
    }

    private static String nomesCapacidades(int[] cap) {
        if (cap == null) return "?";
        String[] n = {"BACKWARD_COMPATIBLE", "MANUAL_SENSOR", "MANUAL_POST_PROCESSING", "RAW", "PRIVATE_REPROCESSING",
                "READ_SENSOR_SETTINGS", "BURST_CAPTURE", "YUV_REPROCESSING", "DEPTH_OUTPUT", "CONSTRAINED_HIGH_SPEED_VIDEO",
                "MOTION_TRACKING", "LOGICAL_MULTI_CAMERA", "MONOCHROME", "SECURE_IMAGE_DATA", "SYSTEM_CAMERA",
                "OFFLINE_PROCESSING", "ULTRA_HIGH_RESOLUTION_SENSOR", "REMOSAIC_REPROCESSING", "DYNAMIC_RANGE_TEN_BIT",
                "STREAM_USE_CASE", "COLOR_SPACE_PROFILES"};
        StringBuilder sb = new StringBuilder();
        for (int c : cap) sb.append(c >= 0 && c < n.length ? n[c] : String.valueOf(c)).append(' ');
        return sb.toString().trim();
    }

    /** Câmera traseira com o maior ângulo de visão. */
    private String escolherPiloto() {
        String melhor = null;
        double fov = 0;
        for (Info c : cams.values()) {
            if (c.facing != CameraCharacteristics.LENS_FACING_BACK || !c.fisicas.isEmpty()) continue;
            if (c.fovDiag > fov) { fov = c.fovDiag; melhor = c.id; }
        }
        return melhor;
    }

    /** Câmera traseira com estabilizador mecânico e o maior sensor. */
    private String escolherFilmagem() {
        String melhor = null;
        double area = 0;
        for (Info c : cams.values()) {
            if (c.facing != CameraCharacteristics.LENS_FACING_BACK || !c.fisicas.isEmpty() || !c.oisOn) continue;
            Size px = c.ch.get(CameraCharacteristics.SENSOR_INFO_PIXEL_ARRAY_SIZE);
            double a = px == null ? 0 : (double) px.getWidth() * px.getHeight();
            if (a > area) { area = a; melhor = c.id; }
        }
        if (melhor == null && cams.containsKey("0")) melhor = "0";
        return melhor;
    }

    private String acharLogica(String a, String b) {
        if (a == null || b == null) return null;
        for (Info c : cams.values()) if (c.fisicas.contains(a) && c.fisicas.contains(b)) return c.id;
        for (Info c : cams.values()) if (c.fisicas.contains(a)) return c.id;
        return null;
    }

    // ---------------------------------------------------------------- utilidades de câmera

    private CameraDevice abrir(String id) throws Exception {
        final CameraDevice[] dev = new CameraDevice[1];
        final String[] erro = new String[1];
        final CountDownLatch ok = new CountDownLatch(1);
        cm.openCamera(id, camExec, new CameraDevice.StateCallback() {
            @Override public void onOpened(CameraDevice d) { dev[0] = d; ok.countDown(); }
            @Override public void onDisconnected(CameraDevice d) { erro[0] = "desconectada"; d.close(); ok.countDown(); }
            @Override public void onError(CameraDevice d, int e) { erro[0] = "erro " + e; d.close(); ok.countDown(); }
        });
        if (!ok.await(8, TimeUnit.SECONDS)) throw new Exception("câmera " + id + " não abriu em 8 s");
        if (dev[0] == null) throw new Exception("câmera " + id + " não abriu: " + erro[0]);
        return dev[0];
    }

    private CameraCaptureSession criarSessao(CameraDevice dev, int tipo, List<OutputConfiguration> outs) throws Exception {
        final CameraCaptureSession[] s = new CameraCaptureSession[1];
        final CountDownLatch ok = new CountDownLatch(1);
        SessionConfiguration sc = new SessionConfiguration(tipo, outs, camExec, new CameraCaptureSession.StateCallback() {
            @Override public void onConfigured(CameraCaptureSession x) { s[0] = x; ok.countDown(); }
            @Override public void onConfigureFailed(CameraCaptureSession x) { ok.countDown(); }
        });
        try {
            L("   o sistema diz que a combinação é suportada? " + dev.isSessionConfigurationSupported(sc));
        } catch (Exception e) {
            L("   o sistema não sabe dizer se a combinação é suportada (" + e.getClass().getSimpleName() + ")");
        }
        dev.createCaptureSession(sc);
        if (!ok.await(8, TimeUnit.SECONDS)) throw new Exception("sessão não configurou em 8 s");
        if (s[0] == null) throw new Exception("o sistema recusou a combinação (onConfigureFailed)");
        return s[0];
    }

    /** Gravador de vídeo de uma saída. */
    class Gravador {
        final MediaRecorder mr;
        final File arquivo;
        final String nome;
        boolean rodando;

        Gravador(String nome, Size tam, int fps, int bitrate) throws Exception {
            this.nome = nome;
            MediaRecorder m = null;
            File f = null;
            Exception ultimo = null;
            for (int enc : new int[]{MediaRecorder.VideoEncoder.HEVC, MediaRecorder.VideoEncoder.H264}) {
                try {
                    m = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(MainActivity.this) : new MediaRecorder();
                    f = new File(pasta, nome + (enc == MediaRecorder.VideoEncoder.HEVC ? "-hevc" : "-h264") + ".mp4");
                    m.setVideoSource(MediaRecorder.VideoSource.SURFACE);
                    m.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
                    m.setOutputFile(f.getAbsolutePath());
                    m.setVideoEncoder(enc);
                    m.setVideoSize(tam.getWidth(), tam.getHeight());
                    m.setVideoFrameRate(fps);
                    if (fps > 60) m.setCaptureRate(fps);
                    m.setVideoEncodingBitRate(bitrate);
                    m.prepare();
                    ultimo = null;
                    break;
                } catch (Exception e) {
                    ultimo = e;
                    if (m != null) m.release();
                    m = null;
                }
            }
            if (m == null) throw new Exception("gravador " + nome + " não preparou: " + ultimo);
            mr = m;
            arquivo = f;
        }

        Surface surface() { return mr.getSurface(); }

        void iniciar() { mr.start(); rodando = true; }

        void parar() {
            try { if (rodando) mr.stop(); } catch (RuntimeException e) { L("   " + nome + ": parada sem quadros (" + e.getMessage() + ")"); }
            mr.release();
            L(String.format(Locale.US, "   arquivo %s: %.1f MB", arquivo.getName(), arquivo.length() / 1e6));
        }
    }

    /** Conta os quadros e guarda o horário de cada um. */
    class Contador extends CameraCaptureSession.CaptureCallback {
        final List<Long> inicio = new ArrayList<>();
        Integer oisAplicado, estabEletronica;
        Long exposicao;
        int perdidos;

        @Override public void onCaptureStarted(CameraCaptureSession s, CaptureRequest r, long ts, long n) {
            synchronized (this) { inicio.add(ts); }
        }

        @Override public void onCaptureCompleted(CameraCaptureSession s, CaptureRequest r, TotalCaptureResult res) {
            oisAplicado = res.get(CaptureResult.LENS_OPTICAL_STABILIZATION_MODE);
            estabEletronica = res.get(CaptureResult.CONTROL_VIDEO_STABILIZATION_MODE);
            exposicao = res.get(CaptureResult.SENSOR_EXPOSURE_TIME);
        }

        @Override public void onCaptureFailed(CameraCaptureSession s, CaptureRequest r, android.hardware.camera2.CaptureFailure f) {
            perdidos++;
        }

        void relatar(String nome) throws IOException {
            List<Long> t;
            synchronized (this) { t = new ArrayList<>(inicio); }
            if (t.size() < 2) { L("   quadros: " + t.size() + " (nada gravado)"); return; }
            double dur = (t.get(t.size() - 1) - t.get(0)) / 1e9;
            double maior = 0;
            for (int i = 1; i < t.size(); i++) maior = Math.max(maior, (t.get(i) - t.get(i - 1)) / 1e6);
            L(String.format(Locale.US, "   quadros: %d em %.2f s = %.1f fps medidos; maior intervalo %.1f ms; falhas %d",
                    t.size(), dur, (t.size() - 1) / dur, maior, perdidos));
            L("   estabilizador mecânico aplicado: " + oisAplicado + " (0 desligado, 1 ligado); eletrônico: "
                    + estabEletronica + "; exposição: " + (exposicao == null ? "?" : String.format(Locale.US, "1/%.0f s", 1e9 / exposicao)));
            try (BufferedWriter w = new BufferedWriter(new FileWriter(new File(pasta, nome + "-quadros.csv")))) {
                w.write("quadro,inicio_ns\n");
                for (int i = 0; i < t.size(); i++) w.write(i + "," + t.get(i) + "\n");
            }
        }
    }

    /** Giroscópio e acelerômetro em CSV, com o mesmo relógio dos quadros (quando REALTIME). */
    class Movimento implements SensorEventListener {
        final SensorManager sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        BufferedWriter w;
        HandlerThread th;
        int nGiro;
        boolean ativo;

        void iniciar(String nome) throws IOException {
            w = new BufferedWriter(new FileWriter(new File(pasta, nome + "-movimento.csv")));
            w.write("tipo,t_ns,x,y,z\n");
            th = new HandlerThread("sensores");
            th.start();
            Handler h = new Handler(th.getLooper());
            Sensor g = sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
            Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (g != null) sm.registerListener(this, g, SensorManager.SENSOR_DELAY_FASTEST, h);
            if (a != null) sm.registerListener(this, a, SensorManager.SENSOR_DELAY_FASTEST, h);
            ativo = true;
        }

        @Override public void onSensorChanged(SensorEvent e) {
            String tipo = e.sensor.getType() == Sensor.TYPE_GYROSCOPE ? "giro" : "acel";
            if (e.sensor.getType() == Sensor.TYPE_GYROSCOPE) nGiro++;
            try {
                w.write(tipo + "," + e.timestamp + "," + e.values[0] + "," + e.values[1] + "," + e.values[2] + "\n");
            } catch (IOException ignored) { }
        }

        @Override public void onAccuracyChanged(Sensor s, int a) { }

        void parar(double segundos) {
            if (!ativo) return;
            ativo = false;
            sm.unregisterListener(this);
            th.quitSafely();
            try { w.close(); } catch (IOException ignored) { }
            L(String.format(Locale.US, "   giroscópio: %d leituras (~%.0f Hz)", nGiro, nGiro / segundos));
        }
    }

    // ---------------------------------------------------------------- 1 e 2: uma câmera

    /**
     * Grava uma saída.
     * @param abrirId câmera aberta (pode ser a lógica)
     * @param fisica  id físico da saída quando aberta pela lógica (ou null)
     * @param info    câmera cujas características valem para a saída
     */
    private void sessao(String nome, String abrirId, String fisica, String info, Size tam, int fps, int bitrate,
                        boolean altaVelocidade, Integer ois, int segundos) throws Exception {
        Info c = cams.get(info);
        if (altaVelocidade && c != null) {
            StreamConfigurationMap map = c.ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            boolean tem = false;
            if (map != null) for (Size s : map.getHighSpeedVideoSizes()) if (s.equals(tam)) {
                for (Range<Integer> r : map.getHighSpeedVideoFpsRangesFor(s)) if (r.getUpper() >= fps) tem = true;
            }
            L("   " + tam + " a " + fps + " fps na lista de alta velocidade: " + (tem ? "sim" : "NÃO (tentando assim mesmo)"));
        }
        Gravador g = new Gravador(nome, tam, fps, bitrate);
        CameraDevice dev = null;
        CameraCaptureSession s = null;
        Movimento mov = new Movimento();
        Contador cont = new Contador();
        try {
            dev = abrir(abrirId);
            OutputConfiguration oc = new OutputConfiguration(g.surface());
            if (fisica != null) oc.setPhysicalCameraId(fisica);
            List<OutputConfiguration> outs = new ArrayList<>();
            outs.add(oc);
            s = criarSessao(dev, altaVelocidade ? SessionConfiguration.SESSION_HIGH_SPEED : SessionConfiguration.SESSION_REGULAR, outs);
            CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            b.addTarget(g.surface());
            b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
            if (ois != null) {
                b.set(CaptureRequest.LENS_OPTICAL_STABILIZATION_MODE, ois);
                b.set(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE_OFF);
            }
            mov.iniciar(nome);
            if (altaVelocidade) {
                List<CaptureRequest> burst = ((CameraConstrainedHighSpeedCaptureSession) s).createHighSpeedRequestList(b.build());
                s.setRepeatingBurst(burst, cont, camHandler);
            } else {
                s.setRepeatingRequest(b.build(), cont, camHandler);
            }
            g.iniciar();
            Thread.sleep(segundos * 1000L);
            s.stopRepeating();
            mov.parar(segundos);
        } finally {
            mov.parar(segundos);
            if (s != null) s.close();
            if (dev != null) dev.close();
            g.parar();
        }
        cont.relatar(nome);
        Thread.sleep(800);
    }

    // ---------------------------------------------------------------- 3: as duas pela lógica

    private void juntasLogica(String nome, String logica, String filmar, String piloto, int fps, int segundos) throws Exception {
        Gravador gf = new Gravador(nome + "-filmar-4k", new Size(3840, 2160), fps, 60_000_000);
        Gravador gp = new Gravador(nome + "-pilotar-720p", new Size(1280, 720), fps, 12_000_000);
        CameraDevice dev = null;
        CameraCaptureSession s = null;
        Movimento mov = new Movimento();
        Contador cont = new Contador();
        try {
            dev = abrir(logica);
            OutputConfiguration of = new OutputConfiguration(gf.surface());
            if (!filmar.equals(logica)) of.setPhysicalCameraId(filmar);
            OutputConfiguration op = new OutputConfiguration(gp.surface());
            op.setPhysicalCameraId(piloto);
            List<OutputConfiguration> outs = new ArrayList<>();
            outs.add(of);
            outs.add(op);
            s = criarSessao(dev, SessionConfiguration.SESSION_REGULAR, outs);
            CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            b.addTarget(gf.surface());
            b.addTarget(gp.surface());
            b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
            mov.iniciar(nome);
            s.setRepeatingRequest(b.build(), cont, camHandler);
            gf.iniciar();
            gp.iniciar();
            Thread.sleep(segundos * 1000L);
            s.stopRepeating();
            mov.parar(segundos);
        } finally {
            mov.parar(segundos);
            if (s != null) s.close();
            if (dev != null) dev.close();
            gf.parar();
            gp.parar();
        }
        cont.relatar(nome);
        L("   (os fps de cada vídeo saem certinhos no PC com: ffprobe -count_frames)");
        Thread.sleep(800);
    }

    // ---------------------------------------------------------------- 4: separadas

    private void separadas(String piloto, String filmar) throws Exception {
        if (Build.VERSION.SDK_INT < 30) { L("   precisa de Android 11+"); return; }
        if (piloto == null || filmar == null) { L("   faltou escolher as câmeras"); return; }
        Set<Set<String>> conc = cm.getConcurrentCameraIds();
        boolean anunciado = false;
        for (Set<String> par : conc) if (par.contains(piloto) && par.contains(filmar)) anunciado = true;
        L("   o par " + piloto + " + " + filmar + " está nas combinações anunciadas? " + anunciado + " (tentando assim mesmo)");
        Gravador gf = new Gravador("separadas-filmar-4k60", new Size(3840, 2160), 60, 60_000_000);
        Gravador gp = new Gravador("separadas-pilotar-720p120", new Size(1280, 720), 120, 20_000_000);
        CameraDevice df = null, dp = null;
        CameraCaptureSession sf = null, sp = null;
        Contador cf = new Contador(), cp = new Contador();
        try {
            df = abrir(filmar);
            L("   câmera de filmar aberta");
            dp = abrir(piloto);
            L("   câmera de pilotar aberta ao mesmo tempo");
            List<OutputConfiguration> of = new ArrayList<>();
            of.add(new OutputConfiguration(gf.surface()));
            sf = criarSessao(df, SessionConfiguration.SESSION_REGULAR, of);
            List<OutputConfiguration> op = new ArrayList<>();
            op.add(new OutputConfiguration(gp.surface()));
            boolean hs = true;
            try {
                sp = criarSessao(dp, SessionConfiguration.SESSION_HIGH_SPEED, op);
            } catch (Exception e) {
                L("   120 fps em alta velocidade recusado junto com a outra (" + e.getMessage() + "); tentando 720p a 60");
                hs = false;
                gp.parar();
                gp = new Gravador("separadas-pilotar-720p60", new Size(1280, 720), 60, 12_000_000);
                op.clear();
                op.add(new OutputConfiguration(gp.surface()));
                sp = criarSessao(dp, SessionConfiguration.SESSION_REGULAR, op);
            }
            CaptureRequest.Builder bf = df.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            bf.addTarget(gf.surface());
            bf.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(60, 60));
            CaptureRequest.Builder bp = dp.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            bp.addTarget(gp.surface());
            int fpsP = hs ? 120 : 60;
            bp.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fpsP, fpsP));
            sf.setRepeatingRequest(bf.build(), cf, camHandler);
            if (hs) sp.setRepeatingBurst(((CameraConstrainedHighSpeedCaptureSession) sp).createHighSpeedRequestList(bp.build()), cp, camHandler);
            else sp.setRepeatingRequest(bp.build(), cp, camHandler);
            gf.iniciar();
            gp.iniciar();
            Thread.sleep(8000);
            sf.stopRepeating();
            sp.stopRepeating();
        } finally {
            if (sf != null) sf.close();
            if (sp != null) sp.close();
            if (df != null) df.close();
            if (dp != null) dp.close();
            gf.parar();
            gp.parar();
        }
        L("   filmar:");
        cf.relatar("separadas-filmar");
        L("   pilotar:");
        cp.relatar("separadas-pilotar");
    }
}
