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
import android.hardware.camera2.CameraAccessException;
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
import android.view.View;
import android.view.inputmethod.InputMethodManager;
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
 *  5. a câmera de zoom, que vai embaixo do drone: sozinha, junto com a de pilotar, e pelo zoom da câmera lógica.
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
    private volatile Transmissor tx;
    private WifiManager.WifiLock wifiLock;
    private PowerManager.WakeLock wakeLock;
    private Visual.Tecla btWifi;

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

    private Visual vis;
    private TextView abaPilotar, abaTestes;
    private LinearLayout pilotar, testes, situacao;
    private View riscoSituacao;
    private ScrollView rolo;
    private Visual.Linha lnVideo, lnNotebook, lnFilmagem, lnCalor, lnEspaco;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setContentView(montarTela());

        cm = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        HandlerThread ht = new HandlerThread("camera");
        ht.start();
        camHandler = new Handler(ht.getLooper());
        camExec = camHandler::post;

        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO}, 1);
        }
        escreverTela("Pronto.\nOpções que o campo aceita: " + OPCOES + "\n");
        // O app se reiniciou, por ordem da estação ou porque a câmera não voltava: recomeça o que fazia, sem ninguém tocar.
        long em = getSharedPreferences("wifi", MODE_PRIVATE).getLong("voltar_em", 0);
        voltou = em > 0 && Math.abs(System.currentTimeMillis() - em) < 60_000;
        if (em > 0) getSharedPreferences("wifi", MODE_PRIVATE).edit().remove("voltar_em").apply();
        if (voltou || modoDrone()) comecarSozinho(voltou ? 1000 : 5000);
    }

    /** Faixa do alto com as abas; embaixo, o que se mexe à esquerda e o que está acontecendo à direita. */
    private View montarTela() {
        vis = new Visual(this);
        abaPilotar = vis.aba("Pilotar", v -> abrirAba(true));
        abaTestes = vis.aba("Testes", v -> abrirAba(false));
        LinearLayout faixa = vis.fila(Visual.em(abaPilotar, -2, -1, 0, 0, 0, 0, 0), Visual.em(abaTestes, -2, -1, 0, 0, 0, 0, 0),
                Visual.em(new View(this), 0, 1, 1, 0, 0, 0, 0), Visual.em(teclaDrone(), -2, -1, 0, 0, vis.dp(7), vis.dp(12), vis.dp(7)));
        faixa.setBackgroundColor(Visual.CHAO);

        pilotar = moduloPilotar();
        testes = moduloTestes();

        lnVideo = vis.new Linha("Vídeo", false);
        lnNotebook = vis.new Linha("Notebook", false);
        lnFilmagem = vis.new Linha("Filmagem", false);
        lnCalor = vis.new Linha("Calor do celular", true);
        lnEspaco = vis.new Linha("Espaço livre", false);
        situacao = vis.coluna(lnVideo, lnNotebook, lnFilmagem, lnCalor, lnEspaco);
        tela = vis.texto("", 12, Visual.OSSO);
        tela.setTextIsSelectable(true);
        rolo = new ScrollView(this);
        rolo.addView(tela);
        riscoSituacao = vis.risco();
        LinearLayout direita = vis.modulo(situacao, Visual.em(riscoSituacao, -1, 1, 0, 0, vis.dp(6), 0, vis.dp(6)), Visual.em(rolo, -1, 0, 1, vis.dp(6), 0, vis.dp(6), 0));

        int f = vis.dp(10);
        LinearLayout meio = vis.fila(Visual.em(pilotar, 0, -1, 1.15f, f, f, 0, f), Visual.em(testes, 0, -1, 1.15f, f, f, 0, f), Visual.em(direita, 0, -1, 1, f, f, f, f));
        LinearLayout tudo = vis.coluna(Visual.em(faixa, -1, vis.dp(46), 0, 0, 0, 0, 0), Visual.em(vis.risco(), -1, 1, 0, 0, 0, 0, 0), Visual.em(meio, -1, 0, 1, 0, 0, 0, 0));
        abrirAba(true);
        return tudo;
    }

    private void abrirAba(boolean voo) {
        vis.marcarAba(abaPilotar, voo);
        vis.marcarAba(abaTestes, !voo);
        pilotar.setVisibility(voo ? View.VISIBLE : View.GONE);
        testes.setVisibility(voo ? View.GONE : View.VISIBLE);
        situacao.setVisibility(voo ? View.VISIBLE : View.GONE); // nos testes, o registro ganha a altura toda
        riscoSituacao.setVisibility(situacao.getVisibility());
        View foco = getCurrentFocus();
        if (foco instanceof EditText) {
            foco.clearFocus();
            ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(foco.getWindowToken(), 0);
        }
    }

    private LinearLayout moduloTestes() {
        Visual.Tecla bt = vis.new Tecla("Rodar todos os testes", "cerca de 2 min, com o celular parado");
        Visual.Tecla btFilmar = vis.new Tecla("Filmar anotando o movimento", "15 s por câmera, mexendo o celular");
        Visual.Tecla btUsb = vis.new Tecla("Verificar o rádio USB", "só lê, não transmite");
        bt.setOnClickListener(v -> {
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
                return;
            }
            v.setEnabled(false);
            new Thread(() -> {
                rodarTudo();
                runOnUiThread(() -> v.setEnabled(true));
            }, "testes").start();
        });
        btFilmar.setOnClickListener(v -> {
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
                return;
            }
            v.setEnabled(false);
            new Thread(() -> {
                filmarComMovimento(15);
                runOnUiThread(() -> v.setEnabled(true));
            }, "filmar").start();
        });
        btUsb.setOnClickListener(v -> new Thread(() -> RadioUsb.verificar(this, this::L), "usb").start());
        int f = vis.dp(10);
        ScrollView rola = new ScrollView(this);
        rola.addView(vis.coluna(Visual.em(vis.texto("Aponte a câmera para algo com detalhes. O resultado aparece ao lado e fica guardado no celular.", 15, Visual.FRACO), -1, -2, 0, 0, 0, 0, f),
                Visual.em(bt, -1, -2, 0, 0, 0, 0, f), Visual.em(btFilmar, -1, -2, 0, 0, 0, 0, f), Visual.em(btUsb, -1, -2, 0, 0, 0, 0, 0)));
        return vis.modulo(Visual.em(rola, -1, -1, 0, 0, 0, 0, 0));
    }

    /** Relógio da tela: só anda com ela à vista. */
    private final Handler relogio = new Handler(android.os.Looper.getMainLooper());
    private final Runnable tique = new Runnable() {
        @Override public void run() { pintar(); relogio.postDelayed(this, 500); }
    };
    @Override protected void onResume() { super.onResume(); relogio.removeCallbacks(tique); relogio.post(tique); }
    @Override protected void onPause() { relogio.removeCallbacks(tique); super.onPause(); }

    private Transmissor txVisto;
    private long quadrosVistos, tQuadro, tParado, tRitmo, qRitmo;
    /** Quadros por segundo que estão saindo de verdade; -1 = ainda não medido. */
    private double ritmo = -1;
    private Map<String, String> aparelho = new LinkedHashMap<>();

    /** Escreve na tela o que está acontecendo. Com o vídeo ligado, só lê o que já foi medido para a estação. */
    private void pintar() {
        long agora = SystemClock.elapsedRealtime();
        boolean ligado = vigia != null || tx != null || RadioWfb.ligado();
        Comandos k = cmd;
        Transmissor x = tx;
        long q = x == null ? 0 : x.total();
        if (x != txVisto) { ritmo = -1; tRitmo = 0; }
        if (x != txVisto || q != quadrosVistos) { txVisto = x; quadrosVistos = q; tQuadro = agora; }
        if (q > 0 && agora - tRitmo >= 2000) { // a primeira volta só marca o começo da conta
            if (tRitmo > 0) ritmo = (q - qRitmo) * 1000.0 / (agora - tRitmo);
            tRitmo = agora; qRitmo = q;
        }
        Map<String, String> e = k == null ? null : k.ultimo();
        if (e == null || e.size() < 3) { // o primeiro estado ainda não saiu, ou o vídeo está desligado
            if (agora - tParado > 2000) { tParado = agora; aparelho = new LinkedHashMap<>(); medirAparelho(aparelho); }
            e = aparelho;
        }
        lnVideo.mostrar(Resumo.video(ligado, q == 0 ? -1 : agora - tQuadro, tentativas, ritmo, e));
        lnNotebook.mostrar(Resumo.notebook(k != null, k == null ? -1 : k.haQuantoOuviu()));
        lnFilmagem.mostrar(Resumo.filmagem(e));
        lnCalor.mostrar(Resumo.calor(e));
        lnEspaco.mostrar(Resumo.espaco(e));
        String ip = edIp.getText().toString();
        btWifi.escrever(ligado ? "Parar o vídeo" : "Começar o vídeo", ligado && vigia == null ? "parando" : Resumo.destino(ip));
        btWifi.encher(!ligado);
        if (ligado != camposTravados) {
            camposTravados = ligado;
            campos.setAlpha(ligado ? 0.55f : 1);
            Visual.travar(campos, ligado);
        }
    }
    private boolean camposTravados;

    /** Bateria, calor e espaço, para a tela e para o estado mandado à estação. */
    private void medirAparelho(Map<String, String> m) {
        File onde = pasta != null ? pasta : getExternalFilesDir(null);
        if (onde != null) m.put("livre_gb", String.format(Locale.US, "%.1f", onde.getUsableSpace() / 1e9));
        m.put("termico", String.valueOf(((PowerManager) getSystemService(Context.POWER_SERVICE)).getCurrentThermalStatus()));
        android.content.Intent bat = registerReceiver(null, new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED));
        if (bat != null) {
            m.put("bat_c", String.format(Locale.US, "%.1f", bat.getIntExtra(android.os.BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0));
            m.put("bat_mv", String.valueOf(bat.getIntExtra(android.os.BatteryManager.EXTRA_VOLTAGE, 0)));
        }
    }

    // ---------------------------------------------------------------- atraso pelo Wi-Fi

    private EditText edIp, edExp, edOpc;
    private Visual.Escolha esFps, esFormato, esCamera;
    private LinearLayout campos;

    /** Comparações do vídeo de pilotar (Transmissor.Opcoes). */
    private static final String OPCOES = "foco=longe cam=0 chao=3 ltr faixas=2 fatias=4 mbps=8 decl=60 ir=30 preview semlote v:chave=valor";

    /** Duas peças lado a lado, do mesmo tamanho. */
    private LinearLayout par(View a, View b, int cima) {
        return Visual.em(vis.fila(Visual.em(a, 0, -2, 1, 0, 0, vis.dp(12), 0), Visual.em(b, 0, -2, 1, 0, 0, 0, 0)), -1, -2, 0, 0, cima, 0, 0);
    }

    private LinearLayout moduloPilotar() {
        SharedPreferences p = getSharedPreferences("wifi", MODE_PRIVATE);
        // Letras também ("radio", "wfb:<IP>"), sem corretor.
        edIp = vis.campo(p.getString("ip", ""), "IP do PC, radio ou wfb:IP", Visual.SEM_CORRETOR);
        esFps = vis.new Escolha(new String[]{"30", "60", "120"}, new String[]{"30", "60", "120"}, Resumo.fps(p.getString("fps", "60")));
        esFormato = vis.new Escolha(new String[]{"h264", "h265"}, new String[]{"H.264", "H.265"}, p.getBoolean("hevc", false) ? "h265" : "h264");
        esCamera = vis.new Escolha(new String[]{"direta", "logica"}, new String[]{"Direta", "Lógica 0,6x"}, "direta");
        edExp = vis.campo(p.getString("exp", ""), "automática", InputType.TYPE_CLASS_NUMBER);
        edOpc = vis.campo(p.getString("opc", ""), "nenhuma", Visual.SEM_CORRETOR); // a lista delas está em OPCOES
        campos = vis.coluna(par(vis.rotulo("Endereço do notebook", edIp), vis.rotulo("Opções", edOpc), 0),
                par(vis.rotulo("Quadros por segundo", esFps), vis.rotulo("Formato", esFormato), vis.dp(10)),
                par(vis.rotulo("Câmera", esCamera), vis.rotulo("Exposição (µs)", edExp), vis.dp(10)));
        ScrollView rola = new ScrollView(this);
        rola.addView(campos);
        btWifi = vis.new Tecla("Começar o vídeo", "");
        btWifi.setOnClickListener(v -> {
            if (vigia != null || tx != null || RadioWfb.ligado()) { new Thread(this::pararWifi, "parar").start(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
                return;
            }
            final String ip = edIp.getText().toString().trim();
            final int fps = Integer.parseInt(esFps.valor());
            if (ip.isEmpty()) { escreverTela("Digite o IP do PC (a janela do Spectre no notebook mostra qual é) ou \"radio\" para o EU2, ou \"wfb:<IP do PC>\" para o ar simulado.\n"); return; }
            final boolean pelaRadio = ip.startsWith("radio") || ip.startsWith("wfb:");
            final RadioWfb.Config rc;
            try { rc = pelaRadio ? RadioWfb.Config.ler(ip) : null; } catch (NumberFormatException e) { escreverTela("use radio, radio:canal, radio:canal:mcs ou wfb:IP:mcs\n"); return; }
            final boolean hevc = esFormato.valor().equals("h265"), zoom = esCamera.valor().equals("logica");
            final String expTxt = edExp.getText().toString().trim();
            final int exp;
            try { exp = expTxt.isEmpty() ? 0 : Integer.parseInt(expTxt); } catch (NumberFormatException e) { escreverTela("exposição inválida\n"); return; }
            final String opcTxt = edOpc.getText().toString().trim();
            final Transmissor.Opcoes op;
            try { op = Transmissor.Opcoes.ler(opcTxt); } catch (IllegalArgumentException e) { escreverTela(e.getMessage() + "\n"); return; }
            p.edit().putString("ip", ip).putString("fps", String.valueOf(fps)).putBoolean("hevc", hevc).putString("exp", expTxt)
                    .putString("opc", opcTxt).apply();
            final Ligacao lig = new Ligacao();
            // Pelo rádio, o vídeo e os comandos usam 127.0.0.1 (ver RadioWfb).
            lig.ip = pelaRadio ? "127.0.0.1" : ip;
            lig.ipHorarios = pelaRadio ? rc.ip : ip;
            lig.rc = rc; lig.piloto = new Piloto(fps, hevc); lig.logica = zoom; lig.exp = exp; lig.op = op;
            lig.sozinho = comecandoSozinho;
            vigia = new Thread(() -> comecarWifi(lig), "video");
            vigia.start();
            pintar();
        });
        return vis.modulo(Visual.em(rola, -1, 0, 1, 0, 0, 0, 0), Visual.em(btWifi, -1, -2, 0, 0, vis.dp(10), 0, 0));
    }

    /** O que foi pedido na tela, guardado para religar igual. */
    private static class Ligacao {
        /** Para onde vai o vídeo. */
        String ip;
        /** Para onde vão os horários de cada quadro (null = junto do vídeo). */
        String ipHorarios;
        /** null = Wi-Fi direto, sem o WFB-ng. */
        RadioWfb.Config rc;
        int exp;
        boolean logica;
        /** Quadros por segundo, formato e se o vídeo está ligado: a estação pode mudar. */
        Piloto piloto;
        /** Ninguém apertou o botão: o modo drone começou ou voltou por conta própria. */
        boolean sozinho;
        Transmissor.Opcoes op;
    }

    /** Linha que liga o vídeo e toma conta dele; null = ninguém pediu vídeo. */
    private volatile Thread vigia;
    /** Quantas vezes o vídeo já foi ligado desde a última imagem firme, para a tela. */
    private volatile int tentativas;
    private final Object travaVideo = new Object();

    private void comecarWifi(Ligacao lig) {
        synchronized (travaVideo) {
            if (vigia != Thread.currentThread() || !preparar(lig)) return; // mandaram parar antes de começar
        }
        vigiar(lig);
    }

    private boolean preparar(Ligacao lig) {
        String nome = "wifi-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(new Date());
        pasta = new File(getExternalFilesDir(null), nome);
        //noinspection ResultOfMethodCallIgnored
        pasta.mkdirs();
        try {
            log = new BufferedWriter(new FileWriter(new File(pasta, "resultado.txt")));
        } catch (IOException e) {
            escreverTela("Não consegui criar o arquivo de resultado: " + e + "\n");
        }
        L("Vídeo de pilotar — " + nome + " — " + Build.MODEL + ", Android " + Build.VERSION.RELEASE);
        try {
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            wifiLock = wm.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "spectre");
            wifiLock.acquire();
            wakeLock = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "spectre:wifi");
            wakeLock.acquire(30 * 60 * 1000L);
            // Antes de abrir o canal, para o primeiro estado já sair certo.
            guardar(ajustes().aoLigar(lig.op.foco, lig.sozinho));
            if (ajustes().volume >= 0) volume(ajustes().volume);
            L("Ajustes: " + ajustes());
            // Antes do canal: o pedido de gravar pode chegar (ou voltar de uma queda) antes de o vídeo de pilotar abrir.
            if (cams.isEmpty()) preencherSemDescrever();
            chaoPedida = lig.op.chao;
            if (ajustes().chao() && escolherChao() == null) guardar(ajustes().com(java.util.Collections.singletonMap("filma", "frente"))); // a de zoom sumiu (cabo solto): filma com a principal
            L("Câmera do chão: " + (escolherChao() == null ? "nenhuma com zoom neste celular" : escolherChao()));
            // Canal de comandos da NETRUNNER (porta 5604): gravar/parar a câmera de filmar e estado a cada 500 ms.
            // Fica de pé mesmo quando o vídeo cai. Pelo rádio, os comandos chegam do decifrador local e as respostas
            // vão para a entrada do transmissor.
            cmd = lig.rc != null ? new Comandos(5604, java.net.InetAddress.getByName("127.0.0.1"), 5605, true, new Filmagem())
                    : new Comandos(5604, java.net.InetAddress.getByName(lig.ip), 5604, new Filmagem());
            falante = new Falante(this, this::L);
            cmd.voz = falante;
            piloto = lig.piloto;
            cmd.ajuste = new DaEstacao(filmagem, lig.piloto);
            L("Comandos: no PC, node software\\spectre-camera-teste\\pc\\comandos.mjs --celular <IP deste celular> (tecla g grava, v fala)");
            L("Abra no PC: software\\spectre-camera-teste\\pc\\receber.ps1" + (lig.piloto.hevc() ? " -Hevc" : "") + (lig.op.ltr > 0 ? " -Ltr" : "") + (lig.op.faixas > 1 ? " -Faixas " + lig.op.faixas : ""));
        } catch (Exception e) {
            L("ERRO: " + e);
            pararWifi();
            return false;
        }
        SharedPreferences p = getSharedPreferences("wifi", MODE_PRIVATE);
        if ((modoDrone() || voltou) && Vigia.retomar(System.currentTimeMillis(), p.getLong("gravando_em", 0))) {
            L("O app caiu gravando: volta a gravar.");
            filmagem.insistir = true;
            cmd.pedir(true);
        }
        return true;
    }

    /** Liga o vídeo e, daí em diante, religa sozinho o que cair e obedece à estação, até alguém mandar parar no celular. */
    private void vigiar(Ligacao lig) {
        final Thread eu = Thread.currentThread();
        final Piloto pl = lig.piloto;
        Vigia v = new Vigia();
        for (int vez = 0; vigia == eu; ) {
            boolean semRadio = lig.rc != null && !RadioWfb.ligado();
            Transmissor x = tx;
            Piloto.Acao quer = pl.proxima(x != null);
            if (quer == Piloto.Acao.LIGAR) {
                L("Vídeo de pilotar pela estação: " + pl.texto());
                religar(lig, semRadio, vez++, eu);
                v = new Vigia();
                v.ligou(SystemClock.elapsedRealtime());
                continue;
            }
            if (quer == Piloto.Acao.PARAR) {
                synchronized (travaVideo) {
                    if (vigia != eu) return;
                    fecharVideo();
                }
                x = null;
                L("Vídeo de pilotar parado pela estação. Os comandos continuam ligados.");
                v = new Vigia();
                v.ligou(SystemClock.elapsedRealtime());
            }
            if (x != null && pl.viu(x.total())) guardarPiloto(pl);
            long agora = SystemClock.elapsedRealtime();
            // Com o vídeo parado pela estação, só o rádio precisa estar de pé: é por ele que chega a ordem de ligar.
            long quadros = semRadio ? -1 : !pl.ligado() ? agora : x == null || x.caiu() ? -1 : x.total();
            Vigia.Acao a = v.olhar(agora, quadros);
            if (semRadio && RadioWfb.pedindo()) a = Vigia.Acao.NADA; // esperando o toque na tela
            if (a == Vigia.Acao.RELIGAR) {
                if (!semRadio && pl.voltar()) {
                    L("Não saiu imagem com o que a estação pediu. Voltando a " + pl.texto() + ".");
                    v = new Vigia();
                } else if (vez > 0) L("O vídeo caiu (" + (semRadio ? "rádio" : x == null ? "não abriu" : x.caiu() ? "câmera ou compressor" : "sem imagem") + "). Religando, tentativa " + v.falhas() + ".");
                religar(lig, semRadio, vez++, eu);
                v.ligou(SystemClock.elapsedRealtime());
            } else if (a == Vigia.Acao.REINICIAR) {
                if (modoDrone()) { L("Nada religou o vídeo: reiniciando o app."); reiniciarApp(); return; }
                L("Não consegui religar o vídeo. Parei de tentar.");
                pararWifi();
                return;
            }
            Filmagem f = filmagem;
            if (f != null) f.vigiar(SystemClock.elapsedRealtime());
            tentativas = v.falhas();
            try { pl.esperar(500); } catch (InterruptedException e) { return; }
        }
    }

    /** O que a estação pediu deu imagem: vale também depois de reiniciar, e a tela do app mostra. */
    private void guardarPiloto(Piloto pl) {
        final String fps = String.valueOf(pl.fps());
        final boolean hevc = pl.hevc();
        getSharedPreferences("wifi", MODE_PRIVATE).edit().putString("fps", fps).putBoolean("hevc", hevc).apply();
        runOnUiThread(() -> { esFps.marcar(fps); esFormato.marcar(hevc ? "h265" : "h264"); });
    }

    /** Só com travaVideo. */
    private void fecharVideo() {
        Comandos k = cmd;
        if (k != null) k.retorno = null;
        if (tx != null) { tx.parar(); tx = null; }
    }

    /** null = ninguém ligou o vídeo. */
    private volatile Piloto piloto;

    /** Reparte o que a estação pede entre a câmera de filmar, o vídeo de pilotar e o próprio app. */
    private final class DaEstacao implements Comandos.Ajuste {
        private final Filmagem f;
        private final Piloto pl;
        DaEstacao(Filmagem f, Piloto pl) { this.f = f; this.pl = pl; }

        @Override public String ajustar(Map<String, String> pedidos) {
            Map<String, String> video = new LinkedHashMap<>(), filme = new LinkedHashMap<>();
            String reinicio = null;
            for (Map.Entry<String, String> p : pedidos.entrySet()) {
                if (Piloto.meu(p.getKey())) video.put(p.getKey(), p.getValue());
                else if (p.getKey().equals("reiniciar")) reinicio = p.getValue();
                else filme.put(p.getKey(), p.getValue());
            }
            if (reinicio != null && !reinicio.matches("[0-9]{1,16}")) return "reiniciar";
            String erro = Piloto.errado(video);
            if (erro == null && !filme.isEmpty()) erro = f.ajustar(filme);
            if (erro != null) return erro;
            pl.pedir(video);
            SharedPreferences p = getSharedPreferences("wifi", MODE_PRIVATE);
            // O pedido chega repetido até a resposta passar, e a resposta pode se perder: cada número reinicia uma vez só.
            if (reinicio != null && !reinicio.equals(p.getString("reinicio", null))) {
                p.edit().putString("reinicio", reinicio).commit();
                L("Reiniciando o app por ordem da estação.");
                new Thread(() -> { SystemClock.sleep(500); reiniciarApp(); }, "reiniciar").start(); // dá tempo de responder
            }
            return null;
        }

        @Override public String atuais() { return f.atuais() + " " + pl.texto(); }
    }

    private void religar(Ligacao lig, boolean semRadio, int vez, Thread eu) {
        synchronized (travaVideo) {
            if (vigia != eu) return; // mandaram parar enquanto esperava
            try {
                fecharVideo();
                if (semRadio) {
                    RadioWfb.desligar();
                    RadioWfb.ligar(this, lig.rc, this::L, () -> { });
                    if (!RadioWfb.ligado()) return;
                }
                if (!lig.piloto.ligado()) return;
                File onde = vez == 0 ? pasta : new File(pasta, "religada-" + vez);
                //noinspection ResultOfMethodCallIgnored
                onde.mkdirs();
                abrirVideo(lig, onde);
            } catch (Throwable e) {
                L("ERRO: " + e);
                if (tx != null) { tx.parar(); tx = null; }
            }
        }
    }

    private void abrirVideo(Ligacao lig, File onde) throws Exception {
        Transmissor.Opcoes op = lig.op;
        if (cams.isEmpty()) preencherSemDescrever();
        String piloto = op.camera != null ? op.camera : escolherPiloto();
        if (op.camera != null && !cams.containsKey(op.camera)) throw new Exception("não existe a câmera " + op.camera + "; tem " + cams.keySet());
        if (piloto == null) throw new Exception("não achei a câmera de pilotar");
        Info c = cams.get(piloto);
        String abrir = piloto, fisica = null;
        Float zoom = null;
        if (lig.logica) {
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
        int fps = lig.piloto.fps();
        boolean alta = fps > 60 && !op.semLote;
        // Pelo WFB-ng, 12 Mbps com a correção de erros enchem o ar em MCS 3 (docs/09): lá fica em 8 mesmo a 120 fps.
        int bitrate = op.mbps > 0 ? op.mbps * 1_000_000 : alta && lig.rc == null ? 12_000_000 : 8_000_000;
        tx = new Transmissor(cm, camHandler, camExec, this::L);
        tx.iniciar(abrir, fisica, zoom, 1280, 720, fps, alta, lig.piloto.hevc(), bitrate, lig.ip, lig.ipHorarios == null ? lig.ip : lig.ipHorarios, 5600, realtime, onde, lig.exp, 800, op);
        Integer giro = c.ch.get(CameraCharacteristics.SENSOR_ORIENTATION);
        tx.apontar((SensorManager) getSystemService(Context.SENSOR_SERVICE), c.fovH, giro == null ? 90 : giro);
        Comandos k = cmd;
        if (k != null) k.retorno = tx.retorno();
    }

    private void pararWifi() {
        vigia = null;
        synchronized (travaVideo) {
            if (cmd != null) {
                cmd.parar();
                cmd = null;
                // Parar o modo Wi-Fi é decisão de quem está com o celular na mão: fecha o arquivo direito.
                if (filmagem != null) filmagem.gravar(false);
                filmagem = null;
            }
            piloto = null;
            if (falante != null) { falante.parar(); falante = null; }
            if (tx != null) { tx.parar(); tx = null; }
            if (RadioWfb.ligado()) RadioWfb.desligar();
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
            wifiLock = null; wakeLock = null;
            try { if (log != null) log.close(); } catch (IOException ignored) { }
            log = null;
        }
        runOnUiThread(this::pintar);
    }

    // ---------------------------------------------------------------- modo drone

    private boolean modoDrone() { return getSharedPreferences("wifi", MODE_PRIVATE).getBoolean("drone", false); }

    /**
     * Modo drone: o app vira a tela inicial (o Android o abre ao ligar o celular e o reabre se cair) e o vídeo começa
     * sozinho com os últimos ajustes. Só para o celular do drone, sem senha de bloqueio.
     */
    private Visual.Tecla teclaDrone() {
        Visual.Tecla b = vis.new Tecla("", "");
        b.pequena();
        Runnable texto = () -> { b.escrever(modoDrone() ? "Modo drone ligado" : "Modo drone desligado", ""); b.encher(modoDrone()); };
        texto.run();
        b.setOnClickListener(v -> {
            boolean liga = !modoDrone();
            getSharedPreferences("wifi", MODE_PRIVATE).edit().putBoolean("drone", liga).apply();
            getPackageManager().setComponentEnabledSetting(new android.content.ComponentName(getPackageName(), MainActivity.class.getPackage().getName() + ".TelaInicial"),
                    liga ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            texto.run();
            if (!liga) { escreverTela("Modo drone desligado. O vídeo não começa mais sozinho.\n"); return; }
            escreverTela("Modo drone ligado. Escolha \"Spectre câmeras\" como tela inicial. Ao abrir, o vídeo começa em 5 s com os ajustes desta tela"
                    + " (com \"radio\", TRANSMITE: antenas sempre no lugar). O celular não pode ter senha de bloqueio.\n");
            try { startActivity(new android.content.Intent(android.provider.Settings.ACTION_HOME_SETTINGS)); } catch (RuntimeException e) { escreverTela("Abra os ajustes de tela inicial na mão: " + e + "\n"); }
        });
        return b;
    }

    /** Só a linha da tela usa: diz ao botão que ninguém o apertou. */
    private boolean comecandoSozinho;

    /** O app acabou de se reiniciar sozinho (ver reiniciarApp). */
    private boolean voltou;

    private void comecarSozinho(int espera) {
        setShowWhenLocked(true);
        setTurnScreenOn(true);
        escreverTela(voltou ? "O app reiniciou: o vídeo volta sozinho.\n" : "Modo drone: o vídeo começa em 5 s. Para impedir, desligue o modo drone.\n");
        tela.postDelayed(() -> { 
            if (!(voltou || modoDrone()) || vigia != null || isDestroyed()) return;
            comecandoSozinho = true;
            try { btWifi.performClick(); } finally { comecandoSozinho = false; }
        }, espera);
    }

    /**
     * Último recurso: às vezes só um processo novo solta a câmera. A gravação é fechada antes, mas sem esperar para sempre:
     * a câmera pode estar travada, e é por isso que se reinicia. O app volta com o vídeo e, se gravava, gravando.
     */
    private void reiniciarApp() {
        final Filmagem f = filmagem;
        if (f != null) {
            Thread t = new Thread(f::fecharArquivos, "fechar");
            t.start();
            try { t.join(3000); } catch (InterruptedException ignored) { }
        }
        getSharedPreferences("wifi", MODE_PRIVATE).edit().putLong("voltar_em", System.currentTimeMillis()).commit();
        try { if (log != null) log.close(); } catch (IOException ignored) { }
        startActivity(android.content.Intent.makeRestartActivityTask(new android.content.ComponentName(this, MainActivity.class)));
        Runtime.getRuntime().exit(0);
    }

    @Override
    protected void onDestroy() {
        new Thread(this::pararWifi, "parar").start(); // pode esperar a câmera; não segura a tela
        super.onDestroy();
    }

    // ---------------------------------------------------------------- gravação comandada pela NETRUNNER

    private volatile Comandos cmd;
    private Filmagem filmagem;
    private volatile Falante falante;

    /**
     * Câmera de filmar no melhor vídeo que ela sustenta (até 4K a 60 fps), com o estabilizador do jeito que o sistema
     * escolher, gravando enquanto a câmera de pilotar transmite. Abre só quando chega "gravar=1" e fecha no "gravar=0".
     * Grava em pedaços de PEDACO segundos: se a energia faltar, só o último se perde.
     * Se o sistema não deixar as duas abertas juntas, o erro volta para a estação (o teste 4 mede isso antes).
     */
    class Filmagem implements Comandos.Executor, Comandos.Ajuste {
        private CameraDevice dev;
        private CameraCaptureSession s;
        private static final int PEDACO = 10;
        private GravadorPedacos g;
        private Movimento mov;
        private Contador cont;
        private GravadorSom som;
        /** Pedido em uso pela câmera, para mudar o foco sem parar a gravação. */
        private CaptureRequest.Builder pedido;
        private Info camera;
        private String video;
        private Luz luz;
        /** Quem mexe no pedido em uso. Separada da trava da gravação, que pode estar esperando a câmera. */
        private final Object travaPedido = new Object();
        private long inicio, vistos, tVistos, tAnotado;
        private int n;
        /** A estação quer gravação. Se ela morrer sozinha, `motivo` diz por quê e vigiar() tenta de novo. */
        private boolean quer;
        /** O próximo pedido de gravar é do app, voltando de uma queda: se falhar, vigiar() continua tentando. */
        volatile boolean insistir;
        private String motivo;
        private Vigia vig = new Vigia();
        private static final long ESPACO_MINIMO = 300_000_000L;
        private final Calor calor = new Calor();
        private int termico;
        /** O vídeo de pilotar que já recebeu a qualidade menor (ele pode ter sido religado). */
        private Transmissor reduzido;
        /** Enquanto troca de câmera, o estado que a estação recebe: a troca segura a trava por uns 2 s, e sem notícia ela daria o celular por perdido. */
        private volatile Map<String, String> trocando;

        Filmagem() { filmagem = this; }

        @Override public synchronized String gravar(boolean ligar) {
            if (ligar == quer) return null;
            calor.novaGravacao(SystemClock.elapsedRealtime());
            if (!ligar) {
                quer = false;
                fecharArquivos();
                getSharedPreferences("wifi", MODE_PRIVATE).edit().remove("gravando_em").apply();
                return null;
            }
            String erro = abrirArquivos();
            quer = erro == null || insistir;
            insistir = false;
            motivo = erro;
            if (erro != null) L("Não consegui gravar: " + erro);
            vig = new Vigia();
            vig.ligou(SystemClock.elapsedRealtime());
            return quer ? null : erro;
        }

        /** Religa a gravação que morreu sozinha, sem mexer no vídeo de pilotar. */
        synchronized void vigiar(long agora) {
            vigiarCalor(agora);
            if (!quer || calor.parouFilme()) return;
            if (pasta.getUsableSpace() < ESPACO_MINIMO) { // fecha antes de encher, para o último pedaço se salvar
                if (g != null) { L("Pouco espaço: gravação fechada."); fecharArquivos(); }
                motivo = "sem_espaco";
                return;
            }
            if (g != null && g.falha() != null) motivo = g.falha();
            if (vig.olhar(agora, g == null || g.falha() != null ? -1 : g.quadros()) == Vigia.Acao.RELIGAR) {
                L("A gravação parou sozinha (" + (motivo == null ? "sem quadros" : motivo) + "). Abrindo outra.");
                fecharArquivos();
                motivo = abrirArquivos();
                vig.ligou(SystemClock.elapsedRealtime());
            }
            if (g != null && agora - tAnotado > 5000) { // para voltar gravando se o app cair
                tAnotado = agora;
                getSharedPreferences("wifi", MODE_PRIVATE).edit().putLong("gravando_em", System.currentTimeMillis()).apply();
            }
        }

        /** Diminui o que for preciso para o celular não travar de quente (ver Calor.java). */
        private void vigiarCalor(long agora) {
            int t = ((PowerManager) getSystemService(Context.POWER_SERVICE)).getCurrentThermalStatus();
            if (t != termico) L("Calor: nível " + termico + " -> " + t + (g == null ? "" : ", gravando " + video + " há " + (agora - inicio) / 1000 + " s"));
            termico = t;
            String id = quemFilma();
            Info c = id == null ? null : cams.get(id);
            boolean haMenor = t >= 3 && c != null && calor.degraus() < Calor.menores(modosDeVideo(c, ajustes()));
            Calor.Acao a = calor.olhar(agora, t, g != null, haMenor);
            if (a != Calor.Acao.NADA) L("Calor: " + a);
            if (a == Calor.Acao.FILME_MENOR || a == Calor.Acao.PARAR_FILME) fecharArquivos();
            if (a == Calor.Acao.PARAR_FILME) motivo = "calor";
            if (a == Calor.Acao.FILME_MENOR || a == Calor.Acao.RETOMAR_FILME && quer) {
                motivo = abrirArquivos();
                vig.ligou(SystemClock.elapsedRealtime());
            }
            Transmissor x = tx, alvo = calor.pilotoMenor() ? x : null;
            if (x != null && reduzido != alvo) x.qualidade(alvo != null);
            reduzido = alvo;
        }

        synchronized void fecharArquivos() {
            if (g == null) return;
                double seg = (SystemClock.elapsedRealtime() - inicio) / 1000.0;
                try { if (s != null) { s.stopRepeating(); s.close(); } } catch (Exception ignored) { }
                if (dev != null) dev.close();
                if (mov != null) mov.parar(seg);
                g.parar();
                cont.fechar();
                if (som != null) som.parar();
                som = null;
                L(String.format(Locale.US, "Gravação fechada (%.0f s)", seg));
                s = null; dev = null; g = null; mov = null; cont = null; pedido = null; camera = null; luz = null; tempoPedido = false;
        }

        /** Abre a câmera e começa um arquivo novo; devolve o motivo do erro (sem espaços) ou null. */
        private String abrirArquivos() {
            final Ajustes aj = ajustes();
            String id = quemFilma();
            if (id == null) return "sem_camera_de_filmar";
            try {
                String nome = String.format(Locale.US, "voo-filmar-%02d", ++n);
                Info c = cams.get(id);
                int[] m = c == null ? null : Calor.escolher(modosDeVideo(c, aj), calor.degraus());
                if (m == null) return "sem_tamanho_de_video";
                Size tam = new Size(m[0], m[1]);
                Range<Integer> fps = new Range<>(m[2], m[2]);
                while (new File(pasta, nome + "-pedacos.csv").exists()) nome = String.format(Locale.US, "voo-filmar-%02d", ++n); // o app pode ter reaberto
                final String nomeFinal = nome;
                g = new GravadorPedacos(pasta, nome, tam, m[2], m[1] > 1080 ? 60_000_000 : 25_000_000, PEDACO, MainActivity.this::L);
                // Câmera que só existe dentro da lógica abre por ela, como em abrirVideo.
                String logica = Arrays.asList(cm.getCameraIdList()).contains(id) ? null : acharLogica(id, id);
                dev = abrir(logica == null ? id : logica);
                OutputConfiguration saida = new OutputConfiguration(g.surface());
                if (logica != null) saida.setPhysicalCameraId(id);
                List<OutputConfiguration> outs = new ArrayList<>();
                outs.add(saida);
                CaptureRequest.Builder sp = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
                sp.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, fps);
                s = criarSessao(dev, SessionConfiguration.SESSION_REGULAR, outs, sp.build());
                CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
                b.addTarget(g.surface());
                b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, fps);
                travarFoco(b, c);
                Range<Integer> iso = c.ch.get(CameraCharacteristics.SENSOR_INFO_SENSITIVITY_RANGE);
                luz = new Luz(aj.limiteNs(), aj.corTravada(), iso == null ? 100 : iso.getLower());
                mov = new Movimento();
                mov.iniciar(nome);
                cont = new Contador();
                cont.filma = aj.filma;
                cont.anotar(nome);
                cont.vigiarPerdas(nome, m[2], g::quadros);
                final Contador ct = cont;
                cont.aoEstabilizar = () -> { try { ct.camera(nomeFinal, c, tam, m[2]); } catch (IOException e) { L("   sem o arquivo da câmera: " + e); } };
                final CameraCaptureSession sessao = s;
                final Luz lz = luz;
                cont.aoReceber = (r) -> {
                    Long ts = r.get(CaptureResult.SENSOR_TIMESTAMP), exp = r.get(CaptureResult.SENSOR_EXPOSURE_TIME);
                    Integer i = r.get(CaptureResult.SENSOR_SENSITIVITY), awb = r.get(CaptureResult.CONTROL_AWB_STATE);
                    if (ts == null || exp == null || i == null || !lz.resultado(ts, exp, i, awb == null ? 0 : awb)) return;
                    try { refazer(sessao, b, lz, ct); } catch (CameraAccessException | IllegalStateException e) { return; } // a gravação está fechando
                    L(String.format(Locale.US, "   luz: %s, cor %s (branco %s); a câmera estava em 1/%.0f s, ISO %d", lz.ignorou() ? "a câmera não aceita limitar o borrão" : lz.exposicaoFixa() > 0 ? "tempo limitado" : "tempo automático",
                            lz.corTravada() ? "travada" : "automática", r.get(CaptureResult.COLOR_CORRECTION_GAINS), 1e9 / exp, i));
                };
                g.iniciar();
                s.setRepeatingRequest(b.build(), cont, camHandler);
                pedido = b;
                camera = c;
                video = m[1] + "p" + m[2];
                inicio = tVistos = SystemClock.elapsedRealtime();
                vistos = 0;
                som = new GravadorSom(MainActivity.this, pasta, nome, MainActivity.this::L); // por último: não atrasa a câmera nem a derruba
                L("Gravando " + nome + " (câmera " + id + (aj.chao() ? ", a do chão, " : ", ") + tam + " a " + m[2] + " fps, pedaços de " + PEDACO + " s) por pedido da estação");
                return null;
            } catch (Exception e) {
                L("Gravação não começou: " + e);
                try { if (s != null) s.close(); } catch (Exception ignored) { }
                if (dev != null) dev.close();
                if (mov != null) mov.parar(1);
                if (g != null) g.parar();
                if (cont != null) cont.fechar();
                s = null; dev = null; g = null; mov = null; cont = null;
                String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                return m.replaceAll("[^A-Za-z0-9_.:-]+", "_");
            }
        }

        /**
         * Passa a filmar com a outra câmera. Gravando, fecha o arquivo e abre outro na câmera nova, sem tocar no vídeo de
         * pilotar; se ela não abrir, volta à que estava, para não ficar sem filmar.
         */
        private String trocarCamera(Ajustes novo) {
            if (novo.chao() && escolherChao() == null) { L("Este celular não tem câmera de zoom para filmar o chão."); return "filma"; }
            Ajustes antes = ajustes();
            guardar(novo);
            if (g == null) return null;
            Map<String, String> m = estado();
            m.put("falha", "abrindo");
            trocando = m;
            long t0 = SystemClock.elapsedRealtime();
            try {
                fecharArquivos();
                motivo = abrirArquivos();
                if (motivo != null) {
                    L("A outra câmera não abriu (" + motivo + "). Voltando à que estava.");
                    guardar(antes);
                    motivo = abrirArquivos();
                    return "filma";
                }
                L("Troca de câmera: " + (SystemClock.elapsedRealtime() - t0) + " ms sem filmar");
                return null;
            } finally {
                vig.ligou(SystemClock.elapsedRealtime());
                trocando = null;
            }
        }

        /** Ajuste mandado pela estação. Foco e volume mudam na hora; a qualidade, na próxima gravação. */
        @Override public synchronized String ajustar(Map<String, String> pedidos) {
            final Ajustes novo;
            try { novo = ajustes().com(pedidos); } catch (IllegalArgumentException e) { return e.getMessage(); }
            boolean troca = novo.chao() != ajustes().chao();
            if (troca) { // a câmera nova já abre com o resto do pedido
                String erro = trocarCamera(novo);
                if (erro != null) return erro;
            }
            if (!troca && pedidos.containsKey("foco")) {
                String id = quemFilma();
                Info c = camera != null ? camera : id == null ? null : cams.get(id);
                if (c != null && novo.dioptrias() >= 0 && Float.isNaN(dioptrias(c, novo.dioptrias()))) return "foco_fixo";
                if (g != null && s != null && pedido != null) {
                    try {
                        synchronized (travaPedido) { focar(pedido, c, novo.dioptrias()); }
                        refazer(s, pedido, luz, cont);
                    } catch (Exception e) {
                        L("O foco não mudou: " + e);
                        return "camera";
                    }
                }
            }
            if (!troca && g != null && s != null && pedido != null && (pedidos.containsKey("cor") || pedidos.containsKey("borrao"))) {
                if (pedidos.containsKey("cor")) luz.travarCor(novo.corTravada()); // repetir "travada" mede de novo
                if (pedidos.containsKey("borrao")) luz.limitar(novo.limiteNs());
                try { refazer(s, pedido, luz, cont); } catch (Exception e) { L("A luz não mudou: " + e); return "camera"; }
            }
            if (pedidos.containsKey("vol") && !volume(novo.volume)) return "vol";
            guardar(novo);
            L("Ajustes pela estação: " + novo + (g != null && pedidos.containsKey("quali") ? " (a qualidade vale na próxima gravação)" : ""));
            return null;
        }

        /** Põe no pedido em uso o que a luz decidiu e manda à câmera, sem parar a gravação. */
        private void refazer(CameraCaptureSession sessao, CaptureRequest.Builder b, Luz l, Contador c) throws CameraAccessException {
            synchronized (travaPedido) {
                b.set(CaptureRequest.CONTROL_AWB_LOCK, l.corTravada());
                long fixa = l.exposicaoFixa();
                if (fixa > 0 || tempoPedido) {
                    try {
                        b.set(TEMPO_FIXO, fixa);
                        b.set(PRIORIDADE, fixa > 0 ? 1 : 0);
                        tempoPedido = true;
                    } catch (IllegalArgumentException e) { l.naoAceita(); }
                }
                sessao.setRepeatingRequest(b.build(), c, camHandler);
            }
        }
        private boolean tempoPedido;

        @Override public String atuais() { return ajustes().toString(); }

        @Override public Map<String, String> estado() {
            Map<String, String> t = trocando;
            return t != null ? new LinkedHashMap<>(t) : medir();
        }

        private synchronized Map<String, String> medir() {
            Map<String, String> m = new LinkedHashMap<>();
            Ajustes aj = ajustes();
            if (!calor.texto().isEmpty()) m.put("calor", calor.texto());
            m.put("foco", aj.foco);
            m.put("quali", aj.qualidade);
            m.put("cor", aj.cor);
            m.put("borrao", aj.borrao);
            m.put("filma", aj.filma);
            m.put("chao", escolherChao() == null ? "0" : "1");
            Piloto pl = piloto;
            if (pl != null) m.putAll(pl.estado());
            if (g != null) {
                m.put("video", video);
                String lente = cont == null ? null : Foco.lente(cont.foco);
                Long exp = cont == null ? null : cont.exposicao;
                Integer iso = cont == null ? null : cont.iso;
                if (exp != null && exp > 0) m.put("exp", "1/" + Math.round(1e9 / exp));
                if (iso != null) m.put("iso", String.valueOf(iso));
                android.hardware.camera2.params.RggbChannelVector br = cont == null ? null : cont.branco;
                if (br != null) m.put("branco", String.format(Locale.US, "%.3f/%.3f", br.getRed(), br.getBlue())); // ganho do vermelho e do azul: parado = cor travada
                if (luz != null) {
                    m.put("cor_travada", luz.corTravada() ? "1" : "0");
                    if (luz.ignorou()) m.put("borrao_falha", "nao_aceita");
                }
                if (cont != null) m.put("perdidos", String.valueOf(cont.faltaram()));
                if (lente != null) m.put("lente", lente); // em metros, lido do último quadro
                m.put("seg", String.valueOf((SystemClock.elapsedRealtime() - inicio) / 1000));
                m.put("salvos", String.valueOf(g.prontos()));
                long q = g.quadros(), agora = SystemClock.elapsedRealtime();
                if (q != vistos) { vistos = q; tVistos = agora; }
                // A estação não pode mostrar "gravando" se nada está indo para o arquivo.
                String falha = g.falha() != null ? g.falha() : agora - tVistos > 3000 ? "sem_quadros" : null;
                if (falha != null) m.put("falha", falha);
                if (som != null) m.put("som", som.estado());
            } else if (quer) m.put("falha", motivo == null ? "abrindo" : motivo);
            Falante fa = falante;
            if (fa != null) {
                if (fa.tocando()) m.put("voz", "1");
                if (fa.falha() != null) m.put("voz_falha", fa.falha());
                m.put("vol", String.valueOf(fa.volume()));
            }
            medirAparelho(m);
            if (Build.VERSION.SDK_INT >= 30) {
                float f = ((PowerManager) getSystemService(Context.POWER_SERVICE)).getThermalHeadroom(0);
                if (!Float.isNaN(f)) m.put("folga", String.format(Locale.US, "%.2f", f));
            }
            return m;
        }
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

    /** Letras do registro à vista; ele inteiro fica no resultado.txt. */
    private static final int REGISTRO_MAX = 40_000;

    private void escreverTela(String s) {
        runOnUiThread(() -> {
            boolean noFim = rolo.getScrollY() + rolo.getHeight() >= tela.getBottom() - vis.dp(24); // quem subiu para ler fica onde está
            tela.append(s);
            if (tela.length() > REGISTRO_MAX) tela.setText(Resumo.cortar(tela.getText().toString(), REGISTRO_MAX * 3 / 4));
            if (noFim) rolo.post(() -> rolo.scrollTo(0, tela.getBottom()));
        });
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
        passo("0b. Codificadores de vídeo: recursos e parâmetros de fornecedor", () -> Gargalos.codificadores(pasta, this::L));
        passo("0c. Desempenho e temperatura do sistema (só leitura)", () -> Gargalos.sistema(this, this::L));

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
        passo("4. As duas como câmeras separadas (abertas ao mesmo tempo)", () -> separadas("separadas", piloto, filmar));
        final String chao = escolherChao();
        if (chao == null) L("\n=== 5. Nenhuma câmera de zoom aparece pelo número.");
        else {
            int[] m = melhorVideo(cams.get(chao));
            if (m != null) passo("5a. Câmera do chão (" + chao + ") sozinha: " + m[0] + "x" + m[1] + " a " + m[2] + " fps", () ->
                    sessao("chao-" + m[1] + "p" + m[2], chao, Arrays.asList(cm.getCameraIdList()).contains(chao) ? null : chao, chao, new Size(m[0], m[1]), m[2], 60_000_000, false, null, 6));
            passo("5b. A do chão junto com a de pilotar", () -> separadas("chao-separadas", piloto, chao));
        }
        passo("5c. Que câmera o sistema usa em cada zoom", this::zoomNaLogica);

        L("\nFIM. Copie a pasta para o PC com:\n  adb pull " + pasta.getAbsolutePath());
        try { if (log != null) log.close(); } catch (IOException ignored) { }
        log = null;
    }

    /** Uma gravação por câmera traseira, na melhor resolução dela, para estabilizar no PC (software/spectre-pos). */
    private void filmarComMovimento(int segundos) {
        String nome = "filmar-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(new Date());
        pasta = new File(getExternalFilesDir(null), nome);
        //noinspection ResultOfMethodCallIgnored
        pasta.mkdirs();
        try {
            log = new BufferedWriter(new FileWriter(new File(pasta, "resultado.txt")));
        } catch (IOException e) {
            escreverTela("Não consegui criar o arquivo de resultado: " + e + "\n");
        }
        passo("Câmeras", this::inventario);
        String filmar = escolherFilmagem(), piloto = escolherPiloto();
        List<String> ids = new ArrayList<>();
        if (filmar != null) ids.add(filmar);
        if (piloto != null && !piloto.equals(filmar)) ids.add(piloto);
        for (String id : ids) {
            Info c = cams.get(id);
            int[] m = c == null ? null : melhorVideo(c);
            if (m == null) { L("Câmera " + id + ": nenhum tamanho de vídeo serve."); continue; }
            String n = (id.equals(filmar) ? "filmar" : "pilotar") + "-" + m[1] + "p" + m[2];
            passo("Gravando com a câmera " + id + ": " + m[0] + "x" + m[1] + " a " + m[2] + " fps, " + segundos + " s. MEXA o celular.", () -> {
                sessao(n, id, null, id, new Size(m[0], m[1]), m[2], m[1] > 1080 ? 60_000_000 : 25_000_000, false,
                        CaptureRequest.LENS_OPTICAL_STABILIZATION_MODE_OFF, segundos, 5);
            });
        }
        L("\nFIM. No PC: node software/spectre-pos/pos.mjs --celular");
        try { if (log != null) log.close(); } catch (IOException ignored) { }
        log = null;
    }

    /** Maior vídeo que a câmera sustenta: {largura, altura, fps}, ou null. */
    private static int[] melhorVideo(Info c) { return melhorVideo(c, new Ajustes()); }

    /** O melhor vídeo que a câmera sustenta dentro do limite pedido: { largura, altura, fps }. */
    private static int[] melhorVideo(Info c, Ajustes limite) { return Calor.escolher(modosDeVideo(c, limite), 0); }

    /** Os vídeos que a câmera sustenta dentro do limite pedido, do melhor ao pior. */
    private static int[][] modosDeVideo(Info c, Ajustes limite) {
        List<int[]> modos = new ArrayList<>();
        StreamConfigurationMap map = c.ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
        Range<Integer>[] faixas = c.ch.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES);
        if (map == null || faixas == null) return new int[0][];
        for (int[] m : new int[][]{{3840, 2160, 60}, {3840, 2160, 30}, {1920, 1080, 60}, {1920, 1080, 30}, {1280, 720, 30}}) {
            if (!limite.serve(m[1], m[2])) continue;
            boolean faixa = false;
            for (Range<Integer> r : faixas) if (r.getLower() == m[2] && r.getUpper() == m[2]) faixa = true;
            if (!faixa) continue;
            for (Size t : map.getOutputSizes(MediaRecorder.class)) {
                if (t.getWidth() != m[0] || t.getHeight() != m[1]) continue;
                long d = map.getOutputMinFrameDuration(MediaRecorder.class, t);
                if (d > 0 && d <= 1_000_000_000L / m[2] + 100_000) { modos.add(m); break; }
            }
        }
        return modos.toArray(new int[0][]);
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
        Gargalos.camera(c.id, ch, pasta, this::L);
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

    private volatile String chaoPedida;

    /** Câmera de zoom, que vai embaixo do drone; null = este celular não tem. A opção "chao=" manda nela. */
    private String escolherChao() {
        if (chaoPedida != null) return cams.containsKey(chaoPedida) ? chaoPedida : null;
        List<Lentes.Lente> l = new ArrayList<>();
        for (Info c : cams.values()) l.add(new Lentes.Lente(c.id, c.facing == CameraCharacteristics.LENS_FACING_BACK, !c.fisicas.isEmpty(), c.fovDiag));
        return Lentes.chao(l, escolherPiloto(), escolherFilmagem());
    }

    /** A câmera que a estação escolheu para filmar. */
    private String quemFilma() { return ajustes().chao() ? escolherChao() : escolherFilmagem(); }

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
        return criarSessao(dev, tipo, outs, null);
    }

    /** parametros: pedido entregue como parâmetro de sessão; o CHI da Qualcomm tira dele a faixa de fps ao escolher o modo do sensor. */
    private CameraCaptureSession criarSessao(CameraDevice dev, int tipo, List<OutputConfiguration> outs,
                                             CaptureRequest parametros) throws Exception {
        final CameraCaptureSession[] s = new CameraCaptureSession[1];
        final CountDownLatch ok = new CountDownLatch(1);
        SessionConfiguration sc = new SessionConfiguration(tipo, outs, camExec, new CameraCaptureSession.StateCallback() {
            @Override public void onConfigured(CameraCaptureSession x) { s[0] = x; ok.countDown(); }
            @Override public void onConfigureFailed(CameraCaptureSession x) { ok.countDown(); }
        });
        if (parametros != null) sc.setSessionParameters(parametros);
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
    class Gravador implements Gravacao {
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

        @Override public Surface surface() { return mr.getSurface(); }

        @Override public void iniciar() { mr.start(); rodando = true; }

        @Override public void parar() {
            try { if (rodando) mr.stop(); } catch (RuntimeException e) { L("   " + nome + ": parada sem quadros (" + e.getMessage() + ")"); }
            mr.release();
            L(String.format(Locale.US, "   arquivo %s: %.1f MB", arquivo.getName(), arquivo.length() / 1e6));
        }
    }

    /** Trava o foco da câmera de filmar, se ela deixar (ver Foco.java; opção "foco=" na tela). */
    private Ajustes ajustes() { return Ajustes.ler(getSharedPreferences("wifi", MODE_PRIVATE).getString("ajustes", null)); }
    private void guardar(Ajustes a) { getSharedPreferences("wifi", MODE_PRIVATE).edit().putString("ajustes", a.toString()).apply(); }

    /** Volume do alto-falante, em %. */
    private boolean volume(int v) {
        android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
        try {
            am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, Math.round(v * am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC) / 100f), 0);
            return true;
        } catch (SecurityException e) { L("O volume não mudou: " + e); return false; }
    }

    private void travarFoco(CaptureRequest.Builder b, Info c) { focar(b, c, ajustes().dioptrias()); }

    /** O que a câmera aceita para este pedido; NaN = não dá para travar. */
    private static float dioptrias(Info c, float pedido) {
        boolean manual = false, desliga = false;
        int[] cap = c.ch.get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES), af = c.ch.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
        if (cap != null) for (int x : cap) manual |= x == CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_MANUAL_SENSOR;
        if (af != null) for (int x : af) desliga |= x == CameraCharacteristics.CONTROL_AF_MODE_OFF;
        return Foco.escolher(manual && desliga, c.ch.get(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE), c.ch.get(CameraCharacteristics.LENS_INFO_HYPERFOCAL_DISTANCE), pedido);
    }

    private void focar(CaptureRequest.Builder b, Info c, float pedido) {
        Float minimo = c.ch.get(CameraCharacteristics.LENS_INFO_MINIMUM_FOCUS_DISTANCE), hiper = c.ch.get(CameraCharacteristics.LENS_INFO_HYPERFOCAL_DISTANCE);
        float d = dioptrias(c, pedido);
        String limites = String.format(Locale.US, " (mais perto: %s; 'tudo nítido' em %s dioptrias; escala da lente: %s)", minimo, hiper, c.ch.get(CameraCharacteristics.LENS_INFO_FOCUS_DISTANCE_CALIBRATION));
        if (Float.isNaN(d)) {
            int[] af = c.ch.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
            if (af != null) for (int x : af) if (x == CameraCharacteristics.CONTROL_AF_MODE_CONTINUOUS_VIDEO) b.set(CaptureRequest.CONTROL_AF_MODE, x);
            L("   foco: não travado" + limites);
            return;
        }
        b.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_OFF);
        b.set(CaptureRequest.LENS_FOCUS_DISTANCE, d);
        L((d == 0 ? "   foco: travado no infinito" : String.format(Locale.US, "   foco: travado em %.1f m", 1 / d)) + limites);
    }

    /** Ajustes da Qualcomm: tempo de exposição fixo (ns) com sensibilidade automática. O Android só tem isso a partir da versão 16, e nem todo celular aceita. */
    private static final CaptureRequest.Key<Integer> PRIORIDADE = new CaptureRequest.Key<>("org.codeaurora.qcamera3.iso_exp_priority.select_priority", Integer.class);
    private static final CaptureRequest.Key<Long> TEMPO_FIXO = new CaptureRequest.Key<>("org.codeaurora.qcamera3.iso_exp_priority.use_iso_exp_priority", Long.class);

    /** Conta os quadros e guarda o horário de cada um. */
    class Contador extends CameraCaptureSession.CaptureCallback {
        final List<Long> inicio = new ArrayList<>();
        Integer oisAplicado, estabEletronica, focoModo;
        volatile Float foco;
        volatile Long exposicao;
        volatile Integer iso;
        volatile android.hardware.camera2.params.RggbChannelVector branco;
        Long leitura;
        /** Vê cada resultado, na linha da câmera. */
        java.util.function.Consumer<TotalCaptureResult> aoReceber;
        android.graphics.Rect recorte;
        int perdidos, completos;
        private volatile int semImagem;
        private Seguro w, wp;
        /** null = não acompanha as perdas. */
        private Perdas perdas;
        private java.util.function.LongSupplier gravados;
        private volatile Long passoSensor;
        /** Roda uma vez, quando a câmera já informou exposição e tempo de leitura. */
        Runnable aoEstabilizar;
        /** Para onde a câmera olha: "frente" ou "chao" (o giroscópio está na placa, e não junto dela). */
        String filma = "frente";

        /** Guarda o horário de cada quadro durante a gravação, e não só no fim. */
        void anotar(String nome) throws IOException { w = new Seguro(new File(pasta, nome + "-quadros.csv"), "quadro,inicio_ns", 2000); }
        /** Anota o que acontecia no aparelho a cada quadro que faltar, em <nome>-perdas.csv. */
        void vigiarPerdas(String nome, int fps, java.util.function.LongSupplier gravados) throws IOException {
            this.gravados = gravados;
            wp = new Seguro(new File(pasta, nome + "-perdas.csv"), "segundo,faltaram,pedidos_pulados,atraso_do_aviso_ms,exposicao_ms,passo_do_sensor_ms,no_compressor,falhas,sem_imagem,termico", 2000);
            perdas = new Perdas(fps);
        }
        /** Quadros que faltaram depois do arranque. */
        int faltaram() { Perdas p = perdas; return p == null ? 0 : p.total(); }
        void fechar() { if (w != null) w.fechar(); if (wp != null) wp.fechar(); }

        @Override public void onCaptureStarted(CameraCaptureSession s, CaptureRequest r, long ts, long n) {
            int n1;
            synchronized (this) { inicio.add(ts); n1 = inicio.size(); if (w != null) w.linha((n1 - 1) + "," + ts); }
            Perdas p = perdas;
            int faltou = p == null ? 0 : p.quadro(ts, n);
            if (faltou > 0) wp.linha(String.format(Locale.US, "%.3f,%d,%d,%.1f,%.2f,%.2f,%d,%d,%d,%d", p.segundo(), faltou, p.pulados(), (SystemClock.elapsedRealtimeNanos() - ts) / 1e6,
                    exposicao == null ? 0 : exposicao / 1e6, passoSensor == null ? 0 : passoSensor / 1e6, n1 - gravados.getAsLong(), perdidos, semImagem,
                    ((PowerManager) getSystemService(Context.POWER_SERVICE)).getCurrentThermalStatus()));
        }

        @Override public void onCaptureCompleted(CameraCaptureSession s, CaptureRequest r, TotalCaptureResult res) {
            oisAplicado = res.get(CaptureResult.LENS_OPTICAL_STABILIZATION_MODE);
            estabEletronica = res.get(CaptureResult.CONTROL_VIDEO_STABILIZATION_MODE);
            exposicao = res.get(CaptureResult.SENSOR_EXPOSURE_TIME);
            leitura = res.get(CaptureResult.SENSOR_ROLLING_SHUTTER_SKEW);
            passoSensor = res.get(CaptureResult.SENSOR_FRAME_DURATION);
            recorte = res.get(CaptureResult.SCALER_CROP_REGION);
            focoModo = res.get(CaptureResult.CONTROL_AF_MODE);
            foco = res.get(CaptureResult.LENS_FOCUS_DISTANCE);
            iso = res.get(CaptureResult.SENSOR_SENSITIVITY);
            branco = res.get(CaptureResult.COLOR_CORRECTION_GAINS);
            if (aoReceber != null) aoReceber.accept(res);
            if (++completos == 30 && aoEstabilizar != null) aoEstabilizar.run();
        }

        /** O que o PC precisa saber da câmera para estabilizar. */
        void camera(String nome, Info c, Size tam, int fps) throws IOException {
            android.util.SizeF mm = c.ch.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
            Integer rel = c.ch.get(CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE);
            Seguro w = new Seguro(new File(pasta, nome + "-camera.txt"), "camera=" + c.id + "\nfilma=" + filma + "\nlargura=" + tam.getWidth() + "\naltura=" + tam.getHeight() + "\nfps=" + fps
                        + "\nfocal_mm=" + c.focal + "\nsensor_mm=" + mm
                        + "\nmatriz=" + c.ch.get(CameraCharacteristics.SENSOR_INFO_PIXEL_ARRAY_SIZE)
                        + "\nativa=" + c.ch.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE) + "\nrecorte=" + recorte
                        + "\nleitura_ns=" + leitura + "\nexposicao_ns=" + exposicao
                        + "\nestabilizador_mecanico=" + oisAplicado + "\nestabilizacao_eletronica=" + estabEletronica
                        + "\nrelogio=" + (rel != null && rel == CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE_REALTIME ? "REALTIME" : "DESCONHECIDO")
                    // o vídeo conta o tempo no outro relógio do Android; a diferença só muda quando o celular dorme
                    + "\nfoco_modo=" + focoModo + "\nfoco_dioptrias=" + foco
                    + "\nrelogio_do_quadro_menos_do_video_ns=" + (SystemClock.elapsedRealtimeNanos() - System.nanoTime()), 60000);
            w.fechar();
        }

        @Override public void onCaptureFailed(CameraCaptureSession s, CaptureRequest r, android.hardware.camera2.CaptureFailure f) {
            perdidos++;
        }

        @Override public void onCaptureBufferLost(CameraCaptureSession s, CaptureRequest r, Surface alvo, long quadro) { semImagem++; }

        void relatar(String nome) {
            fechar();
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
        }
    }

    /** Giroscópio e acelerômetro em CSV, com o mesmo relógio dos quadros (quando REALTIME). */
    class Movimento implements SensorEventListener {
        final SensorManager sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Seguro w;
        HandlerThread th;
        int nGiro;
        boolean ativo;

        void iniciar(String nome) throws IOException {
            w = new Seguro(new File(pasta, nome + "-movimento.csv"), "tipo,t_ns,x,y,z", 2000);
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
            w.linha(tipo + "," + e.timestamp + "," + e.values[0] + "," + e.values[1] + "," + e.values[2]);
        }

        @Override public void onAccuracyChanged(Sensor s, int a) { }

        void parar(double segundos) {
            if (!ativo) return;
            ativo = false;
            sm.unregisterListener(this);
            th.quitSafely();
            w.fechar();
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
        sessao(nome, abrirId, fisica, info, tam, fps, bitrate, altaVelocidade, ois, segundos, 0);
    }

    /** @param pedaco segundos de cada arquivo; 0 = um arquivo só */
    private void sessao(String nome, String abrirId, String fisica, String info, Size tam, int fps, int bitrate,
                        boolean altaVelocidade, Integer ois, int segundos, int pedaco) throws Exception {
        Info c = cams.get(info);
        if (altaVelocidade && c != null) {
            StreamConfigurationMap map = c.ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            boolean tem = false;
            if (map != null) for (Size s : map.getHighSpeedVideoSizes()) if (s.equals(tam)) {
                for (Range<Integer> r : map.getHighSpeedVideoFpsRangesFor(s)) if (r.getUpper() >= fps) tem = true;
            }
            L("   " + tam + " a " + fps + " fps na lista de alta velocidade: " + (tem ? "sim" : "NÃO (tentando assim mesmo)"));
        }
        Gravacao g = pedaco > 0 ? new GravadorPedacos(pasta, nome, tam, fps, bitrate, pedaco, this::L) : new Gravador(nome, tam, fps, bitrate);
        CameraDevice dev = null;
        CameraCaptureSession s = null;
        Movimento mov = new Movimento();
        Contador cont = new Contador();
        cont.anotar(nome);
        GravadorSom som = null;
        try {
            dev = abrir(abrirId);
            OutputConfiguration oc = new OutputConfiguration(g.surface());
            if (fisica != null) oc.setPhysicalCameraId(fisica);
            List<OutputConfiguration> outs = new ArrayList<>();
            outs.add(oc);
            CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            b.addTarget(g.surface());
            b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
            CaptureRequest.Builder sp = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            sp.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, new Range<>(fps, fps));
            s = criarSessao(dev, altaVelocidade ? SessionConfiguration.SESSION_HIGH_SPEED : SessionConfiguration.SESSION_REGULAR, outs, sp.build());
            if (ois != null) {
                b.set(CaptureRequest.LENS_OPTICAL_STABILIZATION_MODE, ois);
                b.set(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE_OFF);
            }
            if (pedaco > 0 && c != null) travarFoco(b, c);
            mov.iniciar(nome);
            if (altaVelocidade) {
                List<CaptureRequest> burst = ((CameraConstrainedHighSpeedCaptureSession) s).createHighSpeedRequestList(b.build());
                s.setRepeatingBurst(burst, cont, camHandler);
            } else {
                s.setRepeatingRequest(b.build(), cont, camHandler);
            }
            g.iniciar();
            if (pedaco > 0) som = new GravadorSom(this, pasta, nome, this::L);
            Thread.sleep(segundos * 1000L);
            s.stopRepeating();
            mov.parar(segundos);
        } finally {
            mov.parar(segundos);
            if (s != null) s.close();
            if (dev != null) dev.close();
            g.parar();
            cont.fechar();
            if (som != null) som.parar();
        }
        cont.relatar(nome);
        if (c != null) cont.camera(nome, c, tam, fps);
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
        cont.anotar(nome);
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

    private void separadas(String nome, String piloto, String filmar) throws Exception {
        if (Build.VERSION.SDK_INT < 30) { L("   precisa de Android 11+"); return; }
        if (piloto == null || filmar == null) { L("   faltou escolher as câmeras"); return; }
        Set<Set<String>> conc = cm.getConcurrentCameraIds();
        boolean anunciado = false;
        for (Set<String> par : conc) if (par.contains(piloto) && par.contains(filmar)) anunciado = true;
        L("   o par " + piloto + " + " + filmar + " está nas combinações anunciadas? " + anunciado + " (tentando assim mesmo)");
        Gravador gf = new Gravador(nome + "-filmar-4k60", new Size(3840, 2160), 60, 60_000_000);
        Gravador gp = new Gravador(nome + "-pilotar-720p120", new Size(1280, 720), 120, 20_000_000);
        CameraDevice df = null, dp = null;
        CameraCaptureSession sf = null, sp = null;
        Contador cf = new Contador(), cp = new Contador();
        cf.anotar(nome + "-filmar");
        cp.anotar(nome + "-pilotar");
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
                gp = new Gravador(nome + "-pilotar-720p60", new Size(1280, 720), 60, 12_000_000);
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
        cf.relatar(nome + "-filmar");
        L("   pilotar:");
        cp.relatar(nome + "-pilotar");
    }

    // ---------------------------------------------------------------- 5: a câmera de zoom sem o número dela

    /**
     * Pede cada zoom à câmera lógica, como o app da Xiaomi faz, e anota que lente respondeu. "Zoom 2x" pode ser só a principal
     * ampliada: quem diz é a distância focal e o número da câmera que o sistema informa em cada quadro.
     */
    private void zoomNaLogica() throws Exception {
        String id = null;
        for (Info c : cams.values()) if (c.facing == CameraCharacteristics.LENS_FACING_BACK && (id == null || !c.fisicas.isEmpty())) id = c.id;
        Range<Float> pode = id == null ? null : cams.get(id).ch.get(CameraCharacteristics.CONTROL_ZOOM_RATIO_RANGE);
        if (pode == null) { L("   nenhuma câmera traseira aceita zoom"); return; }
        L("   câmera " + id + ", zoom de " + pode);
        Gravador g = new Gravador("zoom-na-logica", new Size(1280, 720), 30, 8_000_000);
        CameraDevice dev = null;
        CameraCaptureSession s = null;
        try {
            dev = abrir(id);
            List<OutputConfiguration> outs = new ArrayList<>();
            outs.add(new OutputConfiguration(g.surface()));
            s = criarSessao(dev, SessionConfiguration.SESSION_REGULAR, outs);
            g.iniciar();
            for (float z : new float[]{0.6f, 1, 2, 2.1f, 3, 5}) {
                if (!pode.contains(z)) { L("   zoom " + z + ": fora da faixa"); continue; }
                CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
                b.addTarget(g.surface());
                b.set(CaptureRequest.CONTROL_ZOOM_RATIO, z);
                final TotalCaptureResult[] fim = new TotalCaptureResult[1];
                s.setRepeatingRequest(b.build(), new CameraCaptureSession.CaptureCallback() {
                    @Override public void onCaptureCompleted(CameraCaptureSession x, CaptureRequest r, TotalCaptureResult t) { fim[0] = t; }
                }, camHandler);
                Thread.sleep(1500);
                TotalCaptureResult t = fim[0];
                L("   zoom " + z + ": " + (t == null ? "nenhum quadro" : "focal " + t.get(CaptureResult.LENS_FOCAL_LENGTH) + " mm, câmera em uso "
                        + t.get(CaptureResult.LOGICAL_MULTI_CAMERA_ACTIVE_PHYSICAL_ID) + ", zoom aplicado " + t.get(CaptureResult.CONTROL_ZOOM_RATIO)));
            }
            s.stopRepeating();
        } finally {
            if (s != null) s.close();
            if (dev != null) dev.close();
            g.parar();
        }
    }
}
