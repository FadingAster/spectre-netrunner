package spectre.camerateste;

/** Contagem de quadros que a câmera não entregou (Perdas.java). */
public class PerdasTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }

    public static void main(String[] a) {
        long passo = 33_333_333L, t = 5_000_000_000L;
        Perdas p = new Perdas(30);
        int soma = p.quadro(t, 100);
        soma += p.quadro(t += 2 * passo, 101); // o que sempre falta no arranque da câmera
        for (int i = 0; i < 60; i++) soma += p.quadro(t += passo + (i % 2 == 0 ? 3_000_000 : -3_000_000), 102 + i);
        conferir("ritmo normal, com 3 ms de tremor, não acusa perda; a do arranque fica separada: " + p.total() + " e " + p.arranque(), p.total() == 0 && p.arranque() == 1 && soma == 1);
        conferir("um quadro que não chegou a ser pedido: faltou 1, nenhum pedido pulado", p.quadro(t += 2 * passo, 162) == 1 && p.pulados() == 0 && p.total() == 1);
        conferir("intervalo de 59 ms (como na gravação real) também é 1 quadro", p.quadro(t += 59_200_000L, 163) == 1 && p.total() == 2);
        conferir("três quadros pedidos e descartados pela câmera", p.quadro(t += 4 * passo, 167) == 3 && p.pulados() == 3 && p.total() == 5);
        conferir("segundo do último quadro bom antes da falta: " + p.segundo(), Math.abs(p.segundo() - 2.19) < 0.01);
        Perdas q = new Perdas(60);
        t = 0;
        for (int i = 0; i < 120; i++) q.quadro(t += 16_666_667L, i);
        conferir("a 60 fps o passo é outro", q.total() == 0 && q.quadro(t += passo, 120) == 1);
        System.out.println(falhas == 0 ? "perdas: APROVADO" : "perdas: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
