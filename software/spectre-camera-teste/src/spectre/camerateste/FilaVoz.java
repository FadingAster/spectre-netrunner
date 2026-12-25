package spectre.camerateste;

import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.TreeMap;

/**
 * Põe em ordem a voz que chega da estação (pc/voz.mjs) e diz o que tocar a cada 20 ms.
 *
 * Datagrama, no mesmo canal dos comandos SPC1: "SPV1", fluxo (4 bytes, muda a cada vez que a estação abre), número do
 * quadro (4), tamanho do quadro atual (2), quadro atual e uma cópia do anterior. Cada quadro é um pacote Opus de 20 ms.
 * A cópia cobre a perda de um datagrama sem pedir de novo.
 *
 * Sem dependência do Android, para ser testada no PC (teste/SomTeste.java).
 */
final class FilaVoz {
    /** Falta um quadro, mas ainda há som no alto-falante: pergunte de novo daqui a pouco. */
    static final byte[] ESPERE = new byte[0];
    /** O quadro não veio a tempo: o decodificador deve disfarçar. */
    static final byte[] PERDIDO = new byte[0];

    private static final int QUADRO_MS = 20, FOLGA_MS = 15, MAX_FILA = 15, MAX_BURACO = 5;

    private final int alvo;
    private final TreeMap<Integer, byte[]> fila = new TreeMap<>();
    private int fluxo, proximo, seguidos;
    private boolean temFluxo, tocando;
    private long primeiroMs;

    /** @param alvo quadros juntados antes de começar a falar; cada um são 20 ms a mais de atraso e de folga */
    FilaVoz(int alvo) { this.alvo = alvo; }

    /** Devolve false se não for voz. */
    synchronized boolean chegou(byte[] b, int n, long agoraMs) {
        if (n < 15 || b[0] != 'S' || b[1] != 'P' || b[2] != 'V' || b[3] != '1') return false;
        ByteBuffer d = ByteBuffer.wrap(b, 4, n - 4);
        int f = d.getInt(), num = d.getInt(), tam = d.getShort() & 0xffff;
        if (tam == 0 || tam > d.remaining()) return false;
        if (!temFluxo || f != fluxo) {
            fila.clear();
            fluxo = f;
            temFluxo = true;
            tocando = false;
            proximo = Integer.MIN_VALUE;
        }
        if (fila.isEmpty()) primeiroMs = agoraMs;
        guardar(num, b, 14, tam);
        if (n > 14 + tam) guardar(num - 1, b, 14 + tam, n - 14 - tam);
        while (fila.size() > MAX_FILA) fila.pollFirstEntry(); // atraso acumulado: pula para o presente
        return true;
    }

    private void guardar(int num, byte[] b, int de, int tam) {
        if (num >= proximo && !fila.containsKey(num)) fila.put(num, Arrays.copyOfRange(b, de, de + tam));
    }

    /**
     * @param folgaMs som que o alto-falante ainda tem para tocar
     * @return um pacote Opus, PERDIDO, ESPERE ou null (ninguém está falando)
     */
    synchronized byte[] proximo(long folgaMs, long agoraMs) {
        if (!tocando) {
            if (fila.isEmpty() || (fila.size() < alvo && agoraMs - primeiroMs < alvo * QUADRO_MS)) return null;
            tocando = true;
            seguidos = 0;
            proximo = fila.firstKey();
        }
        if (!fila.isEmpty() && (fila.firstKey() - proximo > MAX_BURACO || fila.size() >= MAX_FILA)) proximo = fila.firstKey();
        byte[] p = fila.remove(proximo);
        if (p != null) { proximo++; seguidos = 0; return p; }
        if (folgaMs > FOLGA_MS) return ESPERE;
        if (++seguidos > MAX_BURACO && fila.isEmpty()) { tocando = false; return null; }
        proximo++;
        return PERDIDO;
    }

    synchronized boolean tocando() { return tocando; }
}
