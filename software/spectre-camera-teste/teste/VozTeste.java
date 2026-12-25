package spectre.camerateste;

import java.util.Arrays;

/** Testa o DSP com sinais sintéticos, sem aparelho e sem medir pressão sonora. */
public final class VozTeste {
    private static final int TAXA = 48000;

    private static short[] tom(int hz, int amplitude) {
        short[] pcm = new short[TAXA];
        for (int i = 0; i < pcm.length; i++)
            pcm[i] = (short) Math.round(amplitude * Math.sin(2 * Math.PI * hz * i / TAXA));
        return pcm;
    }

    private static double rms(short[] pcm) {
        double soma = 0;
        for (int i = TAXA / 2; i < pcm.length; i++) soma += (double) pcm[i] * pcm[i];
        return Math.sqrt(soma / (pcm.length - TAXA / 2));
    }

    private static int pico(short[] pcm) {
        int pico = 0;
        for (short amostra : pcm) pico = Math.max(pico, Math.abs((int) amostra));
        return pico;
    }

    private static void exigir(boolean ok, String mensagem) {
        if (!ok) throw new AssertionError(mensagem);
    }

    public static void main(String[] args) {
        short[] normal = tom(1000, 2000);
        short[] amplificado = normal.clone();
        new Voz(TAXA).processar(normal, 0, normal.length);
        Voz voz = new Voz(TAXA);
        voz.ganhoDb(6);
        voz.processar(amplificado, 0, amplificado.length);
        double ganhoDb = 20 * Math.log10(rms(amplificado) / rms(normal));
        exigir(Math.abs(ganhoDb - 6) < 0.1, "Ganho incorreto: " + ganhoDb);

        short[] forte = tom(1000, 32767);
        for (int i = 0; i < 100; i++) forte[i] = i % 2 == 0 ? Short.MIN_VALUE : Short.MAX_VALUE;
        short[] blocos = forte.clone();
        Voz inteira = new Voz(TAXA);
        inteira.ganhoDb(6);
        inteira.processar(forte, 0, forte.length);
        int limite = (int) Math.floor(32767 * Math.pow(10, -1.0 / 20));
        exigir(pico(forte) <= limite, "Pico acima do limite digital de -1 dBFS");

        Voz emBlocos = new Voz(TAXA);
        emBlocos.ganhoDb(6);
        for (int i = 0; i < blocos.length; i += 480)
            emBlocos.processar(blocos, i, Math.min(480, blocos.length - i));
        exigir(Arrays.equals(forte, blocos), "Estado do filtro muda nas bordas dos blocos");

        short[] grave = tom(60, 2000);
        new Voz(TAXA).processar(grave, 0, grave.length);
        exigir(rms(grave) < rms(normal) * 0.4, "Filtro de graves ineficaz");

        boolean rejeitou = false;
        try { voz.ganhoDb(Double.NaN); } catch (IllegalArgumentException e) { rejeitou = true; }
        exigir(rejeitou, "Aceitou ganho inválido");
        System.out.printf(java.util.Locale.ROOT,
                "Voz: ganho %.2f dB, pico %d/%d, blocos idênticos, graves atenuados.%n",
                ganhoDb, pico(forte), limite);
    }
}
