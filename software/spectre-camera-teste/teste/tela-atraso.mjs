// Spectre: mede no Windows quanto tempo passa do último pacote de um quadro até ele aparecer na tela, com o ffplay e
// com o visor, usando a mesma régua (pc/visor/medidor.c). Abre janelas de vídeo por ~12 s cada. Não precisa de celular.
//
//   node teste/tela-atraso.mjs [--fps 120] [--segundos 9] [--hevc] [ffplay] [navegador] [visor] ["visor:--desenho opengl"] ...
//   node teste/tela-atraso.mjs pagina tela tela:aberta     só o vídeo x tela da estação fechada x com tudo aberto
//   node teste/tela-atraso.mjs --segundos 14 tela:drone       com o drone simulado, que arma no meio: painel e depois vídeo inteiro
//
// O vídeo tem um quadrado no centro que troca de claro para escuro a cada 31 quadros. Não inclui o tempo de o painel
// acender os pontos nem nada do celular.
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirEdge } from './edge.mjs';
import { Celular } from './celular-falso.mjs';
import { Fluxo, lerQuadros } from './rtp-falso.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), PC = path.join(AQUI, '..', 'pc');
const arg = process.argv.slice(2);
const tirar = (n, p) => { const i = arg.indexOf(n); return i < 0 ? p : arg.splice(i, 2)[1]; };
const FPS = Number(tirar('--fps', 120)), SEG = Number(tirar('--segundos', 9));
const iH = arg.indexOf('--hevc'), HEVC = iH >= 0 && !!arg.splice(iH, 1);
const casos = arg.length ? arg : ['ffplay', 'visor'];
// O vídeo sai um pouco mais devagar que o nominal: no ritmo exato da tela, as trocas cairiam sempre nos mesmos dois
// pontos da varredura e a mediana mudaria de uma rodada para outra.
const PERIODO = (1e9 / FPS) * 1.0037;
const TROCA = 31, PORTA = 5900, TITULO = 'Spectre - video de pilotar';
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-tela-'));
const BIN = 'C:\\Tools\\ffmpeg-master-latest-win64-gpl\\bin\\';
const agora = () => process.hrtime.bigint();

const arq = path.join(T, 'v');
execFileSync(BIN + 'ffmpeg.exe', ['-v', 'error', '-f', 'lavfi', '-i', `testsrc2=size=1280x720:rate=${FPS}`, '-t', String(SEG), '-vf',
  `drawbox=x=340:y=160:w=600:h=400:color=black:t=fill,drawbox=x=340:y=160:w=600:h=400:color=white:t=fill:enable='gte(mod(n,${2 * TROCA}),${TROCA})',format=yuv420p`,
  ...(HEVC ? ['-c:v', 'libx265', '-preset', 'ultrafast', '-x265-params', 'bframes=0:aud=1:slices=1:log-level=error'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'zerolatency', '-x264-params', 'slices=1:sliced-threads=0:aud=1']),
  '-bf', '0', '-g', String(FPS), '-b:v', '10M', '-f', HEVC ? 'hevc' : 'h264', arq]);

const quadros = lerQuadros(fs.readFileSync(arq), HEVC);

async function medir(caso) {
  const [quem, op = ''] = caso.split(/:(.*)/s), pagina = quem === 'pagina' || quem === 'tela';
  const cel = quem === 'tela' ? await Celular.abrir(PORTA + 9, PORTA + 4) : null;
  const rx = spawn('node', [path.join(PC, 'receber.mjs'), '--porta', String(PORTA), ...(HEVC ? ['--hevc'] : []), '--segundos', String(SEG + (pagina ? 7 : quem === 'navegador' ? 6 : 4)),
    ...(quem === 'visor' ? ['--visor', path.join(PC, 'visor', 'saida', 'visor.exe'), '--visor-opcoes', op] : []),
    ...(quem === 'navegador' || pagina ? ['--visor', 'navegador'] : []),
    ...(pagina ? ['--sem-video'] : []), ...(cel ? ['--comandos', '--porta-celular', String(PORTA + 9)] : []), ...(op === 'drone' ? ['--elrs', 'simulado'] : [])]);
  let saida = '', marcas = [], erros = '';
  rx.stdout.on('data', (x) => (saida += x)); rx.stderr.on('data', (x) => (erros += x));
  const fimRx = new Promise((r) => rx.on('exit', r));
  await new Promise((r) => setTimeout(r, quem === 'navegador' ? 3000 : 1200));
  // As três páginas são abertas do mesmo jeito, para a diferença entre elas ser só a tela.
  const e = pagina ? await abrirEdge(`http://127.0.0.1:${PORTA + 3}/`, PORTA + 8, { visivel: true }) : null;
  if (cel) for (let i = 0; i < 50 && await e.v('document.getElementById("ui").hidden'); i++) await new Promise((r) => setTimeout(r, 100));
  if (op === 'aberta') await e.tecla('Tab');
  await e?.v("window.__vistas=[];new MutationObserver(()=>{const c=document.body.className;if(__vistas.at(-1)?.[1]!==c)__vistas.push([Date.now(),c])}).observe(document.body,{attributes:true,attributeFilter:['class']})");
  const s = dgram.createSocket('udp4');
  await new Promise((r) => s.bind(0, '127.0.0.1', r));
  const med = spawn(path.join(PC, 'visor', 'saida', 'medidor.exe'), [TITULO, String(SEG + 0.5)]);
  let resto = '';
  med.stderr.on('data', (x) => (erros += x));
  med.stdout.on('data', (x) => { const l = (resto + x).split('\n'); resto = l.pop(); for (const y of l) { const z = y.trim().split(' '); if (z[0] === 'M') marcas.push([BigInt(z[1]), z[2] === '1']); } });
  const enviado = [];
  const t0 = agora() + 50_000_000n, relogio0 = Date.now() + 50;
  const fluxo = new Fluxo({ hevc: HEVC });
  await new Promise((pronto) => {
    let k = 0;
    const passo = () => {
      while (k < quadros.length && agora() >= t0 + BigInt(Math.round(k * PERIODO))) {
        const p = fluxo.pacotes(quadros[k], Math.round((k * 90000) / FPS));
        for (const x of p) s.send(x, PORTA, '127.0.0.1');
        enviado[k++] = agora();
      }
      if (k < quadros.length) setImmediate(passo); else pronto();
    };
    passo();
  });
  if (e) console.log(`   na página: ${await e.v("document.body.className + ' | aviso: ' + document.getElementById('espera').textContent")}`);
  const vistas = await e?.v('window.__vistas') ?? [];
  await fimRx;
  med.kill(); s.close(); cel?.fechar(); await e?.fechar();
  const at = [], lentas = [];
  let trocas = 0;
  for (let k = TROCA; k < quadros.length; k += TROCA) {
    if (enviado[k] - t0 < 2_000_000_000n) continue; // partida
    trocas++;
    const claro = (k / TROCA) % 2 === 1, m = marcas.find(([t, c]) => c === claro && t > enviado[k] && t - enviado[k] < 230_000_000n);
    if (m) { at.push(Number(m[0] - enviado[k]) / 1e6); if (at.at(-1) > 40) lentas.push(`${at.at(-1).toFixed(0)} ms aos ${(Number(enviado[k] - t0) / 1e9).toFixed(1)} s`); }
  }
  at.sort((a, b) => a - b);
  const q = (p) => at[Math.min(at.length - 1, Math.floor(at.length * p))]?.toFixed(1) ?? '?';
  if (!at.length) process.exitCode = 1;
  console.log(`${caso.padEnd(34)} trocas vistas ${at.length}/${trocas} | até a tela: média ${at.length ? (at.reduce((x, y) => x + y, 0) / at.length).toFixed(1) : '?'} ms, mediana ${q(0.5)}, mín ${q(0)}, 95% ${q(0.95)}, máx ${q(1)}`);
  if (lentas.length || vistas.length) console.log(`   acima de 40 ms: ${lentas.join(', ') || 'nenhuma'} | a tela mudou de vista: ${vistas.map(([q, c]) => `${((q - relogio0) / 1000).toFixed(1)} s (${c || 'voando'})`).join(', ') || 'não'}`);
  const v = saida.match(/"visor":(\{.*?\}\})/);
  if (v) console.log('   visor: ' + v[1]);
  if (process.env.VERBOSO || at.length < trocas * 0.8) console.log(erros.split('\n').slice(0, 8).join('\n'));
}
console.log(`${quadros.length} quadros, ${FPS} fps, ${HEVC ? 'H.265' : 'H.264'}`);
for (const c of casos) { await medir(c); if (process.exitCode) break; } // sem nenhuma troca vista, algo cobre a janela
fs.rmSync(T, { recursive: true, force: true });
