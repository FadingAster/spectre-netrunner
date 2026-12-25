package spectre.camerateste;

/** Limite de borrão e trava de cor (Luz.java), com uma câmera falsa que obedece 4 quadros depois. */
public class LuzTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }

    static final long MS = 1_000_000L;
    static final int ISO_MIN = 100, ISO_MAX = 6400;

    /** Brilho automático de verdade: aumenta primeiro o tempo, depois a sensibilidade. `luz` = tempo x ISO que a cena pede (ms x ISO). */
    static class Camera {
        final Luz l; final boolean obedece; final long[] fila = new long[4];
        long t, exp; int iso, mudancas; double luz;
        Camera(Luz l, boolean obedece, double luz) { this.l = l; this.obedece = obedece; this.luz = luz; }
        void roda(double segundos, int cor) {
            for (int i = 0; i < segundos * 30; i++) {
                long fixa = obedece ? fila[0] : 0;
                System.arraycopy(fila, 1, fila, 0, 3);
                exp = fixa > 0 ? fixa : (long) (Math.min(33.3, luz / ISO_MIN) * MS);
                iso = (int) Math.max(ISO_MIN, Math.min(ISO_MAX, luz * MS / exp));
                if (l.resultado(t += 33_333_333L, exp, iso, cor)) mudancas++;
                fila[3] = l.exposicaoFixa();
            }
        }
    }

    public static void main(String[] a) {
        long lim = 1_000_000_000L / 120;
        Camera c = new Camera(new Luz(lim, false, ISO_MIN), true, 33.3 * 400);
        c.roda(2, 2);
        conferir("lugar escuro: o tempo cai para 1/120 e a sensibilidade sobe: " + c.exp / 1e6 + " ms, ISO " + c.iso, c.exp == lim && c.iso > 1500 && c.mudancas == 1);
        c.luz = 100; // 1 ms em ISO 100: sol
        c.roda(2, 2);
        conferir("saiu para o sol: volta ao automático e não estoura: " + c.exp / 1e6 + " ms, ISO " + c.iso, c.exp == MS && c.l.exposicaoFixa() == 0);
        c.luz = 33.3 * 400; c.roda(2, 2);
        conferir("voltou para dentro: limita de novo", c.exp == lim);
        for (double k : new double[]{0.9, 1.0, 1.1, 1.2, 1.3, 1.5}) {
            Camera d = new Camera(new Luz(lim, false, ISO_MIN), true, k * lim / MS * ISO_MIN);
            d.roda(20, 2);
            conferir("luz bem no limite (x" + k + ") não fica indo e voltando: " + d.mudancas + " mudanças", d.mudancas <= 1);
        }
        Camera s = new Camera(new Luz(0, false, ISO_MIN), true, 33.3 * 400); s.roda(3, 2);
        conferir("sem limite, não mexe em nada", s.mudancas == 0 && s.l.exposicaoFixa() == 0 && !s.l.corTravada());
        Camera n = new Camera(new Luz(lim, false, ISO_MIN), false, 33.3 * 400); n.roda(4, 2);
        conferir("câmera que ignora o pedido: percebe e desiste", n.l.ignorou() && n.l.exposicaoFixa() == 0 && n.mudancas == 2);

        Camera t = new Camera(new Luz(0, true, ISO_MIN), true, 1000);
        t.roda(1, 1);
        conferir("cor: enquanto a câmera ainda procura, não trava", !t.l.corTravada());
        t.roda(1, 2);
        conferir("cor: acertou, travou", t.l.corTravada() && t.mudancas == 1);
        t.l.medirCor(); t.roda(0.3, 2);
        conferir("cor: medir de novo solta por um tempo", !t.l.corTravada());
        t.roda(1.5, 2);
        conferir("cor: e trava outra vez", t.l.corTravada());
        Camera u = new Camera(new Luz(0, true, ISO_MIN), true, 1000); u.roda(3.5, 1);
        conferir("cor: luz que nunca assenta trava mesmo assim em 3 s", u.l.corTravada());
        System.out.println(falhas == 0 ? "luz: APROVADO" : "luz: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
