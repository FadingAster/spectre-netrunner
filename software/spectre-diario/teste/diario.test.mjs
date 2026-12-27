// O que o Diário guarda e o que ele diz do voo.   node --test teste/diario.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Gravador } from '../lib/gravador.mjs';
import { Diario, lerLinhas, resumir } from '../lib/voos.mjs';
import { conferirCaixa, lerCaixa, videosDoVoo } from '../lib/anexos.mjs';
import { GRAFICOS, grafico, mapa } from '../lib/desenho.mjs';
import { papel } from '../lib/papel.mjs';
import { gravar, VOLTA } from './voo-de-teste.mjs';

const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-diario-')); t.after(() => fs.rmSync(p, { recursive: true, force: true })); return p; };
const perto = (a, b, folga, oque) => assert.ok(Math.abs(a - b) <= folga, `${oque}: ${a}, esperava ${b}`);
const um = (pasta, id) => new Diario(pasta).voo(id);

test('voo inteiro: hora, duração, distância, altura, bateria e filmagem batem com o voo inventado', (t) => {
  const pasta = nova(t), { ids, t0 } = gravar({ pasta, celular: (ms) => ({ gravando: ms > 20_000 && ms < 90_000 }) }); assert.equal(ids.length, 1);
  const v = um(pasta, ids[0]); // arma aos 9 s e desarma aos 140 s; o modo chega uma vez por segundo
  perto(v.inicio, t0 + 9000, 1100, 'decolagem'); perto(v.segundos, 131, 2, 'duração'); perto(v.longe, 180, 3, 'distância'); assert.equal(v.altura, 25); assert.equal(v.pousou, true); assert.equal(v.motivo, 'pousou'); assert.equal(v.simulado, true); assert.equal(v.noChao, false);
  // ida (180 m), arco de 75 graus e volta
  perto(v.percorrido, 180 * 2 + (180 * 75 * Math.PI) / 180, 15, 'percorrido'); perto(v.vInicio, 25, 0.5, 'bateria no começo'); perto(v.mah, 838, 10, 'gasto'); assert.equal(v.semSinal, 1);
  assert.equal(v.filmagens.length, 1); perto(v.filmagens[0].ate - v.filmagens[0].de, 70_000, 300, 'filmagem'); assert.ok(v.eventos.some((o) => o.e === 'modo' && o.x === '!FS!'));
});

test('cada voo é uma pasta; a volta seguinte é outro voo', (t) => {
  const pasta = nova(t); gravar({ pasta, ate: 2 * VOLTA + 5000 }); const l = new Diario(pasta).lista(); assert.equal(l.length, 2); assert.ok(l[0].inicio > l[1].inicio, 'o mais novo primeiro'); assert.ok(l.every((x) => x.falta && x.pousou && !('pontos' in x)));
});

test('caiu a energia no meio: o que foi escrito vale, com a linha cortada de fora, e a última posição aparece', async (t) => {
  const pasta = nova(t), { ids, g } = gravar({ pasta, ate: 64_000, fechar: false }), f = path.join(pasta, ids[0], 'voo.jsonl');
  await new Promise((r) => setTimeout(r, 300)); // só a escrita em segundo plano, sem fechar
  const texto = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, texto.slice(0, -17)); g.fechar(0);
  const l = lerLinhas(texto.slice(0, -17)), v = resumir(l); assert.equal(v.motivo, 'cortou'); assert.equal(v.pousou, false); perto(v.segundos, 55, 2, 'até onde foi'); perto(v.longe, 180, 3, 'distância'); assert.ok(v.ultimaPosicao.p[0] > -10);
});

test('fechar a estação não perde linha, mesmo com escrita a caminho', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, ate: 100_000 }), v = um(pasta, ids[0]); assert.equal(v.motivo, 'fechou'); perto(v.segundos, 91, 2, 'duração'); assert.ok(v.pontos.length > 170, String(v.pontos.length));
});

test('o drone some: depois de 10 min o voo termina no último sinal, sem dizer que pousou', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, ate: 12 * 60_000, mudar: (p, ms) => (ms < 50_000 ? p : { ...p, armado: true, modo: 'ACRO', contato: false, lq: null, v: null, a: null, mah: null, sats: null, lat: null, lon: null, altura: null, velocidade: null, bateria: '' }) });
  assert.equal(ids.length, 1); const v = um(pasta, ids[0]); assert.equal(v.motivo, 'sumiu'); assert.equal(v.pousou, false); perto(v.segundos, 41, 2, 'até o último sinal'); perto(v.ultimaPosicao.t, v.inicio + 41_000, 2000, 'hora da última posição');
});

test('bateu e rearmou em menos de 15 s: é o mesmo voo', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, mudar: (p, ms) => (ms > 60_000 && ms < 70_000 ? { ...p, armado: false } : p) }); assert.equal(ids.length, 1); const v = um(pasta, ids[0]); perto(v.segundos, 131, 2, 'duração'); assert.equal(v.eventos.filter((o) => o.e === 'armou').length, 2);
  assert.equal(gravar({ pasta: nova(t), mudar: (p, ms) => (ms > 60_000 && ms < 80_000 ? { ...p, armado: false } : p) }).ids.length, 2, 'depois de 15 s é outro');
});

test('estação aberta com o drone no ar: não inventa decolagem nem distância', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, de: 40_000 }), v = um(pasta, ids[0]); assert.equal(v.noAr, true); assert.equal(v.casa, null); assert.equal(v.longe, null); assert.match(papel(v), /Primeiro sinal \(já estava ligado\)/); assert.match(mapa(v).svg, /Primeiro sinal/);
});

test('só ligou os motores no chão: guarda, mas não pede ficha', (t) => {
  const pasta = nova(t); gravar({ pasta, mudar: (p) => ({ ...p, altura: 0, velocidade: 0, lat: -10, lon: -20 }) }); const [x] = new Diario(pasta).lista(); assert.equal(x.noChao, true); assert.equal(x.falta, false);
});

test('sem GPS: o voo existe, sem mapa e sem distância', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, mudar: (p) => ({ ...p, lat: null, lon: null, altura: null, velocidade: null, sats: 0 }) }), v = um(pasta, ids[0]); assert.equal(v.longe, null); assert.equal(v.percorrido, null); assert.equal(v.noChao, false); assert.equal(mapa(v), null); assert.equal(grafico(v, GRAFICOS[0]), null); assert.ok(grafico(v, GRAFICOS[2])); assert.match(papel(v), /não mandou a posição/);
});

test('erro do GPS não soma quilômetros', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta, mudar: (p, ms) => (ms === 50_000 && p.lat !== null ? { ...p, lat: 10 } : p) }); assert.ok(um(pasta, ids[0]).percorrido < 700);
});

test('sem lugar para gravar: avisa e não derruba a estação', (t) => {
  const pasta = nova(t), f = path.join(pasta, 'arquivo'); fs.writeFileSync(f, ''); const g = new Gravador({ pasta: f }), p = { modo: 'ACRO', armado: true, contato: true };
  g.passo(p, 1000); assert.equal(g.gravando, false); assert.ok(g.erro); g.fechar();
});

test('ficha: só quem pilotou é obrigatório; mudar o texto pede confirmar de novo', (t) => {
  const pasta = nova(t), { ids: [id] } = gravar({ pasta }), d = new Diario(pasta), salvar = (x, q) => d.salvar(id, { tipo: 'lazer', ...x }, q);
  assert.match(salvar({ piloto: '  ' }).erro, /quem pilotou/); assert.match(salvar({ piloto: 'Ana', tipo: 'constructor' }).erro, /tipo/); assert.match(salvar({ piloto: 'a'.repeat(81) }).erro, /grande/); assert.match(salvar({ piloto: { a: 1 } }).erro, /estragada/); assert.equal(d.voo(id).ficha, null, 'nada foi salvo');
  const a = salvar({ piloto: ' Ana ', assinar: true, problema: 'some', invasor: 1 }, 5).ficha; assert.equal(a.piloto, 'Ana'); assert.equal(a.observador, ''); assert.equal(a.problema, '', 'sem problema, sem descrição'); assert.ok(!('invasor' in a)); assert.deepEqual(a.assinado, { nome: 'Ana', quando: 5 });
  assert.equal(salvar({ piloto: 'Ana', assinar: true }, 9).ficha.assinado.quando, 5, 'nada mudou'); assert.equal(salvar({ piloto: 'Ana', notas: 'x', assinar: true }, 9).ficha.assinado.quando, 9); assert.equal(salvar({ piloto: 'Ana', notas: 'x' }).ficha.assinado, null);
  assert.equal(d.lista()[0].falta, false); assert.equal(d.lista()[0].piloto, 'Ana');
  for (const ruim of ['../x', '..', '', null, '2026-01-01_00-00-00', '2026-01-01_00-00-00/..']) assert.match(d.salvar(ruim, { piloto: 'a', tipo: 'lazer' }).erro, /não existe/);
});

test('o próximo voo já vem com o piloto e a aeronave do anterior, mas não com os problemas', (t) => {
  const pasta = nova(t); gravar({ pasta, ate: 2 * VOLTA + 5000 }); const d = new Diario(pasta), [b, a] = d.lista(); assert.deepEqual(d.voo(b.id).sugestao, { aeronave: 'Spectre' });
  d.salvar(a.id, { piloto: 'Ana', tipo: 'treino', aeronave: 'Spectre', teveProblema: true, problema: 'hélice' }); assert.equal(d.voo(b.id).sugestao.piloto, 'Ana'); assert.ok(!('problema' in d.voo(b.id).sugestao));
});

test('papel: o que a pessoa escreveu aparece como texto, e o simulado não passa por registro', (t) => {
  const pasta = nova(t), { ids: [id] } = gravar({ pasta }), d = new Diario(pasta); d.salvar(id, { piloto: '<script>alert(1)</script>', tipo: 'trabalho', teveProblema: true, problema: 'caiu & quebrou', assinar: true });
  const h = papel(d.voo(id)); assert.ok(!h.includes('<script>')); assert.match(h, /&lt;script&gt;/); assert.match(h, /caiu &amp; quebrou/); assert.match(h, /Trabalho pago/); assert.match(h, /VOO SIMULADO/); assert.match(h, /Confirmado no computador por/);
});

test('mapa: o norte fica para cima, e tudo cabe no desenho', (t) => {
  const pasta = nova(t), { ids } = gravar({ pasta }), v = um(pasta, ids[0]), m = mapa(v, { largura: 600, altura: 400 }), com = v.pontos.filter((o) => o.p), alto = com.reduce((a, o) => (o.p[0] > a.p[0] ? o : a));
  assert.ok(m.onde(alto)[1] < m.onde(com[0])[1], 'mais ao norte, mais alto'); for (const o of com) { const [x, y] = m.onde(o); assert.ok(x >= 0 && x <= 600 && y >= 0 && y <= 400); }
  assert.ok(!m.svg.includes('http'), 'sem pedir, nada vem da internet'); assert.match(mapa(v, { ruas: true }).svg, /tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png/);
});

test('vídeo do celular: sugere pela duração, e fica quieto se houver dúvida', (t) => {
  const pasta = nova(t), raiz = nova(t), { ids: [id] } = gravar({ pasta, celular: (ms) => ({ gravando: ms > 20_000 && ms < 90_000 }) }), v = um(pasta, id), abriu = new Date(v.inicio - 600_000), d = (n) => String(n).padStart(2, '0');
  const sessao = `wifi-${abriu.getFullYear()}${d(abriu.getMonth() + 1)}${d(abriu.getDate())}-${d(abriu.getHours())}${d(abriu.getMinutes())}${d(abriu.getSeconds())}`;
  const grava = (s, nome, seg) => { const p = path.join(raiz, 'dia', 'original', s); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, nome + '-hevc-p001.mp4'), 'x'); fs.writeFileSync(path.join(p, nome + '-pedacos.csv'), `arquivo,primeiro_us,ultimo_us,quadros\n${nome}-hevc-p001.mp4,5000000,${5e6 + seg * 1e6},10\n`); };
  assert.deepEqual(videosDoVoo(path.join(raiz, 'nada'), v), []); grava(sessao, 'voo-filmar-01', 12); grava(sessao, 'voo-filmar-02', 70.5); grava('wifi-20200101-101010', 'voo-filmar-01', 70);
  const l = videosDoVoo(raiz, v); assert.deepEqual(l.map((x) => [x.id.split('/').at(-1), x.sugerido]), [['voo-filmar-01', false], ['voo-filmar-02', true]], 'o de 2020 nem aparece');
  grava(sessao, 'voo-filmar-03', 69); assert.ok(videosDoVoo(raiz, v).every((x) => !x.sugerido), 'duas com a mesma duração');
});

test('caixa-preta: acha os voos do arquivo e estranha a hora errada', () => {
  const log = (h) => `H Product:Blackbox flight data recorder by Nicholas Sherlock\nH Data version:2\nH Log start datetime:${h}\n\x00\x01`, v = { inicio: Date.UTC(2026, 11, 26, 18), fim: Date.UTC(2026, 11, 26, 18, 5) };
  const certo = lerCaixa(Buffer.from(log('2026-12-26T18:00:30.000+00:00'))), fuso = lerCaixa(Buffer.from(log('2026-12-26T15:00:30.000-03:00'))), semHora = lerCaixa(Buffer.from(log('0000-01-01T00:00:00.000+00:00') + log('0000-01-01T00:00:00.000+00:00')));
  assert.equal(conferirCaixa(certo, v), null); assert.equal(conferirCaixa(fuso, v), null); assert.equal(semHora.length, 2); assert.equal(conferirCaixa(semHora, v), null, 'sem relógio não dá para saber');
  assert.match(conferirCaixa(lerCaixa(Buffer.from(log('2026-12-20T18:00:30.000+00:00'))), v).duvida, /não deste voo/); assert.match(conferirCaixa(lerCaixa(Buffer.from('foto')), v).erro, /não é uma caixa-preta/);
});
