package spectre.camerateste;

import java.util.ArrayList;
import java.util.List;

/**
 * O que diminuir quando o celular esquenta. Decisão do autor (23/12/2026): diminuir antes de parar, e nunca mexer nos
 * quadros por segundo do vídeo de pilotar.
 *
 * Um degrau por vez: a filmagem cai de qualidade até 1080p; depois, a qualidade do vídeo de pilotar; só então, e muito
 * quente, a filmagem para. A filmagem não volta a subir no meio de um arquivo: só na gravação seguinte, já frio.
 *
 * Sem dependência do Android, para ser testado no PC (teste/CalorTeste.java).
 */
final class Calor {
    enum Acao { NADA, FILME_MENOR, PILOTO_MENOR, PARAR_FILME, RETOMAR_FILME, PILOTO_NORMAL }

    /** PowerManager.THERMAL_STATUS_*: 3 = o sistema já está segurando o desempenho; 4 = no limite. */
    private static final int FRIO = 1, QUENTE = 3, MUITO = 4;
    /** Tempo seguido naquele nível antes de agir, e entre um degrau e outro (ms), para o alívio fazer efeito. */
    private static final long ESPERA = 5000, ESPERA_MUITO = 2000, ENTRE = 45_000, ENTRE_MUITO = 10_000, ESFRIAR = 60_000;

    private long quenteDesde = -1, muitoDesde = -1, frioDesde = -1, ultima = Long.MIN_VALUE / 2;
    private int degraus;
    private boolean pilotoMenor, parou;

    /** @param haMenor a filmagem ainda tem uma qualidade abaixo da atual */
    Acao olhar(long agora, int nivel, boolean gravando, boolean haMenor) {
        quenteDesde = desde(quenteDesde, nivel >= QUENTE, agora);
        muitoDesde = desde(muitoDesde, nivel >= MUITO, agora);
        frioDesde = desde(frioDesde, nivel <= FRIO, agora);
        boolean muito = passou(muitoDesde, agora, ESPERA_MUITO) && agora - ultima >= ENTRE_MUITO;
        Acao a = Acao.NADA;
        if (muito || passou(quenteDesde, agora, ESPERA) && agora - ultima >= ENTRE) {
            if (gravando && haMenor) { degraus++; a = Acao.FILME_MENOR; }
            else if (!pilotoMenor) { pilotoMenor = true; a = Acao.PILOTO_MENOR; }
            else if (muito && gravando) { parou = true; a = Acao.PARAR_FILME; }
        } else if (passou(frioDesde, agora, ESFRIAR) && agora - ultima >= ESFRIAR) {
            if (parou) { parou = false; a = Acao.RETOMAR_FILME; }
            else if (pilotoMenor) { pilotoMenor = false; a = Acao.PILOTO_NORMAL; }
        }
        if (a != Acao.NADA) ultima = agora;
        return a;
    }

    private static long desde(long antes, boolean vale, long agora) { return !vale ? -1 : antes < 0 ? agora : antes; }
    private static boolean passou(long desde, long agora, long quanto) { return desde >= 0 && agora - desde >= quanto; }

    /** A estação mandou gravar ou parar: esquece a parada e, se já esfriou, volta à qualidade pedida. */
    void novaGravacao(long agora) {
        parou = false;
        if (passou(frioDesde, agora, ESFRIAR)) degraus = 0;
    }

    int degraus() { return degraus; }
    boolean pilotoMenor() { return pilotoMenor; }
    boolean parouFilme() { return parou; }
    /** Para o estado: "filme_menor,piloto_menor,filme_parado", só o que vale; "" = nada. */
    String texto() {
        List<String> l = new ArrayList<>();
        if (degraus > 0) l.add("filme_menor");
        if (pilotoMenor) l.add("piloto_menor");
        if (parou) l.add("filme_parado");
        return String.join(",", l);
    }

    /** Quantos degraus existem abaixo do melhor modo, sem passar de 1080p para menos. `modos`: { largura, altura, fps }, do melhor ao pior. */
    static int menores(int[][] modos) {
        int n = 0;
        while (n + 1 < modos.length && modos[n + 1][1] >= 1080) n++;
        return n;
    }
    static int[] escolher(int[][] modos, int degraus) { return modos.length == 0 ? null : modos[Math.min(degraus, menores(modos))]; }
}
