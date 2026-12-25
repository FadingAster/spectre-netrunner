package spectre.camerateste;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbManager;
import android.os.Build;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;

/**
 * Rádio WFB-ng do drone pelo EU2 (RTL8812EU) no USB OTG, com o driver devourer em espaço de usuário
 * (biblioteca nativa libspectreradio.so, ver radio/spectre_radio.cpp).
 *
 *   vídeo RTP  -> 127.0.0.1:5600 -> rádio (porta 0x00, FEC k/n)
 *   estado SPC1 -> 127.0.0.1:5605 -> rádio (porta 0x30, FEC 1/2)
 *   rádio (porta 0xB0) -> 127.0.0.1:5604 (Comandos)
 *
 * TRANSMITE RF. Só ligar com as duas antenas de 5,8 GHz ou cargas de 50 ohms nos conectores do EU2, e
 * dentro das regras de uso da faixa. A potência sai com o maior desconto que o chip aceita, salvo pedido.
 *
 * "wfb:<IP do PC>" no lugar de "radio" é o teste sem a placa: tudo igual, mas os quadros vão pelo Wi-Fi comum para a
 * estação com o ar simulado (pc/receber.mjs --ar). Não transmite pelo EU2 e usa uma chave própria, só de teste
 * (drone-teste.key).
 *
 * A chave do drone (drone.key, gerada por radio/chaves.sh, nunca no Git) entra por
 * "adb push drone.key /sdcard/Android/data/spectre.camerateste/files/"; na primeira vez o app a move
 * para a pasta interna, que outros apps e o adb sem root não leem.
 */
final class RadioWfb {

    interface Log { void L(String s); }

    /** Parâmetros do enlace. Os padrões são os do teste de bancada, não de voo. */
    static final class Config {
        int canal = 149;       // 5745 MHz; a escolha final depende da regra da faixa e do teste de ruído
        int largura = 20;      // MHz
        int mcs = 3;           // 16-QAM 1/2: 26 Mbps de taxa no ar a 20 MHz, para 8 Mbps de vídeo x 12/8 de FEC
                               // mais cabeçalhos; MCS 1 (13 Mbps) não comporta isso
        int k = 8, n = 12;
        String ip;             // só no teste pelo Wi-Fi comum: o PC
        int descontoQdb = 1000; // quartos de dB abaixo da tabela calibrada; o nativo limita ao mínimo do chip

        /** "radio", "radio:161" ou "radio:161:3" (canal e MCS); "wfb:<IP>" ou "wfb:<IP>:4" (MCS). */
        static Config ler(String s) {
            Config c = new Config();
            String[] p = s.trim().split(":");
            if (p[0].equals("wfb")) c.ip = p.length > 1 ? p[1] : "";
            else if (p.length > 1 && !p[1].isEmpty()) c.canal = Integer.parseInt(p[1]);
            if (p.length > 2 && !p[2].isEmpty()) c.mcs = Integer.parseInt(p[2]);
            return c;
        }
    }

    private static boolean carregou;
    private static Thread linha;
    private static UsbDeviceConnection conexao;

    private static native int nativeRodar(int fd, String chave, String pasta, int canal, int largura, int mcs, int k,
                                          int n, int descontoQdb);
    private static native int nativeRodarUdp(String ip, int porta, String chave, int largura, int mcs, int k, int n);
    private static native void nativeParar();
    private static native String nativeEstado();

    private RadioWfb() { }

    private static volatile boolean pedindo;
    /** Esperando alguém aceitar a permissão do USB na tela. */
    static boolean pedindo() { return pedindo; }

    static boolean ligado() { return linha != null && linha.isAlive(); }

    /** Contadores do lado nativo em JSON (vazio se a biblioteca não carregou). */
    static String estado() { return carregou ? nativeEstado() : "{}"; }

    /**
     * Procura o EU2, pede permissão se preciso e liga o rádio numa thread própria.
     * Chama aoLigar quando o rádio já recebe RTP em 127.0.0.1:5600 (ou não chama, se falhar).
     */
    static synchronized void ligar(Activity a, Config cfg, Log log, Runnable aoLigar) {
        if (ligado()) { log.L("Rádio já ligado."); return; }
        try {
            System.loadLibrary("spectreradio");
            carregou = true;
        } catch (UnsatisfiedLinkError e) {
            log.L("Biblioteca do rádio ausente (compilar com radio/build-radio.sh antes do build.sh): " + e.getMessage());
            return;
        }
        File chave = chaveInterna(a, cfg.ip == null ? "drone.key" : "drone-teste.key", log);
        if (chave == null) return;
        if (cfg.ip != null) {
            log.L(String.format(Locale.US, "WFB-ng pelo Wi-Fi comum, para o ar simulado no PC: %d MHz, MCS %d, FEC %d/%d. O EU2 não é usado.",
                    cfg.largura, cfg.mcs, cfg.k, cfg.n));
            rodar(() -> nativeRodarUdp(cfg.ip, 5610, chave.getAbsolutePath(), cfg.largura, cfg.mcs, cfg.k, cfg.n), log, aoLigar);
            return;
        }
        UsbManager um = (UsbManager) a.getSystemService(Context.USB_SERVICE);
        UsbDevice eu2 = null;
        for (UsbDevice d : um.getDeviceList().values()) if (RadioUsb.ehEu2(d)) eu2 = d;
        if (eu2 == null) { log.L("EU2 (0bda:a81a) não encontrado no USB."); return; }
        if (um.hasPermission(eu2)) { abrir(a, um, eu2, chave, cfg, log, aoLigar); return; }

        final UsbDevice alvo = eu2;
        final String acao = "spectre.camerateste.USB_RADIO";
        BroadcastReceiver r = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent in) {
                c.unregisterReceiver(this);
                pedindo = false;
                if (in.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false))
                    new Thread(() -> abrir(a, um, alvo, chave, cfg, log, aoLigar), "radio-abrir").start();
                else log.L("Permissão do USB negada.");
            }
        };
        IntentFilter f = new IntentFilter(acao);
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(r, f, Context.RECEIVER_NOT_EXPORTED);
        else a.registerReceiver(r, f);
        Intent pedido = new Intent(acao).setPackage(a.getPackageName());
        pedindo = true;
        um.requestPermission(eu2, PendingIntent.getBroadcast(a, 1, pedido, PendingIntent.FLAG_IMMUTABLE));
        log.L("Pedindo permissão para o EU2 (aceite na tela).");
    }

    private static synchronized void abrir(Activity a, UsbManager um, UsbDevice d, File chave, Config cfg, Log log,
                                           Runnable aoLigar) {
        conexao = um.openDevice(d);
        if (conexao == null) { log.L("Não consegui abrir o EU2."); return; }
        final int fd = conexao.getFileDescriptor();
        final String pasta = a.getFilesDir().getAbsolutePath();
        log.L(String.format(Locale.US, "Rádio: canal %d, %d MHz, MCS %d, FEC %d/%d, desconto %.1f dB pedido. TRANSMITE RF.",
                cfg.canal, cfg.largura, cfg.mcs, cfg.k, cfg.n, cfg.descontoQdb / 4.0));
        rodar(() -> nativeRodar(fd, chave.getAbsolutePath(), pasta, cfg.canal, cfg.largura, cfg.mcs, cfg.k, cfg.n,
                cfg.descontoQdb), log, aoLigar);
    }

    /** Roda o lado nativo numa thread própria e chama aoLigar quando ele já aceita vídeo. */
    private static void rodar(java.util.function.IntSupplier nativo, Log log, Runnable aoLigar) {
        linha = new Thread(() -> {
            int rc = nativo.getAsInt();
            log.L("Rádio parou (código " + rc + "): " + nativeEstado());
            synchronized (RadioWfb.class) {
                if (conexao != null) { conexao.close(); conexao = null; }
            }
        }, "radio");
        linha.setPriority(Thread.MAX_PRIORITY);
        linha.start();
        // O nativo leva um instante para subir o chip; espera o soquete de vídeo existir.
        for (int i = 0; i < 100 && ligado(); i++) {
            if (nativeEstado().contains("\"ligado\":true")) {
                log.L("Rádio ligado: " + nativeEstado());
                aoLigar.run();
                return;
            }
            try { Thread.sleep(50); } catch (InterruptedException e) { return; }
        }
        log.L("Rádio não subiu em 5 s: " + nativeEstado());
        nativeParar();
    }

    static void desligar() {
        if (!carregou) return;
        nativeParar();
        Thread t = linha;
        if (t != null) {
            try { t.join(3000); } catch (InterruptedException ignored) { }
        }
        linha = null;
    }

    /** Move a chave do drone da pasta que o adb alcança para a interna; devolve a interna. */
    private static File chaveInterna(Context c, String nome, Log log) {
        File interna = new File(c.getFilesDir(), nome);
        File externa = new File(c.getExternalFilesDir(null), nome);
        if (externa.exists()) {
            try (InputStream in = new FileInputStream(externa); OutputStream out = new FileOutputStream(interna)) {
                byte[] b = new byte[256];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            } catch (IOException e) {
                log.L("Não consegui copiar a chave: " + e);
                return null;
            }
            //noinspection ResultOfMethodCallIgnored
            externa.delete();
            log.L("Chave (" + nome + ") movida para a pasta interna do app.");
        }
        // crypto_box: 32 bytes da chave secreta do drone + 32 da pública da estação.
        if (!interna.exists() || interna.length() != 64) {
            log.L("Falta a chave " + nome + " (64 bytes). Gerar com radio/chaves.sh (ou, no teste, radio/estacao/compilar.sh) e mandar com adb push para "
                    + externa.getParent());
            return null;
        }
        return interna;
    }
}
