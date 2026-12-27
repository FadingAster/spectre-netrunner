// Rever o voo num Edge de verdade: o quadro na tela, o mapa e a altura no mesmo instante.   node --test teste/rever-pagina.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { abrirEdge, EDGE } from '../../spectre-camera-teste/teste/edge.mjs';
import { Marcas } from '../lib/marcas.mjs';
import { Diario } from '../lib/voos.mjs';
import { servir } from '../servidor.mjs';
import { filmar, FFMPEG, FPS, quadroNaTela } from './video-de-teste.mjs';
import { gravar } from './voo-de-teste.mjs';

const pular = !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg', T0 = Date.UTC(2026, 11, 26, 18, 0), CEL = 42_075_000;
const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-rever-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })); return p; };
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 30)); } };
const ns = (ms) => BigInt(Math.round((CEL + ms) * 1e6));
async function abrir(t, porta, voos, videos) {
  const s = servir({ porta, voos, videos, abrir() {} }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  const e = await abrirEdge(`http://127.0.0.1:${porta}/`, porta + 10); t.after(() => e.fechar()); await espera(() => e.v(`!!document.querySelector('[data-faz=rever]')`), 'o botão Rever o voo');
  e.agora = () => e.v('window.revisao.agora'); e.parado = () => espera(async () => (await e.agora()).pronto, 'o vídeo chegou no instante'); return e;
}
const foto = async (e, nome) => { if (process.env.SPECTRE_FOTOS) await e.foto(path.join(process.env.SPECTRE_FOTOS, nome)); };

test('com vídeo: cada jeito de escolher o instante mostra o quadro daquele instante', { skip: pular, timeout: 60_000 }, async (t) => {
  const voos = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta: voos, simulado: false, relogio: (ms) => CEL + ms }), { inicio, fim } = new Diario(voos).voo(id); await new Marcas(voos).marcar({ t: T0 + 45_000, cel: null, filmando: true });
  filmar(raiz, T0 - 600_000, 'voo-filmar-01', { zeroNs: ns(30_000), seg: 20 }); filmar(raiz, T0 - 600_000, 'voo-filmar-02', { zeroNs: ns(60_000), seg: 4 });
  const e = await abrir(t, 6981, voos, raiz); await e.v(`(()=>{const c=document.querySelector('[name=observador]');c.value='Bia';c.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await e.clicar('[data-faz=rever]'); await espera(() => e.ve('#rever .filme'), 'a tela abriu'); assert.equal(await e.ve('#voo'), false); assert.equal(await e.texto('.filme p'), 'Sem vídeo neste momento'); assert.equal(await e.ve('.filme p'), true); await foto(e, 'rever-inicio.png');
  const caixas = await e.v(`(()=>{const r=(s)=>document.querySelector(s).getBoundingClientRect(),a=r('#rever .filme'),b=r('#rever .trajeto'),m=r('#rever .mapa'),k=document.querySelector('#rever .mapa').viewBox.baseVal;return[a.top-b.top,a.bottom-b.bottom,m.width-k.width,m.height-k.height,innerHeight-r('.comandos').bottom]})()`); assert.ok(caixas.slice(0, 4).every((x) => Math.abs(x) <= 2) && caixas[4] >= 0, 'vídeo e mapa lado a lado, sem encolher o desenho: ' + caixas);
  const confere = async (oque, esperado) => { await e.parado(); const a = await e.agora(), q = await quadroNaTela(e), certo = Math.floor(((a.t - (T0 + 30_000)) / 1000) * FPS + 1e-6); assert.ok(Math.abs(q - certo) <= 1, `${oque}: quadro ${q}, devia ser ${certo}`); if (esperado !== undefined) assert.ok(Math.abs(a.t - esperado) < 1, `${oque}: ${a.t - T0}`); return q; };
  await e.clicar('#rever [data-momento]'); await confere('o momento marcado, 8 s antes', T0 + 37_000); await foto(e, 'rever-video.png');
  assert.equal(await e.texto('#rever .numeros dd'), '25 m'); assert.equal(await e.v(`document.querySelectorAll('#rever .cursor:not([hidden])').length`), 2, 'no mapa e na altura');
  await e.tecla('ArrowRight'); await e.tecla('ArrowRight'); await confere('duas vezes para a frente', T0 + 47_000); await e.tecla('ArrowLeft'); await confere('uma para trás', T0 + 42_000);
  // Arrastando na linha do tempo, o último ponto vale.
  const r = JSON.parse(await e.v(`JSON.stringify((({x,y,width,height})=>({x,y,width,height}))(document.querySelector('[data-tempo] svg').getBoundingClientRect()))`)), rato = (type, x) => e.comando('Input.dispatchMouseEvent', { type, x, y: r.y + 40, button: 'left', buttons: 1, clickCount: 1 });
  await rato('mousePressed', r.x + 200); for (let x = 200; x <= 361; x += 7) await rato('mouseMoved', r.x + x); await rato('mouseReleased', r.x + 361); const solto = await e.agora(); assert.ok(solto.t > T0 + 40_000 && solto.t < T0 + 55_000, String(solto.t - T0)); await confere('arrastando');
  // Tocando: o quadro acompanha o tempo do voo, e o vídeo que acaba não trava o resto.
  await e.v(`window.revisao.ir(${T0 + 28_500})`); assert.equal((await e.agora()).video, null); await e.tecla(' '); await espera(async () => (await e.agora()).segundo > 1, 'entrou no vídeo sozinho'); const a = await e.agora(); assert.ok(Math.abs(a.t - (T0 + 30_000 + a.segundo * 1000)) < 60);
  await e.clicar('[data-rapidez="4"]'); await espera(async () => { const x = await e.agora(); return !x.video && x.t > T0 + 51_000; }, 'o primeiro vídeo acabou e o tempo seguiu'); await espera(async () => /filmar-02$/.test((await e.agora()).video), 'entrou no segundo'); await e.tecla(' '); await e.parado(); assert.equal((await e.agora()).tocando, false);
  await e.v(`window.revisao.ir(${fim - 1500})`); await e.tecla(' '); await espera(async () => { const x = await e.agora(); return !x.tocando && x.t === fim; }, 'para no fim do voo'); await e.tecla(' '); await espera(async () => { const x = await e.agora(); return x.tocando && x.t < inicio + 5000; }, 'tocar no fim recomeça');
  await e.tecla('Escape'); assert.equal(await e.ve('#rever'), false); assert.equal(await e.v(`document.querySelector('[name=observador]').value`), 'Bia', 'a ficha não perde o que foi escrito'); assert.equal(await e.v(`document.activeElement.dataset.faz`), 'rever');
  assert.match(await e.texto('[data-videos]'), /gravado durante este voo/); assert.deepEqual(e.erros, []);
});

test('sem vídeo, sem posição ou com vídeo estragado, o resto continua', { skip: pular, timeout: 60_000 }, async (t) => {
  const voos = nova(t), raiz = nova(t); gravar({ pasta: voos, simulado: false, relogio: (ms) => CEL + ms }); const e = await abrir(t, 6982, voos, raiz);
  await e.clicar('[data-faz=rever]'); await espera(() => e.ve('#rever .trajeto svg'), 'o mapa'); assert.equal(await e.ve('.filme'), false); assert.ok(await e.v(`document.querySelector('.trajeto').getBoundingClientRect().width > 1200`)); assert.ok(await e.v(`document.documentElement.scrollHeight <= innerHeight`), 'cabe sem rolar'); await foto(e, 'rever-sem-video.png');
  // Clicar no caminho leva ao instante em que o drone passou ali.
  const [x, y] = await e.v(`(()=>{const c=document.querySelector('.trajeto .mapa'),r=c.getBoundingClientRect(),p=c.querySelector('.caminho').getPointAtLength(c.querySelector('.caminho').getTotalLength()/2),k=c.viewBox.baseVal;return[r.x+p.x/k.width*r.width,r.y+p.y/k.height*r.height]})()`);
  for (const type of ['mousePressed', 'mouseReleased']) await e.comando('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await espera(async () => { const m = await e.v(`(()=>{const [,a,b]=/translate\\(([\\d.]+) ([\\d.]+)/.exec(document.querySelector('.trajeto .cursor').getAttribute('transform'));const c=document.querySelector('.trajeto .mapa'),r=c.getBoundingClientRect(),k=c.viewBox.baseVal;return[r.x+a/k.width*r.width,r.y+b/k.height*r.height]})()`); return Math.hypot(m[0] - x, m[1] - y) < 15; }, 'o drone foi para o ponto clicado', 1000);
  await e.tecla('Escape'); assert.deepEqual(e.erros, []);
  // O mesmo voo, agora com um vídeo que não abre.
  filmar(raiz, T0 - 600_000, 'voo-filmar-01', { zeroNs: ns(30_000), seg: 20, estraga: true }); await e.v(`location.reload()`); await espera(() => e.v(`!!document.querySelector('[data-faz=rever]') && !window.revisao.aberto`), 'recarregou'); await e.clicar('[data-faz=rever]'); await espera(() => e.v('window.revisao.aberto'), 'abriu');
  await e.v(`window.revisao.ir(${T0 + 35_000})`); await espera(async () => (await e.texto('.filme p')) === 'Este vídeo não abriu', 'avisa'); await e.tecla(' '); const a = await e.agora(); await espera(async () => (await e.agora()).t > a.t + 300, 'o tempo segue'); assert.deepEqual(e.erros, []);
});

test('voo sem posição nem altura: ainda dá para ver o vídeo', { skip: pular, timeout: 60_000 }, async (t) => {
  const voos = nova(t), raiz = nova(t); gravar({ pasta: voos, simulado: false, relogio: (ms) => CEL + ms, mudar: (p) => ({ ...p, lat: null, lon: null, altura: null }) });
  filmar(raiz, T0 - 600_000, 'voo-filmar-01', { zeroNs: ns(30_000), seg: 6 }); const e = await abrir(t, 6983, voos, raiz);
  await e.clicar('[data-faz=rever]'); await espera(() => e.ve('#rever .filme'), 'abriu'); await e.v(`window.revisao.ir(${T0 + 33_000})`); await e.parado(); assert.equal(await quadroNaTela(e), 90); assert.deepEqual(e.erros, []); await foto(e, 'rever-sem-posicao.png');
});
