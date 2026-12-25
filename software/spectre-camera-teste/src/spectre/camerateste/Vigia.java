package spectre.camerateste;

/**
 * Decide quando religar o vídeo sozinho. Quem usa olha a cada ~0,5 s, informa quantos quadros já saíram e obedece.
 * Entre tentativas, espera cada vez mais. Depois de TENTATIVAS seguidas sem sucesso, pede para reiniciar o app inteiro,
 * porque às vezes só isso solta a câmera do sistema.
 *
 * Sem dependência do Android, para ser testado no PC (teste/SozinhoTeste.java).
 */
class Vigia {
    enum Acao { NADA, RELIGAR, REINICIAR }

    static final int TENTATIVAS = 6;
    private static final long SEM_IMAGEM = 2000;    // ms sem quadro novo = caiu
    private static final long PARA_ABRIR = 8000;    // a primeira imagem depois de ligar pode demorar isto
    private static final long BOM_POR = 10_000;     // depois disto com imagem, esquece as falhas
    private static final long ESPERA_MAX = 8000;
    private static final long RETOMAR = 60_000;

    private long ligado, mudou, bomDesde = -1, proxima, contagem = Long.MIN_VALUE;
    private int falhas;
    private boolean teveImagem;

    /** Uma tentativa de ligar terminou de ser feita (dando certo ou não). */
    void ligou(long agora) {
        ligado = mudou = agora;
        teveImagem = false;
        bomDesde = -1;
        contagem = Long.MIN_VALUE;
    }

    /** @param quadros quantos quadros já saíram desde que ligou; negativo = já se sabe que caiu */
    Acao olhar(long agora, long quadros) {
        if (quadros >= 0) {
            if (contagem == Long.MIN_VALUE) contagem = quadros;
            else if (quadros != contagem) {
                contagem = quadros;
                mudou = agora;
                teveImagem = true;
                if (bomDesde < 0) bomDesde = agora;
                if (agora - bomDesde >= BOM_POR) falhas = 0;
            }
            if (agora - (teveImagem ? mudou : ligado) <= (teveImagem ? SEM_IMAGEM : PARA_ABRIR)) return Acao.NADA;
        }
        if (falhas > 0 && agora < proxima) return Acao.NADA;
        if (falhas >= TENTATIVAS) return Acao.REINICIAR;
        falhas++;
        proxima = agora + Math.min(ESPERA_MAX, 500L << falhas);
        bomDesde = -1;
        return Acao.RELIGAR;
    }

    int falhas() { return falhas; }

    /** Se o app caiu gravando há pouco, volta gravando. Os dois instantes são do relógio de parede, em ms. */
    static boolean retomar(long agora, long ultimaGravacao) {
        return ultimaGravacao > 0 && agora >= ultimaGravacao && agora - ultimaGravacao <= RETOMAR;
    }
}
