// Marcar o momento pela estação, sem abrir a tela.  node --test teste/marcas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Estacao } from '../pc/estacao.mjs';
import { Avisos } from '../pc/avisos.mjs';
import { Marcas, lerMarcas } from '../../spectre-diario/lib/marcas.mjs';
import { Celular, ate } from './celular-falso.mjs';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function abrir(t, porta, { gravando = true, relogio = () => 42_080_123, pasta } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-marcas-')), onde = pasta?.(dir) ?? dir, cel = await Celular.abrir(porta, porta + 1, { gravando });
  const est = new Estacao({ portaCelular: porta, portaLocal: porta + 1, marcas: new Marcas(onde), relogio }); await est.abrir(); await ate(() => est.canal.vivo());
  t.after(() => { est.fechar(); cel.fechar(); fs.rmSync(dir, { recursive: true, force: true }); }); return { cel, est, onde };
}

test('gravando: guarda a hora daqui e a do celular, avisa por pouco tempo e conta', async (t) => {
  const { est, onde } = await abrir(t, 6850); const t0 = Date.now();
  assert.equal(est.tela().marcas, 0); assert.equal(est.comando({ acao: 'marcar' }), true); await ate(() => est.tela().marcas === 1);
  const [m] = lerMarcas(onde); assert.ok(m.t >= t0 && m.t <= Date.now()); assert.equal(m.cel, 42_080_123); assert.equal(m.filmando, true);
  assert.deepEqual(est.tela().aviso, { texto: 'Momento marcado', grave: false }); assert.equal(est.tela(Date.now() + 3000).aviso?.texto === 'Momento marcado', false);
});
test('apertar duas vezes seguidas é uma marca só; depois de um segundo, outra', async (t) => {
  const { est, onde } = await abrir(t, 6852); est.comando({ acao: 'marcar' }); est.comando({ acao: 'marcar' }); await ate(() => est.tela().marcas === 1); await pausa(1050);
  est.comando({ acao: 'marcar' }); await ate(() => est.tela().marcas === 2); assert.equal(lerMarcas(onde).length, 2);
});
test('sem gravar: a marca vale para o Diário, e a tela diz que não há vídeo', async (t) => {
  const { est, onde } = await abrir(t, 6854, { gravando: false }); est.comando({ acao: 'marcar' }); await ate(() => lerMarcas(onde).length === 1);
  await ate(() => est.tela().aviso?.texto === 'Marcado, mas o celular não está gravando'); assert.equal(lerMarcas(onde)[0].filmando, false); assert.equal(est.tela().marcas, 0);
});
test('gravando, mas sem o relógio do celular: a tela diz que o vídeo não vai saber o lugar', async (t) => {
  const { est, onde } = await abrir(t, 6856, { relogio: () => null }); est.comando({ acao: 'marcar' }); await ate(() => lerMarcas(onde).length === 1); assert.equal(lerMarcas(onde)[0].cel, null);
  await ate(() => est.tela().aviso?.texto === 'Marcado só no Diário: ligue o vídeo de pilotar');
});
test('perdeu o contato com o celular gravando: ele continua gravando, então a marca vale', async (t) => {
  const { cel, est, onde } = await abrir(t, 6862); cel.mudo = true; await ate(() => !est.canal.vivo()); est.comando({ acao: 'marcar' }); await ate(() => lerMarcas(onde).length === 1); assert.equal(lerMarcas(onde)[0].filmando, true);
});
test('o disco recusou: a tela diz que não guardou', async (t) => {
  const { est } = await abrir(t, 6858, { pasta: (d) => { const f = path.join(d, 'arquivo'); fs.writeFileSync(f, ''); return f; } });
  est.comando({ acao: 'marcar' }); await ate(() => est.tela().aviso?.texto === 'A marca não foi guardada'); assert.equal(est.tela().marcas, 0);
});
test('uma gravação nova começa a contar do zero', async (t) => {
  const { cel, est } = await abrir(t, 6860); est.comando({ acao: 'marcar' }); await ate(() => est.tela().marcas === 1); await pausa(1200);
  est.comando({ acao: 'gravar' }); await ate(() => !cel.gravando); await ate(() => !est.tela().gravando); est.comando({ acao: 'gravar' }); await ate(() => est.tela().gravando); assert.equal(est.tela().marcas, 0);
});
test('sem pasta de voos não há tecla; e o aviso da marca nunca cobre um perigo do voo', () => {
  const est = new Estacao({}); assert.equal(est.comando({ acao: 'marcar' }), false); assert.equal(est.tela().marcas, null);
  const T = 1e6, marcas = { quantas: 1, erro: null, ultima: { t: T, filmando: true, cel: 5 } }, voo = { simulado: false, visto: true, contato: true, lq: 100, dbm: -60, armado: true, modo: 'ACRO', v: 20.7, celula: 3.45, mah: 1, bateria: 'ruim', altura: 1, velocidade: 1, sats: 9, distancia: 1, direcao: 1, proa: 1, voando: 1 };
  const estado = { gravar: '1', seg: '5', piloto: '1', livre_gb: '5' }, com = (v) => new Avisos().montar({ estado, tEstado: T, marcas, voo: v }, T).aviso.texto;
  assert.equal(com(voo), 'Bateria do drone baixa: volte'); assert.equal(com({ ...voo, bateria: '', celula: 4 }), 'Momento marcado');
});
