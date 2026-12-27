// Spectre: a janela única (receber.mjs --janela, aberta por software/spectre.ps1). A tela do voo é a página principal e fala
// direto com o receptor do vídeo; as outras partes rodam em programas separados, e este arquivo só leva os pedidos até eles.
// Assim, nada do que se faz no Diário pode travar a imagem de pilotar. Com os motores ligados, só existe a tela do voo.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Gravador } from '../../spectre-diario/lib/gravador.mjs';
import { Marcas } from '../../spectre-diario/lib/marcas.mjs';
import { Voo } from './voo.mjs';
import { inventar } from './voo-simulado.mjs';

const DIARIO = fileURLToPath(new URL('../../spectre-diario/diario.mjs', import.meta.url));
const ABRIR = 60_000, FECHAR = 10_000; // ms sem janela até terminar: ao abrir, esperando o Edge; e depois
const REDE = 10_000; // ms entre duas leituras do endereço deste computador

/** Os endereços que o celular alcança: sem o do próprio computador, os de máquinas virtuais e os de rede sem conexão. */
export const enderecosDe = (redes) => Object.entries(redes).filter(([n]) => !/vEthernet|WSL|Hyper-V|VirtualBox|VMware|Docker/i.test(n)).flatMap(([, l]) => l).filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map((x) => x.address);

export class Janela {
  #estacao; #voos; #videos; #porta; #diario = null; #fechando = false; #ouvintes = new Set(); #noAr = null;
  #telaLigada; #aoFechar; #ate = Date.now() + ABRIR; #ler; #enderecos = []; #tRede = -Infinity; #copiloto; #temCopiloto = false; #parar = null; #deVerdade = null;

  /**
   * voos, videos: as pastas. portaDiario: onde o Diário escuta, ou null para não abrir. telaLigada(): a página do vídeo está aberta?
   * aoFechar(): a última janela fechou. copiloto: { instalado(), criar() }, ou null.
   */
  constructor({ estacao, voos = null, videos = null, portaDiario = null, telaLigada = () => false, aoFechar = () => {}, copiloto = null, enderecos = () => enderecosDe(os.networkInterfaces()) }) {
    this.#estacao = estacao; this.#voos = voos; this.#videos = videos; this.#porta = portaDiario; this.#telaLigada = telaLigada; this.#aoFechar = aoFechar; this.#copiloto = copiloto; this.#ler = enderecos;
    copiloto?.instalado().then((sim) => { this.#temCopiloto = sim; });
    if (portaDiario) this.#abrirDiario();
  }

  /** O Diário fecha junto com a estação, mesmo que ela caia (diario.mjs olha a ligação entre os dois). */
  #abrirDiario() {
    this.#diario = spawn(process.execPath, [DIARIO, '--sem-abrir', '--porta', String(this.#porta), '--voos', this.#voos, ...(this.#videos ? ['--videos', this.#videos] : [])], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });
    this.#diario.on('error', () => {});
    this.#diario.on('exit', (c) => { if (c && !this.#fechando) setTimeout(() => { if (!this.#fechando) this.#abrirDiario(); }, 1000).unref(); }); // 0: já havia um aberto nesta porta
  }

  /** Um pedido da página que não é da tela do voo. Falso se também não é daqui. Quem chama já recusou os outros sites. */
  atender(q, r, rota) {
    if (rota === '/ola') { r.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); r.end('{"spectre":1}'); return true; }
    if (rota === '/presenca') {
      r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); this.#ouvintes.add(r); r.on('close', () => this.#ouvintes.delete(r));
      this.#noAr = this.#estacao.noAr(); r.write(this.#aviso()); return true;
    }
    if (rota === '/diario') { r.writeHead(302, { Location: '/diario/' }); r.end(); return true; }
    if (!rota.startsWith('/diario/')) return false;
    if (this.#estacao.noAr()) { if (rota === '/diario/') r.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); else r.writeHead(423); r.end(); return true; }
    this.#levar(q, r, q.url.slice('/diario'.length)); return true;
  }

  #levar(q, r, caminho) {
    const p = http.request({ host: '127.0.0.1', port: this.#porta, method: q.method, path: caminho, headers: { ...q.headers, host: '127.0.0.1:' + this.#porta } }, (x) => { r.writeHead(x.statusCode, x.headers); x.on('error', () => r.destroy()); x.pipe(r); });
    p.on('error', () => { if (r.headersSent) return r.destroy(); r.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="1"><body style="background:#0c0d0c;color:#d8d2c2;font:16px Bahnschrift,sans-serif">Abrindo o Diário…'); });
    r.on('close', () => p.destroy()); q.pipe(p);
  }

  #aviso() { return `data: ${JSON.stringify({ noAr: this.#noAr })}\n\n`; }

  /** Algumas vezes por segundo: avisa as outras partes quando os motores ligam e vê se ainda há alguma janela aberta. */
  passo(agora = Date.now()) {
    const e = this.#estacao, noAr = e.noAr(agora);
    if (noAr !== this.#noAr) { this.#noAr = noAr; for (const r of this.#ouvintes) r.write(this.#aviso()); }
    if (!noAr && agora - this.#tRede >= REDE && !e.canal.vivo(agora)) { this.#tRede = agora; this.#enderecos = this.#ler(); }
    // Sem janela e com o drone de verdade no ar, continua guardando o voo e a ligação com o celular.
    const voando = !!e.diario?.gravando && !e.diario.pronto && !e.voo?.medir(agora).simulado;
    if (this.#telaLigada() || this.#ouvintes.size || voando) this.#ate = agora + FECHAR;
    else if (agora >= this.#ate && !this.#fechando) { this.#fechando = true; this.#aoFechar(); }
  }

  /** Para a tela do voo. copiloto: null se não está instalado. */
  estado(agora) { return { livre: !this.#estacao.noAr(agora), simulado: !!this.#parar, copiloto: this.#temCopiloto ? !!this.#estacao.copiloto : null, enderecos: this.#enderecos }; }

  /** O drone inventado, com os voos e as marcas à parte. Se um de verdade está falando, ele vale mais. */
  simular(liga) {
    const e = this.#estacao; if (liga === !!this.#parar) return true;
    if (!liga) { this.#parar(); this.#parar = null; e.diario.fechar(); Object.assign(e, this.#deVerdade); return true; }
    if (!this.#voos || e.voo?.medir(Date.now()).contato) return false;
    const pasta = path.join(this.#voos, 'simulados'); this.#deVerdade = { voo: e.voo, diario: e.diario, marcas: e.marcas };
    Object.assign(e, { voo: new Voo({ simulado: true }), diario: new Gravador({ pasta, simulado: true }), marcas: new Marcas(pasta) }); this.#parar = inventar(e.voo); return true;
  }

  ouvir(liga) {
    const e = this.#estacao; if (liga === !!e.copiloto) return true; if (!liga) { e.copiloto.fechar(); e.copiloto = null; return true; }
    if (!this.#temCopiloto) return false; e.copiloto = this.#copiloto.criar(); e.copiloto.ligar(); return true;
  }

  /** Termina quando o Diário fechou. */
  fechar() {
    this.#fechando = true; this.#parar?.(); for (const r of this.#ouvintes) r.end();
    const p = this.#diario; if (!p || p.exitCode !== null) return Promise.resolve(); return new Promise((ok) => { p.once('exit', ok); p.kill(); });
  }
}
