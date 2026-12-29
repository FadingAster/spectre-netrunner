// Onde aparecem pessoas, bichos e veículos: as contas, a procura inteira com um reconhecedor falso e a parada no meio. A página fica em onde.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { demora, juntarPedacos, momentosDe, pedacos } from '../lib/achados.mjs';
import { ffmpeg, rodar } from '../lib/video.mjs';
import { servir } from '../servidor.mjs';
import { A, L, QUEM, TEMPO, videoDeAchar } from './video-de-achar.mjs';

const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-achados-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })); return p; };
const espera = async (f, oque, ms = 40_000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 30)); } };
const SESSAO = 'wifi-20261226-150000', FALSO = fileURLToPath(new URL('./achador-falso.mjs', import.meta.url)), ACHAR = fileURLToPath(new URL('../achar/', import.meta.url));
async function abrir(t, porta, raiz) {
  const s = servir({ porta, videos: path.join(raiz, 'pos'), voos: path.join(raiz, 'voos') }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); }); const url = `http://127.0.0.1:${porta}`, um = () => s.fila.lista().at(-1);
  return { s, url, um, procurar: async (id) => (await fetch(url + '/trabalho', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo: 'procurar', evento: 'dia', id }) })).status, gravacoes: async () => (await fetch(url + '/gravacoes?evento=dia')).json() };
}
/** O mesmo lugar, com folga de 6 pixels da imagem. */
const perto = ([x, y, w, h], [, X, Y, W, H]) => Math.abs(x * L - X) < 6 && Math.abs(y * A - Y) < 6 && Math.abs(w * L - W) < 9 && Math.abs(h * A - H) < 9;

test('os pedaços cobrem a imagem toda, com sobra entre vizinhos', () => {
  assert.equal(pedacos(3840, 2160).length, 13); assert.equal(pedacos(1920, 1080).length, 5); assert.deepEqual(pedacos(640, 360), [{ x: 0, y: 0, w: 640, h: 360 }]); const p = pedacos(3840, 2160).slice(1);
  for (let x = 5; x < 3840; x += 97) for (let y = 5; y < 2160; y += 89) assert.ok(p.some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h), `${x},${y}`); assert.ok(p.every((q) => q.x >= 0 && q.y >= 0 && q.x + q.w <= 3840 && q.y + q.h <= 2160)); assert.ok(p[0].w - p[1].x > 150);
  assert.ok(Math.abs(demora({ largura: 3840, altura: 2160, segundos: 60 }) - 312) < 1);
});

test('o mesmo objeto em dois pedaços é um só; dois vizinhos são dois; nota baixa e cadeira não contam', () => {
  const p = [{ x: 0, y: 0, w: 1000, h: 1000 }, { x: 400, y: 0, w: 600, h: 1000 }], j = (l) => juntarPedacos(l, p, 1000, 1000);
  assert.deepEqual(j([[0, 1, 0.6, 0.5, 0.5, 0.06, 0.1], [1, 1, 0.8, 1 / 6, 0.5, 0.1, 0.1]]), [['pessoa', 0.8, 0.5, 0.5, 0.06, 0.1, 1]]); assert.equal(j([[0, 1, 0.8, 0.5, 0.5, 0.05, 0.1], [0, 1, 0.8, 0.54, 0.5, 0.05, 0.1]]).length, 2);
  assert.equal(j([[0, 1, 0.8, 0.5, 0.5, 0.05, 0.1], [1, 1, 0.7, 1 / 6, 0.5, 0.04, 0.04]]).length, 1, 'só um pedaço da pessoa, no outro pedaço da imagem'); assert.equal(j([[0, 1, 0.8, 0.5, 0.5, 0.1, 0.1], [0, 3, 0.8, 0.5, 0.5, 0.1, 0.1]]).length, 2, 'pessoa dentro do carro'); assert.deepEqual(j([[0, 1, 0.49, 0.5, 0.5, 0.1, 0.1], [0, 62, 0.9, 0.5, 0.5, 0.1, 0.1]]), []);
});

test('sumir por até 3 s ainda é o mesmo momento', () => {
  const x = (nota, c = 1) => [c === 1 ? 'pessoa' : 'bicho', nota, 0.1, 0.2, 0.3, 0.4, c], r = momentosDe([0, 1, 2, 3, 4, 5, 9], [[x(0.6)], [], [], [x(0.7), x(0.9)], [], [x(0.8), x(0.6, 17)], [x(0.5)]]);
  assert.deepEqual(r.pessoa.map((m) => [m.de, m.ate, m.em, m.quantos, m.caixas.length]), [[0, 5, 3, 2, 2], [9, 9, 9, 1, 1]]); assert.equal(r.pessoa[0].nome, 'pessoa'); assert.equal(r.bicho[0].nome, 'gato'); assert.equal(r.carro, undefined);
});

for (const [porta, chaves, nome] of [[6935, 30, 'um quadro inteiro por segundo, como o app grava'], [6936, 400, 'quadros inteiros raros']]) test('acha quem, quando e onde: ' + nome, { timeout: 60_000 }, async (t) => {
  process.env.SPECTRE_ACHADOR = FALSO; const raiz = nova(t); videoDeAchar(path.join(raiz, 'pos', 'dia', 'original'), SESSAO, 'voo', chaves); const { url, um, procurar, gravacoes } = await abrir(t, porta, raiz), id = SESSAO + '/voo';
  assert.equal(await procurar(SESSAO + '/nao'), 400); assert.equal(await procurar(id), 200); await espera(() => ['pronto', 'erro'].includes(um().estado), 'terminou'); assert.equal(um().texto, 'Pessoa em 2 momentos, bicho em 1 momento.');
  const [g] = await gravacoes(), { pessoa: [a, b], bicho: [c] } = g.achados, foi = (m, [, , , , , de, ate]) => assert.ok(m.de >= de && m.de < de + 1 && m.ate <= ate && m.ate > Math.min(TEMPO, ate) - 1.04, JSON.stringify([m.de, m.ate, de, ate])); // olha uma vez por segundo
  assert.deepEqual(Object.keys(g.achados), ['pessoa', 'bicho']); foi(a, QUEM[0]); foi(b, QUEM[2]); foi(c, QUEM[3]); assert.deepEqual([a.quantos, b.quantos, c.quantos], [2, 1, 1]); assert.equal(c.nome, 'cachorro'); assert.ok(perto(b.caixas[0], QUEM[2]), JSON.stringify(b.caixas)); assert.ok(perto(c.caixas[0], QUEM[3]), JSON.stringify(c.caixas));
  // O recorte tem o achado no meio, e é do instante certo.
  for (const [qual, cor] of [['pessoa-0', [255, 255, 0]], ['pessoa-1', [255, 255, 0]], ['bicho-0', [0, 0, 255]]]) {
    const r = await fetch(`${url}/recorte?${new URLSearchParams({ evento: 'dia', id, qual })}`); assert.equal(r.headers.get('content-type'), 'image/jpeg'); const f = path.join(raiz, qual + '.jpg'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    const p = await rodar(ffmpeg, ['-v', 'error', '-i', f, '-vf', 'crop=8:8:116:116,scale=1:1:flags=area,format=rgb24', '-f', 'rawvideo', '-']); assert.ok([...p].every((v, i) => Math.abs(v - cor[i]) < 30), qual + ' ' + [...p]);
  }
  for (const qual of ['pessoa-9', '../voo', 'pessoa-0.jpg', '']) assert.equal((await fetch(`${url}/recorte?${new URLSearchParams({ evento: 'dia', id, qual })}`)).status, 404, qual);
  assert.deepEqual(fs.readdirSync(path.join(raiz, 'pos'), { recursive: true }).filter((f) => /parcial/.test(f)), []);
});

test('os motores ligam no meio: para logo e depois continua de onde estava, sem olhar nada duas vezes', { timeout: 60_000 }, async (t) => {
  const raiz = nova(t), log = path.join(raiz, 'log'); Object.assign(process.env, { SPECTRE_ACHADOR: FALSO, SPECTRE_ACHADOR_MS: '250', SPECTRE_ACHADOR_LOG: log }); t.after(() => { delete process.env.SPECTRE_ACHADOR_MS; delete process.env.SPECTRE_ACHADOR_LOG; });
  videoDeAchar(path.join(raiz, 'pos', 'dia', 'original'), SESSAO, 'voo'); const { s, um, procurar, gravacoes } = await abrir(t, 6937, raiz), vistas = () => (fs.existsSync(log) ? fs.statSync(log).size : 0); await procurar(SESSAO + '/voo'); await espera(() => vistas() >= 4, 'olhou quatro');
  assert.match(um().texto, /^Olhando 0:0\d de 0:14/); const t0 = Date.now(); s.fila.parar(true); await espera(() => um().estado === 'espera', 'parou'); const ms = Date.now() - t0; t.diagnostic(`parou em ${ms} ms`); assert.ok(ms < 1500); const antes = vistas(); await new Promise((r) => setTimeout(r, 700)); assert.ok(vistas() <= antes + 1); assert.equal((await gravacoes())[0].achados, null);
  s.fila.parar(false); await espera(() => ['pronto', 'erro'].includes(um().estado), 'terminou'); assert.equal(um().texto, 'Pessoa em 2 momentos, bicho em 1 momento.'); assert.ok(vistas() <= TEMPO + 1, `olhou ${vistas()} imagens de ${TEMPO}`);
});

test('sem o programa instalado, a mensagem diz o que fazer', { timeout: 30_000 }, async (t) => {
  const raiz = nova(t), falta = path.join(raiz, 'falta.mjs'); fs.writeFileSync(falta, `console.error('Falta instalar. No Ubuntu: bash instalar.sh'); process.exit(3);`); process.env.SPECTRE_ACHADOR = falta;
  videoDeAchar(path.join(raiz, 'pos', 'dia', 'original'), SESSAO, 'voo'); const { um, procurar } = await abrir(t, 6938, raiz); await procurar(SESSAO + '/voo'); await espera(() => um().estado === 'erro', 'erro'); assert.match(um().texto, /^Falta instalar/);
});

test('o programa de verdade abre, olha e fecha quando a entrada fecha', { timeout: 60_000 }, async (t) => {
  const linux = process.platform !== 'win32', dir = linux ? ACHAR : ACHAR.replace(/^([A-Z]):/i, (_, d) => '/mnt/' + d.toLowerCase()).replaceAll('\\', '/'), args = ['bash', dir + 'rodar.sh', '2'], p = linux ? spawn(args[0], args.slice(1)) : spawn('wsl.exe', ['-d', 'Ubuntu-24.04', '--exec', ...args], { windowsHide: true });
  const linhas = []; let resto = '', erro = '', fechou = null; p.on('error', () => { fechou = 3; }); p.on('close', (c) => { fechou = c; }); p.stderr.on('data', (d) => { erro += d; }); p.stdin.on('error', () => {}); p.stdout.setEncoding('utf8').on('data', (d) => { const l = (resto + d).split('\n'); resto = l.pop(); linhas.push(...l.map((x) => JSON.parse(x))); });
  await espera(() => linhas.length === 1 || fechou !== null, 'abriu'); if (fechou !== null) { t.skip('não instalado: ' + erro.trim()); return; } assert.deepEqual(linhas[0], { pronto: 1 });
  const um = Buffer.alloc(2 * 512 * 512 * 3, 96); p.stdin.write(um); await espera(() => linhas.length === 2, 'olhou'); assert.deepEqual(linhas[1], [], 'cinza liso não tem nada'); p.stdin.write(um.subarray(0, 1000)); p.stdin.end(); await espera(() => fechou !== null, 'fechou', 5000); assert.equal(fechou, 0);
});
