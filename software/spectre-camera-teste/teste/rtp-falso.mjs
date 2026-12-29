// Vídeo de mentira para testar o receptor sem celular: um arquivo H.264 ou H.265 vira pacotes RTP como os do app (Rtp.java).

/** Separa um arquivo Annex B em quadros (listas de NALs). Cada quadro tem de começar num AUD (aud=1 no codificador). */
export function lerQuadros(d, hevc) {
  const quadros = [], inicios = [];
  for (let i = 0; i + 3 < d.length; i++) if (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 1) { inicios.push(i + 3); i += 2; }
  inicios.forEach((a, k) => {
    let b = k + 1 < inicios.length ? inicios[k + 1] - 3 : d.length;
    while (b > a && d[b - 1] === 0) b--;
    const nal = d.subarray(a, b), aud = hevc ? ((nal[0] >> 1) & 63) === 35 : (nal[0] & 31) === 9;
    if (aud) quadros.push([]); else quadros.at(-1).push(nal);
  });
  return quadros;
}

/** Um envio, do começo ao fim: a sequência, o ssrc e, com ltr, o número do quadro começam do zero, como quando o app religa o vídeo. */
export class Fluxo {
  #seq = Math.floor(Math.random() * 65536); #ssrc = 1 + Math.floor(Math.random() * 0x7ffffffe); #n = 0;
  constructor({ hevc = false, ltr = false } = {}) { this.hevc = hevc; this.ltr = ltr; }

  /** Os pacotes de um quadro. Com ltr, cada quadro se apoia no anterior, menos os de `chave`. rumo: { q, focal, quartos }, no primeiro pacote, como Rumo.java manda. */
  pacotes(nals, ts, chave = this.#n === 0, rumo = null) {
    const r = [], hevc = this.hevc, h = hevc ? 2 : 1, CARGA = 1388;
    const p = (carga, fim) => {
      const g = rumo && !r.length ? Buffer.alloc(12) : null, elem = (this.ltr ? 6 : 0) + (g ? 12 : 0), c = Buffer.alloc(elem ? 16 + Math.ceil(elem / 4) * 4 : 12);
      c[0] = elem ? 0x90 : 0x80; c[1] = 96 | (fim ? 0x80 : 0); c.writeUInt16BE(this.#seq, 2); c.writeUInt32BE(ts >>> 0, 4); c.writeUInt32BE(this.#ssrc, 8);
      this.#seq = (this.#seq + 1) & 0xffff;
      if (elem) { c.writeUInt16BE(0xbede, 12); c.writeUInt16BE((c.length - 16) / 4, 14); }
      if (g) { g[0] = 0x2a; rumo.q.forEach((x, i) => g.writeInt16BE(Math.round(x * 32767), 1 + 2 * i)); g.writeUInt16BE(Math.round(rumo.focal * 10_000), 9); g[11] = rumo.quartos; g.copy(c, this.ltr ? 22 : 16); }
      if (this.ltr) { c[16] = 0x14; c.writeUInt16BE(this.#n & 0xffff, 17); c.writeUInt16BE((this.#n - 1) & 0xffff, 19); c[21] = (r.length ? 0 : 1) | (chave ? 2 : 0); }
      r.push(Buffer.concat([c, ...carga]));
    };
    nals.forEach((n, k) => {
      const ultimo = k === nals.length - 1;
      if (n.length <= CARGA) { p([n], ultimo); return; }
      const tipo = hevc ? (n[0] >> 1) & 63 : n[0] & 31;
      for (let o = h; o < n.length; o += CARGA - h - 1) {
        const f = Math.min(n.length, o + CARGA - h - 1), fu = (o === h ? 0x80 : 0) | (f === n.length ? 0x40 : 0) | tipo;
        p([Buffer.from(hevc ? [(n[0] & 0x81) | 98, n[1], fu] : [(n[0] & 0xe0) | 28, fu]), n.subarray(o, f)], ultimo && f === n.length);
      }
    });
    this.#n++;
    return r;
  }
}
