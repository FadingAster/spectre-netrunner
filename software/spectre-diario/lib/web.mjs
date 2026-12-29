// O que as páginas locais do Spectre (Diário e Gravações) usam igual no servidor.
import fs from 'node:fs';
import { spawn } from 'node:child_process';

/** Abre com o programa padrão do computador. */
export function abrirArquivo(f) { const [c, a] = process.platform === 'win32' ? ['explorer.exe', [f]] : ['xdg-open', [f]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); }

/** Entrega o vídeo no pedaço que o navegador pedir: sem isso ele não consegue pular para outro instante. */
export function mandarVideo(q, r, arquivo) {
  const total = fs.statSync(arquivo).size, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? ''), pediu = m && (m[1] || m[2]);
  const de = !pediu ? 0 : m[1] ? +m[1] : Math.max(0, total - +m[2]), ate = pediu && m[1] && m[2] ? Math.min(+m[2], total - 1) : total - 1;
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  if (de > ate) { r.writeHead(416, { ...h, 'Content-Range': 'bytes */' + total }); r.end(); return; }
  r.writeHead(pediu ? 206 : 200, { ...h, 'Content-Length': ate - de + 1, ...(pediu ? { 'Content-Range': `bytes ${de}-${ate}/${total}` } : {}) });
  const s = fs.createReadStream(arquivo, { start: de, end: ate }); s.on('error', () => r.destroy()); r.on('close', () => s.destroy()); s.pipe(r);
}

/** Outro site aberto no mesmo navegador não pode ler nada daqui nem mexer em nada. */
export const deFora = (q, servidor) => q.headers.host !== `127.0.0.1:${servidor.address()?.port}` || !['same-origin', 'none', undefined].includes(q.headers['sec-fetch-site']);
export const json = (r, codigo, o) => { r.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); };
export const corpo = (q, max) => new Promise((ok, ruim) => { const p = []; let n = 0; q.on('data', (d) => { n += d.length; if (n > max) { ruim(new Error('grande demais')); q.destroy(); } else p.push(d); }); q.on('end', () => ok(Buffer.concat(p))); q.on('error', ruim); });
