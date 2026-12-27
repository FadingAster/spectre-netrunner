// Momentos marcados: guardar, ler e pôr no voo certo.  node --test teste/marcas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Marcas, lerMarcas } from '../lib/marcas.mjs';
import { Diario } from '../lib/voos.mjs';
import { mapa } from '../lib/desenho.mjs';
import { papel } from '../lib/papel.mjs';
import { gravar } from './voo-de-teste.mjs';

const pastaNova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-marcas-')); t.after(() => fs.rmSync(p, { recursive: true, force: true })); return p; };

test('guarda cada marca na hora e lê de volta em ordem', async (t) => {
  const p = path.join(pastaNova(t), 'voos'), m = new Marcas(p); // a pasta ainda não existe
  assert.deepEqual(lerMarcas(p), []);
  await m.marcar({ t: 2000, cel: 42080123, filmando: true }); await m.marcar({ t: 1000, cel: null, filmando: false });
  assert.deepEqual(lerMarcas(p), [{ t: 1000, cel: null, filmando: false }, { t: 2000, cel: 42080123, filmando: true }]);
  assert.equal(m.erro, null); assert.deepEqual(m.lista.map((x) => x.t), [2000, 1000]);
  const outra = new Marcas(p); await outra.marcar({ t: 3000, cel: 1, filmando: true }); assert.equal(lerMarcas(p).length, 3, 'a estação abriu de novo: continua no mesmo arquivo');
});

test('linha cortada por falta de energia não esconde as outras, nem a marca seguinte', async (t) => {
  const p = pastaNova(t); fs.writeFileSync(path.join(p, 'marcas.jsonl'), '{"t":1000,"cel":5,"filmando":true}\n{"t":20');
  await new Marcas(p).marcar({ t: 3000, cel: 6, filmando: true });
  assert.deepEqual(lerMarcas(p).map((x) => x.t), [1000, 3000]);
});

test('se o disco recusar, a marca não conta como guardada', async (t) => {
  const p = path.join(pastaNova(t), 'arquivo'); fs.writeFileSync(p, 'não é pasta');
  const m = new Marcas(p); await m.marcar({ t: 1000, cel: 1, filmando: true });
  assert.ok(m.erro); assert.equal(m.erro.t, 1000); assert.deepEqual(m.lista, []);
});

test('o voo mostra só as marcas feitas durante ele; o papel não mostra', async (t) => {
  const p = pastaNova(t); gravar({ pasta: p, simulado: false });
  const d = new Diario(p), { id, inicio, fim } = d.lista()[0], m = new Marcas(p);
  for (const x of [inicio - 5000, inicio + 60_000, fim + 5000]) await m.marcar({ t: x, cel: null, filmando: false });
  const v = d.voo(id); assert.deepEqual(v.marcas, [inicio + 60_000]);
  assert.deepEqual(v.eventos.filter((o) => o.e === 'marcou').map((o) => o.t), [inicio + 60_000]); assert.deepEqual(v.eventos.map((o) => o.t), v.eventos.map((o) => o.t).toSorted((a, b) => a - b));
  assert.equal(mapa(v, { marcas: true }).svg.split('class="momento"').length - 1, 1);
  d.salvar(id, { piloto: 'Ana', tipo: 'lazer' }); assert.ok(!papel(d.voo(id)).includes('class="momento"'));
});
