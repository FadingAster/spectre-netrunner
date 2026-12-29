// Ponta a ponta no PC: vídeo gerado pelo FFmpeg -> receber.mjs --comandos -> tela num Edge escondido, com um celular falso.
//   node --test teste/estacao-ponta.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dgram from 'node:dgram';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Celular, ate } from './celular-falso.mjs';
import { abrirEdge, EDGE } from './edge.mjs';
import { Fluxo, lerQuadros } from './rtp-falso.mjs';
import { FOCAL, celular } from './mundo-falso.mjs';

const FFMPEG = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe', PC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'pc'), P = 6840;
const pular = !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg';
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 50)); } };
const receptor = (...mais) => { const p = spawn(process.execPath, [path.join(PC, 'receber.mjs'), '--visor', 'navegador', '--sem-video', '--porta', String(P), ...mais], { stdio: ['ignore', 'pipe', 'pipe'] }); p.texto = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { p.texto += d; }); return p; };

test('vídeo, números e comandos na mesma tela; o vídeo para e a tela diz', { skip: pular, timeout: 50000 }, async (t) => {
  const cel = await Celular.abrir(P + 9, P + 4), rx = receptor('--comandos', '--porta-celular', String(P + 9));
  t.after(() => { rx.kill(); cel.fechar(); });
  await espera(() => rx.texto.includes('Tela do receptor'), 'o receptor abriu');
  const e = await abrirEdge(`http://127.0.0.1:${P + 3}/`, P + 8); t.after(() => e.fechar());
  // h264_mode0 e fatias pequenas: sem isso o FFmpeg junta SPS e PPS num pacote só (STAP-A), o que o app nunca faz.
  const ff = spawn(FFMPEG, ['-v', 'error', '-re', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=60', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-pix_fmt', 'yuv420p', '-g', '60', '-b:v', '6M', '-x264-params', 'slice-max-size=1100', '-bsf:v', 'dump_extra', '-f', 'rtp', '-rtpflags', 'h264_mode0', `rtp://127.0.0.1:${P}?pkt_size=1200`], { stdio: 'ignore' });
  t.after(() => ff.kill());
  await espera(async () => (await e.texto('.status [data-status=sinal] b'))?.startsWith('bom'), 'sinal bom'); await espera(async () => (await e.texto('#espera')) === '', 'o primeiro quadro na tela');
  const cor = await e.v("(()=>{const c=document.getElementById('tela'),d=document.createElement('canvas');d.width=d.height=8;const x=d.getContext('2d');x.drawImage(c,0,0,8,8);return [...x.getImageData(0,0,8,8).data].reduce((a,b)=>a+b,0)})()");
  assert.ok(cor > 8 * 8 * 255 * 1.2, 'o vídeo está desenhado');
  await e.tecla('g'); await ate(() => cel.gravando); await espera(async () => /^00:0/.test(await e.texto('.rec [data-tempo]')), 'mostra gravando');
  if (process.env.SPECTRE_FOTOS) { await e.mouse(300, 300); await e.mouse(320, 300); await e.foto(path.join(process.env.SPECTRE_FOTOS, '7-com-video.png')); }
  ff.kill(); await espera(async () => (await e.texto('.status [data-status=sinal] b')) === 'sem imagem', 'sem imagem'); assert.equal(await e.ve('#moldura'), true); assert.equal(cel.gravando, true); assert.deepEqual(e.erros, []);
  rx.kill(); await new Promise((r) => rx.once('exit', r));
});

test('com o terminal de comandos já aberto, o receptor avisa e mostra só o vídeo', { skip: pular, timeout: 20000 }, async (t) => {
  const term = spawn(process.execPath, [path.join(PC, 'comandos.mjs'), '--porta-celular', String(P + 19), '--porta-local', String(P + 14)], { stdio: ['pipe', 'pipe', 'ignore'] }); t.after(() => term.kill());
  await new Promise((r) => term.stdout.once('data', r));
  const rx = spawn(process.execPath, [path.join(PC, 'receber.mjs'), '--visor', 'navegador', '--sem-video', '--comandos', '--porta', String(P + 10)], { stdio: ['ignore', 'pipe', 'ignore'] }); t.after(() => rx.kill());
  let s = ''; rx.stdout.setEncoding('utf8').on('data', (d) => { s += d; });
  await espera(() => s.includes('Só vídeo: outra estação já está aberta'), 'o aviso'); assert.equal(rx.exitCode, null);
});

test('com --elrs simulado, o drone inventado aparece na tela e diz que é simulado; com o vídeo, a casa dele aparece na imagem', { skip: pular, timeout: 40000 }, async (t) => {
  const Q = P + 50, rx = spawn(process.execPath, [path.join(PC, 'receber.mjs'), '--visor', 'navegador', '--sem-video', '--comandos', '--elrs', 'simulado', '--porta', String(Q)], { stdio: ['ignore', 'pipe', 'pipe'] }); t.after(() => rx.kill());
  let saida = ''; for (const x of [rx.stdout, rx.stderr]) x.setEncoding('utf8').on('data', (d) => { saida += d; });
  await espera(() => saida.includes('Tela do receptor'), 'o receptor abriu');
  const e = await abrirEdge(`http://127.0.0.1:${Q + 3}/`, Q + 8); t.after(() => e.fechar());
  await espera(async () => /^25,\d$/.test(await e.texto('.modulo [data-status=drone] [data-v]')), 'bateria'); assert.match(await e.texto('.modulo [data-status=controle] [data-v]'), /^\d+$/); assert.equal(await e.ve('.simulado'), true);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-casa-')), arq = path.join(tmp, 'v'); t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  execFileSync(FFMPEG, ['-v', 'error', '-f', 'lavfi', '-i', 'color=gray:size=640x360:rate=20', '-t', '1', '-pix_fmt', 'yuv420p', '-bf', '0', '-g', '1', '-c:v', 'libx264', '-preset', 'ultrafast', '-x264-params', 'aud=1:slices=1:repeat-headers=1', '-f', 'h264', arq]);
  const quadros = lerQuadros(fs.readFileSync(arq), false), fl = new Fluxo(), sock = dgram.createSocket('udp4'), rumo = { q: celular(0, -60, 0, 1), focal: FOCAL, quartos: 1 }; let k = 0; // o celular parado, olhando para baixo
  const manda = setInterval(() => { for (const p of fl.pacotes(quadros[k % quadros.length], k * 4500, true, rumo)) sock.send(p, Q, '127.0.0.1'); k++; }, 50); t.after(() => { clearInterval(manda); sock.close(); });
  await espera(async () => (await e.v('window.pontosNaTela?.[0]?.tipo')) === 'casa', 'a casa na imagem', 20000); const [c] = await e.v('window.pontosNaTela'); assert.ok(c.metros >= 10 && c.metros < 40, JSON.stringify(c)); assert.equal(c.seta, undefined); assert.deepEqual(e.erros, []);
});

test('o app começa outro vídeo, em outro formato e contando do zero: a imagem nova aparece logo', { skip: pular, timeout: 45000 }, async (t) => {
  const Q = P + 30, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-ponta-')); t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const gerar = (cor, hevc) => { const arq = path.join(tmp, cor); execFileSync(FFMPEG, ['-v', 'error', '-f', 'lavfi', '-i', `color=${cor}:size=1280x720:rate=60`, '-t', '2', '-pix_fmt', 'yuv420p', '-bf', '0', '-g', '60', ...(hevc ? ['-c:v', 'libx265', '-preset', 'ultrafast', '-x265-params', 'bframes=0:aud=1:slices=1:repeat-headers=1:log-level=error', '-f', 'hevc'] : ['-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-x264-params', 'slices=1:sliced-threads=0:aud=1', '-f', 'h264']), arq]); return lerQuadros(fs.readFileSync(arq), hevc); };
  const videos = [['red', false], ['blue', true], ['lime', false]].map(([cor, hevc]) => ({ cor, hevc, quadros: gerar(cor, hevc) }));
  const rx = spawn(process.execPath, [path.join(PC, 'receber.mjs'), '--visor', 'navegador', '--sem-video', '--ltr', '--retorno', `127.0.0.1:${Q + 9}`, '--porta', String(Q)], { stdio: ['ignore', 'pipe', 'pipe'] }); t.after(() => rx.kill());
  let saida = ''; for (const x of [rx.stdout, rx.stderr]) x.setEncoding('utf8').on('data', (d) => { saida += d; });
  await espera(() => saida.includes('Tela do receptor'), 'o receptor abriu');
  const e = await abrirEdge(`http://127.0.0.1:${Q + 3}/`, Q + 8); t.after(() => e.fechar());
  const temHevc = await e.v("VideoDecoder.isConfigSupported({codec:'hev1.1.6.L120.B0'}).then(r=>r.supported)"); if (!temHevc) t.diagnostic('este Edge não decodifica H.265: só o H.264 foi conferido');
  await new Promise((r) => setTimeout(r, 2000)); // recém-aberto, o Edge leva cerca de 1 s para mostrar qualquer imagem; aqui interessa a troca
  const sock = dgram.createSocket('udp4'); t.after(() => sock.close()); let ts = 5000;
  const cor = () => e.v("(()=>{const d=document.createElement('canvas');d.width=d.height=1;const x=d.getContext('2d');x.drawImage(document.getElementById('tela'),0,0,1,1);const p=[...x.getImageData(0,0,1,1).data];return p[0]>150?'red':p[2]>150?'blue':p[1]>150?'lime':'nada'})()");
  for (const v of videos) {
    const fl = new Fluxo({ hevc: v.hevc, ltr: true }), t0 = Date.now(); let viu = null, k = 0;
    const olhando = (async () => { while (viu === null && Date.now() - t0 < 2500) if (await cor() === v.cor) viu = Date.now() - t0; })();
    while (k < v.quadros.length) { if (Date.now() >= t0 + (k * 1000) / 60) { for (const p of fl.pacotes(v.quadros[k], ts += 1500, k % 60 === 0)) sock.send(p, Q, '127.0.0.1'); k++; } else await new Promise((r) => setTimeout(r, 4)); }
    await olhando;
    if (v.hevc && !temHevc) continue;
    assert.ok(viu !== null && viu < 600, `${v.cor}: ${viu} ms`); t.diagnostic(`${v.cor} (${v.hevc ? 'H.265' : 'H.264'}): na tela em ${viu} ms`);
  }
  assert.equal(saida.split('O app começou um vídeo novo.').length - 1, 2); assert.equal(await e.texto('#espera'), ''); assert.deepEqual(e.erros, []);
});
