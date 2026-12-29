// Os pontos presos no lugar: a conta (pc/mundo.mjs) e o rumo no cabeçalho do vídeo (pc/ltr.mjs). node --test teste/mundo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pontos, girar, metros } from '../pc/mundo.mjs';
import { inicioDaCarga, lerRumo, Cadeia } from '../pc/ltr.mjs';
import { TIPO, Leitor, ler } from '../pc/crsf.mjs';
import { Voo } from '../pc/voo.mjs';
import { pacotes } from '../pc/voo-simulado.mjs';
import { Fluxo } from './rtp-falso.mjs';
import { FOCAL, celular, olhar } from './mundo-falso.mjs';

const CASA = { lat: -10, lon: -20 }, ate = (e, n) => ({ lat: CASA.lat + n / 111_194.93, lon: CASA.lon + e / (111_194.93 * Math.cos(CASA.lat * Math.PI / 180)) });
const voo = (e, n, altura, proa, t, mais = {}) => ({ casa: CASA, ...ate(e, n), altura, kmh: 0, curso: 0, tGps: t, proa, tAtitude: t, armou: 0, simulado: false, ...mais });
const perto = (a, b, tol, oque) => assert.ok(Math.abs(a - b) <= tol, `${oque}: ${a}, esperado ${b}`);
const PX = 1.5 / 1280; // 1,5 ponto da imagem

test('a casa aparece onde a conta da esfera diz, com qualquer norte do celular, inclinação, tombo e lado do sensor', () => {
  let dentro = 0, fora = 0;
  for (const quartos of [0, 1, 2, 3]) for (const norte of [0, 73, 200, -120]) for (const proa of [0, 90, 215]) for (const sobe of [-25, 0, 20]) for (const tomba of [-35, 0, 60]) for (const [e, n, h] of [[0, -100, 20], [80, 3, 60], [-150, 150, 5]]) {
    const p = new Pontos(), r = { q: celular(proa + norte, sobe, tomba, quartos), quartos, focal: FOCAL }, [c] = p.quadro(r, voo(e, n, h, proa, 1000), [], 1000), certo = olhar([-e, -n, -h], proa, sobe, tomba);
    perto(c.metros, Math.hypot(e, n, h), 1, 'distância');
    if (certo && Math.abs(certo.x - 0.5) < 0.499 && Math.abs(certo.y - 0.5) < 0.499) { dentro++; assert.equal(c.seta, undefined); perto(c.x, certo.x, PX, 'x'); perto(c.y, certo.y, 2 * PX, 'y'); }
    else if (!certo || Math.abs(certo.x - 0.5) > 0.501 || Math.abs(certo.y - 0.5) > 0.501) { fora++; assert.notEqual(c.seta, undefined); assert.ok(c.x > 0.1 && c.x < 0.9 && c.y > 0.1 && c.y < 0.9); }
  }
  assert.ok(dentro > 100 && fora > 100, `${dentro} dentro e ${fora} fora`);
});

test('fora da imagem, a seta aponta para o lado certo', () => {
  const seta = (proa, sobe, onde) => new Pontos().quadro({ q: celular(proa, sobe, 0, 1), quartos: 1, focal: FOCAL }, voo(-onde[0], -onde[1], -onde[2], proa, 0), [], 0)[0];
  const d = seta(0, 0, [100, 1, 0]), e = seta(0, 0, [-100, 1, 0]), a = seta(0, 0, [0, 10, 100]), b = seta(0, 0, [0, 10, -100]);
  perto(d.seta, 90, 1, 'direita'); perto(e.seta, -90, 1, 'esquerda'); perto(a.seta, 0, 1, 'cima'); perto(Math.abs(b.seta), 180, 1, 'baixo'); assert.ok(d.x > 0.8 && e.x < 0.2 && a.y < 0.2 && b.y > 0.8);
});

test('a câmera inclinada para cima em relação ao drone não entorta o rumo', () => {
  const p = new Pontos({ inclinacao: 25 }), certo = olhar([0, 100, -20], 10, 5, 30), [c] = p.quadro({ q: celular(10 + 40, 5, 30, 1), quartos: 1, focal: FOCAL }, voo(0, -100, 20, nariz(10, 5, 30, 25), 0), [], 0);
  perto(c.x, certo.x, PX, 'x'); perto(c.y, certo.y, 2 * PX, 'y');
});
/** Para onde aponta o nariz de um drone cuja câmera, graus acima dele, está em (proa, sobe, tomba). */
function nariz(proa, sobe, tomba, graus) { const q = celular(proa, sobe, tomba, 0), a = graus * Math.PI / 180, [e, n] = girar(q, [0, -Math.sin(a), -Math.cos(a)]); return (Math.atan2(e, n) * 180 / Math.PI + 360) % 360; }

test('o norte do celular escorrega e a conta acompanha; girando rápido, não aprende com notícia velha', () => {
  const p = new Pontos(); let norte = 30, c;
  for (let t = 0; t <= 60_000; t += 20) { norte += 5 / 3000; [c] = p.quadro({ q: celular(norte, 0, 0, 1), quartos: 1, focal: FOCAL }, voo(0, -100, 0, 0, t, { tAtitude: t - (t % 200) }), [], t); }
  perto(c.x, 0.5, 0.01, 'depois de escorregar 5 graus');
  // 120 graus por segundo, com a notícia da controladora 150 ms atrasada (18 graus de engano se fosse aceita)
  for (let t = 60_020; t <= 70_000; t += 20) { const giro = (x) => ((x - 60_020) * 0.12) % 360, k = t - (t % 200); [c] = p.quadro({ q: celular(norte + giro(t), 0, 0, 1), quartos: 1, focal: FOCAL }, voo(0, -100, 0, giro(Math.max(60_020, k - 150)), t, { tAtitude: k }), [], t); }
  p.quadro({ q: celular(norte, 0, 0, 1), quartos: 1, focal: FOCAL }, voo(0, -100, 0, null, 70_020), [], 70_020); [c] = p.quadro({ q: celular(norte, 0, 0, 1), quartos: 1, focal: FOCAL }, voo(0, -100, 0, null, 70_040), [], 70_040);
  perto(c.x, 0.5, 0.03, 'depois de girar');
});

test('entre uma posição e outra o ponto anda liso, e sem posição nova ele some', () => {
  const p = new Pontos(), r = { q: celular(0, 0, 0, 1), quartos: 1, focal: FOCAL }; let antes = null, maior = 0;
  const cego = (t, g) => p.quadro(r, voo(-20 + 0.01 * g, -100, 0, 0, g, { kmh: 36, curso: 90 }), [], t); // 10 m/s para leste, uma posição a cada 500 ms
  for (let t = 0; t <= 4000; t += 16) { const [c] = cego(t, t - (t % 500)), certo = 0.5 + FOCAL * (20 - 0.01 * t) / 100; perto(c.x, certo, 0.002, 'x em ' + t); if (antes !== null) maior = Math.max(maior, Math.abs(c.x - antes)); antes = c.x; }
  assert.ok(maior < 0.002, 'maior salto: ' + maior); for (let t = 4016; t <= 6200; t += 16) assert.equal(cego(t, 4000).length, t <= 6000 ? 1 : 0, 'em ' + t);
});

test('sem posição, sem rumo, sem a casa ou perto demais, nada é desenhado', () => {
  const p = new Pontos(), r = { q: celular(0, 0, 0, 1), quartos: 1, focal: FOCAL };
  assert.deepEqual(p.quadro(r, null, [], 0), []); assert.deepEqual(p.quadro(null, voo(0, -100, 0, 0, 0), [], 0), []); assert.deepEqual(p.quadro(r, voo(0, -100, 0, 0, 0, { casa: null }), [], 0), []); assert.deepEqual(p.quadro(r, voo(0, -5, 0, 0, 0), [], 0), []);
  assert.deepEqual(new Pontos().quadro(r, voo(0, -100, 0, null, 0), [], 0), [], 'sem saber para onde o drone aponta');
});

test('as marcas ficam no lugar e na altura em que o drone estava; fora da imagem, só a casa ganha seta', () => {
  const p = new Pontos(), r = { q: celular(0, 0, 0, 1), quartos: 1, focal: FOCAL }, m = [{ n: 1, ...ate(10, 50), altura: 30 }, { n: 2, ...ate(0, -200), altura: 30 }], l = p.quadro(r, voo(0, -100, 20, 0, 0), m, 0), certo = olhar([10, 150, 10], 0, 0, 0);
  assert.deepEqual(l.map((x) => [x.tipo, x.n]), [['marca', 1], ['casa', 0]]); perto(l[0].x, certo.x, PX, 'x'); perto(l[0].y, certo.y, PX, 'y'); assert.equal(l[0].metros, 151);
  const [e, n] = metros(CASA, ate(30, -40)); perto(e, 30, 0.05, 'leste'); perto(n, -40, 0.05, 'norte');
});

test('o rumo vai e volta pelo cabeçalho do vídeo, com e sem o LTR, e a carga continua inteira', () => {
  const nal = Buffer.alloc(3000, 7); nal[0] = 0x65; const q = celular(123, -20, 15, 1);
  for (const ltr of [false, true]) {
    const l = new Fluxo({ ltr }).pacotes([nal], 9000, true, { q, focal: FOCAL, quartos: 1 }), r = lerRumo(l[0]); assert.equal(l.length, 3);
    perto(r.focal, FOCAL, 1e-4, 'focal'); assert.equal(r.quartos, 1); r.q.forEach((x, i) => perto(x, q[i], 1e-4, 'q' + i)); assert.equal(lerRumo(l[1]), null);
    assert.equal(l.reduce((s, m) => s + m.length - inicioDaCarga(m) - 2, 0), 2999); assert.deepEqual(l[0].subarray(0, 12).length, 12);
  }
  let viu = null; const c = new Cadeia((x) => { viu ??= x; }), f = new Fluxo({ ltr: true }); for (const k of [0, 1, 2]) for (const m of f.pacotes([nal], 9000 + k, k === 0, { q, focal: FOCAL, quartos: 1 })) c.pacote(m, k * 16);
  perto(viu?.rumo?.q[0], q[0], 1e-4, 'pela Cadeia'); assert.equal(viu.bom, true);
  const velho = new Fluxo({ ltr: true }).pacotes([nal], 9000, true); assert.equal(lerRumo(velho[0]), null, 'app antigo'); for (const n of [0, 5, 12, 15, 16, 20, 27]) assert.equal(lerRumo(new Fluxo().pacotes([nal], 1, true, { q, focal: FOCAL, quartos: 1 })[0].subarray(0, n).length < 12 ? Buffer.alloc(12) : new Fluxo().pacotes([nal], 1, true, { q, focal: FOCAL, quartos: 1 })[0].subarray(0, n)), null, 'cortado em ' + n);
});

test('a direção do drone sai do pacote da controladora, e o voo diz onde ele está sem arredondar', () => {
  const l = (proa) => new Leitor().receber(Buffer.concat(pacotes({ v: 25, a: 0, mah: 0, pct: 100, lq: 100, dbm: -50, lat: -10, lon: -20, alt: 0, kmh: 0, sats: 12, modo: 'ACRO', proa }))).map(ler).find((x) => x?.atitude)?.atitude.proa;
  for (const g of [0, 90, 179, 181, 270, 359]) perto(l(g), g, 0.02, 'proa'); assert.equal(TIPO.ATITUDE, 0x1e);
  const v = new Voo({}), e = { v: 25, a: 0, mah: 0, pct: 100, lq: 100, dbm: -50, lat: -10, lon: -20, alt: 700, baro: 0, kmh: 0, rumo: 0, sats: 12, modo: 'ACRO*', proa: 45 }, em = (t, mais) => { Object.assign(e, mais); for (const p of pacotes(e)) v.bytes(p, t); return v.lugar(t); };
  assert.equal(em(0, {}), null, 'desarmado'); em(1000, { modo: 'ACRO' }); const x = em(2000, { lat: -9.999, baro: 12.4 }); assert.equal(x.casa.lat, -10); perto(x.altura, 12.4, 1e-6, 'altura'); perto(x.proa, 45, 0.02, 'proa'); assert.equal(x.armou, 1000); assert.equal(v.lugar(62_000), null, 'notícia velha');
});
