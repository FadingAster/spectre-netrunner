// A junção: microfone, ordem, resposta falada e o que a tela mostra. Peças de mentira, sem som.  node --test teste/copiloto.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Copiloto } from '../lib/copiloto.mjs';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms)), SOM = Buffer.from([1, 2, 3, 4]), ZERO = Buffer.alloc(4);
const ate = async (f) => { for (let i = 0; i < 200; i++) { if (f()) return; await pausa(10); } throw new Error('não aconteceu: ' + f); };
/** Bancada: b.ouviu(o) finge o ouvido, b.mic(som) finge o microfone, b.soltar() acaba de tocar. */
function bancada({ responder = async () => 'gravando', pronta = Promise.resolve(), microfone } = {}) {
  const b = { escutou: [], disse: [], tocou: 0, feitas: [], mics: 0, fechadas: [], cair: {} };
  const peca = (nome, extra) => ({ pronta, caiu: new Promise((ok) => { b.cair[nome] = ok; }), fechar: () => b.fechadas.push(nome), ...extra });
  b.c = new Copiloto({
    obedecer: async (o) => { b.feitas.push(o); return responder(o); },
    ouvido: (aoOuvir) => { b.ouviu = aoOuvir; return peca('ouvido', { escutar: (s) => b.escutou.push(s) }); },
    boca: () => peca('boca', { dizer: async (t) => { b.disse.push(t); return Buffer.alloc(8); } }),
    microfone: microfone ?? (async (aoSom) => { b.mics++; b.mic = aoSom; return peca('microfone'); }),
    tocar: (s) => (s.length === 8 ? new Promise((ok) => { b.tocou++; b.soltar = ok; }) : Promise.resolve()),
  });
  return b;
}
const texto = (b, t) => b.c.estado(t).texto;

test('abre, ouve, faz, responde e volta a ouvir', async () => {
  const b = bancada(); assert.equal(texto(b), 'Copiloto desligado'); const l = b.c.ligar(); assert.equal(texto(b), 'Copiloto abrindo'); await l; assert.equal(texto(b), 'Copiloto ouvindo');
  b.mic(SOM); assert.deepEqual(b.escutou.at(-1), SOM);
  b.ouviu({ ordem: 'gravar', frase: 'grava' }); assert.equal(texto(b), 'Copiloto: grava'); await ate(() => b.tocou === 1); assert.deepEqual([b.feitas, b.disse], [['gravar'], ['gravando']]); assert.equal(texto(b), 'Copiloto: gravando');
  b.mic(SOM); assert.deepEqual(b.escutou.at(-1), ZERO, 'não ouve a própria voz');
  b.ouviu({ ordem: 'parar', frase: 'para de gravar' }); assert.deepEqual(b.feitas, ['gravar'], 'uma ordem por vez');
  b.soltar(); await ate(() => { b.mic(SOM); return b.escutou.at(-1).equals(SOM); }); assert.equal(texto(b), 'Copiloto: gravando'); assert.equal(texto(b, Date.now() + 5000), 'Copiloto ouvindo'); b.c.fechar();
});
test('chamado sozinho: mostra que pode falar, por pouco tempo; conversa não mostra nada', async () => {
  const b = bancada(); await b.c.ligar(); b.ouviu({ ignorou: 'grava' }); assert.equal(texto(b), 'Copiloto ouvindo'); assert.deepEqual(b.feitas, []);
  b.ouviu({ chamou: true }); assert.equal(texto(b), 'Copiloto: pode falar'); assert.equal(texto(b, Date.now() + 5000), 'Copiloto ouvindo'); b.c.fechar();
});
test('calar fecha o microfone de verdade; ouvir de novo abre outro', async () => {
  const b = bancada(); await b.c.ligar(); await b.c.alternar(); assert.equal(texto(b), 'Copiloto calado'); assert.deepEqual(b.fechadas, ['microfone']); const n = b.escutou.length;
  b.mic(SOM); assert.equal(b.escutou.length, n); b.ouviu({ ordem: 'marcar', frase: 'marca' }); assert.deepEqual(b.feitas, [], 'ordem que chega atrasada também não vale');
  await b.c.alternar(); assert.equal(texto(b), 'Copiloto ouvindo'); assert.equal(b.mics, 2); b.c.fechar();
});
test('uma peça que cai aparece na tela, fecha o resto e pode ser ligada de novo', async () => {
  const b = bancada(); await b.c.ligar(); b.cair.ouvido(new Error('ouvido: fechou sozinho')); await ate(() => b.c.estado().ruim); assert.equal(texto(b), 'Copiloto parou: ouvido: fechou sozinho'); assert.deepEqual(b.fechadas.sort(), ['boca', 'microfone', 'ouvido']);
  await b.c.alternar(); assert.equal(texto(b), 'Copiloto ouvindo'); b.c.fechar();
});
test('sem microfone ou sem instalar: diz o motivo e não derruba a estação', async () => {
  const b = bancada({ microfone: async () => { throw new Error('nenhum microfone neste PC'); } }); await b.c.ligar(); assert.equal(texto(b), 'Copiloto parou: nenhum microfone neste PC'); assert.deepEqual(b.fechadas.sort(), ['boca', 'ouvido']);
  const falha = Promise.reject(new Error('boca: não achou')); falha.catch(() => {}); const d = bancada({ pronta: falha }); await d.c.ligar(); assert.equal(texto(d), 'Copiloto parou: boca: não achou'); assert.equal(d.mics, 0);
});
test('erro ao fazer a ordem não trava o copiloto', async () => {
  let n = 0; const b = bancada({ responder: async () => { if (!n++) throw new Error('puf'); return 'marcado'; } }); await b.c.ligar(); b.ouviu({ ordem: 'marcar', frase: 'marca' }); await ate(() => b.tocou === 1); assert.deepEqual(b.disse, ['não consegui']); b.soltar(); await ate(() => { b.ouviu({ ordem: 'marcar', frase: 'marca' }); return b.feitas.length === 2; });
  await ate(() => b.tocou === 2); assert.equal(b.disse.at(-1), 'marcado'); b.soltar(); b.c.fechar();
});
test('fechar no meio da abertura não deixa nada aberto', async () => {
  let abre; const b = bancada({ pronta: new Promise((ok) => { abre = ok; }) }); const l = b.c.ligar(); b.c.fechar(); abre(); await l; assert.equal(b.mics, 0); assert.equal(texto(b), 'Copiloto desligado');
});
