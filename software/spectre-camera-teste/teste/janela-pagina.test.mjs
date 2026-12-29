// A janela única de ponta a ponta: o programa inteiro (receber.mjs --janela), vídeo do FFmpeg e um Edge escondido.
//   node --test teste/janela-pagina.test.mjs   (Windows)     SPECTRE_FOTOS=<pasta> guarda uma imagem de cada parte.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirEdge, EDGE } from './edge.mjs';
import { gravar } from '../../spectre-diario/teste/voo-de-teste.mjs';
import { gravacao } from '../../spectre-pos/teste/evento-de-teste.mjs';

const FFMPEG = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe', RECEBER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'pc', 'receber.mjs'), P = 6880;
const pular = !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg', FOTOS = process.env.SPECTRE_FOTOS;
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 50)); } return Date.now() - t0; };
const programa = (voos) => { const p = spawn(process.execPath, [RECEBER, '--janela', '--sem-video', '--porta', String(P), '--voos', voos, '--videos', path.join(voos, 'pos')], { stdio: ['ignore', 'pipe', 'pipe'] }); p.texto = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { p.texto += d; }); p.fim = new Promise((r) => p.once('exit', r)); return p; };

test('voar, Diário e volta na mesma janela; motores ligados travam; fechar a janela fecha tudo', { skip: pular, timeout: 100_000 }, async (t) => {
  const voos = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-janela-')); t.after(() => fs.rmSync(voos, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
  gravar({ pasta: voos, simulado: false }); const sessao = 'wifi-20261226-150000', dia = path.join(voos, 'pos', 'dia'); gravacao(path.join(dia, 'original'), sessao, 'voo', { seg: 480 }); const rx = programa(voos); t.after(() => rx.kill()); await espera(() => rx.texto.includes('Tela do receptor'), 'abriu: ' + rx.texto);
  const ff = spawn(FFMPEG, ['-v', 'error', '-re', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=60', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-pix_fmt', 'yuv420p', '-g', '60', '-b:v', '6M', '-x264-params', 'slice-max-size=1100', '-bsf:v', 'dump_extra', '-f', 'rtp', '-rtpflags', 'h264_mode0', `rtp://127.0.0.1:${P}?pkt_size=1200`], { stdio: 'ignore' }); t.after(() => ff.kill());
  const e = await abrirEdge(`http://127.0.0.1:${P + 3}/`, P + 9); t.after(() => e.fechar());
  const onde = () => e.v('location.pathname + location.search').catch(() => null), foto = async (n) => { if (FOTOS) { await new Promise((r) => setTimeout(r, 400)); await e.foto(path.join(FOTOS, n + '.png')); } }, comVideo = () => espera(async () => (await e.texto('#espera')) === '', 'imagem na tela');

  await espera(() => e.ve('#abas'), 'a faixa do alto'); await comVideo(); assert.equal(await e.v("document.body.classList.contains('aberta')"), true, 'no chão, começa no painel');
  const c = await e.v("(()=>{const r=(s)=>document.querySelector(s).getBoundingClientRect(),f=r('#abas'),v=r('#quadro'),t=r('.teclas');return{faixa:f.bottom,video:v.top,teclas:t.bottom,alto:innerHeight,abas:[...document.querySelectorAll('#abas a, #abas button')].filter(x=>x.checkVisibility()).every(x=>x.scrollWidth<=x.clientWidth+1)}})()");
  assert.ok(c.video >= c.faixa && c.teclas <= c.alto + 0.5 && c.abas, JSON.stringify(c)); assert.equal(await e.v("document.querySelector('#abas [aria-current]').textContent"), 'Voar');
  await e.tecla('Tab'); assert.equal(await e.ve('#abas'), false, 'vídeo inteiro: nada por cima'); assert.equal(await e.v("Math.round(document.getElementById('quadro').getBoundingClientRect().height) === innerHeight"), true); await e.tecla('Tab');

  // Diário na mesma janela, e a ficha pela metade não se perde.
  await e.clicar('#abas a[href="/diario/"]'); await espera(async () => (await onde()) === '/diario/' && await e.ve('.item') && await e.ve('#abas'), 'o Diário tomou o lugar'); await espera(() => e.ve('[name=piloto]'), 'a ficha'); await foto('janela-diario');
  assert.equal(await e.v("document.querySelector('main').getBoundingClientRect().bottom <= innerHeight + 0.5 && document.querySelector('nav[aria-label]').getBoundingClientRect().height < 40"), true, 'cabe com a faixa');
  await e.v("(()=>{const c=document.querySelector('[name=piloto]');c.value='Ana';c.dispatchEvent(new Event('input',{bubbles:true}))})()"); const tClique = Date.now(); await e.clicar('#abas a[href="/"]');
  await espera(async () => (await onde()) === '/' && await e.ve('#abas'), 'voltou para o vídeo'); await comVideo(); const demora = Date.now() - tClique; t.diagnostic(`imagem de volta em ${demora} ms`); assert.ok(demora < 3000);
  await e.tecla('d'); await espera(async () => (await onde()) === '/diario/' && (await e.v("document.querySelector('[name=piloto]')?.value")) === 'Ana', 'a tecla D volta ao Diário, com o que foi escrito'); assert.match(await e.texto('#recado'), /Falta salvar/);
  await e.v("document.querySelector('form').requestSubmit()"); await espera(async () => (await e.texto('#recado')) === 'Voo salvo.', 'salvou'); await e.clicar('#abas a[href="/"]'); await espera(() => e.ve('#abas button[data-simular]'), 'de volta');

  // Gravações na mesma janela: um trabalho longo começa e será parado quando os motores ligarem.
  await e.clicar('#abas a[href="/gravacoes/"]'); await espera(async () => (await onde()) === '/gravacoes/' && await e.ve('[data-faz=preparar]') && await e.ve('#abas'), 'as Gravações tomaram o lugar'); assert.equal(await e.v("document.querySelector('#abas [aria-current]').textContent"), 'Gravações');
  await foto('janela-gravacoes');   await e.clicar('#abas a[href="/"]'); await espera(() => e.ve('#abas button[data-simular]'), 'de volta');

  // Drone simulado pelo botão. Os motores ligam aos 9 s: a janela sai do Diário sozinha e trava ali.
  await foto('janela-voar'); await e.clicar('[data-simular]'); await espera(async () => (await e.v("document.querySelector('[data-simular]').getAttribute('aria-pressed')")) === 'true' && await e.ve('.simulado'), 'drone simulado ligado');
  await e.clicar('#abas a[href="/diario/"]'); await espera(async () => (await onde()) === '/diario/?simulados=1', 'Diário dos simulados');
  // Já perto da decolagem (os motores ligam aos 9 s), pede a cópia leve de um vídeo de 8 minutos: com 2, às vezes dava tempo de terminar.
  const leve = path.join(dia, 'leve', sessao), arquivos = () => (fs.existsSync(leve) ? fs.readdirSync(leve) : []); await new Promise((r) => setTimeout(r, 3000)); await e.clicar('#abas a[href="/gravacoes/"]'); await espera(() => e.ve('[data-faz=preparar]'), 'Gravações de novo'); await e.clicar('[data-faz=preparar]'); await espera(() => arquivos().some((f) => f.includes('.parcial')), 'o trabalho começou');
  await espera(async () => (await onde()) === '/' && (await e.v("document.body.classList.contains('aberta')")) === false && await e.ve('.simulado'), 'os motores ligaram: vídeo inteiro', 14_000); assert.equal(await e.ve('#abas'), false);
  await espera(() => arquivos().length === 0, 'motores ligados: o trabalho parou e não deixou sobra', 2000);
  await e.tecla('d'); await e.v("location.href='/gravacoes/'"); await new Promise((r) => setTimeout(r, 400)); assert.equal(await onde(), '/'); await e.v("location.href='/diario/'"); await new Promise((r) => setTimeout(r, 600)); assert.equal(await onde(), '/', 'voando, não sai do vídeo'); await comVideo();
  await e.tecla('Tab'); await espera(async () => (await e.v("document.querySelector('#abas a[href=\"/diario/\"]')?.getAttribute('aria-disabled')")) === 'true', 'Diário apagado'); assert.equal(await e.v("document.querySelector('#abas a[href=\"/gravacoes/\"]').getAttribute('aria-disabled')"), 'true'); await foto('janela-voando-painel'); assert.deepEqual(e.erros, []);

  const outra = programa(voos); assert.equal(await outra.fim, 0); assert.match(outra.texto, /já estava aberto/); assert.equal(rx.exitCode, null);
  ff.kill(); await e.fechar(); const t0 = Date.now(); assert.equal(await rx.fim, 0, rx.texto.slice(-500)); const s = (Date.now() - t0) / 1000; assert.ok(s > 7 && s < 14, `fechou em ${s} s`);
  for (const [p, n] of [[6, 'o Diário'], [7, 'as Gravações']]) await assert.rejects(fetch(`http://127.0.0.1:${P + p}/ola`), n + ' fechou junto');
});

test('com a porta do vídeo ocupada, diz por quê e sai', { timeout: 15_000 }, async (t) => {
  const { createSocket } = await import('node:dgram'), s = createSocket('udp4'); await new Promise((r) => s.bind(P + 20, r)); t.after(() => s.close());
  const p = spawn(process.execPath, [RECEBER, '--janela', '--sem-video', '--porta', String(P + 20), '--voos', os.tmpdir()], { stdio: ['ignore', 'ignore', 'pipe'] }); let erro = ''; p.stderr.setEncoding('utf8').on('data', (d) => { erro += d; });
  assert.equal(await new Promise((r) => p.once('exit', r)), 3); assert.match(erro, /A porta 6900 já está em uso/);
});
