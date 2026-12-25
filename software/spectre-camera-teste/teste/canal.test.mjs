// O canal de comandos da estação (pc/canal.mjs) contra um celular falso.  node --test teste/canal.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Canal } from '../pc/canal.mjs';
import { Celular, ate } from './celular-falso.mjs';

test('acha o celular pelo estado, grava e para, mesmo com 30% de perda', async (t) => {
  const cel = await Celular.abrir(6810, 6811), c = new Canal({ portaCelular: 6810, portaLocal: 6811, perda: 0.3 });
  t.after(() => { c.fechar(); cel.fechar(); });
  await c.abrir();
  await ate(() => c.vivo());
  c.gravar(true);
  assert.equal(c.pendente, true);
  await ate(() => cel.gravando && !c.pendente);
  c.gravar(false);
  await ate(() => !cel.gravando && !c.pendente);
});

test('com o celular já gravando quando a estação abre, o primeiro toque para', async (t) => {
  const cel = await Celular.abrir(6812, 6813, { gravando: true }), c = new Canal({ portaCelular: 6812, portaLocal: 6813 });
  t.after(() => { c.fechar(); cel.fechar(); });
  await c.abrir();
  await ate(() => c.vivo());
  c.alternar();
  await ate(() => !cel.gravando);
  await ate(() => c.estado.gravar === '0');
  c.alternar();
  await ate(() => cel.gravando);
});

test('ajustes: o seguinte da lista, o volume de 10 em 10 e a recusa', async (t) => {
  const cel = await Celular.abrir(6814, 6815), c = new Canal({ portaCelular: 6814, portaLocal: 6815 });
  t.after(() => { c.fechar(); cel.fechar(); });
  await c.abrir();
  await ate(() => c.vivo());
  c.seguinte('foco'); c.seguinte('foco'); // auto -> longe -> 3, sem esperar a resposta
  await ate(() => cel.ajustes.foco === '3');
  c.volume(-10); c.volume(-10);
  await ate(() => cel.ajustes.vol === '30');
  await ate(() => !c.ajustador.pedido);
  cel.recusar = 'borrao';
  c.pedir({ borrao: '60' });
  await ate(() => c.ajustador.erro === 'borrao');
});

test('a porta ocupada dá erro com código, sem derrubar o programa', async (t) => {
  const a = new Canal({ portaLocal: 6816 }), b = new Canal({ portaLocal: 6816 });
  t.after(() => { a.fechar(); b.fechar(); });
  await a.abrir();
  await assert.rejects(b.abrir(), { code: 'EADDRINUSE' });
});

test('vídeo de pilotar: para, volta e troca; reiniciar vale uma vez só, mesmo repetido', async (t) => {
  const cel = await Celular.abrir(6817, 6818), c = new Canal({ portaCelular: 6817, portaLocal: 6818, perda: 0.3 });
  t.after(() => { c.fechar(); cel.fechar(); });
  await c.abrir(); await ate(() => c.vivo());
  c.video(false); await ate(() => cel.ajustes.piloto === '0' && !c.ajustador.pedido);
  c.video(true); c.pedir({ fps: '120' }); await ate(() => cel.ajustes.piloto === '1' && cel.ajustes.fps === '120' && !c.ajustador.pedido);
  assert.equal(c.tReinicio, 0); c.reiniciar(); assert.ok(Date.now() - c.tReinicio < 100);
  await ate(() => cel.reinicios === 1 && !c.ajustador.pedido); c.pedir({ foco: '3' }); await ate(() => cel.ajustes.foco === '3'); assert.equal(cel.reinicios, 1);
  await ate(() => c.tReinicio === 0); // voltou: uma falta de contato daqui em diante é falta de contato
});
