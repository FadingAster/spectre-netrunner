// Spectre: liga o celular à estação WFB-ng com o ar simulado (radio/estacao), para testar o rádio sem a placa.
// Usado pelo receber.mjs --ar "<cena>; <cena>". A estação roda no WSL (é código de Linux); aqui só se repassa.
//
//   celular (app com "wfb:<IP do PC>") <-> porta+10 <-> estação no WSL <-> receptor
//   node comandos.mjs --celular 127.0.0.1 --porta-celular <porta+12> --porta-local <porta+4>   grava pelo mesmo caminho
//
// Cena: palavras separadas por espaço, em qualquer ordem. "300m arvore+parede 10m/s 15s" = 300 m de distância, uma
// árvore e uma parede no caminho, voando a 10 m/s, durante 15 s. O que faltar: 50 m, livre, 5 m/s, 10 s. A última
// cena dura até o fim. O que se perde num bloqueio total só entra na conta quando o sinal volta, na cena seguinte.
// Os obstáculos são valores típicos (ESTIMATIVA, docs/09); "18dB" põe um valor direto.

import dgram from 'node:dgram';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const OBSTACULOS = { livre: 0, arvore: 20, parede: 12, concreto: 25 };

export function lerCenas(texto) {
  return texto.split(';').map((t) => t.trim()).filter(Boolean).map((t) => {
    const c = { nome: t.replace(/["\\]/g, ''), distancia: 50, obstaculo: 0, velocidade: 5, segundos: 10 };
    for (const p of t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/)) {
      const m = /^(\d+(?:\.\d+)?)(m\/s|km|m|s)$/.exec(p);
      if (m) {
        const v = Number(m[1]);
        if (m[2] === 'm') c.distancia = v; else if (m[2] === 'km') c.distancia = v * 1000;
        else if (m[2] === 's') c.segundos = v; else c.velocidade = v;
        continue;
      }
      for (const o of p.split('+')) {
        const db = /^(\d+(?:\.\d+)?)db$/.exec(o);
        if (!db && !Object.hasOwn(OBSTACULOS, o)) throw new Error(`cena não entendida: "${o}" em "${t}". Obstáculos: ${Object.keys(OBSTACULOS).join(', ')} ou um valor como 18dB`);
        c.obstaculo += db ? Number(db[1]) : OBSTACULOS[o];
      }
    }
    return c;
  });
}

export class ArSimulado {
  /** aoVideo(rtp), aoPronto(), aoComecar(cena), aoFechar(cena, numeros da estação), aoSair(motivo) */
  constructor(porta, cenas, opcoes, avisos) {
    Object.assign(this, { porta, cenas, avisos, atual: -1, idas: [], celular: null, estacao: null });
    this.fora = dgram.createSocket({ type: 'udp4', recvBufferSize: 8 << 20 }); // celular
    this.dentro = dgram.createSocket({ type: 'udp4', recvBufferSize: 8 << 20 }); // estação
    this.cmd = dgram.createSocket('udp4');
    this.fora.on('message', (m, de) => {
      if (!this.estacao) return;
      this.celular = de;
      // Só dados de vídeo: a chave da sessão continua saindo a cada segundo mesmo sem vídeo. Radiotap 13 + 802.11 24.
      if (m[37] === 1 && m[28] === 0) this.ultimoVideo = Date.now();
      if (this.atual < 0) this.proxima();
      this.para('A', m);
    });
    this.cmd.on('message', (m) => this.comando(m));
    this.dentro.on('message', (m) => this.daEstacao(m));
    for (const s of [this.fora, this.dentro, this.cmd]) s.on('error', (e) => avisos.aoSair(e.message));
    this.fora.bind(porta + 10);
    this.cmd.bind(porta + 12, '127.0.0.1');
    this.dentro.bind(0);
    const roteiro = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'radio', 'estacao', 'estacao.sh');
    const args = [String(porta + 14), ...opcoes.split(' ').filter(Boolean)];
    this.filho = process.platform === 'win32'
      ? spawn('wsl.exe', ['-d', 'Ubuntu-24.04', '--exec', 'bash', roteiro.replace(/^([A-Z]):/i, (_, d) => '/mnt/' + d.toLowerCase()).replaceAll('\\', '/'), ...args])
      : spawn('bash', [roteiro, ...args]);
    let texto = '', erro = '';
    this.filho.stdout.on('data', (d) => {
      texto += d;
      const ip = /^ip (\S+)/m.exec(texto);
      if (this.estacao || !ip || !texto.includes('estação pronta')) return;
      this.estacao = process.platform === 'win32' ? ip[1] : '127.0.0.1';
      this.bater();
      this.relogio = setInterval(() => this.bater(), 200);
    });
    this.filho.stderr.on('data', (d) => { erro = (erro + d).slice(-2000); });
    this.filho.on('error', (e) => avisos.aoSair(e.message));
    this.filho.on('exit', (c) => { if (!this.fechando) avisos.aoSair(`a estação parou (código ${c}). ${erro.trim()}`); });
  }

  para(letra, m) { this.dentro.send([Buffer.from(letra), m], this.porta + 14, this.estacao); }
  bater() { const b = Buffer.alloc(8); b.writeBigInt64LE(process.hrtime.bigint()); this.para('H', b); }
  comando(m) { if (this.estacao) this.para('C', m); }

  proxima() {
    const c = this.cenas[++this.atual];
    this.para('K', Buffer.from(`distancia=${c.distancia};obstaculo=${c.obstaculo};velocidade=${c.velocidade}`));
    this.avisos.aoComecar(c);
    if (this.atual + 1 < this.cenas.length) this.espera = setTimeout(() => this.proxima(), c.segundos * 1000);
  }

  daEstacao(m) {
    const p = m.subarray(1);
    switch (String.fromCharCode(m[0])) {
      case 'V': this.avisos.aoVideo(p); break;
      case 'S': if (this.celular) this.fora.send(p, this.celular.port, this.celular.address); break;
      case 'E': this.cmd.send(p, this.porta + 4, '127.0.0.1'); break;
      case 'H':
        this.idas.push(Number(process.hrtime.bigint() - p.readBigInt64LE()) / 1e6);
        this.sinal = p.readInt16LE(8) / 10;
        if (this.idas.length === 1) this.avisos.aoPronto();
        break;
      case 'I': {
        // Cada troca de cena devolve os números da anterior; o primeiro é de antes de haver cena.
        const x = JSON.parse(p.toString()), cena = this.fechadas === undefined ? null : this.cenas[this.fechadas];
        this.fechadas = (this.fechadas ?? -1) + 1;
        if (cena) this.avisos.aoFechar(cena, x);
        this.ultimo?.();
        break;
      }
    }
  }

  /** Para mostrar por cima do vídeo. */
  legenda() { return this.atual < 0 ? '' : `${this.cenas[this.atual].nome} · sinal ${this.sinal.toFixed(0)} dBm · ar simulado`; }

  /** O que passar pelo WSL soma a cada pacote, ida e volta (ms, mediana): não existe no rádio de verdade. */
  desvio() { const a = [...this.idas].sort((p, q) => p - q); return a.length ? a[a.length >> 1] : null; }

  /** Fecha a última cena, espera os números dela e desliga a estação. */
  async fechar() {
    this.fechando = true;
    clearTimeout(this.espera);
    if (this.estacao) {
      if (this.atual >= 0) await new Promise((ok) => { this.ultimo = ok; setTimeout(ok, 1000); this.para('K', Buffer.from('distancia=1')); });
      clearInterval(this.relogio);
      await new Promise((ok) => this.dentro.send('X', this.porta + 14, this.estacao, ok));
    } else this.filho.kill();
  }
}
