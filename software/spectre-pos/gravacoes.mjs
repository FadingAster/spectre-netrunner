#!/usr/bin/env node
// Spectre: abre a tela das Gravações.   node gravacoes.mjs [--porta 5681] [--videos PASTA] [--voos PASTA] [--sem-abrir]
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { servir } from './servidor.mjs';

const LOCAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../local');
const { values: o } = parseArgs({ options: { porta: { type: 'string', default: '5681' }, videos: { type: 'string', default: process.env.SPECTRE_VIDEOS ?? path.join(LOCAL, 'pos') }, voos: { type: 'string', default: process.env.SPECTRE_VOOS ?? path.join(LOCAL, 'voos') }, 'sem-abrir': { type: 'boolean' } } });
const url = `http://127.0.0.1:${o.porta}/`;
const janela = () => { if (o['sem-abrir']) return; const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', 'msedge', '--app=' + url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore' }).on('error', () => {}); };

const s = servir({ porta: Number(o.porta), videos: o.videos, voos: o.voos });
if (process.send) { // aberto pela janela única: para os trabalhos quando os motores ligam e fecha junto com ela
  process.on('message', (m) => { if (typeof m?.noAr === 'boolean') s.fila.parar(m.noAr); });
  process.on('disconnect', () => { s.fila.fechar(); process.exit(); });
}
s.on('listening', () => { console.log(`Gravações: ${url}\nOs vídeos ficam em ${o.videos}. Ctrl+C para fechar.`); janela(); });
s.on('error', async (e) => {
  const ja = e.code === 'EADDRINUSE' && await fetch(url + 'ola').then((r) => r.json()).then((x) => x.gravacoes === 1).catch(() => false);
  if (ja) { console.log('As Gravações já estavam abertas.'); janela(); } else { console.error('As Gravações não abriram: ' + e.message); process.exitCode = 1; }
});
