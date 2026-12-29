// Spectre: os momentos marcados na estação (tecla M), em <pasta>/marcas.jsonl. Usado pelo Diário e pelo pós-voo (spectre-pos).
// Cada marca: t, a hora deste computador; cel, a hora no relógio da câmera do celular (ms), ou null; filmando, se ele gravava;
// lat, lon e altura (m), onde o drone estava, se ele dizia.
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const NOME = 'marcas.jsonl';

export class Marcas {
  #pasta;
  /** As que já estão no disco, desta vez que a estação abriu. */
  lista = [];
  /** A última que não deu para guardar: { t, motivo }, ou null. */
  erro = null;
  constructor(pasta) { this.#pasta = pasta; }

  /** Termina quando a marca está no disco. Nunca rejeita: um disco cheio não pode derrubar o vídeo. */
  async marcar(m) {
    let a;
    try {
      await fs.mkdir(this.#pasta, { recursive: true }); a = await fs.open(path.join(this.#pasta, NOME), 'a');
      await a.write('\n' + JSON.stringify(m) + '\n'); await a.datasync(); // a linha nova na frente: a anterior pode ter sido cortada
      this.lista.push(m); this.erro = null;
    } catch (e) { this.erro = { t: m.t, motivo: e.message }; } finally { await a?.close().catch(() => {}); }
  }
}

export function lerMarcas(pasta) {
  let s; try { s = readFileSync(path.join(pasta, NOME), 'utf8'); } catch { return []; }
  return s.split('\n').flatMap((x) => { try { const m = JSON.parse(x); return typeof m?.t === 'number' ? [m] : []; } catch { return []; } }).sort((a, b) => a.t - b.t);
}
