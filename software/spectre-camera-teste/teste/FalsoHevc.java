package spectre.camerateste;

import java.io.ByteArrayOutputStream;

/**
 * Compressor H.265 mínimo para o LtrTeste: quadros-chave com blocos I_PCM e quadros P com blocos copiados (skip) ou
 * I_PCM. As referências seguem o que o c2.qti.hevc.encoder do Motorola escreveu em 23/12/2026: o quadro-chave e o
 * seguinte já nascem guardados; o quadro guardado só aparece como de longo prazo no cabeçalho do quadro SEGUINTE, que se
 * apoia nele; o contador de exibição tem 8 bits. Com "msb", o cabeçalho traz sempre a parte alta do contador.
 */
class FalsoHevc extends LtrTeste.Falso {
    private final boolean msb;
    private int poc, ultima = -1;
    private final int[] pocLongas = new int[2];

    FalsoHevc(boolean obedece, boolean msb) { super(obedece); this.msb = msb; }

    @Override synchronized byte[] quadro(int n) {
        for (int i = 0; i < 4; i++) sortearBloco(rnd.nextInt(24));
        int pg = tirar(guardar), pu = tirar(usar);
        idr = k == 0 || tirar(chave) > 0;
        k++;
        if (!obedece) pu = -1;
        ByteArrayOutputStream au = new ByteArrayOutputStream();
        LtrTeste.Bits b = new LtrTeste.Bits();
        byte[] ref = null;
        refReal = marcaReal = -1;
        b.u(1, 1);                                       // first_slice_segment_in_pic_flag
        if (idr) {
            poc = 0; curta = null; ultima = -1;
            longas[0] = longas[1] = null; nLongas[0] = nLongas[1] = -1;
            pg = 0;
            parametros(au);
            b.u(0, 1); b.ue(0); b.ue(2);
        } else {
            poc++;
            if (poc == 1) pg = 1;
            marcaReal = ultima;
            int usa = pu >= 0 && longas[pu] != null ? pu : ultima;
            ref = usa >= 0 ? longas[usa] : curta;
            refReal = usa >= 0 ? nLongas[usa] : nCurta;
            b.ue(0); b.ue(1); b.u(poc & 255, 8);
            b.u(0, 1);                                   // conjunto de referências escrito aqui, não na SPS
            b.ue(ultima < 0 ? 1 : 0); b.ue(0);
            if (ultima < 0) { b.ue(0); b.u(usa < 0 ? 1 : 0, 1); }
            int p0 = longas[1] != null && (longas[0] == null || pocLongas[1] > pocLongas[0]) ? 1 : 0; // a mais nova primeiro
            int quantas = (longas[0] != null ? 1 : 0) + (longas[1] != null ? 1 : 0), ciclo = 0;
            b.ue(quantas);
            for (int i = 0; i < quantas; i++) {
                int p = i == 0 ? p0 : 1 - p0;
                b.u(pocLongas[p] & 255, 8);
                b.u(p == usa ? 1 : 0, 1);
                boolean alta = msb || poc - pocLongas[p] >= 255;
                b.u(alta ? 1 : 0, 1);
                if (alta) { int c = (poc >> 8) - (pocLongas[p] >> 8); b.ue(c - ciclo); ciclo = c; }
            }
            b.u(1, 1); b.ue(0);                          // uma referência ativa
            b.ue(4);                                     // um só candidato de cópia
        }
        b.ue(0);                                         // slice_qp_delta
        b.u(1, 1); b.alinhar();
        dados(b, ref);
        nal(au, idr ? 19 : 1, b);
        byte[] img = cena.clone();
        if (pg >= 0) { longas[pg] = img; nLongas[pg] = n; pocLongas[pg] = poc; }
        else { curta = img; nCurta = n; }
        ultima = pg;
        return au.toByteArray();
    }

    // ---- blocos, com o compressor aritmético (CABAC) ----

    private static final int LM = LtrTeste.LM, AM = LtrTeste.AM;
    private static final int[] LPS2 = {128,176,208,240,128,167,197,227,128,158,187,216,123,150,178,205,116,142,169,195,111,135,160,185,105,128,152,175,100,122,144,166,95,116,137,158,90,110,130,150,85,104,123,142,81,99,117,135,77,94,111,128,73,89,105,122,69,85,100,116,66,80,95,110,62,76,90,104,59,72,86,99,56,69,81,94,53,65,77,89,51,62,73,85,48,59,69,80,46,56,66,76,43,53,63,72,41,50,59,69,39,48,56,65,37,45,54,62,35,43,51,59,33,41,48,56,32,39,46,53,30,37,43,50,29,35,41,48,27,33,39,45,26,31,37,43,24,30,35,41,23,28,33,39,22,27,32,37,21,26,30,35,20,24,29,33,19,23,27,31,18,22,26,30,17,21,25,28,16,20,23,27,15,19,22,25,14,18,21,24,14,17,20,23,13,16,19,22,12,15,18,21,12,14,17,20,11,14,16,19,11,13,15,18,10,12,15,17,10,12,14,16,9,11,13,15,9,11,12,14,8,10,12,14,8,9,11,13,7,9,11,12,7,9,10,12,7,8,10,11,6,8,9,11,6,7,9,10,6,7,8,9,2,2,2,2};
    private static final int[] TROCA = {0,0,1,2,2,4,4,5,6,7,8,9,9,11,11,12,13,13,15,15,16,16,18,18,19,19,21,21,22,22,23,24,24,25,26,26,27,27,28,29,29,30,30,30,31,32,32,33,33,33,34,34,35,35,35,36,36,36,37,37,37,38,38,63};

    private LtrTeste.Bits s;
    private int baixo, faixa, pendentes;
    private boolean primeiro;
    /** Contextos {estado, valor mais provável}: 0 a 2 cópia, 3 tipo de previsão, 4 divisão do bloco. */
    private final int[][] ctx = new int[5][2];

    private void dados(LtrTeste.Bits b, byte[] ref) {
        s = b;
        int[] inicial = {197, 185, 201, 149, ref == null ? 184 : 154};
        for (int i = 0; i < 5; i++) {
            int e = Math.max(1, Math.min(126, (((inicial[i] >> 4) * 5 - 45) * 26 >> 4) + ((inicial[i] & 15) << 3) - 16));
            ctx[i][1] = e > 63 ? 1 : 0;
            ctx[i][0] = e > 63 ? e - 64 : 63 - e;
        }
        partir();
        boolean[] copia = new boolean[LM * AM];
        for (int mb = 0; mb < LM * AM; mb++) {
            if (ref != null) {
                copia[mb] = igual(ref, mb);
                int c = (mb % LM > 0 && copia[mb - 1] ? 1 : 0) + (mb >= LM && copia[mb - LM] ? 1 : 0);
                bin(c, copia[mb] ? 1 : 0);
                if (!copia[mb]) bin(3, 1);
            }
            if (!copia[mb]) {
                bin(4, 1);
                fim(1);                                  // pcm_flag
                s.alinhar();
                bloco(s, mb);
                partir();
            }
            fim(mb == LM * AM - 1 ? 1 : 0);              // o último já deixa o bit de parada
        }
        s.alinhar();
    }

    private void partir() { baixo = 0; faixa = 510; pendentes = 0; primeiro = true; }

    private void bin(int c, int v) {
        int[] x = ctx[c];
        int lps = LPS2[x[0] * 4 + ((faixa >> 6) & 3)];
        faixa -= lps;
        if (v != x[1]) { baixo += faixa; faixa = lps; if (x[0] == 0) x[1] = 1 - x[1]; x[0] = TROCA[x[0]]; }
        else if (x[0] < 62) x[0]++;
        normalizar();
    }

    private void fim(int v) {
        faixa -= 2;
        if (v == 0) { normalizar(); return; }
        baixo += faixa;
        faixa = 2;
        normalizar();
        por((baixo >> 9) & 1);
        s.u(((baixo >> 7) & 3) | 1, 2);
    }

    private void normalizar() {
        while (faixa < 256) {
            if (baixo < 256) por(0);
            else if (baixo >= 512) { baixo -= 512; por(1); }
            else { baixo -= 256; pendentes++; }
            faixa <<= 1;
            baixo <<= 1;
        }
    }

    private void por(int v) {
        if (primeiro) primeiro = false; else s.u(v, 1);
        for (; pendentes > 0; pendentes--) s.u(1 - v, 1);
    }

    // ---- VPS, SPS e PPS ----

    private static void perfil(LtrTeste.Bits b) {
        b.u(1, 8); b.u(0x6000, 16); b.u(0, 16); b.u(9, 4); b.u(0, 28); b.u(0, 16); b.u(93, 8);
    }

    private static void parametros(ByteArrayOutputStream au) {
        LtrTeste.Bits b = new LtrTeste.Bits();
        b.u(0, 4); b.u(3, 2); b.u(0, 6); b.u(0, 3); b.u(1, 1); b.u(0xffff, 16);
        perfil(b);
        b.u(1, 1); b.ue(3); b.ue(0); b.ue(0); b.u(0, 6); b.ue(0); b.u(0, 1); b.u(0, 1);
        b.u(1, 1); b.alinhar();
        nal(au, 32, b);
        b = new LtrTeste.Bits();
        b.u(0, 4); b.u(0, 3); b.u(1, 1);
        perfil(b);
        b.ue(0); b.ue(1); b.ue(LtrTeste.L); b.ue(LtrTeste.A); b.u(0, 1); b.ue(0); b.ue(0);
        b.ue(4);                                         // contador de exibição com 8 bits
        b.u(1, 1); b.ue(3); b.ue(0); b.ue(0);
        b.ue(1); b.ue(0); b.ue(0); b.ue(2); b.ue(0); b.ue(0); // blocos de 16
        b.u(0, 1); b.u(0, 1); b.u(0, 1);
        b.u(1, 1); b.u(7, 4); b.u(7, 4); b.ue(1); b.ue(0); b.u(1, 1); // I_PCM de 8 bits
        b.ue(0); b.u(1, 1); b.ue(0); b.u(0, 1); b.u(0, 1); b.u(0, 1); b.u(0, 1);
        b.u(1, 1); b.alinhar();
        nal(au, 33, b);
        b = new LtrTeste.Bits();
        b.ue(0); b.ue(0); b.u(0, 1); b.u(0, 1); b.u(0, 3); b.u(0, 1); b.u(0, 1); b.ue(0); b.ue(0); b.ue(0);
        b.u(0, 1); b.u(0, 1); b.u(0, 1); b.ue(0); b.ue(0); b.u(0, 1); b.u(0, 1); b.u(0, 1); b.u(0, 1); b.u(0, 1); b.u(0, 1);
        b.u(0, 1);
        b.u(1, 1); b.u(0, 1); b.u(1, 1);                 // sem filtro de bloco
        b.u(0, 1); b.u(1, 1); b.ue(0); b.u(0, 1); b.u(0, 1);
        b.u(1, 1); b.alinhar();
        nal(au, 34, b);
    }

    private static void nal(ByteArrayOutputStream au, int tipo, LtrTeste.Bits b) {
        au.write(0); au.write(0); au.write(0); au.write(1); au.write(tipo << 1); au.write(1);
        int z = 0;
        for (byte x : b.o.toByteArray()) {
            if (z >= 2 && (x & 255) <= 3) { au.write(3); z = 0; }
            au.write(x);
            z = x == 0 ? z + 1 : 0;
        }
    }

    /** Confere o próprio compressor falso: grava o vídeo e o md5 de cada imagem, com pedidos de guardar e usar. */
    public static void main(String[] a) throws Exception {
        FalsoHevc f = new FalsoHevc(true, a.length > 2);
        try (java.io.FileOutputStream v = new java.io.FileOutputStream(a[0]); java.io.PrintWriter w = new java.io.PrintWriter(a[1])) {
            for (int n = 0; n < 700; n++) {
                if (n % 30 == 10) f.marcar(n / 30 & 1);
                if (n % 50 == 40) f.usar(1 << (n / 50 & 1));
                if (n == 600) f.quadroChave();
                v.write(f.quadro(n));
                StringBuilder h = new StringBuilder();
                for (byte x : java.security.MessageDigest.getInstance("MD5").digest(f.cena)) h.append(String.format("%02x", x));
                w.println(h);
            }
        }
    }
}
