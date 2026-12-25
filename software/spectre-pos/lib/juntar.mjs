// Emenda os pedaços que o app gravou (GravadorPedacos.java) num vídeo só, sem recomprimir. Não apaga nada da gravação.
import { existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dadosDoVideo, ffmpeg, rodar } from './video.mjs';

const PEDACO = /^(.+)-(hevc|h264)-p(\d{3,})\.mp4(\.parcial)?$/;

/** Nomes das gravações em pedaços que há na pasta. */
export const gravacoes = pasta => [...new Set(readdirSync(pasta).map(f => PEDACO.exec(f)?.[1]).filter(Boolean))].sort();

/**
 * Devolve { arquivo, quadros, incompleto }. `incompleto` = a gravação não terminou direito (faltou energia ou o app caiu)
 * e o último pedaço, de no máximo ~10 s, ficou de fora.
 */
export async function juntar(pasta, nome, saida) {
  const todos = readdirSync(pasta).map(f => ({ f, m: PEDACO.exec(f) })).filter(x => x.m?.[1] === nome).map(({ f, m }) => ({ f, n: +m[3], parcial: !!m[4] }));
  const prontos = todos.filter(x => !x.parcial).sort((a, b) => a.n - b.n); if (!prontos.length) throw new Error(`nenhum pedaço pronto de ${nome} em ${pasta}`);
  prontos.forEach((x, i) => { if (x.n !== i + 1) throw new Error(`falta o pedaço p${String(i + 1).padStart(3, '0')} de ${nome}`); });
  const lista = join(pasta, nome + '-pedacos.csv'), anotado = new Map(!existsSync(lista) ? [] : readFileSync(lista, 'utf8').split(/\r?\n/).map(l => l.split(',')).filter(c => c.length === 4 && /^\d+$/.test(c[3])).map(c => [c[0], +c[1]]));
  const temp = mkdtempSync(join(tmpdir(), 'spectre-junta-')), txt = join(temp, 'lista.txt'), parcial = resolve(saida) + '.parcial.mp4';
  try {
    const dados = await Promise.all(prontos.map(x => dadosDoVideo(join(pasta, x.f)))), quadros = dados.reduce((s, d) => s + d.t.length, 0);
    // A duração de cada um vem do instante em que o seguinte começa. Assim um quadro pulado na emenda não adianta o resto.
    const linhas = prontos.flatMap((x, i) => {
      const a = anotado.get(x.f), b = anotado.get(prontos[i + 1]?.f), d = a !== undefined && b !== undefined ? (b - a) / 1e6 : dados[i].t.at(-1) + 1 / dados[i].fps;
      return [`file '${resolve(pasta, x.f).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`, `duration ${d.toFixed(6)}`];
    });
    writeFileSync(txt, 'ffconcat version 1.0\n' + linhas.join('\n') + '\n');
    await rodar(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', txt, '-map', '0:v:0', '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart', parcial]);
    const junto = (await dadosDoVideo(parcial)).t.length; if (junto !== quadros) throw new Error(`o vídeo junto tem ${junto} quadros, mas os pedaços somam ${quadros}`);
    renameSync(parcial, resolve(saida)); return { arquivo: resolve(saida), quadros, incompleto: todos.some(x => x.parcial) };
  } finally { rmSync(temp, { recursive: true, force: true }); rmSync(parcial, { force: true }); }
}
