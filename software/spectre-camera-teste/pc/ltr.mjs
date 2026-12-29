// Spectre: lado do receptor da recuperação de perdas por LTR (ver Ltr.java e Rtp.java).
//
// Cada pacote de vídeo traz, na extensão do RTP, o número do quadro e o do quadro em que ele se apoia. Um quadro
// é BOM se chegou inteiro e não tem referência, ou se a referência dele também é boa. O receptor manda isso de
// volta ao celular ("SPC1 V"), que decide de onde o compressor recomeça.

const dif = (a, b) => ((a - b) << 16) >> 16; // números de 16 bits, com a volta
const HISTORICO = 8192; // quadros lembrados: um quadro guardado pode ficar velho

/** Lê a extensão; null se o pacote não tem (LTR desligado no app, ou SPS/PPS soltos). */
export function lerExtensao(m) {
  if (m.length < 24 || (m[0] & 0x10) === 0) return null;
  const o = 12 + 4 * (m[0] & 0x0f);
  if (m.length < o + 12 || m.readUInt16BE(o) !== 0xbede || m[o + 4] !== 0x14) return null;
  const s = m[o + 9];
  return { n: m.readUInt16BE(o + 5), ref: m.readUInt16BE(o + 7), primeiro: (s & 1) !== 0, semRef: (s & 2) !== 0,
    carga: o + 4 + 4 * m.readUInt16BE(o + 2) };
}

/** Onde começa a carga de um pacote RTP: depois do cabeçalho e da extensão, se houver. */
export function inicioDaCarga(m) { const o = 12 + 4 * (m[0] & 0x0f); return (m[0] & 0x10) === 0 || m.length < o + 4 ? o : o + 4 + 4 * m.readUInt16BE(o + 2); }

/** Para onde a câmera apontava (Rtp.java, elemento 2 da extensão): { q: [w, x, y, z], focal: em larguras da imagem, quartos }, ou null. */
export function lerRumo(m) {
  const o = 12 + 4 * (m[0] & 0x0f), fim = Math.min(inicioDaCarga(m), m.length); if ((m[0] & 0x10) === 0 || fim < o + 4 || m.readUInt16BE(o) !== 0xbede) return null;
  for (let i = o + 4; i < fim;) {
    const id = m[i] >> 4, n = (m[i] & 15) + 1; if (m[i] === 0) { i++; continue; }
    if (id === 2 && n >= 11 && i + 1 + n <= fim) { const q = [1, 3, 5, 7].map((k) => m.readInt16BE(i + k)), t = Math.hypot(...q), focal = m.readUInt16BE(i + 9) / 10_000; return t > 30_000 && focal > 0 ? { q: q.map((x) => x / t), focal, quartos: m[i + 11] & 3 } : null; }
    i += 1 + n;
  }
  return null;
}

export class Cadeia {
  /** aoEncerrar({ n, bom, pacotes, ts, rumo }) a cada quadro encerrado, na ordem (ts: carimbo RTP; rumo: lerRumo, ou null). */
  constructor(aoEncerrar = () => {}, guardarPacotes = false) {
    this.aoEncerrar = aoEncerrar;
    this.guardarPacotes = guardarPacotes;
    this.bons = new Map();
    this.visto = -1; this.bom = true; this.atual = null;
    this.temApoio = false; // já guardei algum quadro bom de onde o celular possa recomeçar?
    this.quadros = 0; this.ruins = 0; this.quebras = 0;
    this.porLtr = 0; this.porChave = 0; this.temposMs = []; this.tQuebra = 0;
  }

  /** Devolve true se algum quadro foi encerrado com este pacote. */
  pacote(m, agoraMs) {
    const e = lerExtensao(m);
    if (!e) return false;
    const seq = m.readUInt16BE(2), marcador = (m[1] & 0x80) !== 0;
    let a = this.atual, encerrou = false;
    if (!a && this.visto >= 0 && dif(e.n, this.visto) <= 0) return false; // atrasado: já foi dado como perdido
    if (a && dif(e.n, a.n) < 0) return false;
    if (a && a.n !== e.n) { this.encerrar(a, false, agoraMs); a = null; encerrou = true; }
    if (!a) {
      // Quadros que sumiram inteiros no meio.
      if (this.visto >= 0) {
        for (let n = (this.visto + 1) & 0xffff, k = 0; n !== e.n && k < HISTORICO; n = (n + 1) & 0xffff, k++) {
          this.encerrar({ n, pacotes: [] }, false, agoraMs);
          encerrou = true;
        }
      }
      a = { ...e, inteiro: e.primeiro, seq, pacotes: [], ts: m.readUInt32BE(4), rumo: null };
      this.atual = a;
    } else {
      if (seq !== ((a.seq + 1) & 0xffff)) a.inteiro = false;
      a.seq = seq;
    }
    if (e.primeiro) a.rumo = lerRumo(m);
    if (this.guardarPacotes) a.pacotes.push(m.subarray(e.carga));
    if (marcador) {
      this.encerrar(a, a.inteiro && (a.semRef || this.bons.get(a.ref) === true), agoraMs);
      encerrou = true;
    }
    return encerrou;
  }

  encerrar(a, bom, agoraMs) {
    this.atual = null;
    this.quadros++;
    if (!bom) this.ruins++;
    if (this.bom && !bom) { this.quebras++; this.tQuebra = agoraMs; }
    if (!this.bom && bom) {
      if (a.semRef) this.porChave++; else this.porLtr++;
      this.temposMs.push(agoraMs - this.tQuebra);
    }
    this.bom = bom;
    if (bom) this.temApoio = true;
    this.visto = a.n;
    this.bons.set(a.n, bom);
    this.bons.delete((a.n - HISTORICO) & 0xffff);
    this.aoEncerrar({ n: a.n, bom, pacotes: a.pacotes, ts: a.ts, rumo: a.rumo });
  }

  /** O app começou um vídeo novo: os números voltam ao zero e nada do anterior serve de apoio. As contas continuam. */
  recomecar() { this.atual = null; this.visto = -1; this.bons.clear(); this.temApoio = false; this.bom = true; }

  /** A tela perdeu tudo (página recarregada): nada do que chegou serve mais de apoio, só um quadro-chave novo. */
  esquecer(agoraMs) {
    for (const n of this.bons.keys()) this.bons.set(n, false);
    this.temApoio = false;
    if (this.bom) { this.bom = false; this.quebras++; this.tQuebra = agoraMs; }
  }

  /** "visto= bom= mapa=" para a mensagem de retorno; "chave=1" se só um quadro-chave resolve (acabei de ligar). */
  retorno() {
    let mapa = 0n;
    for (let i = 0; i < 64; i++) if (this.bons.get((this.visto - i) & 0xffff) === true) mapa |= 1n << BigInt(i);
    return `visto=${this.visto} bom=${this.bom ? 1 : 0} mapa=${mapa.toString(16)}${this.temApoio ? '' : ' chave=1'}`;
  }

  resumo() {
    const t = [...this.temposMs].sort((p, q) => p - q);
    return { quadros: this.quadros, estragados: this.ruins, quebras: this.quebras, recuperou_ltr: this.porLtr,
      recuperou_chave: this.porChave,
      recuperacao_ms: t.length ? { media: +(t.reduce((s, x) => s + x, 0) / t.length).toFixed(1),
        p95: +t[Math.floor(t.length * 0.95)].toFixed(1), pior: +t[t.length - 1].toFixed(1) } : null };
  }
}

/** Junta as cargas RTP de um quadro H.264 (RFC 6184: NAL inteira e FU-A) nas NALs dele. */
export function nalsH264(cargas) {
  const nals = [];
  let p = null;
  for (const c of cargas) {
    if ((c[0] & 0x1f) !== 28) { nals.push(c); continue; }
    if (c[1] & 0x80) { p = [Buffer.from([(c[0] & 0xe0) | (c[1] & 0x1f)])]; nals.push(p); }
    p?.push(c.subarray(2));
  }
  return nals.map((n) => (Array.isArray(n) ? Buffer.concat(n) : n));
}

/** NALs em Annex B. */
export const annexB = (nals) => Buffer.concat(nals.flatMap((n) => [Buffer.from([0, 0, 0, 1]), n]));
