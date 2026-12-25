package spectre.camerateste;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.Build;

import java.util.Locale;

/**
 * Primeiro passo da ligação com o rádio de vídeo (BL-M8812EU2, chip RTL8812EU): ver se o celular o enxerga.
 *
 * SÓ LÊ: lista os aparelhos USB, pede permissão para o EU2, abre a conexão, lê os descritores e fecha.
 * Não toma a interface, não manda comando ao chip e não transmite nada. O driver (devourer) e o
 * transmissor WFB-ng entram depois, pelo código nativo, com o mesmo descritor de arquivo que o
 * openDevice() devolve aqui.
 *
 * O que interessa ao atraso: o tamanho máximo dos pacotes das saídas "bulk". 512 bytes = USB 2.0 de alta
 * velocidade (480 Mbps); 64 bytes = velocidade cheia (12 Mbps), que não aguenta o vídeo.
 * O número de série não é lido nem gravado.
 */
final class RadioUsb {

    interface Log { void L(String s); }

    /** IDs do devourer e do PixelPilot para o RTL8812EU (LB-LINK BL-M8812EU2). */
    static final int VID_REALTEK = 0x0bda, PID_RTL8812EU = 0xa81a;
    /** Realtek em modo "CD de instalação" (aparece como pendrive antes de virar placa de rede). */
    static final int PID_ZEROCD = 0x1a2b;

    private static final String ACAO = "spectre.camerateste.USB_PERMISSAO";

    private RadioUsb() { }

    static void verificar(Activity a, Log log) {
        log.L("\n=== Rádio USB (só leitura, nada é transmitido)");
        if (!a.getPackageManager().hasSystemFeature(PackageManager.FEATURE_USB_HOST)) {
            log.L("O sistema não anuncia USB host (OTG).");
            return;
        }
        UsbManager um = (UsbManager) a.getSystemService(Context.USB_SERVICE);
        if (um.getDeviceList().isEmpty()) {
            log.L("Nenhum aparelho USB ligado. Com o EU2 no cabo OTG, conferir se o celular entrou no modo host.");
            return;
        }
        UsbDevice eu2 = null;
        for (UsbDevice d : um.getDeviceList().values()) {
            log.L(String.format(Locale.US, "-- %04x:%04x %s, classe %d, %d interface(s)%s", d.getVendorId(), d.getProductId(),
                    d.getProductName() == null ? "(sem nome)" : d.getProductName(), d.getDeviceClass(), d.getInterfaceCount(),
                    ehEu2(d) ? "  <- RTL8812EU (EU2)" : ""));
            if (d.getVendorId() == VID_REALTEK && d.getProductId() == PID_ZEROCD)
                log.L("   Realtek em modo de instalação (pendrive): o devourer não abre assim.");
            for (int i = 0; i < d.getInterfaceCount(); i++) descreverInterface(d.getInterface(i), log);
            if (ehEu2(d)) eu2 = d;
        }
        if (eu2 == null) { log.L("EU2 (0bda:a81a) não encontrado."); return; }
        if (um.hasPermission(eu2)) { abrir(um, eu2, log); return; }

        final UsbDevice alvo = eu2;
        BroadcastReceiver r = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent in) {
                c.unregisterReceiver(this);
                boolean ok = in.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                if (ok) new Thread(() -> abrir(um, alvo, log), "usb").start();
                else log.L("Permissão do USB negada.");
            }
        };
        IntentFilter f = new IntentFilter(ACAO);
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(r, f, Context.RECEIVER_NOT_EXPORTED);
        else a.registerReceiver(r, f);
        Intent pedido = new Intent(ACAO).setPackage(a.getPackageName());
        um.requestPermission(eu2, PendingIntent.getBroadcast(a, 0, pedido, PendingIntent.FLAG_IMMUTABLE));
        log.L("Pedindo permissão para o EU2 (aceite na tela).");
    }

    static boolean ehEu2(UsbDevice d) {
        return d.getVendorId() == VID_REALTEK && d.getProductId() == PID_RTL8812EU;
    }

    private static void descreverInterface(UsbInterface it, Log log) {
        StringBuilder sb = new StringBuilder(String.format(Locale.US, "   interface %d (classe %d/%d):", it.getId(),
                it.getInterfaceClass(), it.getInterfaceSubclass()));
        int bulk512 = 0, bulk64 = 0;
        for (int e = 0; e < it.getEndpointCount(); e++) {
            UsbEndpoint ep = it.getEndpoint(e);
            String tipo = ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK ? "bulk"
                    : ep.getType() == UsbConstants.USB_ENDPOINT_XFER_INT ? "int" : "outro";
            sb.append(String.format(Locale.US, " %s-%s 0x%02x/%d", tipo,
                    ep.getDirection() == UsbConstants.USB_DIR_IN ? "entra" : "sai", ep.getAddress(), ep.getMaxPacketSize()));
            if (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK) {
                if (ep.getMaxPacketSize() >= 512) bulk512++;
                else bulk64++;
            }
        }
        log.L(sb.toString());
        if (bulk512 > 0 && bulk64 == 0) log.L("   bulk de 512 bytes: USB 2.0 de alta velocidade.");
        else if (bulk64 > 0) log.L("   ATENÇÃO: bulk de 64 bytes = velocidade cheia (12 Mbps). Não serve para o vídeo; conferir cabo e porta.");
    }

    /** Abre, lê o descritor do aparelho e fecha. Sem claimInterface e sem transferências. */
    private static void abrir(UsbManager um, UsbDevice d, Log log) {
        UsbDeviceConnection c = um.openDevice(d);
        if (c == null) { log.L("openDevice() falhou."); return; }
        try {
            log.L("Conexão aberta: descritor de arquivo " + (c.getFileDescriptor() >= 0 ? "válido" : "inválido")
                    + " (é ele que o devourer vai receber pelo libusb_wrap_sys_device).");
            byte[] raw = c.getRawDescriptors();
            if (raw != null && raw.length >= 18) {
                int bcdUsb = (raw[2] & 0xff) | ((raw[3] & 0xff) << 8);
                log.L(String.format(Locale.US, "Descritor: USB %x.%02x, pacote de controle %d bytes, %d configuração(ões), %d bytes de descritores",
                        bcdUsb >> 8, bcdUsb & 0xff, raw[7] & 0xff, raw[17] & 0xff, raw.length));
            }
        } finally {
            c.close();
            log.L("Conexão fechada. Nada foi enviado ao chip.");
        }
    }
}
