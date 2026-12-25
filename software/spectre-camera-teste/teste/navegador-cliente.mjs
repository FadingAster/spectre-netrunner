// Faz o papel da página visor.html: liga no receptor, espera um quadro-chave e grava os quadros em H.264 (teste).
//   node navegador-cliente.mjs <porta> <saida.h264> [ligar depois de N ms]
import fs from 'node:fs';
const [, , porta, saida, espera = '0'] = process.argv, base = `http://127.0.0.1:${porta}`;
await new Promise((r) => setTimeout(r, Number(espera)));
// Outro site aberto no navegador não pode puxar nem derrubar o vídeo.
const intruso = await fetch(base + '/video', { headers: { 'Sec-Fetch-Site': 'cross-site' } });
console.log('outro site: ' + intruso.status);
await intruso.body?.cancel();
const pagina = await (await fetch(base + '/')).text();
console.log('página: ' + (pagina.includes('VideoDecoder') ? 'ok' : 'NÃO'));
const t0 = Date.now(), h = fs.openSync(saida, 'w');
let resto = Buffer.alloc(0), comecou = false, n = 0;
const video = await fetch(base + '/video');
console.log('ligada');
for await (const p of video.body) {
  resto = Buffer.concat([resto, p]);
  while (resto.length >= 24 && resto.length >= 24 + resto.readUInt32LE(4)) {
    const d = resto.subarray(24, 24 + resto.readUInt32LE(4));
    if (!comecou && d.includes(Buffer.from([0, 0, 1, 0x65]))) { comecou = true; console.log('quadro-chave em ' + (Date.now() - t0) + ' ms'); }
    if (comecou) { fs.writeSync(h, d); n++; }
    resto = resto.subarray(24 + d.length);
  }
}
console.log(`quadros ${n}`);
