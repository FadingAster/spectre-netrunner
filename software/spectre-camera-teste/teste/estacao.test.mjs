// Quem pode mandar comando pela página, e quais comandos passam (pc/visor.mjs e pc/estacao.mjs).  node --test teste/estacao.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Estacao } from '../pc/estacao.mjs';
import { Navegador } from '../pc/visor.mjs';
import { Celular, ate } from './celular-falso.mjs';

test('a página manda comandos; outro site e comando estranho não', async (t) => {
  const cel = await Celular.abrir(6820, 6821), est = new Estacao({ portaCelular: 6820, portaLocal: 6821 });
  await est.abrir();
  const nav = new Navegador(6823, { hevc: false, abrir: false, aoMedir() {}, legenda: () => 'cena', tela: () => est.tela(), aoComando: (c) => est.comando(c) });
  t.after(() => { nav.fechar(); est.fechar(); cel.fechar(); });
  await ate(() => est.canal.vivo());
  const url = 'http://127.0.0.1:6823', manda = (corpo, h = {}) => fetch(url + '/comando', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', ...h }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });

  assert.equal((await manda({ acao: 'gravar' }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await manda({ acao: 'gravar' }, { 'Sec-Fetch-Site': 'same-site' })).status, 403);
  assert.equal((await manda({ acao: 'gravar' }, { 'Content-Type': 'text/plain' })).status, 400);
  assert.equal((await fetch(url + '/comando')).status, 404);
  for (const ruim of [{}, null, [], { acao: 'apagar' }, { acao: 'ajuste', campo: 'foco', valor: '3 vol=0' }, { acao: 'ajuste', campo: 'termico', valor: '0' }, { acao: 'ajuste', campo: '__proto__', valor: 'x' }, { acao: 'seguinte', campo: 'toString' }, { acao: 'volume', d: 1000 }, { acao: 'ajuste', campo: 'fps', valor: '240' }, { acao: 'ajuste', campo: 'piloto', valor: '0' }, { acao: 'video', ligar: 'nao' }, { acao: 'video' }, '{', 'x'.repeat(5000)])
    assert.equal((await manda(ruim)).status, 400, JSON.stringify(ruim).slice(0, 60));
  assert.equal(cel.comandos, 0); assert.equal(cel.ajustes.vol, '50');

  const r = await manda({ acao: 'gravar' });
  assert.equal(r.status, 200); assert.equal((await r.json()).pedindo, 'gravar'); // a resposta já traz a tela com o pedido
  await ate(() => cel.gravando);
  await manda({ acao: 'ajuste', campo: 'foco', valor: '10' }); await ate(() => cel.ajustes.foco === '10');
  await manda({ acao: 'seguinte', campo: 'quali' }); await ate(() => cel.ajustes.quali === '4k30');
  await manda({ acao: 'volume', d: 10 }); await ate(() => cel.ajustes.vol === '60');
  await manda({ acao: 'ajuste', campo: 'cor', valor: 'travada' }); await ate(() => cel.ajustes.cor === 'travada');
  await manda({ acao: 'ajuste', campo: 'formato', valor: 'h265' }); await ate(() => cel.ajustes.formato === 'h265');
  await manda({ acao: 'video', ligar: false }); await ate(() => cel.ajustes.piloto === '0');
  await manda({ acao: 'reiniciar' }); await ate(() => cel.reinicios === 1);

  const m = await (await fetch(url + '/medidas', { method: 'POST', body: '[[1,2]]' })).json();
  assert.equal(m.legenda, 'cena'); await ate(() => est.tela().gravando); assert.equal(est.tela().parar, true);
  for (const f of ['/', '/tela.css', '/tela.js']) assert.equal((await fetch(url + f)).status, 200, f);
  assert.equal((await fetch(url + '/../canal.mjs')).status, 404);
});

test('porta dos comandos ocupada: a tela segue só com o vídeo e recusa comandos', async (t) => {
  const a = new Estacao({ portaLocal: 6826 }), b = new Estacao({ portaLocal: 6826 });
  t.after(() => { a.fechar(); b.fechar(); });
  assert.equal(await a.abrir(), true); assert.equal(await b.abrir(), false);
  assert.match(b.tela().aviso.texto, /^Só vídeo: outra estação/); assert.equal(b.comando({ acao: 'gravar' }), false);
});

test('copiloto: aparece na tela, a página cala e liga, e fecha junto com a estação', () => {
  const est = new Estacao({}), feito = []; assert.equal(est.tela().copiloto, null); assert.equal(est.comando({ acao: 'copiloto' }), false);
  est.copiloto = { estado: () => ({ texto: 'Copiloto ouvindo' }), alternar: () => feito.push('alternar'), fechar: () => feito.push('fechar') }; assert.equal(est.tela().copiloto.texto, 'Copiloto ouvindo'); assert.equal(est.comando({ acao: 'copiloto' }), true); est.fechar(); assert.deepEqual(feito, ['alternar', 'fechar']);
});
