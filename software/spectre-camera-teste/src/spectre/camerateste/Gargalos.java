package spectre.camerateste;

import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.CaptureResult;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.media.MediaFormat;
import android.os.Build;

import java.io.BufferedWriter;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.lang.reflect.Array;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Inventário do que pode virar fila (e atraso) entre o sensor e o rádio, só lendo o que o sistema anuncia.
 *
 * Câmera: profundidade do pipeline, latência de sincronização, resultados parciais, usos de saída e as
 * chaves de fornecedor (Qualcomm/Xiaomi) que ela publica.
 * Codificador: recursos (intra-refresh, baixo atraso) e os parâmetros de fornecedor com o nome completo,
 * para não adivinhar nomes de campo (ex.: vendor.qti-ext-enc-vbvdelay.*, vendor.qti-ext-enc-slice.*).
 *
 * Nada é gravado no sistema: só leitura e arquivos de texto na pasta do app.
 */
final class Gargalos {

    interface Log { void L(String s); }

    /** Palavras que marcam um parâmetro como ligado a fila, atraso ou modo de captura. */
    private static final String[] INTERESSE = {"latenc", "delay", "buffer", "queue", "pipeline", "batch", "slice",
            "vbv", "intra", "refresh", "lowlat", "low-lat", "b-frame", "hier", "blur", "content-adaptive", "sensormode",
            "sensor_mode", "fps", "eis", "mctf", "pcr", "realtime", "frame", "qp", "error-correction"};

    private Gargalos() { }

    private static boolean interessa(String nome) {
        String n = nome.toLowerCase(Locale.US);
        for (String p : INTERESSE) if (n.contains(p)) return true;
        return false;
    }

    // ---------------------------------------------------------------- sistema

    /**
     * O que um app comum consegue saber de desempenho e temperatura, sem mudar nada.
     * Pela ROM (22/12/2026): power HAL AIDL v1 (sem sessões de dica, que pedem v2), térmico da Xiaomi
     * com perfis criptografados. Aqui se confirma no aparelho.
     */
    static void sistema(android.content.Context ctx, Log log) {
        android.os.PowerManager pm = (android.os.PowerManager) ctx.getSystemService(android.content.Context.POWER_SERVICE);
        if (Build.VERSION.SDK_INT >= 31) log.L("chip: " + Build.SOC_MANUFACTURER + " " + Build.SOC_MODEL);
        log.L("modo de desempenho sustentado (isSustainedPerformanceModeSupported): "
                + (pm.isSustainedPerformanceModeSupported() ? "SIM" : "não"));
        if (Build.VERSION.SDK_INT >= 29) log.L("estado térmico agora: " + pm.getCurrentThermalStatus()
                + " (0 normal, 1 leve, 2 moderado, 3 grave, 4 crítico, 5 emergência, 6 desligando)");
        if (Build.VERSION.SDK_INT >= 30) {
            float folga = pm.getThermalHeadroom(10);
            log.L("folga térmica prevista em 10 s (getThermalHeadroom): " + (Float.isNaN(folga) ? "não informada" : folga)
                    + " (1,0 = limite de corte)");
        }
        if (Build.VERSION.SDK_INT >= 31) {
            android.os.PerformanceHintManager ph = ctx.getSystemService(android.os.PerformanceHintManager.class);
            if (ph == null) {
                log.L("dicas de desempenho (PerformanceHintManager): serviço ausente");
            } else {
                long taxa = ph.getPreferredUpdateRateNanos();
                android.os.PerformanceHintManager.Session s = null;
                try {
                    s = ph.createHintSession(new int[]{android.os.Process.myTid()}, 8_333_333L);
                } catch (RuntimeException e) {
                    log.L("   createHintSession: " + e);
                }
                log.L("dicas de desempenho (PerformanceHintManager): taxa preferida " + taxa + " ns ("
                        + (taxa < 0 ? "não suportado" : "suportado") + "), sessão " + (s == null ? "recusada" : "criada"));
                if (s != null) s.close();
            }
        }
        log.L("núcleos ligados: " + lerSys("/sys/devices/system/cpu/online"));
        for (int cpu : new int[]{0, 4, 7}) {
            String b = "/sys/devices/system/cpu/cpu" + cpu + "/cpufreq/";
            log.L("cpu" + cpu + ": máx " + lerSys(b + "cpuinfo_max_freq") + " kHz, limite atual " + lerSys(b + "scaling_max_freq")
                    + " kHz, governador " + lerSys(b + "scaling_governor"));
        }
        log.L("perfil térmico da Xiaomi (thermal_message/sconfig): " + lerSys("/sys/class/thermal/thermal_message/sconfig"));

        // Sensores: pela ROM, candidatos LSM6DSO (IMU, até 500 Hz no registro), AK0991x, BMP285, TMD3719... Confirmar aqui.
        android.hardware.SensorManager sm = (android.hardware.SensorManager) ctx.getSystemService(android.content.Context.SENSOR_SERVICE);
        java.util.List<android.hardware.Sensor> ss = sm.getSensorList(android.hardware.Sensor.TYPE_ALL);
        log.L("sensores (" + ss.size() + "): nome | fabricante | tipo | taxa máx. | faixa | resolução | fila | canal direto");
        for (android.hardware.Sensor s : ss) {
            int md = s.getMinDelay();
            String taxa = md > 0 ? String.format(Locale.US, "%.0f Hz", 1e6 / md) : (md == 0 ? "por evento" : "única");
            log.L(String.format(Locale.US, "   %s | %s | %s | %s | %.4g | %.4g | %d | %s", s.getName(), s.getVendor(),
                    s.getStringType(), taxa, s.getMaximumRange(), s.getResolution(), s.getFifoMaxEventCount(),
                    s.getHighestDirectReportRateLevel() > 0 ? "nível " + s.getHighestDirectReportRateLevel() : "não"));
        }
    }

    private static String lerSys(String caminho) {
        try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(caminho))) {
            String l = r.readLine();
            return l == null ? "(vazio)" : l.trim();
        } catch (IOException | SecurityException e) {
            return "(sem acesso: " + e.getClass().getSimpleName() + ")";
        }
    }

    // ---------------------------------------------------------------- câmera

    /** Linhas de fila/atraso para o inventário; chaves de fornecedor completas vão para um arquivo. */
    static void camera(String id, CameraCharacteristics ch, File pasta, Log log) {
        Byte prof = ch.get(CameraCharacteristics.REQUEST_PIPELINE_MAX_DEPTH);
        Integer sync = ch.get(CameraCharacteristics.SYNC_MAX_LATENCY);
        Integer parciais = ch.get(CameraCharacteristics.REQUEST_PARTIAL_RESULT_COUNT);
        log.L("   fila: pipeline de até " + (prof == null ? "?" : prof) + " quadros (REQUEST_PIPELINE_MAX_DEPTH), sincronia "
                + nomeSync(sync) + ", resultados parciais " + (parciais == null ? "?" : parciais));
        if (Build.VERSION.SDK_INT >= 33) {
            long[] usos = ch.get(CameraCharacteristics.SCALER_AVAILABLE_STREAM_USE_CASES);
            log.L("   usos de saída anunciados: " + nomesUsos(usos));
        }
        // Tabela de alta velocidade com o lote máximo (5 inteiros por entrada: largura, altura, fps mín., fps máx., lote).
        // No CHI da Qualcomm, lote 1 nesta tabela faz o HAL juntar fps/60 quadros por dentro (HALOutputBufferCombined);
        // outro valor vira o número de quadros por lote. Lido em ExtensionModule::SearchNumBatchedFrames (22/12/2026).
        try {
            int[] hs = ch.get(new CameraCharacteristics.Key<>("android.control.availableHighSpeedVideoConfigurations", int[].class));
            if (hs != null && hs.length >= 5) {
                StringBuilder sb = new StringBuilder("   alta velocidade com lote:");
                for (int i = 0; i + 4 < hs.length; i += 5)
                    sb.append(String.format(Locale.US, " %dx%d@%d-%d lote %d%s;", hs[i], hs[i + 1], hs[i + 2], hs[i + 3], hs[i + 4],
                            hs[i + 4] == 1 ? " (junta fps/60 por dentro)" : ""));
                log.L(sb.toString());
            }
        } catch (Exception e) {
            log.L("   tabela de alta velocidade com lote: " + e);
        }
        List<String> fChar = new ArrayList<>(), fPed = new ArrayList<>(), fRes = new ArrayList<>();
        for (CameraCharacteristics.Key<?> k : ch.getKeys()) {
            if (k.getName().startsWith("android.")) continue;
            Object v = null;
            try { v = ch.get(k); } catch (Exception ignored) { }
            fChar.add(k.getName() + " = " + texto(v));
        }
        List<CaptureRequest.Key<?>> ped = ch.getAvailableCaptureRequestKeys();
        if (ped != null) for (CaptureRequest.Key<?> k : ped) if (!k.getName().startsWith("android.")) fPed.add(k.getName());
        List<CaptureResult.Key<?>> res = ch.getAvailableCaptureResultKeys();
        if (res != null) for (CaptureResult.Key<?> k : res) if (!k.getName().startsWith("android.")) fRes.add(k.getName());

        File arq = new File(pasta, "chaves-fornecedor-camera-" + id + ".txt");
        try (BufferedWriter w = new BufferedWriter(new FileWriter(arq))) {
            w.write("# Câmera " + id + ": chaves que não são do Android (fornecedor). Só leitura.\n\n## Características (valor)\n");
            for (String s : fChar) w.write(s + "\n");
            w.write("\n## Aceitas no pedido\n");
            for (String s : fPed) w.write(s + "\n");
            w.write("\n## Devolvidas no resultado\n");
            for (String s : fRes) w.write(s + "\n");
        } catch (IOException e) {
            log.L("   (não gravei " + arq.getName() + ": " + e + ")");
        }
        List<String> marcadas = new ArrayList<>();
        for (String s : fPed) if (interessa(s)) marcadas.add(s);
        log.L(String.format(Locale.US, "   chaves de fornecedor: %d características, %d no pedido, %d no resultado (lista em %s)",
                fChar.size(), fPed.size(), fRes.size(), arq.getName()));
        if (!marcadas.isEmpty()) log.L("   no pedido, ligadas a fila/atraso/modo: " + marcadas);
    }

    private static String nomeSync(Integer s) {
        if (s == null) return "?";
        if (s == CameraMetadata.SYNC_MAX_LATENCY_PER_FRAME_CONTROL) return "por quadro (o ajuste vale no próprio quadro)";
        if (s == CameraMetadata.SYNC_MAX_LATENCY_UNKNOWN) return "desconhecida";
        return "ajuste vale " + s + " quadros depois";
    }

    private static String nomesUsos(long[] u) {
        if (u == null) return "nenhum";
        String[] n = {"DEFAULT", "PREVIEW", "STILL_CAPTURE", "VIDEO_RECORD", "PREVIEW_VIDEO_STILL", "VIDEO_CALL", "CROPPED_RAW"};
        StringBuilder sb = new StringBuilder();
        for (long x : u) sb.append(x >= 0 && x < n.length ? n[(int) x] : String.valueOf(x)).append(' ');
        return sb.toString().trim();
    }

    /** Valor curto de qualquer tipo (inclusive vetores primitivos), cortado em 160 caracteres. */
    static String texto(Object v) {
        if (v == null) return "null";
        String s;
        if (v.getClass().isArray()) {
            int n = Array.getLength(v);
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < n && sb.length() < 160; i++) { if (i > 0) sb.append(", "); sb.append(Array.get(v, i)); }
            if (sb.length() >= 160) sb.append("…");
            s = sb.append("] (").append(n).append(")").toString();
        } else {
            s = String.valueOf(v);
        }
        return s.length() > 200 ? s.substring(0, 200) + "…" : s;
    }

    // ---------------------------------------------------------------- codificadores

    /** Codificadores de vídeo H.264/H.265 por hardware: recursos e parâmetros de fornecedor. */
    static void codificadores(File pasta, Log log) {
        for (MediaCodecInfo ci : new MediaCodecList(MediaCodecList.REGULAR_CODECS).getCodecInfos()) {
            if (!ci.isEncoder()) continue;
            if (Build.VERSION.SDK_INT >= 29 && !ci.isHardwareAccelerated()) continue;
            for (String tipo : ci.getSupportedTypes()) {
                if (!tipo.equals(MediaFormat.MIMETYPE_VIDEO_AVC) && !tipo.equals(MediaFormat.MIMETYPE_VIDEO_HEVC)) continue;
                try {
                    codificador(ci, tipo, pasta, log);
                } catch (Exception e) {
                    log.L("   " + ci.getName() + ": " + e);
                }
            }
        }
    }

    private static void codificador(MediaCodecInfo ci, String tipo, File pasta, Log log) throws IOException {
        MediaCodecInfo.CodecCapabilities cc = ci.getCapabilitiesForType(tipo);
        StringBuilder rec = new StringBuilder();
        rec.append("intra-refresh ").append(cc.isFeatureSupported(MediaCodecInfo.CodecCapabilities.FEATURE_IntraRefresh) ? "sim" : "não");
        if (Build.VERSION.SDK_INT >= 30)
            rec.append(", baixo atraso ").append(cc.isFeatureSupported(MediaCodecInfo.CodecCapabilities.FEATURE_LowLatency) ? "sim" : "não");
        if (Build.VERSION.SDK_INT >= 31)
            rec.append(", limites de QP ").append(cc.isFeatureSupported(MediaCodecInfo.CodecCapabilities.FEATURE_QpBounds) ? "sim" : "não");
        MediaCodecInfo.EncoderCapabilities ec = cc.getEncoderCapabilities();
        if (ec != null) {
            rec.append(", taxa: ");
            if (ec.isBitrateModeSupported(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR)) rec.append("CBR ");
            if (ec.isBitrateModeSupported(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_VBR)) rec.append("VBR ");
            if (ec.isBitrateModeSupported(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CQ)) rec.append("CQ ");
            if (Build.VERSION.SDK_INT >= 31 && ec.isBitrateModeSupported(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR_FD)) rec.append("CBR_FD ");
        }
        log.L("\n-- " + ci.getName() + " (" + tipo + "): " + rec.toString().trim());
        MediaCodecInfo.VideoCapabilities vc = cc.getVideoCapabilities();
        if (vc != null) {
            try {
                log.L("   720p: até " + vc.getSupportedFrameRatesFor(1280, 720).getUpper().intValue() + " fps anunciados; medidos "
                        + (vc.getAchievableFrameRatesFor(1280, 720) == null ? "?" : vc.getAchievableFrameRatesFor(1280, 720)));
            } catch (Exception ignored) { }
        }
        if (Build.VERSION.SDK_INT < 31) { log.L("   (parâmetros de fornecedor só a partir do Android 12)"); return; }

        MediaCodec c = MediaCodec.createByCodecName(ci.getName());
        List<String> todos = new ArrayList<>(), marcados = new ArrayList<>();
        try {
            for (String nome : c.getSupportedVendorParameters()) {
                String linha = nome;
                try {
                    MediaCodec.ParameterDescriptor d = c.getParameterDescriptor(nome);
                    if (d != null) linha += " : " + nomeTipo(d.getType());
                } catch (Exception ignored) { }
                todos.add(linha);
                if (interessa(nome)) marcados.add(linha);
            }
        } finally {
            c.release();
        }
        File arq = new File(pasta, "parametros-" + ci.getName() + ".txt");
        try (BufferedWriter w = new BufferedWriter(new FileWriter(arq))) {
            w.write("# " + ci.getName() + " (" + tipo + "): parâmetros de fornecedor aceitos no MediaFormat. Só leitura.\n");
            for (String s : todos) w.write(s + "\n");
        }
        log.L("   " + todos.size() + " parâmetros de fornecedor (lista em " + arq.getName() + ")");
        for (String s : marcados) log.L("     " + s);
    }

    private static String nomeTipo(int t) {
        switch (t) {
            case MediaFormat.TYPE_INTEGER: return "inteiro";
            case MediaFormat.TYPE_LONG: return "longo";
            case MediaFormat.TYPE_FLOAT: return "real";
            case MediaFormat.TYPE_STRING: return "texto";
            case MediaFormat.TYPE_BYTE_BUFFER: return "bytes";
            default: return "tipo " + t;
        }
    }
}
