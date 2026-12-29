// De ponta a ponta, em tempo real: fala -> ouvido -> estação -> celular falso -> boca. Só o microfone e o alto-falante são de mentira.
//   node --test teste/ponta.test.mjs      Pula se o copiloto não estiver instalado (instalar.sh).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Estacao } from '../../spectre-camera-teste/pc/estacao.mjs';
import { Celular, ate } from '../../spectre-camera-teste/teste/celular-falso.mjs';
import { Marcas, lerMarcas } from '../../spectre-diario/lib/marcas.mjs';
import { Copiloto } from '../lib/copiloto.mjs';
import { obedecer } from '../lib/ordens.mjs';
import { Boca, HZ_BOCA, HZ_OUVIDO, Ouvido, instalado } from '../lib/voz.mjs';
import { paraOuvido, silencio } from './falas.mjs';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

test('falar no microfone grava, marca e responde; a própria voz não vira ordem', { skip: !(await instalado()) && 'copiloto não instalado (instalar.sh)' }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-copiloto-')), cel = await Celular.abrir(6940, 6941);
  const est = new Estacao({ portaCelular: 6940, portaLocal: 6941, marcas: new Marcas(dir), relogio: () => 5000, voo: { lugar: () => null, medir: () => ({ contato: true, armado: true, v: 22.43, celula: 3.74, sats: 14 }) } }); await est.abrir();
  const voz = new Boca(), eco = paraOuvido(await voz.dizer('Copiloto, para de gravar.')); let fila = Buffer.alloc(0), relogio;
  const c = new Copiloto({
    obedecer: (o) => obedecer(o, est), ouvido: (aoOuvir) => new Ouvido({ aoOuvir }), boca: () => new Boca(),
    async microfone(aoSom) { // 20 ms por vez, no ritmo do relógio
      let n = 0; const t0 = Date.now(), B = HZ_OUVIDO / 50 * 2; relogio = setInterval(() => { for (; n * 20 < Date.now() - t0; n++) { const q = Buffer.alloc(B); fila.copy(q, 0, 0, B); fila = fila.subarray(B); aoSom(q); } }, 10);
      return { caiu: new Promise(() => {}), fechar() { clearInterval(relogio); } };
    },
    async tocar(pcm) { const s = pcm.length / 2 / HZ_BOCA; if (s < 0.1) return; respostas.push({ t: Date.now(), s, texto: c.estado().texto }); if (respostas.length === 1) fila = eco; await pausa(s * 1000); },
  }), respostas = [];
  t.after(() => { c.fechar(); voz.fechar(); est.fechar(); cel.fechar(); fs.rmSync(dir, { recursive: true, force: true }); });
  const dizer = async (...partes) => { // devolve quanto demorou, do fim da fala até a resposta começar a tocar
    const som = Buffer.concat(await Promise.all(partes.map(async (p) => (typeof p === 'number' ? silencio(p) : paraOuvido(await voz.dizer(p)))))), n = respostas.length;
    fila = som; const fim = Date.now() + (som.length / 2 / HZ_OUVIDO) * 1000; await ate(() => respostas.length > n, 15000); return { texto: respostas.at(-1).texto, demora: respostas.at(-1).t - fim };
  };
  const t0 = Date.now(); await Promise.all([c.ligar(), voz.pronta]); assert.equal(c.estado().texto, 'Copiloto ouvindo'); const abriu = Date.now() - t0;
  const a = await dizer('Copiloto, grava.'); assert.equal(a.texto, 'Copiloto: gravando'); assert.equal(cel.gravando, true);
  await pausa(3500); assert.equal(cel.gravando, true, 'o eco da caixa de som não pode parar a gravação'); assert.equal(respostas.length, 1);
  const b = await dizer('Copiloto.', 0.8, 'Marca.'); assert.equal(b.texto, 'Copiloto: marcado'); assert.deepEqual(lerMarcas(dir).map((m) => [m.cel, m.filmando]), [[5000, true]]);
  await pausa(respostas.at(-1).s * 1000 + 600); const d = await dizer('Copiloto, bateria.'); assert.equal(d.texto, 'Copiloto: 22,4 volts');
  await pausa(respostas.at(-1).s * 1000 + 600); const e = await dizer('Copiloto, para de gravar.'); assert.equal(e.texto, 'Copiloto: parei de gravar'); assert.equal(cel.gravando, false);
  t.diagnostic(`abriu em ${(abriu / 1000).toFixed(1)} s; do fim da fala à resposta: ` + [a, b, d, e].map((x) => (x.demora / 1000).toFixed(2) + ' s').join(', '));
});
