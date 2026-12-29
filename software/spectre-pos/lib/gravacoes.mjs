// O que existe em cada evento, para a tela das Gravações e o pos.mjs. Só lê: quem faz vídeo é trabalho.mjs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { lerMarcas } from '../../spectre-diario/lib/marcas.mjs';
import { demora, lerAchados } from './achados.mjs';
import { lerCamera } from './camera.mjs';
import { abriu, momentos } from './marcas.mjs';
import { achar, horaDoComeco, incompleta, lugarDe } from './processo.mjs';
import { dadosDoVideo, perdas, tamanhoDoVideo } from './video.mjs';

/** Serve de nome de evento, que é também o de uma pasta? */
export const nomeServe = (n) => typeof n === 'string' && n.length <= 60 && /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(n) && !/[ .]$/.test(n);

/** Os segundos desta gravação marcados na estação (tecla M). */
export function marcados(v, todas, fim, voos) {
  const zero = horaDoComeco(v, v.camera ? lerCamera(readFileSync(v.camera, 'utf8')) : {}); return momentos(v, todas, [voos, join(voos, 'simulados')].flatMap(lerMarcas), zero, fim);
}

/** Os vídeos prontos de uma gravação: [{ de, ate, deitado, emPe }]; de e ate null = o vídeo todo; deitado e emPe = o arquivo, ou null. */
export function prontos(v, pasta) {
  const base = lugarDe(pasta, 'pronto', v.id, ''), nome = basename(base), l = new Map(), n = (s) => (s === undefined ? null : +s.replace(',', '.')); if (!existsSync(dirname(base))) return [];
  for (const f of readdirSync(dirname(base))) {
    const m = f.startsWith(nome) && /^(?:-([\d,]+)s-([\d,]+)s)?-(deitado|em-pe)\.mp4$/.exec(f.slice(nome.length)); if (!m) continue;
    const k = `${m[1]}-${m[2]}`; if (!l.has(k)) l.set(k, { de: n(m[1]), ate: n(m[2]), deitado: null, emPe: null }); l.get(k)[m[3] === 'deitado' ? 'deitado' : 'emPe'] = join(dirname(base), f);
  }
  return [...l.values()].sort((a, b) => (a.de ?? -1) - (b.de ?? -1) || a.ate - b.ate);
}

/** As gravações com alguma coisa dentro: um teste que falhou deixa arquivos de 0 byte. */
const cheias = (pasta) => achar(pasta).filter((v) => !v.video || statSync(v.video).size > 0);

export class Acervo {
  #raiz; #voos; #medidas = new Map();
  constructor(raiz, voos) { this.#raiz = raiz; this.#voos = voos; }

  pasta(evento) { const p = nomeServe(evento) ? join(this.#raiz, evento) : null; return p && existsSync(join(p, 'original')) ? p : null; }
  uma(evento, id) { const p = this.pasta(evento); return (p && cheias(p).find((v) => v.id === id)) ?? null; }

  /** O mais novo primeiro. */
  eventos() {
    if (!existsSync(this.#raiz)) return [];
    return readdirSync(this.#raiz).filter((n) => this.pasta(n)).map((nome) => ({ nome, gravacoes: cheias(this.pasta(nome)).length, t: statSync(join(this.pasta(nome), 'original')).mtimeMs })).sort((a, b) => b.t - a.t);
  }

  /** Duração, quadros por segundo e faltas vêm da cópia leve, que tem os mesmos quadros e é rápida de ler. */
  async #medir(leve, v, pasta) {
    const s = statSync(leve), k = [leve, s.size, s.mtimeMs].join('|');
    if (!this.#medidas.has(k)) {
      const d = await dadosDoVideo(leve), c = v.camera ? lerCamera(readFileSync(v.camera, 'utf8')) : {}, g = c.largura && c.altura ? c : await tamanhoDoVideo(v.video ?? lugarDe(pasta, 'trabalho', v.id, '.mp4')).catch(() => d);
      this.#medidas.set(k, { segundos: d.t.at(-1) + 1 / d.fps, fps: d.fps, largura: g.largura, altura: g.altura, faltas: perdas(d.t) });
    }
    return this.#medidas.get(k);
  }

  /** Cada gravação do evento, pronta para virar página. */
  async gravacoes(evento) {
    const pasta = this.pasta(evento); if (!pasta) return null; const todas = cheias(pasta), r = [];
    const uma = async (v) => {
      const leve = lugarDe(pasta, 'leve', v.id, '.mp4'), o = { id: v.id, nome: v.nome, abriu: abriu(v.id), giroscopio: !!v.movimento, som: !!(v.som && v.tempos), incompleta: incompleta(v), preparada: existsSync(leve), prontos: [], marcas: [], achados: null };
      if (!o.preparada) return o;
      try { Object.assign(o, await this.#medir(leve, v, pasta)); o.marcas = marcados(v, todas, o.segundos, this.#voos); o.prontos = prontos(v, pasta).map((p) => ({ ...p, deitado: !!p.deitado, emPe: !!p.emPe })); o.achados = lerAchados(pasta, v.id); o.demora = demora(o); } catch (e) { o.erro = e.message.slice(0, 200); }
      return o;
    };
    for (let i = 0; i < todas.length; i += 4) r.push(...await Promise.all(todas.slice(i, i + 4).map(uma)));
    return r;
  }
}
