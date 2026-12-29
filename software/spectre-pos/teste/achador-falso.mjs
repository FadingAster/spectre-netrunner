// No lugar de achar/achar.py nos testes: amarelo é pessoa, azul é cachorro. SPECTRE_ACHADOR_MS: demora por imagem. SPECTRE_ACHADOR_LOG: um risco por imagem.
import { appendFileSync } from 'node:fs';
const N = +process.argv[2], L = 512, UM = L * L * 3, espera = +(process.env.SPECTRE_ACHADOR_MS ?? 0), diz = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const CORES = [[1, (r, g, b) => r > 170 && g > 170 && b < 100], [18, (r, g, b) => r < 90 && g < 90 && b > 150]];
let junto = []; let n = 0; diz({ pronto: 1 });
for await (const d of process.stdin) {
  junto.push(d); n += d.length; if (n < N * UM) continue; const tudo = Buffer.concat(junto), b = tudo.subarray(0, N * UM), r = []; junto = [tudo.subarray(N * UM)]; n -= N * UM;
  for (let i = 0; i < N; i++) for (const [c, eh] of CORES) {
    const visto = new Uint8Array(L * L), cor = (k) => !visto[k] && eh(b[i * UM + k * 3], b[i * UM + k * 3 + 1], b[i * UM + k * 3 + 2]);
    for (let k = 0; k < L * L; k++) if (cor(k)) { // uma mancha: os pontos da mesma cor que se encostam
      let x0 = L, y0 = L, x1 = -1, y1 = -1; const vai = [k]; visto[k] = 1;
      while (vai.length) { const q = vai.pop(), x = q % L, y = (q - x) / L; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [z, ok] of [[q - 1, x > 0], [q + 1, x < L - 1], [q - L, y > 0], [q + L, y < L - 1]]) if (ok && cor(z)) { visto[z] = 1; vai.push(z); } }
      if (x1 - x0 > 2 && y1 - y0 > 2) r.push([i, c, 0.9 - i / 100, x0 / L, y0 / L, (x1 + 1 - x0) / L, (y1 + 1 - y0) / L]);
    }
  }
  r.push([0, 62, 0.99, 0.1, 0.1, 0.1, 0.1], [0, 1, 0.45, 0.8, 0.1, 0.05, 0.05]); // uma cadeira, e uma pessoa duvidosa: não contam
  if (espera) await new Promise((ok) => setTimeout(ok, espera)); if (process.env.SPECTRE_ACHADOR_LOG) appendFileSync(process.env.SPECTRE_ACHADOR_LOG, '|'); diz(r);
}
