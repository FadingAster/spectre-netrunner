// Rever o voo, de ponta a ponta: a estação de verdade (receber.mjs) grava um voo enquanto um celular falso acerta o relógio e filma;
// depois o Diário mostra o vídeo, e o quadro na tela tem de ser o que a câmera via naquela hora do computador.
//   node --test teste/rever-ponta.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirEdge, EDGE } from '../../spectre-camera-teste/teste/edge.mjs';
import { Celular } from '../../spectre-camera-teste/teste/celular-falso.mjs';
import { Diario } from '../lib/voos.mjs';
import { servir } from '../servidor.mjs';
import { filmar, FFMPEG, FPS, quadroNaTela } from './video-de-teste.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), P = 6950;
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 40)); } };
const relogioDoCelular = () => process.hrtime.bigint() + 42_075_110_791_955n - inicio, inicio = process.hrtime.bigint(); // ns, longe do relógio do PC

test('o quadro na tela é o que a câmera via naquele instante do voo', { skip: !(fs.existsSync(EDGE) && fs.existsSync(FFMPEG)) && 'sem o Edge ou o FFmpeg', timeout: 60_000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-rever-')), voos = path.join(tmp, 'voos'), raiz = path.join(tmp, 'videos'); t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
  const cel = await Celular.abrir(P + 9, P + 4), rx = spawn(process.execPath, [path.join(AQUI, '../../spectre-camera-teste/pc/receber.mjs'), '--visor', 'navegador', '--sem-video', '--comandos', '--elrs', 'simulado', '--porta', String(P), '--porta-celular', String(P + 9), '--voos', voos], { stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => { rx.kill(); cel.fechar(); }); let saida = ''; rx.stdout.setEncoding('utf8').on('data', (d) => { saida += d; }); await espera(() => saida.includes('Tela do receptor'), 'o receptor abriu');
  // Telemetria.java: acerta o relógio (S/R) e manda uma linha Q por quadro.
  const tele = dgram.createSocket('udp4'); let dif = 0n, ida = -1n, n = 0;
  tele.on('message', (m) => { const [, t1, t2] = m.toString().split(' ').map((x) => (/^\d+$/.test(x) ? BigInt(x) : 0n)), t3 = relogioDoCelular(); if (ida < 0n || t3 - t1 < ida) { ida = t3 - t1; dif = t2 - (t1 + t3) / 2n; } });
  const manda = setInterval(() => { const c = relogioDoCelular(); tele.send(`S ${c}`, P + 1, '127.0.0.1'); tele.send(`Q ${n} ${n * 1500} ${c} 1 1 ${c} ${c} ${c} 100 1 0 0 ${dif} ${ida}`, P + 1, '127.0.0.1'); n++; }, 50); t.after(() => { clearInterval(manda); tele.close(); });

  const pasta = path.join(voos, 'simulados'), gravado = () => { const [id] = fs.existsSync(pasta) ? fs.readdirSync(pasta) : [], f = id && path.join(pasta, id, 'voo.jsonl'); return f && fs.existsSync(f) ? { id, texto: fs.readFileSync(f, 'utf8') } : null; };
  await espera(() => /"cel":/.test(gravado()?.texto ?? ''), 'o voo começou e a estação anotou o relógio', 20_000);
  const pc = Date.now(), camera = relogioDoCelular(); // o mesmo instante nos dois relógios: o primeiro quadro do vídeo
  await new Promise((r) => setTimeout(r, 4500)); clearInterval(manda); rx.kill(); await new Promise((r) => rx.once('exit', r));

  filmar(raiz, pc - 60_000, 'voo-filmar-01', { zeroNs: camera, seg: 4 }); const { id } = gravado(), v = new Diario(pasta).voo(id); t.diagnostic(`${v.segundos.toFixed(1)} s de voo, ${v.relogios.length} anotação do relógio`);
  const s = servir({ porta: P + 10, voos, videos: raiz, abrir() {} }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  const e = await abrirEdge(`http://127.0.0.1:${P + 10}/?simulados=1`, P + 11); t.after(() => e.fechar()); await espera(() => e.v(`!!document.querySelector('[data-faz=rever]')`), 'o voo na página'); await e.clicar('[data-faz=rever]'); await espera(() => e.v('window.revisao.aberto'), 'abriu');
  for (const depois of [500, 1700, 3333, 900]) {
    await e.v(`window.revisao.ir(${pc + depois})`); await espera(async () => { const a = await e.v('window.revisao.agora'); return a.pronto && a.video; }, 'o vídeo chegou no instante');
    const q = await quadroNaTela(e), certo = (depois / 1000) * FPS; t.diagnostic(`${depois} ms depois de começar a filmar: quadro ${q}, esperado ${certo.toFixed(1)}`); assert.ok(q >= certo - 2 && q <= certo + 1, `quadro ${q}, longe de ${certo.toFixed(1)}`);
  }
  assert.deepEqual(e.erros, []);
});
