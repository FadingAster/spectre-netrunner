// Spectre: a janela única (receber.mjs --janela, aberta por software/spectre.ps1). A tela do voo é a página principal e fala
// direto com o receptor do vídeo; as outras partes rodam em programas separados, e este arquivo só leva os pedidos até eles.
// Assim, nada do que se faz nelas pode travar a imagem de pilotar. Com os motores ligados, só existe a tela do voo.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Gravador } from '../../spectre-diario/lib/gravador.mjs';
import { Marcas } from '../../spectre-diario/lib/marcas.mjs';
import { Voo } from './voo.mjs';
import { inventar } from './voo-simulado.mjs';

/** As outras partes: cada uma é um programa com a sua página, atrás de um endereço desta janela. */
const PARTES = [['/diario', 'o Diário', '../../spectre-diario/diario.mjs'], ['/gravacoes', 'as Gravações', '../../spectre-pos/gravacoes.mjs']];
const ABRIR = 60_000, FECHAR = 10_000; // ms sem janela até terminar: ao abrir, esperando o Edge; e depois
const REDE = 10_000; // ms entre duas leituras do endereço deste computador

/** Os endereços que o celular alcança: sem o do próprio computador, os de máquinas virtuais e os de rede sem conexão. */
export const enderecosDe = (redes) => Object.entries(redes).filter(([n]) => !/vEthernet|WSL|Hyper-V|VirtualBox|VMware|Docker/i.test(n)).flatMap(([, l]) => l).filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map((x) => x.address);

export class Janela {
  #estacao; #voos; #videos; #partes = []; #fechando = false; #ouvintes = new Set(); #noAr = null;
  #telaLigada; #aoFechar; #ate = Date.now() + ABRIR; #ler; #enderecos = []; #tRede = -Infinity; #copiloto; #temCopiloto = false; #parar = null; #deVerdade = null;

  /**
   * voos, videos: as pastas. portaDiario, portaGravacoes: onde cada parte escuta, ou null para não abrir. telaLigada(): a página do vídeo está aberta?
   * aoFechar(): a última janela fechou. copiloto: { instalado(), criar() }, ou null.
   */
  constructor({ estacao, voos = null, videos = null, portaDiario = null, portaGravacoes = null, telaLigada = () => false, aoFechar = () => {}, copiloto = null, enderecos = () => enderecosDe(os.networkInterfaces()) }) {
    this.#estacao = estacao; this.#voos = voos; this.#videos = videos; this.#telaLigada = telaLigada; this.#aoFechar = aoFechar; this.#copiloto = copiloto; this.#ler = enderecos;
    copiloto?.instalado().then((sim) => { this.#temCopiloto = sim; });
    for (const [i, porta] of [portaDiario, portaGravacoes].entries()) if (porta) { const [caminho, nome, arquivo] = PARTES[i], p = { caminho, nome, porta, programa: fileURLToPath(new URL(arquivo, import.meta.url)), filho: null }; this.#partes.push(p); this.#abrir(p); }
  }

  /** Cada parte fecha junto com a estação, mesmo que ela caia (elas olham a ligação com este programa). */
  #abrir(parte) {
    const f = parte.filho = spawn(process.execPath, [parte.programa, '--sem-abrir', '--porta', String(parte.porta), '--voos', this.#voos, ...(this.#videos ? ['--videos', this.#videos] : [])], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });
    f.on('error', () => {}); if (this.#noAr) f.send({ noAr: true });
    f.on('exit', (c) => { if (c && !this.#fechando) setTimeout(() => { if (!this.#fechando) this.#abrir(parte); }, 1000).unref(); }); // 0: já havia um aberto nesta porta
  }

  /** Um pedido da página que não é da tela do voo. Falso se também não é daqui. Quem chama já recusou os outros sites. */
  atender(q, r, rota) {
    if (rota === '/ola') { r.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); r.end('{"spectre":1}'); return true; }
    if (rota === '/presenca') {
      r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); this.#ouvintes.add(r); r.on('close', () => this.#ouvintes.delete(r));
      if (!this.#mudou(this.#estacao.noAr())) r.write(this.#aviso()); return true;
    }
    const parte = this.#partes.find((x) => rota === x.caminho || rota.startsWith(x.caminho + '/')); if (!parte) return false;
    if (rota === parte.caminho) { r.writeHead(302, { Location: rota + '/' }); r.end(); return true; }
    if (this.#estacao.noAr()) { if (rota === parte.caminho + '/') r.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); else r.writeHead(423); r.end(); return true; }
    this.#levar(q, r, parte); return true;
  }

  #levar(q, r, { porta, caminho, nome }) {
    const p = http.request({ host: '127.0.0.1', port: porta, method: q.method, path: q.url.slice(caminho.length), headers: { ...q.headers, host: '127.0.0.1:' + porta } }, (x) => { r.writeHead(x.statusCode, x.headers); x.on('error', () => r.destroy()); x.pipe(r); });
    p.on('error', () => { if (r.headersSent) return r.destroy(); r.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="1"><body style="background:#0c0d0c;color:#d8d2c2;font:16px Bahnschrift,sans-serif">Abrindo ${nome}…`); });
    r.on('close', () => p.destroy()); q.pipe(p);
  }

  #aviso() { return `data: ${JSON.stringify({ noAr: this.#noAr })}\n\n`; }

  /** Avisa as páginas e os programas das outras partes quando os motores ligam ou desligam. */
  #mudou(noAr) { if (noAr === this.#noAr) return false; this.#noAr = noAr; for (const r of this.#ouvintes) r.write(this.#aviso()); for (const { filho } of this.#partes) if (filho?.connected) filho.send({ noAr }); return true; }

  /** Algumas vezes por segundo: avisa as outras partes quando os motores ligam e vê se ainda há alguma janela aberta. */
  passo(agora = Date.now()) {
    const e = this.#estacao, noAr = e.noAr(agora);
    this.#mudou(noAr);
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

  /** Termina quando as outras partes fecharam. */
  fechar() {
    this.#fechando = true; this.#parar?.(); for (const r of this.#ouvintes) r.end();
    return Promise.all(this.#partes.map(({ filho: p }) => (p.exitCode !== null || p.signalCode !== null ? null : new Promise((ok) => { p.once('exit', ok); if (p.connected) p.disconnect(); setTimeout(() => p.kill(), 1500).unref(); }))));
  }
}
