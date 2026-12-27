// Spectre: liga a estação ao ouvido (ouvido.py) e à boca (boca.py) do copiloto. Os dois rodam em Linux: no Windows, dentro do WSL.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const HZ_OUVIDO = 16000, HZ_BOCA = 22050;
const RODAR = fileURLToPath(new URL('../rodar.sh', import.meta.url)), DISTRO = 'Ubuntu-24.04';

function rodar(peca, stdio) {
  if (process.platform !== 'win32') return spawn('bash', [RODAR, peca], { stdio });
  return spawn('wsl.exe', ['-d', DISTRO, '--exec', 'bash', RODAR.replace(/^([A-Z]):/i, (_, d) => '/mnt/' + d.toLowerCase()).replaceAll('\\', '/'), peca], { stdio, windowsHide: true });
}
/** Verdadeiro se o instalar.sh já rodou neste computador. */
export const instalado = () => new Promise((ok) => rodar('instalado', 'ignore').on('error', () => ok(false)).on('close', (c) => ok(c === 0)));

/** Uma das peças em andamento. `pronta` cumpre quando ela abriu; `caiu` cumpre com o motivo se ela morrer sozinha. */
class Peca {
  #erro = ''; #fechada = false;
  constructor(nome) {
    this.p = rodar(nome, ['pipe', 'pipe', 'pipe']);
    this.pronta = new Promise((ok, falha) => { this.abriu = ok; this.falhou = falha; }); this.pronta.catch(() => {});
    this.p.stderr.setEncoding('utf8').on('data', (d) => { this.#erro = (this.#erro + d).slice(-300); });
    this.p.stdin.on('error', () => {}); // a peça morreu no meio: quem conta é o close
    this.acabou = new Promise((ok) => { this.p.on('error', (e) => ok(e.message)); this.p.on('close', () => ok(this.#erro.trim().split('\n').at(-1))); });
    this.caiu = new Promise((ok) => { this.acabou.then((m) => { const e = new Error(`${nome}: ${m || 'fechou sozinho'}`); this.falhou(e); if (!this.#fechada) ok(e); }); });
  }
  terminar() { this.#fechada = true; this.p.stdin.end(); return this.acabou; }
  fechar() { this.#fechada = true; this.p.stdin.end(); this.p.kill(); }
}

export class Ouvido extends Peca {
  /** aoOuvir({ordem, frase, certeza, t} | {chamou, t} | {ignorou, t}) */
  constructor({ aoOuvir }) {
    super('ouvido'); let resto = '';
    this.p.stdout.setEncoding('utf8').on('data', (d) => {
      const linhas = (resto + d).split('\n'); resto = linhas.pop();
      for (const l of linhas) { const o = JSON.parse(l); if (o.pronto) this.abriu(); else aoOuvir(o); }
    });
  }
  /** Som do microfone: 16 kHz, 16 bits, mono. */
  escutar(pcm) { this.p.stdin.write(pcm); }
}

export class Boca extends Peca {
  #fila = []; #resto = Buffer.alloc(0);
  constructor() {
    super('boca'); this.#fila.push({ ok: () => this.abriu() });
    this.p.stdout.on('data', (d) => {
      let b = Buffer.concat([this.#resto, d]);
      while (b.length >= 4 && b.length >= 4 + b.readUInt32LE(0)) { const n = 4 + b.readUInt32LE(0); this.#fila.shift().ok(b.subarray(4, n)); b = b.subarray(n); }
      this.#resto = b;
    });
    this.caiu.then((e) => { for (const f of this.#fila.splice(0)) f.falha?.(e); });
  }
  /** Devolve o som da frase (22.050 Hz, 16 bits, mono). */
  dizer(texto) { return new Promise((ok, falha) => { this.#fila.push({ ok, falha }); this.p.stdin.write(texto.replaceAll('\n', ' ') + '\n'); }); }
}
