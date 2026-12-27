// O ouvido e a boca de verdade, um falando com o outro (sem microfone nem alto-falante). Pula se não estiverem instalados.
//   node --test teste/voz.test.mjs
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Boca, Ouvido, HZ_OUVIDO, instalado } from '../lib/voz.mjs';
import { paraOuvido, silencio } from './falas.mjs';

const { frases } = JSON.parse(fs.readFileSync(new URL('../frases.json', import.meta.url), 'utf8')), falta = !(await instalado()) && 'copiloto não instalado (instalar.sh)';
/** Cada cena é uma lista de falas (texto) e pausas (segundos). Devolve o que o ouvido disse em cada uma. */
async function ouvir(t, cenas) {
  const boca = new Boca(), disse = cenas.map(() => []), fins = []; let total = 0; t.after(() => boca.fechar()); await boca.pronta;
  const ouvido = new Ouvido({ aoOuvir: (o) => { const i = fins.findIndex((f) => o.t <= f); disse[i < 0 ? cenas.length - 1 : i].push(o); } }); t.after(() => ouvido.fechar()); await ouvido.pronta;
  for (const c of cenas) {
    const som = Buffer.concat([silencio(0.5), ...await Promise.all(c.map(async (x) => (typeof x === 'number' ? silencio(x) : paraOuvido(await boca.dizer(x))))), silencio(2)]);
    ouvido.escutar(som); fins.push((total += som.length / 2 / HZ_OUVIDO));
  }
  await ouvido.terminar(); return disse;
}
const ordens = (l) => l.filter((o) => o.ordem).map((o) => o.ordem);

describe('voz', { skip: falta, concurrency: true }, () => {
  test('ouve todas as frases da lista', async (t) => {
    const nomes = Object.keys(frases), r = await ouvir(t, nomes.map((f) => [`Copiloto, ${f}.`]));
    assert.deepEqual(nomes.map((f, i) => [f, ordens(r[i])]), nomes.map((f) => [f, [frases[f]]]));
  });
  test('aceita quem chama, espera e depois fala', async (t) => {
    const casos = ['grava', 'marca', 'altura', 'para de gravar', 'foco longe'].flatMap((f) => [0.3, 0.6, 1, 2].map((p) => [f, p])), r = await ouvir(t, casos.map(([f, p]) => ['Copiloto.', p, f + '.']));
    assert.deepEqual(casos.map(([f, p], i) => [f, p, ordens(r[i])]), casos.map(([f, p]) => [f, p, [frases[f]]]));
  });
  test('conversa não vira ordem, nem quando fala do copiloto', async (t) => {
    const conversa = ['Marca um horário com ele para sábado.', 'Vamos trocar a bateria e voar de novo.', 'Não grava ainda, espera um pouco.', 'Meu copiloto grava tudo no caderno.', 'Esse copiloto sabe a distância certa.', 'Aí eu falei copiloto marca e ele marcou certinho.', 'Pergunta para o copiloto se a bateria está boa.', 'O copiloto disse que a altura era de quarenta metros.'];
    const r = await ouvir(t, [...conversa.map((c) => [c]), ['Grava.'], ['Copiloto.', 6, 'Grava.'], ['Copiloto.', 0.8, 'Vamos trocar a bateria e voar de novo.'], ['Copiloto.', 0.8, 'Que horas são agora?', 0.8, 'Grava.']]);
    assert.deepEqual(r.map(ordens), r.map(() => []));
  });
});
