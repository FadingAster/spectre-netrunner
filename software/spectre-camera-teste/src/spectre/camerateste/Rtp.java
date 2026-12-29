package spectre.camerateste;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.List;

/**
 * Empacota um quadro comprimido (H.264 ou H.265, formato Annex B com 00 00 01) em pacotes RTP
 * de até 1200 bytes: RFC 6184 (H.264, FU-A) e RFC 7798 (H.265, FU). Sem dependência do Android,
 * para poder ser testado no PC (ver teste/RtpTeste.java).
 */
class Rtp {
    private final DatagramSocket sock;
    private final InetAddress destino;
    private final int porta;
    private final boolean hevc;
    /** Tipo de carga: 96 + número da faixa (96 quando a imagem vai inteira; ver Faixas.java). */
    private final int tipoCarga;
    private int seq = (int) (Math.random() * 65535);
    private final int ssrc = (int) (Math.random() * Integer.MAX_VALUE);
    private final byte[] pacote = new byte[1500];
    private static final int CARGA = 1200;
    long pacotes;
    /** Só para teste: joga fora 1 de cada N pacotes (0 = nenhum), para simular perda no Wi-Fi. */
    int descartarCada;
    private int noQuadro;

    /**
     * Extensão do cabeçalho RTP (RFC 8285, id 1, 5 bytes), só com LTR ligado: número do quadro (16 bits), número
     * do quadro em que ele se apoia (16 bits) e sinais (bit 0 = primeiro pacote do quadro, bit 1 = sem referência).
     * Vai em todos os pacotes; quem não conhece a extensão (ffplay) pula. O rumo da câmera (abaixo) não depende do LTR.
     */
    boolean ext;
    int extQuadro, extRef;
    boolean extSemRef;

    /**
     * Para onde a câmera apontava neste quadro (Rumo.java), ou null. Vai só no primeiro pacote do quadro, como segundo
     * elemento da extensão (id 2): o quatérnio do aparelho em 4 números de 16 bits (x 32767), a distância focal em décimos de
     * milésimo da largura da imagem (16 bits) e os quartos de volta do sensor (8 bits).
     */
    byte[] extRumo;

    Rtp(DatagramSocket sock, InetAddress destino, int porta, boolean hevc) { this(sock, destino, porta, hevc, 0); }

    Rtp(DatagramSocket sock, InetAddress destino, int porta, boolean hevc, int faixa) {
        this.tipoCarga = 96 + faixa;
        this.sock = sock;
        this.destino = destino;
        this.porta = porta;
        this.hevc = hevc;
    }

    /** Carimbo RTP (90 kHz) do quadro com esse horário. */
    static int carimbo(long ptsUs) { return (int) (ptsUs * 90 / 1000); }

    /** Manda o quadro e devolve quantos pacotes ele ocupou. */
    int enviarUnidade(byte[] au, long ptsUs) throws IOException {
        noQuadro = 0;
        int ts = carimbo(ptsUs);
        List<int[]> nals = new ArrayList<>();
        int n = au.length, i = 0, ini = -1;
        while (i + 3 <= n) {
            if (au[i] == 0 && au[i + 1] == 0 && (au[i + 2] == 1 || (i + 3 < n && au[i + 2] == 0 && au[i + 3] == 1))) {
                int sc = au[i + 2] == 1 ? 3 : 4;
                if (ini >= 0) nals.add(new int[]{ini, i});
                i += sc;
                ini = i;
            } else {
                i++;
            }
        }
        if (ini >= 0) nals.add(new int[]{ini, n});
        else nals.add(new int[]{0, n});
        for (int k = 0; k < nals.size(); k++) {
            int a = nals.get(k)[0], b = nals.get(k)[1];
            while (b > a && au[b - 1] == 0) b--; // zeros de enchimento antes do próximo início
            enviarNal(au, a, b - a, ts, k == nals.size() - 1);
        }
        return noQuadro;
    }

    private void enviarNal(byte[] d, int off, int len, int ts, boolean ultimo) throws IOException {
        if (len <= 0) return;
        if (len <= CARGA) {
            int p = cabecalho(ultimo, ts);
            System.arraycopy(d, off, pacote, p, len);
            mandar(p + len);
            return;
        }
        int hdr = hevc ? 2 : 1;
        int tipo;
        byte fuInd0, fuInd1 = 0;
        if (hevc) {
            tipo = (d[off] >> 1) & 0x3f;
            fuInd0 = (byte) ((d[off] & 0x81) | (49 << 1));
            fuInd1 = d[off + 1];
        } else {
            tipo = d[off] & 0x1f;
            fuInd0 = (byte) ((d[off] & 0xe0) | 28);
        }
        int pos = off + hdr, fim = off + len;
        boolean primeiro = true;
        while (pos < fim) {
            int pedaco = Math.min(CARGA - hdr - 1, fim - pos);
            boolean fimNal = pos + pedaco >= fim;
            int p = cabecalho(ultimo && fimNal, ts);
            pacote[p++] = fuInd0;
            if (hevc) pacote[p++] = fuInd1;
            pacote[p++] = (byte) ((primeiro ? 0x80 : 0) | (fimNal ? 0x40 : 0) | tipo);
            System.arraycopy(d, pos, pacote, p, pedaco);
            mandar(p + pedaco);
            pos += pedaco;
            primeiro = false;
        }
    }

    private int cabecalho(boolean marcador, int ts) {
        pacote[0] = (byte) 0x80;
        pacote[1] = (byte) ((marcador ? 0x80 : 0) | tipoCarga);
        pacote[2] = (byte) (seq >> 8);
        pacote[3] = (byte) seq;
        seq = (seq + 1) & 0xffff;
        pacote[4] = (byte) (ts >> 24);
        pacote[5] = (byte) (ts >> 16);
        pacote[6] = (byte) (ts >> 8);
        pacote[7] = (byte) ts;
        pacote[8] = (byte) (ssrc >> 24);
        pacote[9] = (byte) (ssrc >> 16);
        pacote[10] = (byte) (ssrc >> 8);
        pacote[11] = (byte) ssrc;
        byte[] rumo = noQuadro == 0 ? extRumo : null;
        if (!ext && rumo == null) return 12;
        pacote[0] = (byte) 0x90;
        pacote[12] = (byte) 0xBE;
        pacote[13] = (byte) 0xDE;
        int p = 16;
        if (ext) {
            pacote[p++] = (1 << 4) | 4;
            pacote[p++] = (byte) (extQuadro >> 8);
            pacote[p++] = (byte) extQuadro;
            pacote[p++] = (byte) (extRef >> 8);
            pacote[p++] = (byte) extRef;
            pacote[p++] = (byte) ((noQuadro == 0 ? 1 : 0) | (extSemRef ? 2 : 0));
        }
        if (rumo != null) {
            pacote[p++] = (byte) ((2 << 4) | (rumo.length - 1));
            System.arraycopy(rumo, 0, pacote, p, rumo.length);
            p += rumo.length;
        }
        while (p % 4 != 0) pacote[p++] = 0; // a extensão é contada em palavras de 32 bits
        pacote[14] = 0;
        pacote[15] = (byte) ((p - 16) / 4);
        return p;
    }

    private void mandar(int len) throws IOException {
        pacotes++;
        noQuadro++;
        if (descartarCada > 0 && pacotes % descartarCada == 0) return;
        sock.send(new DatagramPacket(pacote, len, destino, porta));
    }
}
