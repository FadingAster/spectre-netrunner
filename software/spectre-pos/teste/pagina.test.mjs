// A página das Gravações num Edge escondido.   node --test teste/pagina.test.mjs   (Windows)   SPECTRE_FOTOS=<pasta> guarda imagens
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { abrirEdge, EDGE } from '../../spectre-camera-teste/teste/edge.mjs';
import { dadosDoVideo, ffmpeg, rodar } from '../lib/video.mjs';
import { servir } from '../servidor.mjs';
import { BITS, FPS, gravacao, numero } from './evento-de-teste.mjs';

const pular = !fs.existsSync(EDGE) && 'sem o Edge', FOTOS = process.env.SPECTRE_FOTOS, SESSAO = 'wifi-20261226-150000';
const espera = async (f, oque, ms = 10_000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 40)); } };
const naTela = (e) => e.v(`(()=>{const v=document.querySelector('.tela video'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext('2d');x.drawImage(v,0,0);let n=0;for(let b=0;b<${BITS};b++)if(x.getImageData((b+.5)/${BITS}*c.width,c.height*.75,1,1).data[0]>127)n+=2**b;return n})()`);
/** O número escrito no primeiro quadro de um arquivo. */
const primeiro = async (f) => { const { largura: L, altura: A } = await dadosDoVideo(f), b = await rodar(ffmpeg, ['-v', 'error', '-i', f, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']); return numero((x) => b[Math.floor(A * 0.75) * L + Math.floor(x * L)]); };

test('copia do celular, assiste, escolhe o trecho pelo teclado e gera', { skip: pular, timeout: 100_000 }, async (t) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-gravacoes-')); t.after(() => fs.rmSync(raiz, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  const celular = path.join(raiz, 'celular'), voos = path.join(raiz, 'voos'), abertos = []; gravacao(celular, SESSAO, 'voo-filmar-01', { seg: 14 }); fs.mkdirSync(voos);
  fs.writeFileSync(path.join(voos, 'marcas.jsonl'), [1009, 1010.5].map((s, i) => JSON.stringify({ t: new Date(2026, 11, 26, 15, 1, i).getTime(), cel: s * 1000, filmando: true })).join('\n') + '\n');
  const s = servir({ porta: 6934, videos: path.join(raiz, 'pos'), voos, celular, abrir: (f) => abertos.push(f) }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  const e = await abrirEdge('http://127.0.0.1:6934/', 6944); t.after(() => e.fechar()); const foto = async (n) => { if (FOTOS) await e.foto(path.join(FOTOS, n + '.png')); };
  await espera(async () => /Nenhuma gravação/.test(await e.texto('#gravacao')), 'vazio'); await foto('gravacoes-vazio');

  // Copiar: um nome ruim é recusado na hora; o que chega abre sozinho.
  await e.v(`document.querySelector('[name=evento]').value = '../x'`); await e.clicar('#copiar .botao'); await espera(async () => /só pode ter letras/.test(await e.texto('#recado')), 'nome recusado');
  await e.v(`document.querySelector('[name=evento]').value = 'Praia <b>'`); await e.clicar('#copiar .botao'); await new Promise((r) => setTimeout(r, 200)); assert.equal(s.fila.lista().length, 0);
  await e.v(`document.querySelector('[name=evento]').value = 'Praia'`); await e.clicar('#copiar .botao'); await espera(() => e.v(`document.querySelector('.tela video')?.readyState >= 2`), 'abriu sozinha', 30_000); assert.match(await e.texto('#fila'), /2 arquivos copiados e conferidos/);
  const agora = async (n, oque) => { await espera(async () => (await e.v(`!document.querySelector('.tela video').seeking`)) && Math.abs(await naTela(e) - n) <= 1, `${oque}: queria ${n}, está em ${await naTela(e)}`).catch(async (x) => { throw new Error(x.message + ', ficou em ' + await naTela(e)); }); };

  // O teclado: 5 s, um quadro, começo e fim.
  await agora(0, 'começo'); await e.tecla('ArrowRight'); await agora(150, 'seta: 5 s'); const antes = await naTela(e); await e.tecla('.'); await espera(async () => (await naTela(e)) === antes + 1, 'um quadro à frente'); await e.tecla(','); await espera(async () => (await naTela(e)) === antes, 'um quadro atrás');
  await e.tecla('i'); await e.tecla('ArrowRight'); await agora(300, '10 s'); await e.tecla('o'); assert.match(await e.texto('.trecho'), /^0:05,0 a 0:10,0$/); await foto('gravacoes-trecho');
  // Ver o trecho para no fim dele.
  await e.v(`document.querySelector('.tela video').playbackRate = 4`); await e.clicar('[data-faz=ver]'); await espera(() => e.v(`!document.querySelector('.tela video').paused`), 'tocando'); await espera(() => e.v(`document.querySelector('.tela video').paused`), 'parou no fim'); const parou = await e.v(`document.querySelector('.tela video').currentTime`); assert.ok(parou >= 9.95 && parou < 10.6, `parou em ${parou}`);
  // Clicar na régua pula para lá.
  const r = JSON.parse(await e.v(`JSON.stringify(document.querySelector('.regua').getBoundingClientRect())`)); for (const type of ['mousePressed', 'mouseReleased']) await e.comando('Input.dispatchMouseEvent', { type, x: r.x + r.width / 2, y: r.y + r.height / 2, button: 'left', clickCount: 1 }); await agora(210, 'meio da régua');

  // Gerar, com o corte em pé todo à direita: a moldura na tela é o que sai no arquivo.
  await e.v(`(()=>{const c=document.querySelector('[name=centro]');c.value=1;c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  const m = await e.v(`(()=>{const a=document.querySelector('.tela').getBoundingClientRect(),b=document.querySelector('.corte').getBoundingClientRect();return[(b.right-a.right),b.width/a.width]})()`); assert.ok(Math.abs(m[0]) < 1.5 && Math.abs(m[1] - 202 / 640) < 0.005, JSON.stringify(m));
  await e.clicar('.gerar .cheio'); await espera(async () => (await e.v(`document.querySelectorAll('[data-pronto]').length`)) === 1, 'vídeo pronto na lista', 40_000); assert.match(await e.texto('[data-pronto]'), /^0:05,0 a 0:10,0Deitado/); assert.match(await e.texto('[data-ja]'), /já tem vídeo pronto/); assert.match(await e.texto('.item small'), /2 marcas, 1 pronto/); await foto('gravacoes-pronto');
  await e.v(`document.querySelector('[data-pronto]').scrollIntoView()`); await e.clicar('[data-qual=deitado]'); await espera(() => abertos.length === 1, 'abriu o arquivo'); const n = await primeiro(abertos[0]); assert.ok(Math.abs(n - 150) <= 1, `o vídeo pronto começa no quadro ${n}`); assert.ok(Math.abs((await dadosDoVideo(abertos[0])).t.length - 5 * FPS) <= 1);

  // Um momento marcado: 8 s antes até 4 s depois. Sair e voltar mantém a escolha.
  await e.v(`document.querySelector('#gravacao').scrollTop = 0`); assert.equal(await e.v(`[...document.querySelectorAll('[data-momento]')].map((b) => b.textContent).join()`), '0:09,0,0:10,5'); await e.clicar('[data-momento]'); assert.equal(await e.texto('.trecho'), '0:01,0 a 0:13,0'); await agora(30, 'começo do momento');
  await e.v('location.reload()'); await espera(async () => (await e.texto('.trecho').catch(() => null)) === '0:01,0 a 0:13,0', 'a escolha continuou'); assert.equal(await e.v(`document.querySelector('[name=centro]').value`), '1'); await e.clicar('[data-faz=tudo]'); assert.equal(await e.texto('.trecho'), 'O vídeo todo');
  assert.equal(await e.v(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.botao')].every((b) => b.scrollWidth <= b.clientWidth + 1)`), true, 'nada cortado'); assert.deepEqual(e.erros, []);
});
