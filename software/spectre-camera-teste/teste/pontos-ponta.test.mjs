// Ponta a ponta no PC: o vídeo de um mundo inventado, com uma bola vermelha na casa e uma azul numa marca, passa pela estação
// até um Edge escondido. O ponto desenhado tem de cair em cima da bola, com a câmera girando.
//   node --test teste/pontos-ponta.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Montador, Navegador } from '../pc/visor.mjs';
import { Estacao } from '../pc/estacao.mjs';
import { Voo } from '../pc/voo.mjs';
import { pacotes } from '../pc/voo-simulado.mjs';
import { Marcas } from '../../spectre-diario/lib/marcas.mjs';
import { abrirEdge, EDGE } from './edge.mjs';
import { Fluxo, lerQuadros } from './rtp-falso.mjs';
import { FOCAL, celular, olhar } from './mundo-falso.mjs';

const FFMPEG = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe', P = 6980, L = 640, A = 360, FPS = 60, SEG = 10, NORTE = 73;
const pular = !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg';
const CASA = { lat: -10, lon: -20 }, lugar = ([e, n]) => ({ lat: CASA.lat + n / 111_194.93, lon: CASA.lon + e / (111_194.93 * Math.cos(CASA.lat * Math.PI / 180)) }), MARCA = [25, 30, 25];

/** O drone em t (s): 1 s parado no chão, depois em círculo de 80 m em volta da casa, a 10 m/s e 30 m de altura, balançando a câmera a até 88 graus por segundo. */
function drone(t) {
  if (t < 1) return { onde: [0, 0, 0], proa: 0, sobe: 0, tomba: 0, kmh: 0, curso: 0 };
  const a = 0.125 * (t - 1), onde = [80 * Math.sin(a), -80 * Math.cos(a), 30], s = 2 * Math.PI * 0.4 * (t - 1);
  return { onde, proa: ((-a * 180 / Math.PI + 35 * Math.sin(s)) % 360 + 360) % 360, sobe: -15 + 8 * Math.sin(s * 0.7), tomba: 12 * Math.sin(s * 0.9), kmh: 36, curso: ((90 - a * 180 / Math.PI) + 360) % 360 };
}

/** O vídeo: céu, chão e as duas bolas, pintados pela conta de mundo-falso.mjs. */
async function filmar() {
  const ff = spawn(FFMPEG, ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${L}x${A}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-bf', '0', '-g', '60', '-crf', '20', '-x264-params', 'aud=1:slices=1:repeat-headers=1', '-f', 'h264', '-'], { stdio: ['pipe', 'pipe', 'inherit'] }), partes = [];
  ff.stdout.on('data', (d) => partes.push(d)); const fim = new Promise((r) => ff.stdout.on('end', r));
  for (let k = 0; k < SEG * FPS; k++) {
    const d = drone(k / FPS), q = Buffer.alloc(L * A * 1.5, 128), alto = olhar([1000 * Math.sin(d.proa * Math.PI / 180), 1000 * Math.cos(d.proa * Math.PI / 180), 0], d.proa, d.sobe, d.tomba)?.y ?? 0.5;
    for (let y = 0; y < A; y++) q.fill(y / A < alto ? 170 : 90, y * L, (y + 1) * L);
    for (const [onde, u, v] of [[[0, 0, 0], 100, 235], [MARCA, 235, 105]]) {
      const c = d.onde[2] && olhar(onde.map((x, i) => x - d.onde[i]), d.proa, d.sobe, d.tomba); if (!c) continue;
      const cx = c.x * L, cy = c.y * A, R = 14;
      for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(A, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(L, cx + R); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < R) { q[y * L + x] = 90; const i = (y >> 1) * (L / 2) + (x >> 1); q[L * A + i] = u; q[L * A * 1.25 + i] = v; }
    }
    if (!ff.stdin.write(q)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await fim; return lerQuadros(Buffer.concat(partes), false);
}

test('o ponto cai em cima do lugar, com a câmera girando; P esconde, M guarda o lugar', { skip: pular, timeout: 60_000 }, async (t) => {
  const quadros = await filmar(); assert.equal(quadros.length, SEG * FPS);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-pontos-')), voo = new Voo({}), estacao = new Estacao({ voo, marcas: new Marcas(tmp) });
  const v = new Navegador(P, { hevc: false, abrir: false, aoMedir: () => {}, tela: () => estacao.tela(), aoComando: (c) => estacao.comando(c) }); let n = 0;
  const montador = new Montador((cargas, ts, rumo) => { if (v.quadro(n, cargas, 0n, estacao.pontos(rumo))) n++; });
  const e = await abrirEdge(`http://127.0.0.1:${P}/`, P + 1); t.after(async () => { await e.fechar(); v.servidor.close(); v.servidor.closeAllConnections(); fs.rmSync(tmp, { recursive: true, force: true }); });
  // Em cada quadro desenhado, a página acha as bolas pela cor e compara o meio delas (a mediana: as letras têm franjas coloridas) com o ponto que acabou de desenhar.
  await e.v(`(()=>{window.medidas3d=[];let k=0;Object.defineProperty(window,'pontosNaTela',{get(){return this._p},set(l){this._p=l;if(++k%4||!l.length)return;const c=document.getElementById('tela'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height;
    const bola=(sim)=>{const X=[],Y=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(sim(d[i],d[i+1],d[i+2])){X.push(x);Y.push(y)}}if(X.length<450)return null;X.sort((a,b)=>a-b);const m=[X[X.length>>1]+.5,Y[Y.length>>1]+.5];return m[0]>16&&m[0]<W-16&&m[1]>16&&m[1]<H-16?m:null};
    const cor={casa:bola((r,g,b)=>r>150&&g<100&&b<100),marca:bola((r,g,b)=>b>150&&r<110&&g<110)};for(const p of l)medidas3d.push([p.tipo,p.x*W,p.y*H,cor[p.tipo],p.seta??null,p.metros])}})})()`);
  const fl = new Fluxo(), cel = (s) => { const d = drone(s); return { q: celular(d.proa + NORTE + s * 0.2, d.sobe, d.tomba, 1), focal: FOCAL, quartos: 1 }; };
  // A controladora fala pelo ELRS: a direção 10 vezes por segundo, 80 ms atrasada; a posição 5 vezes, 60 ms atrasada, de metro em metro e meio.
  const falar = (s, armado) => { const d = drone(Math.max(0, s - 0.06)), p = lugar(d.onde), a = drone(Math.max(0, s - 0.08)); return pacotes({ v: 24, a: 10, mah: 100, pct: 80, lq: 100, dbm: -50, ...p, alt: 0, baro: d.onde[2], kmh: d.kmh, rumo: d.curso, sats: 14, modo: armado ? 'ACRO' : 'ACRO*', proa: a.proa }); };
  for (const b of falar(0, false)) voo.bytes(b, Date.now()); for (const b of falar(0, true)) voo.bytes(b, Date.now());
  const m = lugar(MARCA); estacao.marcas.marcar({ t: Date.now(), cel: null, filmando: false, ...m, altura: MARCA[2] });
  const t0 = Date.now(); let k = 0, disse = 0, foto = false, apertou = false;
  while (k < quadros.length) {
    const s = (Date.now() - t0) / 1000;
    if (s * 10 >= disse) { const l = falar(s, true); for (const [i, b] of l.entries()) if (i === 4 || disse % 2 === 0) voo.bytes(b, Date.now()); disse++; }
    if (s * FPS >= k) { for (const p of fl.pacotes(quadros[k], k * 1500, k % 60 === 0, cel(k / FPS))) montador.pacote(p); k++; } else await new Promise((r) => setTimeout(r, 2));
    if (process.env.SPECTRE_FOTOS && !foto && s > 4.6) { foto = true; e.foto(path.join(process.env.SPECTRE_FOTOS, '20-pontos.png')); }
    if (!apertou && s > 8.5) { apertou = true; e.tecla('m'); }
  }
  await new Promise((r) => setTimeout(r, 300)); const l = await e.v('medidas3d');
  for (const tipo of ['casa', 'marca']) {
    const erros = l.filter((x) => x[0] === tipo && x[3] && x[4] === null).map(([, x, y, b]) => Math.hypot(x - b[0], y - b[1])).sort((a, b) => a - b); assert.ok(erros.length > 30, `${tipo}: ${erros.length} quadros medidos`);
    const meio = erros[erros.length >> 1], pior = erros.at(-1), graus = (px) => (Math.atan(px / (FOCAL * L)) * 180 / Math.PI).toFixed(1);
    t.diagnostic(`${tipo}: ${erros.length} quadros, erro de ${meio.toFixed(1)} pontos de ${L} no meio (${graus(meio)} graus) e ${pior.toFixed(1)} no pior (${graus(pior)} graus)`); assert.ok(meio < 5 && pior < 14, `${tipo}: ${meio} e ${pior}`);
  }
  assert.ok(l.every((x) => x[3] === null || x[4] === null), 'nunca há seta com a bola na imagem');
  const ultima = estacao.marcas.lista.at(-1), [x, y] = lugar(drone(8.5).onde) ? [ultima.lat, ultima.lon] : []; assert.equal(estacao.marcas.lista.length, 2); const c = lugar(drone(8.5).onde); assert.ok(Math.hypot((x - c.lat) * 111_195, (y - c.lon) * 111_195) < 8, 'a tecla M guardou o lugar'); assert.equal(ultima.altura, 30);
  await e.tecla('p'); await new Promise((r) => setTimeout(r, 300)); assert.equal(estacao.comPontos, false); assert.deepEqual(estacao.pontos(cel(SEG)), []); assert.deepEqual(e.erros, []);
});
