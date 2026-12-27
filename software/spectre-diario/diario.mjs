#!/usr/bin/env node
// Spectre: abre o Diário de voo.   node diario.mjs [--simulados] [--porta 5680] [--voos PASTA] [--videos PASTA] [--sem-abrir]
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { servir } from './servidor.mjs';

const LOCAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../local');
const { values: o } = parseArgs({ options: { porta: { type: 'string', default: '5680' }, voos: { type: 'string', default: path.join(LOCAL, 'voos') }, videos: { type: 'string', default: path.join(LOCAL, 'pos') }, simulados: { type: 'boolean' }, 'sem-abrir': { type: 'boolean' } } });
const url = `http://127.0.0.1:${o.porta}/${o.simulados ? '?simulados=1' : ''}`;
const janela = () => { if (o['sem-abrir']) return; const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', 'msedge', '--app=' + url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore' }).on('error', () => {}); };

if (process.send) process.on('disconnect', () => process.exit()); // aberto pela janela única: fecha junto com ela

const s = servir({ porta: Number(o.porta), voos: o.voos, videos: o.videos });
s.on('listening', () => { console.log(`Diário de voo: ${url}\nOs voos ficam em ${o.voos}. Ctrl+C para fechar.`); janela(); });
s.on('error', async (e) => {
  // Já aberto em outra janela: só mostra.
  const ja = e.code === 'EADDRINUSE' && await fetch(`http://127.0.0.1:${o.porta}/ola`).then((r) => r.json()).then((x) => x.diario === 1).catch(() => false);
  if (ja) { console.log('O Diário já estava aberto.'); janela(); } else { console.error('O Diário não abriu: ' + e.message); process.exitCode = 1; }
});
