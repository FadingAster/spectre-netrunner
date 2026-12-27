// Rever o voo: o vídeo no instante certo do voo, e o que mostrar em cada instante.   node --test teste/rever.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { videosDoVoo } from '../lib/anexos.mjs';
import { linhaDoTempo } from '../lib/desenho.mjs';
import { instante, metros, videoEm } from '../lib/rever.mjs';
import { Diario, resumir } from '../lib/voos.mjs';
import { servir } from '../servidor.mjs';
import { gravar } from './voo-de-teste.mjs';

const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-rever-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 5 })); return p; };
const dois = (n) => String(n).padStart(2, '0'), sessao = (t) => { const d = new Date(t); return `wifi-${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}-${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}`; };
/** O que o app deixa e o pós-voo copia. zero: s no relógio da câmera, ou null; leve: conteúdo da cópia leve. */
function filmar(raiz, abriu, nome, { zero = null, seg = 20, leve = 'x' }) {
  const o = path.join(raiz, 'dia', 'original', sessao(abriu)), l = path.join(raiz, 'dia', 'leve', sessao(abriu)); fs.mkdirSync(o, { recursive: true }); fs.mkdirSync(l, { recursive: true });
  fs.writeFileSync(path.join(o, nome + '-hevc-p001.mp4'), 'x'); fs.writeFileSync(path.join(o, nome + '-pedacos.csv'), `arquivo,primeiro_us,ultimo_us,quadros\n${nome}-hevc-p001.mp4,5000000,${5e6 + seg * 1e6},10\n`);
  if (zero !== null) fs.writeFileSync(path.join(o, nome + '-quadros.csv'), 'quadro,inicio_ns\n' + Array.from({ length: seg * 30 + 1 }, (_, i) => `${i},${Math.round((zero + i / 30) * 1e9)}`).join('\n') + '\n');
  if (leve !== null) fs.writeFileSync(path.join(l, nome + '.mp4'), leve);
}
const T0 = Date.UTC(2026, 11, 26, 18, 0), CEL = 42_075_000; // o relógio da câmera marcava CEL quando o do PC marcava T0
const relogio = (ms) => CEL + ms;

test('a estação guarda o relógio da câmera durante o voo, sem virar instante do voo', (t) => {
  const pasta = nova(t), { ids: [id] } = gravar({ pasta, relogio: (ms) => (ms < 30_000 ? null : relogio(ms)) }), v = new Diario(pasta).voo(id);
  assert.equal(v.relogios[0].t, T0 + 30_000, 'assim que se sabe'); assert.ok(v.relogios.every((r) => r.cel - CEL === r.t - T0)); const d = v.relogios.slice(1).map((r, i) => r.t - v.relogios[i].t); assert.ok(d.length > 5 && d.every((x) => x === 10_000), 'de 10 em 10 s: ' + d);
  const { ids: [sem] } = gravar({ pasta: nova(t) }); assert.ok(sem); const p2 = nova(t), { ids: [b] } = gravar({ pasta: p2 }), w = new Diario(p2).voo(b); assert.deepEqual(w.relogios, []); assert.equal(v.pontos.length, w.pontos.length); assert.deepEqual(v.pontos.at(-1), w.pontos.at(-1));
});

test('voo guardado antes desta versão continua abrindo', () => {
  const v = resumir({ cabeca: { diario: 1, inicio: 1000 }, linhas: [{ t: 1000, e: 'armou' }, { t: 1500, alt: 3 }, { t: 9000, e: 'desarmou' }] }); assert.deepEqual(v.relogios, []); assert.equal(v.pontos.length, 1);
});

test('o vídeo entra no instante certo pelo relógio da câmera, mesmo com dois da mesma duração', (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, relogio, celular: (ms) => ({ gravando: ms > 31_000 && ms < 51_000 }) }), v = new Diario(pasta).voo(id), abriu = T0 - 600_000;
  filmar(raiz, abriu, 'voo-filmar-01', { zero: (CEL - 90_000) / 1000 }); filmar(raiz, abriu, 'voo-filmar-02', { zero: (CEL + 30_250) / 1000 }); filmar(raiz, abriu, 'voo-filmar-03', { zero: (CEL + 60_000) / 1000, seg: 5 });
  const [a, b, c] = videosDoVoo(raiz, v); assert.equal(a.comeco, null, 'filmado antes de decolar'); assert.equal(a.sugerido, false);
  assert.ok(Math.abs(b.comeco - (T0 + 30_250)) < 1, `${b.comeco - T0}`); assert.deepEqual([b.certo, b.sugerido, b.ms], [true, true, 20_000]); assert.ok(Math.abs(c.comeco - (T0 + 60_000)) < 1); assert.equal(c.sugerido, true, 'o relógio basta');
});

test('o celular reiniciou no meio do voo: vale o relógio anotado mais perto', (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, relogio: (ms) => (ms < 60_000 ? relogio(ms) : ms - 50_000) }), v = new Diario(pasta).voo(id);
  filmar(raiz, T0 + 55_000, 'voo-filmar-01', { zero: 40 }); const [a] = videosDoVoo(raiz, v); assert.ok(Math.abs(a.comeco - (T0 + 90_000)) < 1, `${a.comeco - T0}`);
});

test('o relógio prova que é de outra hora: a duração igual não vale', (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, relogio, celular: (ms) => ({ gravando: ms > 31_000 && ms < 51_000 }) }), v = new Diario(pasta).voo(id);
  filmar(raiz, T0 - 600_000, 'voo-filmar-01', { zero: (CEL - 90_000) / 1000 }); const [a] = videosDoVoo(raiz, v); assert.deepEqual([a.comeco, a.sugerido], [null, false]);
});

test('sem o relógio, encaixa pela filmagem que a estação viu, e diz que é aproximado; na dúvida, não encaixa', (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, celular: (ms) => ({ gravando: ms > 20_000 && ms < 90_000 }) }), v = new Diario(pasta).voo(id), abriu = T0 - 600_000;
  filmar(raiz, abriu, 'voo-filmar-01', { seg: 12, zero: 100 }); filmar(raiz, abriu, 'voo-filmar-02', { seg: 70 }); let l = videosDoVoo(raiz, v);
  assert.equal(l[0].comeco, null); assert.deepEqual([l[1].comeco, l[1].certo], [v.filmagens[0].de, false]);
  filmar(raiz, abriu, 'voo-filmar-03', { seg: 69 }); l = videosDoVoo(raiz, v); assert.ok(l.every((x) => x.comeco === null));
});

test('em cada instante: posição no meio do caminho, último valor recebido, e nada quando faltou sinal', () => {
  const casa = [-10, -20], voo = { casa, pontos: [{ t: 1000, p: [-10, -20], alt: 10, v: 25 }, { t: 1500, p: [-10.0001, -20], alt: 20, v: 24.5, lq: 90 }, { t: 9000, p: [-10.0009, -20], alt: 30 }] };
  const m = instante(voo, 1250); assert.ok(Math.abs(m.p[0] + 10.00005) < 1e-9); assert.equal(m.alt, 10, 'o número é o que chegou, não uma conta'); assert.equal(m.v, 25); assert.equal(m.lq, undefined);
  assert.ok(Math.abs(m.longe - metros(casa, m.p)) < 1e-9 && m.longe > 5);
  const f = instante(voo, 3000); assert.deepEqual(f.p, [-10.0001, -20], 'sem o ponto seguinte por perto, fica no último'); assert.equal(f.alt, 20);
  const s = instante(voo, 6000); assert.deepEqual([s.p, s.alt, s.v, s.longe], [undefined, undefined, undefined, undefined], 'mais de 3 s sem notícia'); assert.equal(instante(voo, 500).p, undefined); assert.equal(instante(voo, 9000).alt, 30);
  assert.equal(instante({ casa: null, pontos: voo.pontos }, 1250).longe, undefined);
});

test('que vídeo mostrar em cada instante', () => {
  const a = { comeco: 1000, ms: 500 }, b = { comeco: 3000, ms: 1000 }, c = { comeco: 3500, ms: 2000 }, l = [a, b, c, { comeco: null, ms: 99 }];
  assert.equal(videoEm(l, 999), null); assert.equal(videoEm(l, 1000), a); assert.equal(videoEm(l, 1500), null); assert.equal(videoEm(l, 3200), b); assert.equal(videoEm(l, 3600), c, 'dois ao mesmo tempo: o que começou depois'); assert.equal(videoEm([], 5), null);
});

test('linha do tempo: a altura, onde há vídeo e os momentos; sem altura, ainda dá para andar no voo', (t) => {
  const pasta = nova(t), { ids: [id] } = gravar({ pasta }), v = new Diario(pasta).voo(id); v.marcas = [v.inicio + 40_000]; const vid = [{ comeco: v.inicio - 5000, ms: 25_000, certo: true }, { comeco: v.fim - 5000, ms: 60_000, certo: false }];
  const l = linhaDoTempo(v, vid, { largura: 1000 }); assert.equal(l.svg.split('class="momento"').length - 1, 1); const faixas = [...l.svg.matchAll(/class="faixa-video[^"]*" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => [+m[1], +m[1] + +m[2]]);
  assert.equal(faixas.length, 2); assert.ok(Math.abs(faixas[0][0] - l.x(v.inicio)) < 0.2, 'o que veio antes da decolagem é cortado'); assert.ok(Math.abs(faixas[0][1] - l.x(v.inicio + 20_000)) < 0.2); assert.ok(Math.abs(faixas[1][1] - l.x(v.fim)) < 0.2);
  for (const s of [0, 33_000, 100_000]) assert.ok(Math.abs(l.t(l.x(v.inicio + s)) - (v.inicio + s)) < 1); assert.equal(l.t(-50), v.inicio); assert.equal(l.t(5000), v.fim); assert.match(l.svg, /class="linha"/);
  assert.match(l.svg, />Altura \(m\)</); const sem = linhaDoTempo({ ...v, pontos: v.pontos.map(({ alt, ...o }) => o) }, []); assert.ok(sem); assert.doesNotMatch(sem.svg, /class="linha"|NaN|undefined/); assert.match(sem.svg, />O drone não mandou a altura</);
});

test('o servidor entrega o vídeo aos pedaços, só o deste voo, e só para esta página', async (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, simulado: false, relogio }), conteudo = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));
  filmar(raiz, T0 - 600_000, 'voo-filmar-01', { zero: (CEL + 30_000) / 1000, leve: conteudo }); filmar(raiz, T0 - 600_000, 'voo-filmar-02', { zero: (CEL + 60_000) / 1000, leve: null });
  const s = servir({ porta: 6980, voos: pasta, videos: raiz, abrir() {} }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  const u = 'http://127.0.0.1:6980', l = await (await fetch(`${u}/videos?id=${id}`)).json(); assert.deepEqual(l.map((x) => [x.comeco - T0, x.toca]), [[30_000, true], [60_000, false]], 'sem a cópia leve, não toca na página'); assert.equal(JSON.stringify(l).includes('leve'), false, 'a página não recebe o caminho do arquivo');
  const pega = (video, h = {}) => fetch(`${u}/video?${new URLSearchParams({ id, video })}`, { headers: h }), corpo = async (r) => Buffer.from(await r.arrayBuffer());
  let r = await pega(l[0].id); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'video/mp4'); assert.equal(r.headers.get('accept-ranges'), 'bytes'); assert.deepEqual(await corpo(r), conteudo);
  r = await pega(l[0].id, { Range: 'bytes=100-199' }); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 100-199/5000'); assert.deepEqual(await corpo(r), conteudo.subarray(100, 200));
  r = await pega(l[0].id, { Range: 'bytes=4990-' }); assert.deepEqual(await corpo(r), conteudo.subarray(4990)); r = await pega(l[0].id, { Range: 'bytes=-7' }); assert.deepEqual(await corpo(r), conteudo.subarray(4993)); r = await pega(l[0].id, { Range: 'bytes=4000-99999' }); assert.equal(r.headers.get('content-range'), 'bytes 4000-4999/5000'); await corpo(r);
  r = await pega(l[0].id, { Range: 'bytes=5000-' }); assert.equal(r.status, 416); await corpo(r);
  for (const ruim of [l[1].id, '../../x', 'dia/nada', '']) { r = await pega(ruim); assert.equal(r.status, 404, ruim); await corpo(r); }
  assert.equal(await new Promise((ok) => http.get(`${u}/video?${new URLSearchParams({ id, video: l[0].id })}`, { headers: { 'Sec-Fetch-Site': 'cross-site' } }, (x) => { x.resume(); ok(x.statusCode); })), 403);
});
