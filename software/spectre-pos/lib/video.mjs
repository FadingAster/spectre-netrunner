// Lê o vídeo com o FFmpeg e mede o giro da câmera quadro a quadro, só pela imagem.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { Fluxo } from './fluxo.mjs';

const PASTA = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/';
export const ffmpeg = existsSync(PASTA + 'ffmpeg.exe') ? PASTA + 'ffmpeg.exe' : 'ffmpeg';
export const ffprobe = existsSync(PASTA + 'ffprobe.exe') ? PASTA + 'ffprobe.exe' : 'ffprobe';

const rodando = new Set(); let parado = false;
/** Guarda o programa enquanto ele roda, para pararProgramas() o alcançar. */
export function vigiar(p) { if (parado) p.kill(); rodando.add(p); const saiu = () => rodando.delete(p); p.on('close', saiu); p.on('error', saiu); return p; }
/** Termina o que estiver rodando e não deixa começar mais nada. Quem esperava recebe um erro e limpa o que deixou pela metade. */
export function pararProgramas() { parado = true; for (const p of rodando) p.kill(); }

/** Roda um programa e devolve o que ele escreveu; erro se ele falhar. */
export function rodar(prog, args, { aoReceber } = {}) {
  return new Promise((ok, falha) => {
    if (parado) return falha(new Error('parado'));
    const p = vigiar(spawn(prog, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })), saida = []; let erro = '';
    p.stdout.on('data', d => aoReceber ? aoReceber(d, p) : saida.push(d)); p.stderr.on('data', d => { erro = (erro + d).slice(-4000); });
    p.on('error', falha); p.on('close', c => c === 0 ? ok(Buffer.concat(saida)) : falha(new Error(`${prog.split('/').pop()} terminou com ${c}: ${erro.trim().slice(-600)}`)));
  });
}

/** Lê o vídeo com a ajuda da placa de vídeo; se der errado, de novo só com o processador. A placa às vezes some por um instante, e um vídeo bom passaria por estragado. */
export async function comPlaca(faz) { try { return await faz(['-hwaccel', 'auto']); } catch (e) { if (parado) throw e; return faz([]); } }

/** Tamanho, taxa e instante de cada quadro (s, contados do primeiro). */
export async function dadosDoVideo(arquivo) {
  const j = JSON.parse(await rodar(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,codec_name:packet=pts_time,flags', '-of', 'json', arquivo]));
  const s = j.streams?.[0]; if (!s) throw new Error('não achei vídeo em ' + arquivo);
  const t = Float64Array.from((j.packets ?? []).map(p => +p.pts_time).filter(Number.isFinite)).sort(), [a, b] = s.avg_frame_rate.split('/').map(Number);
  const chaves = (j.packets ?? []).filter(p => p.flags?.startsWith('K')).map(p => +p.pts_time - t[0]).sort((a, b) => a - b); // quadros inteiros: dá para cortar neles sem recomprimir
  return { largura: s.width, altura: s.height, fps: a / b, codec: s.codec_name, t: t.map(v => v - t[0]), chaves };
}

/** Só largura e altura: não lê o arquivo inteiro. */
export async function tamanhoDoVideo(arquivo) { const [largura, altura] = (await rodar(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', arquivo])).toString().split(',').map(Number); return { largura, altura }; }

/** Onde faltou quadro: [{ em: segundo do último quadro bom, quantos }]. O primeiro meio segundo fica de fora: a câmera sempre pula algum ao arrancar. */
export function perdas(t) {
  if (t.length < 3) return []; const d = Array.from(t).slice(1).map((v, i) => v - t[i]), passo = d.toSorted((a, b) => a - b)[d.length >> 1];
  return d.flatMap((v, i) => v > passo * 1.5 && t[i] - t[0] >= 0.5 ? [{ em: t[i], quantos: Math.round(v / passo) - 1 }] : []);
}

/** Giro da câmera entre quadros, no vídeo todo ou só de `de` a `ate` (s). `focal` em pixels do vídeo original. Devolve { t, y } para lib/compara.mjs. */
export async function medirImagem(arquivo, dados, focal, { largura = 320, de = 0, ate = Infinity } = {}) {
  const L = largura, A = Math.round(dados.altura * L / dados.largura / 2) * 2, tam = L * A; let giros;
  const meio = 0.5 / dados.fps, i0 = Math.max(0, dados.t.findIndex(t => t >= de - meio)), t = dados.t.filter((x, i) => i >= i0 && x < ate - meio), corte = i0 || t.length < dados.t.length ? ['-ss', Math.max(0, t[0] - meio).toFixed(6), '-t', (t.at(-1) - t[0] + 2 * meio).toFixed(6)] : [];
  await comPlaca(placa => { const fl = new Fluxo(L, A, focal * L / dados.largura); let resto = Buffer.alloc(0); giros = [];
  return rodar(ffmpeg, ['-hide_banner', '-loglevel', 'error', ...placa, ...corte, '-i', arquivo, '-map', '0:v:0', '-an', '-fps_mode', 'passthrough', '-vf', `scale=${L}:${A}:flags=area,format=gray`, '-f', 'rawvideo', '-'], {
    aoReceber: d => { resto = resto.length ? Buffer.concat([resto, d]) : d; let p = 0; for (; resto.length - p >= tam; p += tam) giros.push(fl.proximo(resto.subarray(p, p + tam))); resto = resto.subarray(p); } }); });
  const n = Math.min(giros.length, t.length); if (n < 2) throw new Error('o vídeo não tem quadros suficientes'); if (t.length - n > 1) throw new Error(`li ${giros.length} quadros, mas o vídeo tem ${t.length} nesse trecho`);
  const y = new Float64Array(3 * (n - 1)).fill(NaN); for (let i = 1; i < n; i++) if (giros[i]) y.set(giros[i], 3 * (i - 1));
  return { t: t.slice(0, n), y };
}

/** Quanto a imagem treme: raiz da média do giro rápido por quadro (rad), sem o movimento lento. */
export function tremorDaImagem({ t, y }) {
  const n = y.length / 3, meia = Math.max(1, Math.round(0.25 * n / (t[n] - t[0]))); let s = 0, k = 0;
  for (let i = 0; i < n; i++) { if (Number.isNaN(y[3 * i])) continue; k++; for (let a = 0; a < 3; a++) { let m = 0, c = 0; for (let j = Math.max(0, i - meia); j <= Math.min(n - 1, i + meia); j++) if (!Number.isNaN(y[3 * j + a])) { m += y[3 * j + a]; c++; } s += (y[3 * i + a] - m / c) ** 2; } }
  return Math.sqrt(s / k);
}
