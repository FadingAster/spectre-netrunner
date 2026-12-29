// Um evento com gravações de verdade (pequenas), como o app as deixa. Cada quadro traz o próprio número em barras, na metade de baixo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ffmpeg } from '../lib/video.mjs';

export const FPS = 30, BITS = 12;
/** Grava em pasta/<sessao>/<nome>-h264.mp4, 640x360. zero: hora do primeiro quadro no relógio da câmera (s). Sem giroscópio. */
export function gravacao(pasta, sessao, nome, { seg = 12, zero = 1000, som = false } = {}) {
  const d = join(pasta, sessao), n = Math.round(seg * FPS); mkdirSync(d, { recursive: true });
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=640x180:r=${FPS}:d=${seg},format=gray[a];color=black:s=${BITS}x1:r=${FPS}:d=${seg},format=gray,geq=lum='16+219*mod(floor(N/pow(2,X)),2)',scale=640:180:flags=neighbor[b];[a][b]vstack,setsar=1`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-g', '30', join(d, nome + '-h264.mp4')]);
  writeFileSync(join(d, nome + '-quadros.csv'), 'quadro,inicio_ns\n' + Array.from({ length: n }, (_, i) => `${i},${Math.round((zero + i / FPS) * 1e9)}`).join('\n') + '\n');
  if (som) { const hz = 48000, b = Buffer.alloc(44 + hz * seg * 2); b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(hz, 24); b.writeUInt32LE(hz * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(b.length - 44, 40); for (let i = 0; i < hz * seg; i++) b.writeInt16LE(6000 * Math.sin((2 * Math.PI * 440 * i) / hz), 44 + 2 * i); writeFileSync(join(d, nome + '-som.wav'), b); }
  return n;
}
/** O número do quadro, lido dos pontos de uma linha: ler(x de 0 a 1) devolve o brilho. */
export const numero = (ler) => { let n = 0; for (let b = 0; b < BITS; b++) if (ler((b + 0.5) / BITS) > 127) n += 2 ** b; return n; };
