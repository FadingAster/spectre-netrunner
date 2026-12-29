// Um vídeo de 14 s em que se sabe quem aparece, quando e onde. Amarelo é pessoa e azul é cachorro para teste/achador-falso.mjs.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ffmpeg } from '../lib/video.mjs';

export const L = 1920, A = 1080, TEMPO = 14;
export const QUEM = [ // cor, x, y, largura, altura, de, até (s)
  ['yellow', 930, 520, 60, 60, 1.5, 4.5],   // no meio da imagem: está em todos os pedaços
  ['yellow', 200, 100, 40, 80, 3.5, 4.5],   // outra ao mesmo tempo
  ['yellow', 1500, 200, 60, 60, 9.5, 20],   // 5 s depois: outro momento, até o fim
  ['blue', 1700, 900, 80, 60, 5.5, 6.5]];
export function videoDeAchar(pasta, sessao, nome, chaves = 30) {
  const d = join(pasta, sessao); mkdirSync(d, { recursive: true });
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=0x606060:s=${L}x${A}:r=30:d=${TEMPO},${QUEM.map(([c, x, y, w, h, de, ate]) => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${c}:t=fill:enable='between(t,${de},${ate})'`).join(',')}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-g', String(chaves), '-keyint_min', String(chaves), '-sc_threshold', '0', join(d, nome + '-h264.mp4')]);
}
