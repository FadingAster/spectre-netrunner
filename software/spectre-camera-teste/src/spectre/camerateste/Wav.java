package spectre.camerateste;

import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

/**
 * Som sem compressão (mono, 16 bits). O cabeçalho começa dizendo "tamanho desconhecido": se a energia cair, o arquivo
 * abre assim mesmo. São ~6 MB por minuto, perto de 1% do vídeo em 4K.
 */
final class Wav {
    private final RandomAccessFile f;
    private long bytes;
    private boolean aberto = true;

    Wav(File arquivo, int taxa) throws IOException {
        f = new RandomAccessFile(arquivo, "rw");
        f.setLength(0);
        ByteBuffer h = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        h.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(-1).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII))
                .putInt(16).putShort((short) 1).putShort((short) 1).putInt(taxa).putInt(2 * taxa).putShort((short) 2).putShort((short) 16)
                .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(-1);
        f.write(h.array());
    }

    void escrever(byte[] b, int n) throws IOException { f.write(b, 0, n); bytes += n; }

    /** Leva o que foi escrito de verdade para a memória. Pode demorar: chamar de outra linha. */
    void garantir() throws IOException { f.getFD().sync(); }

    synchronized void fechar() throws IOException {
        if (!aberto) return;
        aberto = false;
        try {
            if (bytes < 0xffffff00L) {
                f.seek(4); f.writeInt(Integer.reverseBytes((int) (bytes + 36)));
                f.seek(40); f.writeInt(Integer.reverseBytes((int) bytes));
            }
            garantir();
        } finally { f.close(); }
    }
}
