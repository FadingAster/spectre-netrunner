package spectre.camerateste;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * O vídeo de pilotar que a estação quer: ligado ou parado, quadros por segundo e formato. Só decide; quem abre a câmera é
 * o MainActivity.vigiar(). Uma troca só vale depois de sair imagem: se não sair, volta ao último que funcionava, porque
 * com o drone no ar um pedido que a câmera não aceita não pode deixar quem pilota sem imagem.
 *
 *   piloto=0|1   fps=30|60|120   formato=h264|h265
 *
 * Sem dependência do Android, para ser testado no PC (teste/PilotoTeste.java).
 */
final class Piloto {
    enum Acao { NADA, PARAR, LIGAR }

    private static final int PROVA = 10; // quadros

    private boolean ligado = true, mudou, provando, hevc, hevcBom;
    private int fps, fpsBom;
    private String falha;

    Piloto(int fps, boolean hevc) { this.fps = fpsBom = fps; this.hevc = hevcBom = hevc; }

    static boolean meu(String nome) { return nome.equals("piloto") || nome.equals("fps") || nome.equals("formato"); }

    /** Só confere: o nome do que está errado, ou null. */
    static String errado(Map<String, String> p) {
        String v = p.get("piloto"), q = p.get("fps"), f = p.get("formato");
        if (v != null && !v.equals("0") && !v.equals("1")) return "piloto";
        if (q != null && !q.equals("30") && !q.equals("60") && !q.equals("120")) return "fps";
        if (f != null && !f.equals("h264") && !f.equals("h265")) return "formato";
        return null;
    }

    /** Aplica tudo ou nada; devolve o nome do que está errado, ou null. */
    synchronized String pedir(Map<String, String> p) {
        String erro = errado(p);
        if (erro != null) return erro;
        boolean liga = p.containsKey("piloto") ? p.get("piloto").equals("1") : ligado;
        int q = p.containsKey("fps") ? Integer.parseInt(p.get("fps")) : fps;
        boolean h = p.containsKey("formato") ? p.get("formato").equals("h265") : hevc;
        boolean outro = q != fps || h != hevc;
        if (outro) falha = null;
        if (liga && (outro || !ligado)) mudou = true;
        ligado = liga; fps = q; hevc = h;
        notifyAll();
        return null;
    }

    /** O que fazer agora. LIGAR vale também para trocar com o vídeo andando, e é dito uma vez só. */
    synchronized Acao proxima(boolean aberto) {
        if (!ligado) { mudou = provando = false; return aberto ? Acao.PARAR : Acao.NADA; }
        if (!mudou) return Acao.NADA;
        mudou = false;
        provando = fps != fpsBom || hevc != hevcBom;
        return Acao.LIGAR;
    }

    /** Quadros que já saíram deste vídeo. Verdadeiro uma vez, quando a troca acaba de se provar: hora de guardar. */
    synchronized boolean viu(long quadros) {
        if (!provando || mudou || quadros < PROVA) return false;
        provando = false; fpsBom = fps; hevcBom = hevc;
        return true;
    }

    /** O vídeo caiu. Se era uma troca ainda sem prova, volta ao que funcionava e devolve verdadeiro. */
    synchronized boolean voltar() {
        if (!provando) return false;
        falha = fps + "_" + (hevc ? "h265" : "h264");
        fps = fpsBom; hevc = hevcBom; provando = false;
        return true;
    }

    synchronized boolean ligado() { return ligado; }
    synchronized boolean provando() { return provando; }
    synchronized int fps() { return fps; }
    synchronized boolean hevc() { return hevc; }

    /** Espera até `ms`, ou menos se chegar um pedido. */
    synchronized void esperar(long ms) throws InterruptedException { if (!mudou) wait(ms); }

    /** Para o estado mandado à estação. */
    synchronized Map<String, String> estado() {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("piloto", ligado ? "1" : "0");
        m.put("fps", String.valueOf(fps));
        m.put("formato", hevc ? "h265" : "h264");
        if (ligado && (provando || mudou)) m.put("trocando", "1");
        if (falha != null) m.put("piloto_falha", falha);
        return m;
    }

    /** O que está valendo, para a resposta ao pedido. */
    synchronized String texto() { return "piloto=" + (ligado ? 1 : 0) + " fps=" + fps + " formato=" + (hevc ? "h265" : "h264"); }
}
