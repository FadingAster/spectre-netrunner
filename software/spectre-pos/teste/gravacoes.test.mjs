// A tela das Gravações: o que ela lê, a fila de trabalhos e o servidor. A página fica em pagina.test.mjs.   node --test teste/gravacoes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Fila } from '../lib/fila.mjs';
import { Acervo, nomeServe, prontos } from '../lib/gravacoes.mjs';
import { dadosDoVideo } from '../lib/video.mjs';
import { servir } from '../servidor.mjs';
import { gravacao } from './evento-de-teste.mjs';

const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-gravacoes-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })); return p; };
const espera = async (f, oque, ms = 20_000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 30)); } };
const J = { 'Content-Type': 'application/json' }, SESSAO = 'wifi-20261226-150000';
async function abrir(t, porta, raiz, mais = {}) { const abertos = [], s = servir({ porta, videos: path.join(raiz, 'pos'), voos: path.join(raiz, 'voos'), abrir: (f) => abertos.push(f), mostrar: (f) => abertos.push('pasta ' + f), ...mais }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); }); const url = `http://127.0.0.1:${porta}`; return { s, url, abertos, manda: async (rota, o) => { const r = await fetch(url + rota, { method: 'POST', headers: J, body: JSON.stringify(o) }); return { status: r.status, ...(await r.json()) }; }, fila: async () => (await fetch(url + '/fila')).json() }; }
const sobras = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).filter((f) => /parcial|copiando|corte|estavel/.test(f)) : []);

/** Um trabalho de mentira: termina quando o teste manda. */
class Falso extends EventEmitter { connected = true; recebeu = []; send(m) { this.recebeu.push(m); if (m === 'parar') this.acaba({ parado: true }); } acaba(m) { if (m) this.emit('message', m); this.connected = false; this.emit('exit', 0); } }

test('a fila faz um por vez, na ordem, e o clique duplo não repete', () => {
  const l = [], f = new Fila(() => { const p = new Falso(); l.push(p); return p; }), estados = () => f.lista().map((x) => x.estado).join();
  const a = f.por('A', { tipo: 'gerar', id: 'a' }), b = f.por('B', { tipo: 'gerar', id: 'b' }); assert.equal(f.por('A', { tipo: 'gerar', id: 'a' }), a); assert.equal(estados(), 'fazendo,espera'); assert.equal(l.length, 1);
  l[0].emit('message', { fazendo: 'Medindo' }); assert.equal(f.lista()[0].texto, 'Medindo'); l[0].acaba({ pronto: 'Feito.' }); assert.equal(estados(), 'pronto,fazendo'); assert.equal(f.lista()[0].texto, 'Feito.');
  l[1].acaba(); assert.equal(estados(), 'pronto,erro'); assert.match(f.lista()[1].texto, /parou de repente/); assert.notEqual(f.por('A', { tipo: 'gerar', id: 'a' }), a, 'terminado, pode pedir de novo');
  assert.equal(f.tirar(b), true); assert.equal(f.tirar(b), false); assert.equal(estados(), 'pronto,fazendo');
});

test('motores ligados: para no meio, nada mais começa, e depois do pouso recomeça; cancelar não recomeça', () => {
  const l = [], f = new Fila(() => { const p = new Falso(); l.push(p); return p; }), estados = () => f.lista().map((x) => x.estado).join();
  const a = f.por('A', { id: 'a' }), b = f.por('B', { id: 'b' }); f.parar(true); assert.equal(l[0].recebeu.at(-1), 'parar'); assert.equal(estados(), 'espera,espera'); f.por('C', { id: 'c' }); assert.equal(l.length, 1);
  f.parar(false); assert.equal(l.length, 2); assert.equal(l[1].recebeu[0].id, 'a', 'o mesmo, desde o começo'); f.tirar(a); assert.equal(estados(), 'fazendo,espera'); assert.equal(f.lista()[0].id, b); f.fechar(); assert.equal(l.length, 3, 'fechada: não começa outro');
});

test('nome de evento que viraria outra pasta é recusado', () => {
  for (const n of ['2026-12-29', 'Praia do Zé', 'a.b']) assert.equal(nomeServe(n), true, n); for (const n of ['', '..', '../x', 'a/b', 'a\\b', 'C:x', '.x', 'a.', 'a ', 'x'.repeat(61), null, 3]) assert.equal(nomeServe(n), false, String(n));
});

test('lê duração, faltas, marcas e vídeos prontos; arquivo de 0 byte não aparece', async (t) => {
  const raiz = nova(t), pasta = path.join(raiz, 'pos', 'dia'), o = path.join(pasta, 'original'); gravacao(o, SESSAO, 'voo', { seg: 4, zero: 500 }); fs.writeFileSync(path.join(o, SESSAO, 'vazio-hevc.mp4'), '');
  fs.mkdirSync(path.join(raiz, 'pos', 'sem-original')); fs.mkdirSync(path.join(raiz, 'voos')); fs.writeFileSync(path.join(raiz, 'voos', 'marcas.jsonl'), JSON.stringify({ t: new Date(2026, 11, 26, 15, 1).getTime(), cel: 502_500, filmando: true }) + '\n');
  const a = new Acervo(path.join(raiz, 'pos'), path.join(raiz, 'voos')); assert.deepEqual(a.eventos().map((x) => [x.nome, x.gravacoes]), [['dia', 1]]); assert.equal(await a.gravacoes('../dia'), null);
  let [g] = await a.gravacoes('dia'); assert.equal(g.preparada, false); assert.equal(g.id, SESSAO + '/voo'); assert.equal(g.abriu, new Date(2026, 11, 26, 15).getTime());
  const l = path.join(pasta, 'leve', SESSAO), p = path.join(pasta, 'pronto', SESSAO); fs.mkdirSync(l, { recursive: true }); fs.copyFileSync(path.join(o, SESSAO, 'voo-h264.mp4'), path.join(l, 'voo.mp4')); fs.mkdirSync(p, { recursive: true });
  for (const f of ['voo-deitado.mp4', 'voo-em-pe.mp4', 'voo-0,5s-2,25s-deitado.mp4', 'voo-0,5s-2,25s-em-pe.parcial.mp4', 'voo-2-deitado.mp4', 'voo-baixo-1s-2s-deitado.mp4']) fs.writeFileSync(path.join(p, f), 'x');
  [g] = await a.gravacoes('dia'); assert.equal(g.preparada, true); assert.ok(Math.abs(g.segundos - 4) < 0.05); assert.deepEqual([g.largura, g.altura, Math.round(g.fps)], [640, 360, 30]); assert.deepEqual(g.marcas, [2.5]); assert.deepEqual(g.faltas, []);
  assert.deepEqual(g.prontos, [{ de: null, ate: null, deitado: true, emPe: true }, { de: 0.5, ate: 2.25, deitado: true, emPe: false }]); assert.equal(prontos({ id: SESSAO + '/voo-2' }, pasta).length, 1);
  fs.writeFileSync(path.join(l, 'voo.mp4'), 'isto não é um vídeo'); [g] = await a.gravacoes('dia'); assert.ok(g.erro, 'estragada não derruba a lista');
});

test('o servidor recusa outro site, outro nome de computador e pedido estranho', async (t) => {
  const raiz = nova(t); gravacao(path.join(raiz, 'pos', 'dia', 'original'), SESSAO, 'voo', { seg: 1 }); const { url, manda, fila } = await abrir(t, 6931, raiz), id = SESSAO + '/voo', cod = async (rota, o) => (await fetch(url + rota, o)).status;
  for (const s of ['cross-site', 'same-site']) assert.equal(await cod('/eventos', { headers: { 'Sec-Fetch-Site': s } }), 403); assert.equal(await cod('/trabalho', { method: 'POST', headers: { ...J, 'Sec-Fetch-Site': 'cross-site' }, body: '{}' }), 403);
  assert.equal(await new Promise((r) => http.get({ host: '127.0.0.1', port: 6931, path: '/eventos', headers: { Host: 'mau.exemplo:6931' } }, (x) => { x.resume(); r(x.statusCode); })), 403, 'nome trocado por DNS');
  assert.equal(await cod('/gravacoes?evento=..'), 404); assert.equal(await cod('/gravacoes'), 404); assert.equal(await cod('/video?evento=dia&id=../../x'), 404); assert.equal(await cod('/../servidor.mjs'), 404); assert.equal(await cod(`/video?evento=dia&id=${id}`), 404, 'sem cópia leve');
  assert.equal(await cod('/trabalho', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"tipo":"copiar","evento":"x"}' }), 400);
  const g = { tipo: 'gerar', evento: 'dia', id, centro: 0.5, suave: 0.5 }; for (const x of [{ ...g, id: 'nao' }, { ...g, evento: '../x' }, { ...g, trecho: { de: 1, ate: 1.2 } }, { ...g, trecho: { de: '0', ate: 5 } }, { ...g, centro: 2 }, { ...g, suave: null }, { ...g, tipo: 'apagar' }, { tipo: 'copiar', evento: '../../x' }]) assert.equal((await manda('/trabalho', x)).status, 400, JSON.stringify(x));
  assert.deepEqual(await fila(), []); assert.equal((await manda('/abrir', { evento: 'dia', id, de: null, ate: null, qual: 'deitado' })).status, 404);
});

test('copia, prepara e gera de verdade; o que já foi para outro evento não vem de novo', { timeout: 60_000 }, async (t) => {
  const raiz = nova(t), celular = path.join(raiz, 'celular'); gravacao(celular, SESSAO, 'voo', { seg: 4 }); fs.writeFileSync(path.join(celular, 'radio.key'), 'segredo'); const antes = fs.readdirSync(celular, { recursive: true }).sort();
  const { url, manda, fila, abertos } = await abrir(t, 6932, raiz, { celular }), termina = async (n) => { await espera(async () => (await fila()).filter((x) => ['pronto', 'erro'].includes(x.estado)).length === n, 'terminou ' + n); return (await fila()).at(-1); };
  await manda('/trabalho', { tipo: 'copiar', evento: 'Praia' }); let x = await termina(1); assert.match(x.texto, /^2 arquivos copiados e conferidos, 1 MB\.$/); assert.equal(fs.existsSync(path.join(raiz, 'pos', 'Praia', 'original', 'radio.key')), false);
  const [g] = await (await fetch(url + '/gravacoes?evento=Praia')).json(); assert.equal(g.preparada, true, 'já dá para assistir');
  const r = await fetch(`${url}/video?${new URLSearchParams({ evento: 'Praia', id: g.id })}`, { headers: { Range: 'bytes=0-99' } }); assert.equal(r.status, 206); assert.equal((await r.arrayBuffer()).byteLength, 100);
  await manda('/trabalho', { tipo: 'gerar', evento: 'Praia', id: g.id, trecho: { de: 1, ate: 3 }, centro: 1, suave: 0.5, som: false }); x = await termina(2); assert.match(x.texto, /NÃO tirei o tremor: nenhum giroscópio/); assert.equal(x.estado, 'pronto');
  assert.equal((await manda('/abrir', { evento: 'Praia', id: g.id, de: 1, ate: 3, qual: 'emPe' })).status, 200); const d = await dadosDoVideo(abertos[0]); assert.equal(d.t.length, 60); assert.deepEqual([d.largura, d.altura], [202, 360]); await manda('/abrir', { evento: 'Praia', id: g.id, de: 1, ate: 3, qual: 'pasta' }); assert.match(abertos[1], /^pasta .*voo-1s-3s-deitado\.mp4$/);
  gravacao(celular, 'wifi-20261227-090000', 'voo', { seg: 1 }); await manda('/trabalho', { tipo: 'copiar', evento: 'Serra' }); x = await termina(3); assert.match(x.texto, /^2 arquivos copiados.* 2 já estavam em outro evento\.$/); assert.deepEqual(fs.readdirSync(path.join(raiz, 'pos', 'Serra', 'original')), ['wifi-20261227-090000']);
  assert.ok(antes.every((f) => fs.existsSync(path.join(celular, f))), 'nada saiu do celular'); assert.deepEqual(sobras(path.join(raiz, 'pos')), []);
});

test('os motores ligam no meio: o programa pesado para logo, não deixa sobra e recomeça depois', { timeout: 90_000 }, async (t) => {
  const raiz = nova(t); gravacao(path.join(raiz, 'pos', 'dia', 'original'), SESSAO, 'voo', { seg: 90 }); const { s, manda, fila } = await abrir(t, 6933, raiz), id = SESSAO + '/voo', leve = path.join(raiz, 'pos', 'dia', 'leve', SESSAO);
  await manda('/trabalho', { tipo: 'preparar', evento: 'dia', id }); await espera(() => sobras(leve).length === 1, 'o FFmpeg começou'); const t0 = Date.now(); s.fila.parar(true);
  await espera(async () => (await fila())[0].estado === 'espera', 'parou'); const ms = Date.now() - t0; t.diagnostic(`parou em ${ms} ms`); assert.ok(ms < 1500); assert.deepEqual(fs.readdirSync(leve), []); await new Promise((r) => setTimeout(r, 300)); assert.equal((await fila())[0].estado, 'espera');
  s.fila.parar(false); await espera(async () => (await fila())[0].estado === 'pronto', 'recomeçou e terminou', 40_000); assert.equal((await dadosDoVideo(path.join(leve, 'voo.mp4'))).t.length, 2700); assert.deepEqual(sobras(leve), []);
});
