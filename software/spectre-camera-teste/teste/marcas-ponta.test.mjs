// Marcar o momento, de ponta a ponta: a tecla M numa tela de verdade -> receber.mjs -> marcas.jsonl -> pos.mjs -> o quadro do vídeo.
// O celular é falso, com o relógio dele longe do relógio do PC. Cada quadro do vídeo traz o próprio número desenhado em barras.
//   node --test teste/marcas-ponta.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Celular, ate } from './celular-falso.mjs';
import { abrirEdge, EDGE } from './edge.mjs';

const FFMPEG = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe', AQUI = path.dirname(fileURLToPath(import.meta.url)), P = 6870, FPS = 30, BITS = 10;
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 40)); } };
const relogioDoCelular = () => process.hrtime.bigint() + 42_075_110_791_955n - inicio, inicio = process.hrtime.bigint(); // ns

test('a tecla M cai no quadro que a câmera filmava naquele instante', { skip: !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg', timeout: 60_000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-marcas-')), voos = path.join(tmp, 'voos'); t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
  const cel = await Celular.abrir(P + 9, P + 4), rx = spawn(process.execPath, [path.join(AQUI, '../pc/receber.mjs'), '--visor', 'navegador', '--sem-video', '--comandos', '--porta', String(P), '--porta-celular', String(P + 9), '--voos', voos], { stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => { rx.kill(); cel.fechar(); }); let saida = ''; rx.stdout.setEncoding('utf8').on('data', (d) => { saida += d; });
  await espera(() => saida.includes('Tela do receptor'), 'o receptor abriu');
  // Telemetria.java: acerta o relógio (S/R) e manda uma linha Q por quadro.
  const tele = dgram.createSocket('udp4'); let dif = 0n, ida = -1n, n = 0;
  tele.on('message', (m) => { const [, t1, t2] = m.toString().split(' ').map((x) => (/^\d+$/.test(x) ? BigInt(x) : 0n)), t3 = relogioDoCelular(); if (ida < 0n || t3 - t1 < ida) { ida = t3 - t1; dif = t2 - (t1 + t3) / 2n; } });
  const manda = setInterval(() => { const c = relogioDoCelular(); tele.send(`S ${c}`, P + 1, '127.0.0.1'); tele.send(`Q ${n} ${n * 1500} ${c} 1 1 ${c} ${c} ${c} 100 1 0 0 ${dif} ${ida}`, P + 1, '127.0.0.1'); n++; }, 50);
  t.after(() => { clearInterval(manda); tele.close(); });

  const e = await abrirEdge(`http://127.0.0.1:${P + 3}/`, P + 8); t.after(() => e.fechar());
  await espera(() => e.v(`!!document.querySelector('[data-acao=marcar]:not([hidden])')`), 'a tecla Marcar');
  await e.tecla('g'); await ate(() => cel.gravando); const gravou = relogioDoCelular(); await espera(async () => /^00:0/.test(await e.texto('.rec [data-tempo]')), 'gravando');
  const apertos = [];
  for (const quantas of [1, 2]) {
    await new Promise((r) => setTimeout(r, 1300)); const antes = relogioDoCelular(); await e.tecla('m'); apertos.push([antes, relogioDoCelular()]);
    await espera(async () => (await e.texto('.rec [data-marcas]')) === String(quantas), 'a tela conta'); assert.equal(await e.texto('.aviso'), 'Momento marcado');
  }
  assert.equal(await e.ve('.teclas'), false, 'marcar não põe as teclas por cima do vídeo'); assert.deepEqual(e.erros, []);

  // O que o app teria deixado no celular, já copiado para o PC.
  const d = new Date(), dd = (x) => String(x).padStart(2, '0'), abriu = new Date(d - 60_000), nome = `wifi-${abriu.getFullYear()}${dd(abriu.getMonth() + 1)}${dd(abriu.getDate())}-${dd(abriu.getHours())}${dd(abriu.getMinutes())}${dd(abriu.getSeconds())}`;
  const o = path.join(tmp, 'videos/festa/original', nome); fs.mkdirSync(o, { recursive: true });
  execFileSync(FFMPEG, ['-v', 'error', '-f', 'lavfi', '-i', `color=black:s=${BITS * 32}x64:r=${FPS}:d=20,format=gray,geq=lum='255*mod(floor(N/pow(2,floor(X/32))),2)'`, '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', path.join(o, 'voo-filmar-01-h264.mp4')]);
  fs.writeFileSync(path.join(o, 'voo-filmar-01-quadros.csv'), 'quadro,inicio_ns\n' + Array.from({ length: 20 * FPS }, (_, i) => `${i},${gravou + BigInt(Math.round((i / FPS) * 1e9))}`).join('\n') + '\n');
  const lista = execFileSync(process.execPath, [path.join(AQUI, '../../spectre-pos/pos.mjs'), 'listar', 'festa'], { encoding: 'utf8', env: { ...process.env, SPECTRE_VIDEOS: path.join(tmp, 'videos'), SPECTRE_VOOS: voos } });
  const segundos = /marcados: (.+)/.exec(lista)?.[1].split(', ').map((x) => { const [m, s] = x.split(':'); return m * 60 + +s; }); assert.equal(segundos?.length, 2, lista);
  segundos.forEach((s, k) => {
    const q = execFileSync(FFMPEG, ['-v', 'error', '-ss', String(s), '-i', path.join(o, 'voo-filmar-01-h264.mp4'), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']); let numero = 0; for (let b = 0; b < BITS; b++) if (q[32 * (BITS * 32) + b * 32 + 16] > 127) numero += 2 ** b;
    const [de, ate] = apertos[k].map((x) => (Number(x - gravou) / 1e9) * FPS), folga = 0.05 * FPS + 1; // a lista mostra décimos de segundo
    t.diagnostic(`marca ${k + 1}: apertou entre os quadros ${de.toFixed(1)} e ${ate.toFixed(1)}; caiu no ${numero}`);
    assert.ok(numero >= de - folga && numero <= ate + folga, `quadro ${numero}, fora de ${de.toFixed(1)} a ${ate.toFixed(1)}`);
  });
});
