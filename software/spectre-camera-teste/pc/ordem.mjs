// Spectre: renumera os quadros H.264 que vão para o decodificador, para um buraco não confundir a ordem deles.
//
// Cada quadro traz um número (frame_num) que dá a volta: no Motorola são só 4 bits, uma volta a cada 16 quadros, e a
// ordem de exibição sai dele. Depois de uma perda grande, o decodificador erra a conta das voltas, acha que o quadro
// novo é mais velho que o último mostrado e o joga fora, mesmo perfeito. Como só entregamos quadros bons, basta contar
// de 1 em 1 os entregues: para o decodificador, nunca houve buraco. Vale também para o contador de exibição próprio
// (pic_order_cnt_lsb), quando existe, que anda de 2 em 2.
//
// Isso não muda a imagem enquanto o compressor se apoiar no quadro anterior ou num guardado (LTR), que é indicado pela
// posição e não pelo número. Se ele indicar um quadro pela distância dos números, a renumeração do frame_num para.
// Só H.264 sem entrelaçamento; o que este leitor não entende passa sem mudança. (No H.265 as referências usam o próprio
// contador de exibição: não dá para fazer isso lá.)

/** Leitor de bits sobre dados já sem os 03 de proteção. */
class Bits {
  constructor(d) { this.d = d; this.p = 0; }
  u(n) {
    let v = 0;
    while (n-- > 0) {
      if (this.p >= this.d.length * 8) throw new Error('fim dos dados');
      v = v * 2 + ((this.d[this.p >> 3] >> (7 - (this.p & 7))) & 1);
      this.p++;
    }
    return v;
  }
  ue() { let z = 0; while (this.u(1) === 0) if (++z > 31) throw new Error('exp-golomb'); return 2 ** z - 1 + this.u(z); }
  se() { const k = this.ue(); return k & 1 ? (k + 1) / 2 : -k / 2; }
}

function semProtecao(nal, limite = nal.length) {
  const o = Buffer.allocUnsafe(Math.min(nal.length, limite));
  let k = 0, z = 0;
  for (let i = 0; i < nal.length && k < o.length; i++) {
    if (z >= 2 && nal[i] === 3) { z = 0; continue; }
    o[k++] = nal[i];
    z = nal[i] === 0 ? z + 1 : 0;
  }
  return o.subarray(0, k);
}

function comProtecao(d) {
  const o = Buffer.allocUnsafe(d.length + (d.length >> 1) + 1);
  let k = 0, z = 0;
  for (let i = 0; i < d.length; i++) {
    if (z >= 2 && d[i] <= 3) { o[k++] = 3; z = 0; }
    o[k++] = d[i];
    z = d[i] === 0 ? z + 1 : 0;
  }
  return o.subarray(0, k);
}

const COM_CROMA = new Set([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134]);

function lerSps(nal) {
  const b = new Bits(semProtecao(nal));
  b.u(8);
  const perfil = b.u(8), s = { planos: false, bitsPoc: 0 };
  b.u(16);
  const id = b.ue();
  if (COM_CROMA.has(perfil)) {
    const croma = b.ue();
    if (croma === 3) s.planos = b.u(1) === 1;
    b.ue(); b.ue(); b.u(1);
    if (b.u(1)) for (let k = 0; k < (croma !== 3 ? 8 : 12); k++) {
      if (!b.u(1)) continue;
      let ult = 8, prox = 8;
      for (let j = 0; j < (k < 6 ? 16 : 64); j++) {
        if (prox) prox = (ult + b.se() + 256) % 256;
        if (prox) ult = prox;
      }
    }
  }
  s.bitsNum = b.ue() + 4;
  const tipo = s.tipo = b.ue();
  if (tipo === 0) s.bitsPoc = b.ue() + 4;
  else if (tipo === 1) { s.deltaZero = b.u(1) === 1; b.se(); b.se(); for (let k = b.ue(); k > 0; k--) b.se(); }
  b.ue(); b.u(1); b.ue(); b.ue();
  s.soQuadros = b.u(1) === 1;
  return [id, s];
}

/** PPS: a que SPS pertence e o que é preciso saber para ler o cabeçalho da fatia até as referências. */
function lerPps(nal) {
  const b = new Bits(semProtecao(nal, 64));
  b.u(8);
  const id = b.ue(), p = { sps: b.ue() };
  b.u(1);
  p.campoPoc = b.u(1) === 1;
  p.grupos = b.ue() > 0;
  if (!p.grupos) {
    b.ue(); b.ue(); b.u(3); b.se(); b.se(); b.se(); b.u(2);
    p.redundante = b.u(1) === 1;
  }
  return [id, p];
}

function trocarBits(d, onde, n, valor) {
  for (let i = 0; i < n; i++) {
    const p = onde + i, m = 0x80 >> (p & 7);
    if ((valor >> (n - 1 - i)) & 1) d[p >> 3] |= m; else d[p >> 3] &= ~m;
  }
}

export class Ordem {
  constructor() {
    this.sps = new Map(); this.pps = new Map();
    this.ordem = 0; this.num = 0; this.eraRef = false;
    this.porDistancia = false; // o compressor indicou uma referência pela distância dos números
    this.trocados = 0;
  }

  /** Recebe as NALs de um quadro, na ordem de entrega, e devolve as mesmas NALs com os números acertados. */
  arrumar(nals) {
    let contou = false;
    return nals.map((nal) => {
      try {
        const tipo = nal[0] & 0x1f;
        if (tipo === 7) { const [id, s] = lerSps(nal); this.sps.set(id, s); return nal; }
        if (tipo === 8) { const [id, p] = lerPps(nal); this.pps.set(id, p); return nal; }
        if (tipo !== 1 && tipo !== 5) return nal;
        const b = new Bits(semProtecao(nal, 64)), idr = tipo === 5;
        b.u(8); b.ue();
        const fatia = b.ue() % 5, p = this.pps.get(b.ue()), s = p && this.sps.get(p.sps); // fatia: 0 P, 1 B, 2 I
        if (!s || p.grupos) return nal;
        if (s.planos) b.u(2);
        const ondeNum = b.p, num = b.u(s.bitsNum);
        if (!s.soQuadros && b.u(1)) return nal; // entrelaçado
        if (idr) b.ue();
        const ondePoc = b.p, poc = s.bitsPoc ? b.u(s.bitsPoc) : 0;
        if (fatia === 0 && !this.porDistancia) {
          if (s.bitsPoc && p.campoPoc) b.se();
          if (s.tipo === 1 && !s.deltaZero) { b.se(); if (p.campoPoc) b.se(); }
          if (p.redundante) b.ue();
          if (b.u(1)) b.ue();
          if (b.u(1)) for (let op = b.ue(); op !== 3; op = b.ue()) { b.ue(); if (op < 2) this.porDistancia = true; }
        }
        if (!contou) { // as outras fatias do mesmo quadro levam os mesmos números
          contou = true;
          this.num = idr || this.porDistancia ? num : (this.num + (this.eraRef ? 1 : 0)) % 2 ** s.bitsNum;
          this.eraRef = (nal[0] & 0x60) !== 0;
          this.ordem = idr ? poc : (this.ordem + 2) % 2 ** s.bitsPoc;
        }
        if (this.num === num && (!s.bitsPoc || this.ordem === poc)) return nal;
        this.trocados++;
        const d = semProtecao(nal);
        trocarBits(d, ondeNum, s.bitsNum, this.num);
        if (s.bitsPoc) trocarBits(d, ondePoc, s.bitsPoc, this.ordem);
        return comProtecao(d);
      } catch { return nal; }
    });
  }
}
