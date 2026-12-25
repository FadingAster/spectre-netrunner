// O app religou o vídeo (queda, troca de formato ou de quadros por segundo): a numeração volta ao começo e a imagem tem de voltar na hora.
//   node --test teste/recomeco.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cadeia } from '../pc/ltr.mjs';
import { Fluxos, formato } from '../pc/recomeco.mjs';
import { Fluxo } from './rtp-falso.mjs';

const nal264 = (chave) => [...(chave ? [Buffer.from([0x67, 66, 0, 31]), Buffer.from([0x68, 1])] : []), Buffer.concat([Buffer.from([chave ? 0x65 : 0x41]), Buffer.alloc(3000, 9)])];

test('com recuperação de perdas, os quadros do vídeo novo não são tomados por velhos', () => {
  const vistos = [], c = new Cadeia((q) => vistos.push([q.n, q.bom])), f = new Fluxos(), manda = (fl, n) => { for (let i = 0; i < n; i++) for (const p of fl.pacotes(nal264(i === 0), i * 1500)) { if (f.olhar(p) === 'novo') c.recomecar(); c.pacote(p, i); } };
  manda(new Fluxo({ ltr: true }), 300); assert.equal(vistos.length, 300);
  manda(new Fluxo({ ltr: true }), 5); assert.deepEqual(vistos.slice(300), [[0, true], [1, true], [2, true], [3, true], [4, true]]);
  assert.equal(c.quebras, 0);
});

test('pacote atrasado do vídeo velho não derruba o novo', () => {
  const f = new Fluxos(), a = new Fluxo().pacotes(nal264(true), 0), b = new Fluxo().pacotes(nal264(true), 0);
  assert.deepEqual([a[0], a[1], b[0], a[2], b[1], b[2]].map((p) => f.olhar(p)), ['primeiro', 'mesmo', 'novo', 'velho', 'mesmo', 'mesmo']);
});

test('o formato sai do próprio vídeo, sem ninguém avisar', () => {
  assert.equal(formato(nal264(true)), 'h264'); assert.equal(formato(nal264(false)), null);
  assert.equal(formato([Buffer.from([0x40, 1, 12]), Buffer.from([0x42, 1, 1])]), 'h265'); assert.equal(formato([Buffer.from([0x02, 1, 9])]), null);
  assert.equal(formato([Buffer.from([0x62, 1, 0x93])]), null); assert.equal(formato([Buffer.from([0x7c, 0x85])]), null); // pedaços de quadro
});
