package spectre.camerateste;

import java.util.ArrayList;
import java.util.List;

/**
 * Lê o cabeçalho dos quadros H.264 que o compressor entregou (ITU-T H.264, 7.3) e descobre em que quadro
 * anterior cada um se apoia, inclusive as referências de longo prazo (LTR). Assim o app sabe o que o
 * compressor fez de verdade, sem confiar que ele obedeceu ao pedido.
 *
 * Só quadros inteiros (sem entrelaçamento). Quando há mais de uma referência ativa, vale a primeira da
 * lista, e "refsAtivas" mostra que havia outras. Sem dependência do Android (teste/LtrTeste.java).
 */
class H264 implements Leitor {

    /** O que um quadro comprimido contém. */
    static class Quadro {
        boolean imagem, idr, semRef;
        /** Número (contador do app) do quadro em que este se apoia; -1 se nenhum ou desconhecido. */
        int ref = -1;
        /** Posição LTR usada como referência e posição em que um quadro foi guardado; -1 se nenhuma. */
        int usaLtr = -1, marcaLtr = -1;
        /** Quadro que ficou guardado em marcaLtr (o próprio, ou um anterior). */
        int marcado = -1;
        /** Quadros nas posições LTR 0 e 1 depois deste (-1 = vazia); null se não é imagem. */
        int[] guardados;
        int fatias, refsAtivas;
        /** Cabeçalho que este leitor não entende: ref é suposta (o quadro anterior). */
        boolean duvida;
    }

    private static class Sps { int bitsNum, tipoPoc, bitsPoc, maxRef; boolean deltaZero, soQuadros, planos, croma; }
    private static class Pps { int sps, refs; boolean campoPoc, pesoP, redundante; int pesoB; boolean grupos; }

    private final Sps[] spss = new Sps[32];
    private final Pps[] ppss = new Pps[256];

    /** Modelo das referências do decodificador: curtas {frame_num, número}, da mais nova para a mais velha. */
    private final List<int[]> curtas = new ArrayList<>();
    private final int[] longas = new int[16];
    private int anterior = -1;

    H264() { java.util.Arrays.fill(longas, -1); }

    /** Quadro guardado na posição LTR, ou -1. */
    int guardado(int pos) { return longas[pos]; }

    @Override public Quadro ler(byte[] au, int n) {
        Quadro q = new Quadro();
        int i = inicio(au, 0);
        while (i >= 0) {
            int prox = inicio(au, i);
            int fim = prox < 0 ? au.length : prox - 3;
            if (fim > i) {
                int tipo = au[i] & 0x1f, refIdc = (au[i] >> 5) & 3;
                try {
                    if (tipo == 7) lerSps(new Bits(au, i + 1, fim));
                    else if (tipo == 8) lerPps(new Bits(au, i + 1, fim));
                    else if (tipo == 1 || tipo == 5) {
                        q.fatias++;
                        if (!q.imagem) { q.imagem = true; q.idr = tipo == 5; fatia(new Bits(au, i + 1, fim), q, refIdc, n); }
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

    /** Posição logo depois do próximo 00 00 01 a partir de "de", ou -1. */
    static int inicio(byte[] d, int de) {
        for (int i = de; i + 3 <= d.length; i++) if (d[i] == 0 && d[i + 1] == 0 && d[i + 2] == 1) return i + 3;
        return -1;
    }

    private void lerSps(Bits b) {
        Sps s = new Sps();
        int perfil = b.u(8);
        b.u(16);
        int id = b.ue();
        int croma = 1;
        if (perfil == 100 || perfil == 110 || perfil == 122 || perfil == 244 || perfil == 44 || perfil == 83
                || perfil == 86 || perfil == 118 || perfil == 128 || perfil == 138 || perfil == 139 || perfil == 134) {
            croma = b.ue();
            if (croma == 3) s.planos = b.u(1) == 1;
            b.ue(); b.ue(); b.u(1);
            if (b.u(1) == 1) for (int k = 0; k < (croma != 3 ? 8 : 12); k++) {
                if (b.u(1) == 0) continue;
                int ult = 8, prox = 8;
                for (int j = 0; j < (k < 6 ? 16 : 64); j++) {
                    if (prox != 0) prox = (ult + b.se() + 256) % 256;
                    if (prox != 0) ult = prox;
                }
            }
        }
        s.croma = croma != 0 && !s.planos;
        s.bitsNum = b.ue() + 4;
        s.tipoPoc = b.ue();
        if (s.tipoPoc == 0) s.bitsPoc = b.ue() + 4;
        else if (s.tipoPoc == 1) {
            s.deltaZero = b.u(1) == 1;
            b.se(); b.se();
            for (int k = b.ue(); k > 0; k--) b.se();
        }
        s.maxRef = b.ue();
        b.u(1); b.ue(); b.ue();
        s.soQuadros = b.u(1) == 1;
        spss[id] = s;
    }

    private void lerPps(Bits b) {
        Pps p = new Pps();
        int id = b.ue();
        p.sps = b.ue();
        b.u(1);
        p.campoPoc = b.u(1) == 1;
        p.grupos = b.ue() > 0;
        if (!p.grupos) {
            p.refs = b.ue() + 1;
            b.ue();
            p.pesoP = b.u(1) == 1;
            p.pesoB = b.u(2);
            b.se(); b.se(); b.se();
            b.u(2);
            p.redundante = b.u(1) == 1;
        }
        ppss[id] = p;
    }

    private void fatia(Bits b, Quadro q, int refIdc, int n) {
        b.ue();
        int tipo = b.ue() % 5; // 0 P, 1 B, 2 I, 3 SP, 4 SI
        Pps p = ppss[b.ue()];
        Sps s = p == null ? null : spss[p.sps];
        if (s == null || p.grupos) throw new IllegalStateException("sem SPS/PPS");
        if (s.planos) b.u(2);
        int num = b.u(s.bitsNum), maxNum = 1 << s.bitsNum;
        if (!s.soQuadros && b.u(1) == 1) throw new IllegalStateException("entrelaçado");
        if (q.idr) b.ue();
        if (s.tipoPoc == 0) { b.u(s.bitsPoc); if (p.campoPoc) b.se(); }
        else if (s.tipoPoc == 1 && !s.deltaZero) { b.se(); if (p.campoPoc) b.se(); }
        if (p.redundante) b.ue();
        boolean intra = tipo == 2 || tipo == 4, bi = tipo == 1;
        q.semRef = intra;
        if (q.idr) { curtas.clear(); java.util.Arrays.fill(longas, -1); }
        if (!intra) {
            if (bi) b.u(1);
            int r0 = p.refs, r1 = 1;
            if (b.u(1) == 1) { r0 = b.ue() + 1; if (bi) r1 = b.ue() + 1; }
            q.refsAtivas = r0;
            // Sem reordenação, a primeira da lista é a curta mais nova; sem curtas, a longa de menor posição.
            if (!curtas.isEmpty()) q.ref = curtas.get(0)[1];
            else for (int k = 0; k < longas.length && q.ref < 0; k++) if (longas[k] >= 0) { q.ref = longas[k]; q.usaLtr = k; }
            for (int lista = 0; lista < (bi ? 2 : 1); lista++) {
                if (b.u(1) == 0) continue;
                int pred = num;
                boolean primeira = lista == 0;
                for (int op = b.ue(); op != 3; op = b.ue()) {
                    int v = b.ue();
                    if (op > 2) throw new IllegalStateException("reordenação " + op);
                    int alvo = -1, pos = -1;
                    if (op == 2) { pos = v; alvo = longas[v]; }
                    else {
                        pred = Math.floorMod(op == 0 ? pred - (v + 1) : pred + (v + 1), maxNum);
                        for (int[] c : curtas) if (c[0] == pred) alvo = c[1];
                    }
                    if (primeira) { q.ref = alvo; q.usaLtr = pos; q.duvida = alvo < 0; primeira = false; }
                }
            }
            if ((p.pesoP && !bi) || (p.pesoB == 1 && bi)) {
                b.ue();
                if (s.croma) b.ue();
                for (int k = 0; k < r0 + (bi ? r1 : 0); k++) {
                    if (b.u(1) == 1) { b.se(); b.se(); }
                    if (s.croma && b.u(1) == 1) { b.se(); b.se(); b.se(); b.se(); }
                }
            }
            if (q.ref < 0) { q.duvida = true; q.ref = anterior; }
        }
        if (refIdc == 0) return;
        boolean longa = false;
        if (q.idr) {
            b.u(1);
            if (b.u(1) == 1) { longa = true; guardar(q, 0, n); }
        } else if (b.u(1) == 1) {
            for (int op = b.ue(); op != 0; op = b.ue()) {
                if (op == 1) { tirarCurta(Math.floorMod(num - (b.ue() + 1), maxNum)); }
                else if (op == 2) longas[b.ue()] = -1;
                else if (op == 3) {
                    int velho = tirarCurta(Math.floorMod(num - (b.ue() + 1), maxNum));
                    guardar(q, b.ue(), velho);
                } else if (op == 4) { for (int k = b.ue(); k < longas.length; k++) longas[k] = -1; }
                else if (op == 5) { curtas.clear(); java.util.Arrays.fill(longas, -1); }
                else if (op == 6) { longa = true; guardar(q, b.ue(), n); }
                else throw new IllegalStateException("marcação " + op);
            }
        }
        if (longa) return;
        curtas.add(0, new int[]{num, n});
        int nLongas = 0;
        for (int l : longas) if (l >= 0) nLongas++;
        while (curtas.size() > Math.max(1, s.maxRef - nLongas)) curtas.remove(curtas.size() - 1);
    }

    private void guardar(Quadro q, int pos, int n) { longas[pos] = n; q.marcaLtr = pos; q.marcado = n; }

    private int tirarCurta(int num) {
        for (int k = 0; k < curtas.size(); k++) if (curtas.get(k)[0] == num) return curtas.remove(k)[1];
        return -1;
    }

    /** Leitor de bits que pula os 03 de proteção (00 00 03). */
    static class Bits {
        private final byte[] d;
        private final int fim;
        private int pos, bit, zeros;

        Bits(byte[] d, int de, int fim) { this.d = d; this.pos = de; this.fim = fim; }

        int u(int n) {
            int v = 0;
            while (n-- > 0) {
                if (bit == 0 && zeros >= 2 && pos < fim && d[pos] == 3) { pos++; zeros = 0; }
                if (pos >= fim) throw new IllegalStateException("fim dos dados");
                v = (v << 1) | ((d[pos] >> (7 - bit)) & 1);
                if (++bit == 8) { bit = 0; zeros = d[pos] == 0 ? zeros + 1 : 0; pos++; }
            }
            return v;
        }

        int ue() {
            int z = 0;
            while (u(1) == 0) if (++z > 31) throw new IllegalStateException("exp-golomb");
            return z == 0 ? 0 : (1 << z) - 1 + u(z);
        }

        int se() { int k = ue(); return (k & 1) == 1 ? (k + 1) / 2 : -(k / 2); }
    }
}

/** Leitor dos cabeçalhos do compressor: H264 ou H265. */
interface Leitor {
    /** Lê uma unidade em Annex B; n é o número que o app deu a este quadro. */
    H264.Quadro ler(byte[] au, int n);
}
