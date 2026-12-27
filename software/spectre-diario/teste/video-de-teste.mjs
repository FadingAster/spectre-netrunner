// Um vídeo em que cada quadro traz o próprio número desenhado em barras, para conferir qual quadro está na tela.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const FFMPEG = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe', FPS = 30, BITS = 12;
const dois = (n) => String(n).padStart(2, '0');
export const sessao = (t) => { const d = new Date(t); return `wifi-${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}-${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}`; };

/** Põe em raiz o que o app deixa no celular e a cópia leve do pós-voo. zeroNs: hora do primeiro quadro no relógio da câmera (BigInt). estraga: a cópia leve não abre. */
export function filmar(raiz, abriu, nome, { zeroNs, seg, estraga = false }) {
  const o = path.join(raiz, 'dia', 'original', sessao(abriu)), l = path.join(raiz, 'dia', 'leve', sessao(abriu)); fs.mkdirSync(o, { recursive: true }); fs.mkdirSync(l, { recursive: true }); const n = Math.round(seg * FPS);
  fs.writeFileSync(path.join(o, nome + '-h264-p001.mp4'), 'x'); fs.writeFileSync(path.join(o, nome + '-pedacos.csv'), `arquivo,primeiro_us,ultimo_us,quadros\n${nome}-h264-p001.mp4,0,${Math.round(((n - 1) / FPS) * 1e6)},${n}\n`);
  if (zeroNs !== undefined) fs.writeFileSync(path.join(o, nome + '-quadros.csv'), 'quadro,inicio_ns\n' + Array.from({ length: n }, (_, i) => `${i},${zeroNs + BigInt(Math.round((i / FPS) * 1e9))}`).join('\n') + '\n');
  const leve = path.join(l, nome + '.mp4'); if (estraga) { fs.writeFileSync(leve, 'isto não é um vídeo'); return; }
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=black:s=${BITS}x2:r=${FPS}:d=${seg},format=gray,geq=lum='16+219*mod(floor(N/pow(2,X)),2)',scale=${BITS * 32}:216:flags=neighbor,setsar=1`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-g', '30', '-movflags', '+faststart', leve]);
}
/** O número do quadro que o Edge está mostrando. */
export const quadroNaTela = (e) => e.v(`(()=>{const v=document.querySelector('#rever video'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext('2d');x.drawImage(v,0,0);let n=0;for(let b=0;b<${BITS};b++)if(x.getImageData(b*32+16,c.height/2,1,1).data[0]>127)n+=2**b;return n})()`);
