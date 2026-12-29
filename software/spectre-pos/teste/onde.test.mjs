// "Onde aparece" na página das Gravações, num Edge escondido e com um reconhecedor falso.   node --test teste/onde.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirEdge, EDGE } from '../../spectre-camera-teste/teste/edge.mjs';
import { achar, preparar } from '../lib/processo.mjs';
import { servir } from '../servidor.mjs';
import { A, L, QUEM, videoDeAchar } from './video-de-achar.mjs';

const pular = !fs.existsSync(EDGE) && 'sem o Edge', FOTOS = process.env.SPECTRE_FOTOS;
const espera = async (f, oque, ms = 10_000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 40)); } };

test('procura, mostra os recortes e pula para onde a pessoa está, com a moldura em volta', { skip: pular, timeout: 80_000 }, async (t) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-onde-')); t.after(() => fs.rmSync(raiz, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  Object.assign(process.env, { SPECTRE_ACHADOR: fileURLToPath(new URL('./achador-falso.mjs', import.meta.url)), SPECTRE_ACHADOR_MS: '120' }); const pasta = path.join(raiz, 'pos', 'dia'); videoDeAchar(path.join(pasta, 'original'), 'wifi-20261226-150000', 'voo'); await preparar(achar(pasta)[0], pasta);
  const s = servir({ porta: 6939, videos: path.join(raiz, 'pos'), voos: path.join(raiz, 'voos') }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  const e = await abrirEdge('http://127.0.0.1:6939/', 6949); t.after(() => e.fechar()); const foto = async (n) => { if (FOTOS) await e.foto(path.join(FOTOS, n + '.png')); }, onde = () => e.texto('.onde');
  await espera(async () => /Leva uns \d+ min/.test(await onde().catch(() => '')), 'botão de procurar'); await foto('onde-antes');

  await e.clicar('[data-faz=procurar]'); await espera(() => e.v(`document.querySelector('[data-faz=procurar]')?.disabled`), 'procurando'); await espera(async () => /Olhando 0:\d\d de 0:14/.test(await e.texto('#fila')), 'andamento');
  await espera(async () => (await e.v(`document.querySelectorAll('[data-tipo]').length`)) === 2, 'achou', 40_000); assert.match(await e.texto('#fila'), /Pessoa em 2 momentos, bicho em 1 momento\./); assert.equal(await e.v(`[...document.querySelectorAll('[data-tipo]')].map((b) => b.textContent).join()`), 'Pessoas (2),Bichos (1)'); assert.equal(await e.v(`document.querySelectorAll('[data-achado]').length`), 0);

  // Pessoas: dois recortes e duas faixas na régua, no lugar certo.
  await e.clicar('[data-tipo=pessoa]'); await espera(() => e.v(`(()=>{const l=[...document.querySelectorAll('.recortes img')];return l.length===2&&l.every((i)=>i.naturalWidth===240)})()`), 'recortes'); assert.equal(await e.v(`[...document.querySelectorAll('[data-achado]')].map((b) => b.innerText.replace(/\\s+/g, ' ').trim()).join('|')`), '0:02 a 0:04 pessoa, até 2 de uma vez|0:10 a 0:13 pessoa');
  const f = await e.v(`(()=>{const r=document.querySelector('.regua').getBoundingClientRect();return [...document.querySelectorAll('.achado')].map((i)=>{const b=i.getBoundingClientRect();return [(b.left-r.left)/r.width*14,(b.right-r.left)/r.width*14]})})()`); assert.ok([[2, 5], [10, 14]].every(([a, b], i) => Math.abs(f[i][0] - a) < 0.1 && Math.abs(f[i][1] - b) < 0.1), JSON.stringify(f));

  // Clicar: o vídeo vai para lá, a moldura cerca o quadrado e o trecho é escolhido.
  await e.clicar('[data-achado="1"]'); await espera(async () => (await e.v(`!document.querySelector('.tela video').seeking && document.querySelector('.tela video').currentTime`)) >= 10, 'pulou'); assert.equal(await e.texto('.trecho'), '0:09,0 a 0:14,0'); await foto('onde-pessoa');
  const [m] = await e.v(`(()=>{const t=document.querySelector('.tela').getBoundingClientRect();return [...document.querySelectorAll('.molduras i')].map((i)=>{const b=i.getBoundingClientRect();return [(b.left-t.left)/t.width,(b.top-t.top)/t.height,b.width/t.width,b.height/t.height]})})()`), [, x, y, w, h] = QUEM[2]; assert.ok(Math.abs(m[0] * L - x) < 9 && Math.abs(m[1] * A - y) < 9 && Math.abs(m[2] * L - w) < 14 && Math.abs(m[3] * A - h) < 14, JSON.stringify(m));
  const cor = await e.v(`(()=>{const v=document.querySelector('.tela video'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const k=c.getContext('2d');k.drawImage(v,0,0);return [...k.getImageData(${(x + w / 2) / L}*c.width,${(y + h / 2) / A}*c.height,1,1).data]})()`); assert.ok(cor[0] > 200 && cor[1] > 200 && cor[2] < 80, 'é ele dentro da moldura: ' + cor);
  await e.v(`document.activeElement.blur()`); await e.tecla('.'); await espera(async () => (await e.v(`document.querySelectorAll('.molduras i').length`)) === 0, 'a moldura sai quando a imagem muda');

  // O outro tipo, fechar, e voltar à página com a escolha guardada.
  await e.clicar('[data-tipo=bicho]'); await espera(async () => /cachorro/.test(await onde()), 'cachorro'); await e.v('location.reload()'); await espera(async () => /cachorro/.test(await onde().catch(() => '')), 'a escolha continuou'); await e.clicar('[data-tipo=bicho]'); await espera(async () => (await e.v(`document.querySelectorAll('[data-achado], .achado').length`)) === 0, 'fechou');
  assert.equal(await e.v(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.botao')].every((b) => b.scrollWidth <= b.clientWidth + 1)`), true, 'nada cortado'); assert.deepEqual(e.erros, []);
});
