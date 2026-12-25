package spectre.camerateste;

/** Processa a voz mono PCM16 antes de enviá-la ao alto-falante. Uma instância por fluxo. */
final class Voz {
    private static final double LIMIAR = Math.pow(10, -9.0 / 20);
    private static final double RAZAO = 3;
    private static final double TETO = Math.floor(32767 * Math.pow(10, -1.0 / 20));

    private final double filtroGraves, soltura, suavizacao;
    private volatile double ganhoAlvo = 1;
    private double ganhoAtual = 1;
    private double entradaAnterior, filtradoAnterior, envelope;

    Voz(int amostrasPorSegundo) {
        if (amostrasPorSegundo < 8000 || amostrasPorSegundo > 48000)
            throw new IllegalArgumentException("Taxa de áudio fora de 8–48 kHz");
        filtroGraves = Math.exp(-2 * Math.PI * 180 / amostrasPorSegundo);
        soltura = Math.exp(-1.0 / (0.1 * amostrasPorSegundo));
        suavizacao = Math.exp(-1.0 / (0.01 * amostrasPorSegundo));
    }

    /** Ganho digital de até +6 dB, antes do limite de saída. Pode ser alterado durante a fala. */
    void ganhoDb(double db) {
        if (!Double.isFinite(db) || db < 0 || db > 6)
            throw new IllegalArgumentException("Ganho de voz fora de 0–6 dB");
        ganhoAlvo = Math.pow(10, db / 20);
    }

    /** Processa o bloco no lugar, preservando o estado entre chamadas, sem enfileirar áudio. */
    void processar(short[] pcm, int inicio, int quantidade) {
        if (inicio < 0 || quantidade < 0 || inicio > pcm.length - quantidade)
            throw new IndexOutOfBoundsException();

        double alvo = ganhoAlvo;
        for (int i = inicio; i < inicio + quantidade; i++) {
            double entrada = pcm[i] / 32768.0;
            // Tira energia dos graves para favorecer a inteligibilidade em um alto-falante pequeno.
            double filtrado = filtroGraves * (filtradoAnterior + entrada - entradaAnterior);
            entradaAnterior = entrada;
            filtradoAnterior = filtrado;

            // Ataque imediato e soltura de 100 ms. Comprime os picos e evita cortar a forma de onda.
            envelope = Math.max(Math.abs(filtrado), envelope * soltura);
            double compressao = envelope > LIMIAR
                    ? Math.pow(LIMIAR / envelope, 1 - 1 / RAZAO) : 1;
            ganhoAtual = alvo + suavizacao * (ganhoAtual - alvo);
            double ganho = ganhoAtual * compressao;
            if (envelope > 0) ganho = Math.min(ganho, TETO / (32768 * envelope));
            pcm[i] = (short) Math.round(32768 * filtrado * ganho);
        }
    }
}
