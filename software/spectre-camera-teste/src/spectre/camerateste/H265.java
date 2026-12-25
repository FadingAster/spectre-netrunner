package spectre.camerateste;

import java.util.ArrayList;
import java.util.List;

/**
 * O mesmo que o H264, para H.265 (ITU-T H.265, 7.3): descobre em que quadro anterior cada um se apoia e quais ficaram
 * guardados. Sem dependência do Android (teste/LtrTeste.java).
 *
 * No H.265 não há ordem de "guardar" no próprio quadro. Cada cabeçalho lista tudo o que o decodificador deve manter, e o
 * quadro guardado aparece como de longo prazo a partir do quadro seguinte. A posição LTR também não vem escrita: aqui, um
 * guardado novo ocupa a posição do que acabou de sair da lista (OBSERVADO no Motorola em 23/12/2026). Se algum compressor
 * numerar de outro jeito, o pedido de "usar" não bate com o quadro usado, e o Ltr volta ao quadro-chave.
 */
class H265 implements Leitor {

    /** Conjunto de referências de curto prazo: distância de cada uma e se o quadro atual a usa. */
    private static class Rps {
        final int[] neg, pos;
        final boolean[] usaNeg, usaPos;
        Rps(int n, int p) { neg = new int[n]; pos = new int[p]; usaNeg = new boolean[n]; usaPos = new boolean[p]; }
    }

    private static class Sps {
        int bitsPoc, nLongas;
        boolean planos, longa, mvp, sao, croma;
        Rps[] rps;
        int[] lsbLonga;
        boolean[] usaLonga;
    }

    private static class Pps { int sps, refs, extra; boolean saida, listas; }

    private final Sps[] spss = new Sps[16];
    private final Pps[] ppss = new Pps[64];

    /** O que o decodificador tem guardado: {contador de exibição, número do app}. */
    private List<int[]> vivos = new ArrayList<>();
    private final int[] longas = new int[16];
    private int pocAnterior, anterior = -1;

    H265() { java.util.Arrays.fill(longas, -1); }

    @Override public H264.Quadro ler(byte[] au, int n) {
        H264.Quadro q = new H264.Quadro();
        int i = H264.inicio(au, 0);
        while (i >= 0) {
            int prox = H264.inicio(au, i);
            int fim = prox < 0 ? au.length : prox - 3;
            if (fim > i + 2) {
                int tipo = (au[i] >> 1) & 0x3f, camada = (au[i + 1] & 7) - 1;
                try {
                    if (tipo == 33) lerSps(new H264.Bits(au, i + 2, fim));
                    else if (tipo == 34) lerPps(new H264.Bits(au, i + 2, fim));
                    else if (tipo < 22) {
                        q.fatias++;
                        if (!q.imagem) { q.imagem = true; q.idr = tipo >= 16; fatia(new H264.Bits(au, i + 2, fim), q, tipo, camada, n); }
                    }
                } catch (RuntimeException e) {
                    if (q.imagem) { q.duvida = true; q.ref = anterior; }
                }
            }
            i = prox;
        }
        if (q.imagem) { anterior = n; q.guardados = new int[]{longas[0], longas[1]}; }
        return q;
    }

    private void fatia(H264.Bits b, H264.Quadro q, int tipo, int camada, int n) {
        if (b.u(1) == 0) throw new IllegalStateException("falta a primeira fatia");
        if (tipo >= 16) b.u(1);
        Pps p = ppss[b.ue()];
        Sps s = p == null ? null : spss[p.sps];
        if (s == null) throw new IllegalStateException("sem SPS/PPS");
        b.u(p.extra);
        int classe = b.ue(); // 0 B, 1 P, 2 I
        q.semRef = classe == 2;
        if (p.saida) b.u(1);
        if (s.planos) b.u(2);
        boolean idr = tipo == 19 || tipo == 20;
        if (tipo >= 16 && tipo <= 20) { vivos.clear(); java.util.Arrays.fill(longas, -1); }

        int poc = 0;
        List<int[]> mantidos = new ArrayList<>(), antes = new ArrayList<>(), depois = new ArrayList<>(), usadasLongas = new ArrayList<>();
        List<Integer> guardadas = new ArrayList<>();
        boolean falta = false;
        if (!idr) {
            int volta = 1 << s.bitsPoc, lsb = b.u(s.bitsPoc);
            int base = vivos.isEmpty() ? 0 : pocAnterior, alto = base - Math.floorMod(base, volta);
            int dif = lsb - Math.floorMod(base, volta);
            poc = alto + lsb + (dif <= -volta / 2 ? volta : dif > volta / 2 ? -volta : 0);
            Rps r;
            if (b.u(1) == 0) r = lerRps(b, s.rps.length, s.rps);
            else r = s.rps[s.rps.length > 1 ? b.u(bits(s.rps.length)) : 0];
            for (int k = 0; k < r.neg.length; k++) falta |= !por(achar(poc + r.neg[k]), r.usaNeg[k] ? antes : null, mantidos);
            for (int k = 0; k < r.pos.length; k++) falta |= !por(achar(poc + r.pos[k]), r.usaPos[k] ? depois : null, mantidos);
            if (s.longa) {
                int daSps = s.nLongas > 0 ? b.ue() : 0, total = daSps + b.ue(), ciclo = 0;
                if (total > 16) throw new IllegalStateException("longas " + total);
                for (int k = 0; k < total; k++) {
                    int l;
                    boolean usa;
                    if (k < daSps) { int x = s.nLongas > 1 ? b.u(bits(s.nLongas)) : 0; l = s.lsbLonga[x]; usa = s.usaLonga[x]; }
                    else { l = b.u(s.bitsPoc); usa = b.u(1) == 1; }
                    boolean inteiro = b.u(1) == 1;
                    if (k == 0 || k == daSps) ciclo = 0;
                    if (inteiro) ciclo += b.ue();
                    int[] v = inteiro ? achar(poc - ciclo * volta - lsb + l) : acharLsb(l, volta);
                    falta |= !por(v, usa ? usadasLongas : null, mantidos);
                    if (v != null) guardadas.add(v[1]);
                }
            }
            if (s.mvp) b.u(1);
            vivos = mantidos;
        }

        // Quem saiu da lista libera a posição; quem entrou ocupa a que ficou livre.
        for (int k = 0; k < longas.length; k++) if (longas[k] >= 0 && !guardadas.contains(longas[k])) longas[k] = -1;
        for (int g : guardadas) {
            if (posicao(g) >= 0) continue;
            int k = posicao(-1);
            longas[k] = g;
            q.marcaLtr = k;
            q.marcado = g;
        }

        if (classe != 2) {
            if (s.sao) b.u(s.croma ? 2 : 1);
            int r0 = p.refs;
            if (b.u(1) == 1) { r0 = b.ue() + 1; if (classe == 0) b.ue(); }
            q.refsAtivas = r0;
            List<int[]> lista = new ArrayList<>(antes);
            lista.addAll(depois);
            lista.addAll(usadasLongas);
            int qual = p.listas && lista.size() > 1 && b.u(1) == 1 ? b.u(bits(lista.size())) : 0;
            if (falta || qual >= lista.size()) { q.duvida = true; q.ref = anterior; }
            else { q.ref = lista.get(qual)[1]; q.usaLtr = guardadas.contains(q.ref) ? posicao(q.ref) : -1; }
        }
        vivos.add(new int[]{poc, n});
        if (camada == 0 && (tipo >= 16 || (tipo < 6 && (tipo & 1) == 1))) pocAnterior = poc;
    }

    private static boolean por(int[] v, List<int[]> usadas, List<int[]> mantidos) {
        if (v == null) return usadas == null; // só faz falta se este quadro se apoia nele
        mantidos.add(v);
        if (usadas != null) usadas.add(v);
        return true;
    }

    private int[] achar(int poc) { for (int[] v : vivos) if (v[0] == poc) return v; return null; }

    /** Pela parte baixa do contador, como o decodificador faz; a mais nova, se houver mais de uma. */
    private int[] acharLsb(int lsb, int volta) {
        int[] r = null;
        for (int[] v : vivos) if (Math.floorMod(v[0], volta) == lsb && (r == null || v[0] > r[0])) r = v;
        return r;
    }

    private int posicao(int n) { for (int k = 0; k < longas.length; k++) if (longas[k] == n) return k; return -1; }

    /** Bits para escolher um entre n: arredonda o log2 para cima. */
    private static int bits(int n) { return 32 - Integer.numberOfLeadingZeros(n - 1); }

    private static void perfil(H264.Bits b, int camadas) {
        b.u(8); b.u(32); b.u(32); b.u(16); b.u(8);
        boolean[] pf = new boolean[camadas], nv = new boolean[camadas];
        for (int k = 0; k < camadas; k++) { pf[k] = b.u(1) == 1; nv[k] = b.u(1) == 1; }
        if (camadas > 0) for (int k = camadas; k < 8; k++) b.u(2);
        for (int k = 0; k < camadas; k++) { if (pf[k]) { b.u(32); b.u(32); b.u(24); } if (nv[k]) b.u(8); }
    }

    private static void listasDeEscala(H264.Bits b) {
        for (int tam = 0; tam < 4; tam++) for (int m = 0; m < 6; m += tam == 3 ? 3 : 1) {
            if (b.u(1) == 0) { b.ue(); continue; }
            if (tam > 1) b.se();
            for (int k = Math.min(64, 1 << (4 + (tam << 1))); k > 0; k--) b.se();
        }
    }

    private void lerSps(H264.Bits b) {
        Sps s = new Sps();
        b.u(4);
        int camadas = b.u(3);
        b.u(1);
        perfil(b, camadas);
        int id = b.ue(), croma = b.ue();
        if (croma == 3) s.planos = b.u(1) == 1;
        s.croma = croma != 0 && !s.planos;
        b.ue(); b.ue();
        if (b.u(1) == 1) { b.ue(); b.ue(); b.ue(); b.ue(); }
        b.ue(); b.ue();
        s.bitsPoc = b.ue() + 4;
        for (int k = b.u(1) == 1 ? 0 : camadas; k <= camadas; k++) { b.ue(); b.ue(); b.ue(); }
        b.ue(); b.ue(); b.ue(); b.ue(); b.ue(); b.ue();
        if (b.u(1) == 1 && b.u(1) == 1) listasDeEscala(b);
        b.u(1);
        s.sao = b.u(1) == 1;
        if (b.u(1) == 1) { b.u(8); b.ue(); b.ue(); b.u(1); }
        int n = b.ue();
        if (n > 64) throw new IllegalStateException("conjuntos " + n);
        s.rps = new Rps[n];
        for (int k = 0; k < n; k++) s.rps[k] = lerRps(b, k, s.rps);
        s.longa = b.u(1) == 1;
        if (s.longa) {
            s.nLongas = b.ue();
            s.lsbLonga = new int[s.nLongas];
            s.usaLonga = new boolean[s.nLongas];
            for (int k = 0; k < s.nLongas; k++) { s.lsbLonga[k] = b.u(s.bitsPoc); s.usaLonga[k] = b.u(1) == 1; }
        }
        s.mvp = b.u(1) == 1;
        spss[id] = s;
    }

    /** st_ref_pic_set (7.3.7 e 7.4.8). Com i igual ao tamanho de "todos", é o conjunto escrito no próprio quadro. */
    private static Rps lerRps(H264.Bits b, int i, Rps[] todos) {
        if (i == 0 || b.u(1) == 0) {
            int n = b.ue(), p = b.ue();
            if (n > 16 || p > 16) throw new IllegalStateException("referências " + n + "+" + p);
            Rps r = new Rps(n, p);
            for (int k = 0, d = 0; k < n; k++) { d -= b.ue() + 1; r.neg[k] = d; r.usaNeg[k] = b.u(1) == 1; }
            for (int k = 0, d = 0; k < p; k++) { d += b.ue() + 1; r.pos[k] = d; r.usaPos[k] = b.u(1) == 1; }
            return r;
        }
        // Escrito como diferença de outro conjunto.
        Rps o = todos[i - 1 - (i == todos.length ? b.ue() : 0)];
        boolean menos = b.u(1) == 1;
        int desvio = (b.ue() + 1) * (menos ? -1 : 1), nn = o.neg.length, np = o.pos.length;
        boolean[] usa = new boolean[nn + np + 1], fica = new boolean[nn + np + 1];
        for (int k = 0; k <= nn + np; k++) { usa[k] = b.u(1) == 1; fica[k] = usa[k] || b.u(1) == 1; }
        List<int[]> neg = new ArrayList<>(), pos = new ArrayList<>();
        for (int k = np - 1; k >= 0; k--) juntar(neg, -1, o.pos[k] + desvio, fica[nn + k], usa[nn + k]);
        juntar(neg, -1, desvio, fica[nn + np], usa[nn + np]);
        for (int k = 0; k < nn; k++) juntar(neg, -1, o.neg[k] + desvio, fica[k], usa[k]);
        for (int k = nn - 1; k >= 0; k--) juntar(pos, 1, o.neg[k] + desvio, fica[k], usa[k]);
        juntar(pos, 1, desvio, fica[nn + np], usa[nn + np]);
        for (int k = 0; k < np; k++) juntar(pos, 1, o.pos[k] + desvio, fica[nn + k], usa[nn + k]);
        Rps r = new Rps(neg.size(), pos.size());
        for (int k = 0; k < r.neg.length; k++) { r.neg[k] = neg.get(k)[0]; r.usaNeg[k] = neg.get(k)[1] == 1; }
        for (int k = 0; k < r.pos.length; k++) { r.pos[k] = pos.get(k)[0]; r.usaPos[k] = pos.get(k)[1] == 1; }
        return r;
    }

    private static void juntar(List<int[]> l, int sinal, int d, boolean fica, boolean usa) {
        if (fica && d * sinal > 0) l.add(new int[]{d, usa ? 1 : 0});
    }

    private void lerPps(H264.Bits b) {
        Pps p = new Pps();
        int id = b.ue();
        p.sps = b.ue();
        b.u(1);
        p.saida = b.u(1) == 1;
        p.extra = b.u(3);
        b.u(2);
        p.refs = b.ue() + 1;
        b.ue(); b.se(); b.u(2);
        if (b.u(1) == 1) b.ue();
        b.se(); b.se(); b.u(4);
        boolean ladrilhos = b.u(1) == 1;
        b.u(1);
        if (ladrilhos) {
            int c = b.ue(), l = b.ue();
            if (b.u(1) == 0) for (int k = c + l; k > 0; k--) b.ue();
            b.u(1);
        }
        b.u(1);
        if (b.u(1) == 1) { b.u(1); if (b.u(1) == 0) { b.se(); b.se(); } }
        if (b.u(1) == 1) listasDeEscala(b);
        p.listas = b.u(1) == 1;
        ppss[id] = p;
    }
}
