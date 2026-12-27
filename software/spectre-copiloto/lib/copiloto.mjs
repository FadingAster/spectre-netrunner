// Spectre: o copiloto por voz. Microfone -> ouvido -> ordem -> boca -> alto-falante, e uma linha na tela da estação.
// Uma ordem por vez; enquanto ele fala, o ouvido recebe silêncio, para não obedecer à própria voz. Nenhum som é guardado.
import { spawn } from 'node:child_process';
import { FFMPEG, doMicrofone, microfones } from '../../spectre-camera-teste/pc/voz.mjs';
import { Boca, HZ_BOCA, HZ_OUVIDO, Ouvido, instalado } from './voz.mjs';
import { obedecer } from './ordens.mjs';

const MOSTRA = 4000, ECO = 300; // ms: resposta (ou "pode falar") na tela; silêncio depois de falar
const FFPLAY = FFMPEG.replace(/ffmpeg(\.exe)?$/i, 'ffplay$1');

/** Microfone do PC em 16 kHz. nome: o do Windows (voz.mjs --listar) ou a fonte do PulseAudio no Linux; null: o primeiro. */
export async function abrirMicrofone(nome, aoSom) {
  const linux = process.platform !== 'win32', n = nome ?? (linux ? 'default' : (await microfones())[0]); if (!n) throw new Error('nenhum microfone neste PC');
  const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...(linux ? ['-f', 'pulse', '-i', n] : doMicrofone(n)), '-vn', '-ac', '1', '-ar', String(HZ_OUVIDO), '-f', 's16le', '-flush_packets', '1', 'pipe:1'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let erro = '', fechado = false, impar = Buffer.alloc(0); p.stderr.setEncoding('utf8').on('data', (d) => { erro = (erro + d).slice(-300); });
  p.stdout.on('data', (d) => { const b = Buffer.concat([impar, d]), n = b.length & ~1; impar = b.subarray(n); if (n) aoSom(b.subarray(0, n)); }); // amostras inteiras: 2 bytes
  const caiu = new Promise((ok) => { const f = (m) => { if (!fechado) ok(new Error('o microfone fechou: ' + (m || 'sem motivo'))); }; p.on('error', (e) => f(e.message)); p.on('close', () => f(erro.trim().split('\n').at(-1))); });
  return { pronta: Promise.resolve(), caiu, fechar() { fechado = true; p.kill(); } };
}

/** Toca e cumpre quando acaba. Um tocador por frase: abre em menos de 0,2 s e o fim dele é o fim da fala. */
export const tocar = (pcm) => new Promise((ok, falha) => {
  const p = spawn(FFPLAY, ['-v', 'error', '-nodisp', '-autoexit', '-f', 's16le', '-ar', String(HZ_BOCA), '-ch_layout', 'mono', '-i', 'pipe:0'], { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true });
  p.on('error', falha); p.on('close', (c) => (c ? falha(new Error('o tocador falhou')) : ok())); p.stdin.on('error', () => {}); p.stdin.end(pcm);
});

export class Copiloto {
  #p; #ouvido = null; #boca = null; #mic = null; #vez = 0; #estado = 'desligado'; #erro = ''; #ocupado = false; #mostra = null;
  /** pecas: o que faz cada parte. Os testes trocam por peças de mentira; ver doComputador. */
  constructor(pecas) { this.#p = pecas; }

  async ligar() {
    if (this.#estado !== 'desligado' && this.#estado !== 'parou') return;
    const vez = ++this.#vez, vale = () => vez === this.#vez; this.#estado = 'abrindo'; this.#ocupado = false; this.#mostra = null;
    const vigiar = (x) => { x.caiu.then((e) => { if (vale()) this.#parar('parou', e.message); }); return x; };
    try {
      this.#ouvido = vigiar(this.#p.ouvido((o) => { if (vale()) this.#ouviu(o); })); this.#boca = vigiar(this.#p.boca());
      // o tocador demora muito só na primeira vez depois que o PC liga: gasta essa vez com um silêncio
      await Promise.all([this.#ouvido.pronta, this.#boca.pronta, this.#p.tocar(Buffer.alloc(2 * Math.round(HZ_BOCA / 20)))]);
      if (vale()) await this.#abrirMicrofone(vale);
    } catch (e) { if (vale()) this.#parar('parou', e.message); }
  }

  async #abrirMicrofone(vale) {
    const m = await this.#p.microfone((som) => { if (this.#mic === m) this.#ouvido.escutar(this.#ocupado ? Buffer.alloc(som.length) : som); });
    if (!vale()) { m.fechar(); return; }
    this.#mic = m; this.#estado = 'ouvindo'; m.caiu.then((e) => { if (this.#mic === m) this.#parar('parou', e.message); });
  }

  /** Tecla O: cala (fecha o microfone) ou volta a ouvir; depois de um erro, tenta de novo. */
  async alternar() {
    if (this.#estado === 'ouvindo') { this.#mic.fechar(); this.#mic = null; this.#estado = 'calado'; this.#mostra = null; this.#ouvido.escutar(Buffer.alloc(2 * HZ_OUVIDO)); return; }
    if (this.#estado !== 'calado') return this.ligar();
    const vez = this.#vez; this.#estado = 'abrindo'; try { await this.#abrirMicrofone(() => vez === this.#vez); } catch (e) { if (vez === this.#vez) this.#parar('parou', e.message); }
  }

  #ouviu(o) {
    if (this.#estado !== 'ouvindo' || this.#ocupado) return;
    if (o.chamou) this.#mostra = { texto: 'pode falar', ate: Date.now() + MOSTRA }; else if (o.ordem) this.#atender(o);
  }

  async #atender(o) {
    const vez = this.#vez; this.#ocupado = true; this.#mostra = { texto: o.frase, ate: Infinity };
    try {
      const r = (await this.#p.obedecer(o.ordem).catch(() => null)) ?? 'não consegui'; if (vez !== this.#vez) return;
      this.#mostra = { texto: r, ate: Infinity }; await this.#p.tocar(await this.#boca.dizer(r)); await new Promise((ok) => setTimeout(ok, ECO));
    } catch (e) { if (vez === this.#vez) this.#parar('parou', e.message); }
    if (vez !== this.#vez) return; this.#ocupado = false; if (this.#mostra) this.#mostra.ate = Date.now() + MOSTRA;
  }

  #parar(estado, erro = '') { this.#vez++; for (const x of [this.#mic, this.#ouvido, this.#boca]) x?.fechar(); this.#mic = this.#ouvido = this.#boca = this.#mostra = null; this.#estado = estado; this.#erro = erro; }
  fechar() { this.#parar('desligado'); }

  /** Para a tela da estação. */
  estado(agora = Date.now()) {
    const m = this.#mostra && agora <= this.#mostra.ate ? this.#mostra.texto : null;
    return { texto: this.#estado === 'parou' ? 'Copiloto parou: ' + this.#erro : m ? 'Copiloto: ' + m : 'Copiloto ' + this.#estado, ruim: this.#estado === 'parou', ouvindo: this.#estado === 'ouvindo' };
  }
}

/** O copiloto de verdade, com o som deste computador. */
export function doComputador(estacao, { microfone = null } = {}) {
  return new Copiloto({ obedecer: (o) => obedecer(o, estacao), ouvido: (aoOuvir) => new Ouvido({ aoOuvir }), boca: () => new Boca(), tocar,
    microfone: (aoSom) => abrirMicrofone(microfone, aoSom) });
}
export { instalado };
