package spectre.camerateste;

import java.util.Arrays;

/** Escolha da câmera que olha para o chão (Lentes.java). Os ângulos do 12 Pro são os da ficha: 24, 14 e 48 mm equivalentes. */
public class LentesTeste {
    static int falhas;
    static void conferir(String o, boolean ok) { System.out.println((ok ? "ok      " : "FALHOU  ") + o); if (!ok) falhas++; }
    static Lentes.Lente l(String id, boolean tras, boolean logica, double a) { return new Lentes.Lente(id, tras, logica, a); }
    static String chao(String pilotar, String filmar, Lentes.Lente... todas) { return Lentes.chao(Arrays.asList(todas), pilotar, filmar); }

    public static void main(String[] a) {
        Lentes.Lente lista = l("0", true, true, 84), principal = l("4", true, false, 84), frontal = l("1", false, false, 40), grande = l("2", true, false, 114), tele = l("3", true, false, 48.5);
        conferir("12 Pro: acha a de zoom, e não a frontal nem a que junta as três", "3".equals(chao("2", "4", lista, principal, frontal, grande, tele)));
        conferir("escondida e no fim da lista, acha igual", "17".equals(chao("2", "4", lista, principal, grande, l("17", true, false, 48.5))));
        conferir("celular sem zoom (o Motorola): nenhuma", chao("2", "0", l("0", true, false, 84), frontal, grande) == null);
        conferir("macro de ângulo parecido não passa por zoom", chao("2", "4", principal, grande, l("5", true, false, 78)) == null);
        conferir("câmera que não informa o ângulo fica de fora", chao("2", "4", principal, grande, l("6", true, false, 0)) == null);
        conferir("duas de zoom: a mais fechada", "7".equals(chao("2", "4", principal, grande, tele, l("7", true, false, 24))));
        conferir("sem saber qual é a principal, só uma bem fechada serve", "3".equals(chao("2", null, grande, tele)) && chao("2", null, grande, principal) == null);
        conferir("a de zoom já em uso não é escolhida de novo", chao("3", "4", principal, tele) == null && chao("2", "3", grande, tele) == null);
        System.out.println(falhas == 0 ? "lentes: APROVADO" : "lentes: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
