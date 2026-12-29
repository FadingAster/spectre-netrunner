// O que o copiloto faz e responde, sem voz: a estação de verdade com um celular falso.  node --test teste/ordens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Estacao } from '../../spectre-camera-teste/pc/estacao.mjs';
import { Celular, ate } from '../../spectre-camera-teste/teste/celular-falso.mjs';
import { Marcas, lerMarcas } from '../../spectre-diario/lib/marcas.mjs';
import { obedecer } from '../lib/ordens.mjs';

const FRASES = JSON.parse(fs.readFileSync(new URL('../frases.json', import.meta.url), 'utf8'));
const VOO = { simulado: false, visto: true, contato: true, lq: 87, dbm: -60, armado: true, modo: 'ACRO', v: 22.43, celula: 3.74, mah: 500, bateria: '', altura: 41.6, velocidade: 35.2, sats: 14, distancia: 312.4, direcao: 1, proa: 1, voando: 125 };
async function abrir(t, porta, { voo = VOO, gravando = false, relogio = () => 5000 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-copiloto-')), cel = await Celular.abrir(porta, porta + 1, { gravando });
  const est = new Estacao({ portaCelular: porta, portaLocal: porta + 1, marcas: new Marcas(dir), relogio, voo: voo && { medir: () => voo, lugar: () => null } }); await est.abrir(); await ate(() => est.canal.vivo());
  t.after(() => { est.fechar(); cel.fechar(); fs.rmSync(dir, { recursive: true, force: true }); }); return { cel, est, dir };
}

test('toda frase da lista tem uma ordem que existe, e nenhuma ordem fica sem resposta', async (t) => {
  const { est } = await abrir(t, 6920, { gravando: true });
  for (const o of new Set(Object.values(FRASES.frases))) { const r = await obedecer(o, est); assert.ok(typeof r === 'string' && r.length > 1, o); }
  assert.equal(await obedecer('desligar os motores', est), null, 'ordem desconhecida não faz nada');
});
test('grava e para: só diz que gravou depois que o celular confirma; repetir não inverte', async (t) => {
  const { cel, est } = await abrir(t, 6922);
  assert.equal(await obedecer('parar', est), 'não está gravando'); assert.equal(cel.comandos, 0);
  assert.equal(await obedecer('gravar', est), 'gravando'); assert.equal(cel.gravando, true);
  assert.equal(await obedecer('gravar', est), 'já está gravando'); assert.equal(cel.gravando, true);
  assert.equal(await obedecer('parar', est), 'parei de gravar'); assert.equal(cel.gravando, false);
});
test('celular calado: diz que está sem contato e não finge que fez', async (t) => {
  const { cel, est } = await abrir(t, 6924); cel.mudo = true; await ate(() => !est.canal.vivo());
  for (const o of ['gravar', 'parar', 'foco longe', 'temperatura']) assert.equal(await obedecer(o, est), 'sem contato com o celular', o); assert.equal(cel.gravando, false);
});
test('foco e cor: confirma o que o celular aceitou, e diz quando ele recusa', async (t) => {
  const { cel, est } = await abrir(t, 6926);
  assert.equal(await obedecer('foco longe', est), 'foco longe'); assert.equal(cel.ajustes.foco, 'longe'); assert.equal(await obedecer('foco perto', est), 'foco perto'); assert.equal(cel.ajustes.foco, '3');
  assert.equal(await obedecer('foco automático', est), 'foco automático'); assert.equal(cel.ajustes.foco, 'auto'); assert.equal(await obedecer('cor travada', est), 'cor travada'); assert.equal(cel.ajustes.cor, 'travada'); assert.equal(await obedecer('cor automática', est), 'cor automática'); assert.equal(cel.ajustes.cor, 'auto');
  cel.recusar = 'foco'; assert.equal(await obedecer('foco longe', est), 'o celular não aceitou');
});
test('marca: guarda e diz a verdade sobre o vídeo', async (t) => {
  const { est, dir } = await abrir(t, 6928, { gravando: true }); assert.equal(await obedecer('marcar', est), 'marcado'); assert.equal(lerMarcas(dir).length, 1); assert.equal(await obedecer('marcar', est), 'marcado'); assert.equal(lerMarcas(dir).length, 1, 'logo em seguida é a mesma marca');
  const b = await abrir(t, 6930); assert.equal(await obedecer('marcar', b.est), 'marcado, sem gravar');
  const c = await abrir(t, 6932, { gravando: true, relogio: () => null }); assert.equal(await obedecer('marcar', c.est), 'marcado só no diário');
  assert.equal(await obedecer('marcar', new Estacao({})), 'não dá para marcar');
});
test('perguntas: só o número, sem opinião', async (t) => {
  const { est } = await abrir(t, 6934); const quer = { bateria: '22,4 volts', distância: '312 metros', altura: '42 metros', velocidade: '35 quilômetros por hora', sinal: '87 por cento', tempo: '2 minutos e 5 segundos', satélites: '14 satélites', temperatura: '34 graus', espaço: '212 gigas' };
  for (const [o, r] of Object.entries(quer)) assert.equal(await obedecer(o, est), r);
});
test('singular, voo curto e dado que não veio', async (t) => {
  const { est } = await abrir(t, 6936, { voo: { ...VOO, v: 1, altura: 1.2, voando: 61, sats: 1, distancia: null } });
  assert.equal(await obedecer('altura', est), '1 metro'); assert.equal(await obedecer('tempo', est), '1 minuto e 1 segundo'); assert.equal(await obedecer('satélites', est), '1 satélite'); assert.equal(await obedecer('distância', est), 'sem esse dado');
  est.voo = { medir: () => ({ ...VOO, voando: 42 }) }; assert.equal(await obedecer('tempo', est), '42 segundos'); est.voo = { medir: () => ({ ...VOO, voando: 120 }) }; assert.equal(await obedecer('tempo', est), '2 minutos');
  est.voo = { medir: () => ({ ...VOO, contato: false, lq: null, altura: null }) }; assert.equal(await obedecer('altura', est), 'sem sinal do drone'); est.voo = null; assert.equal(await obedecer('bateria', est), 'sem dados do drone');
});
