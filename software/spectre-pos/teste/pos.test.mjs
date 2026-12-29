import test from 'node:test';
import assert from 'node:assert/strict';
import { giroVerdadeiro, orientacoes, quadro, giroscopio, rodrigues, sorteio } from './falso.mjs';
import { lerCelular, lerQuadros, lerControladora } from '../lib/movimento.mjs';
import { Fluxo } from '../lib/fluxo.mjs';
import { comparar, alinhar, medir } from '../lib/compara.mjs';
import { escreverGcsv } from '../lib/gcsv.mjs';
import { estabilizar, gyroflow } from '../lib/gyroflow.mjs';
import { juntar, gravacoes } from '../lib/juntar.mjs';
import { copiar, dePasta } from '../lib/copiar.mjs';
import { lerCamera } from '../lib/camera.mjs';
import { achar, preparar, gerar, lerTrecho } from '../lib/processo.mjs';
import { comPlaca, dadosDoVideo, ffmpeg, ffprobe, medirImagem, perdas, rodar, tremorDaImagem } from '../lib/video.mjs';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';

const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} longe de ${b} (tolerância ${tol})`);
/** Giro médio verdadeiro entre quadros, em rad por quadro (o que a imagem perfeita mostraria). */
function imagemPerfeita(dur, fps, ruido = 0) {
  const n = Math.floor(dur * fps), t = Float64Array.from({ length: n }, (_, i) => i / fps), y = new Float64Array(3 * (n - 1));
  let s = 1; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647 - 0.5; };
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 20; k++) { const g = giroVerdadeiro(t[i] + (k + 0.5) / 20 / fps); for (let a = 0; a < 3; a++) y[3 * i + a] += g[a] / 20 / fps; }
  for (let i = 0; i < y.length; i++) y[i] += ruido * r();
  return { t, y };
}

test('lê o movimento e os quadros do app', () => {
  const m = lerCelular('tipo,t_ns,x,y,z\nacel,1000000000,0,9.81,0\ngiro,1000000000,0.1,-0.2,0.3\ngiro,1002500000,0.4,0.5,0.6\n');
  assert.equal(m.giro.t.length, 2); perto(m.giro.t[1] - m.giro.t[0], 0.0025, 1e-9);
  assert.deepEqual([...m.giro.w.slice(3)], [0.4, 0.5, 0.6]); assert.equal(m.acel.t.length, 1);
  assert.deepEqual([...lerQuadros('quadro,inicio_ns\n0,1000000000\n1,1033000000\n')].map(v => +v.toFixed(3)), [1, 1.033]);
  assert.throws(() => lerCelular('a,b\n1,2\n'), /movimento/);
});

test('lê o CSV da controladora, com ou sem cabeçalho do Blackbox Explorer', () => {
  const linhas = 'loopIteration, time (us), gyroADC[0] (deg/s), gyroADC[1] (deg/s), gyroADC[2] (deg/s), accSmooth[0]\n0, 1000, 180, 0, -90, 1\n1, 3000, 0, 90, 0, 1\n';
  const c = lerControladora(linhas); perto(c.t[1] - c.t[0], 0.002, 1e-9); perto(c.w[0], Math.PI, 1e-9); perto(c.w[4], Math.PI / 2, 1e-9);
  const e = lerControladora('"Product","Blackbox flight data recorder"\n"acc_1G","2048"\n"loopIteration","time","gyroADC[0]","gyroADC[1]","gyroADC[2]"\n0,1000,180,0,0\n1,2000,180,0,0\n');
  perto(e.w[0], Math.PI, 1e-9); assert.throws(() => lerControladora('time,motor[0]\n1,2\n'), /gyroADC/);
});

test('mede o giro da câmera só pela imagem', () => {
  const L = 160, A = 90, f = 100, rot = [0.012, -0.03, 0.02];
  const fl = new Fluxo(L, A, f); fl.proximo(quadro(rodrigues([0, 0, 0]), L, A, f));
  const w = fl.proximo(quadro(rodrigues(rot), L, A, f));
  rot.forEach((v, i) => perto(w[i], v, 0.0006, 'eixo ' + i));
});

test('acha o atraso e os eixos do giroscópio', () => {
  const im = imagemPerfeita(12, 30), eixos = rodrigues([0.4363, 0.1, -0.2]);
  const g = giroscopio({ dur: 12, hz: 250, eixos, atraso: 0.137 });
  const r = alinhar(im, g, { janela: 0.5 }); perto(r.atraso, 0.137, 0.0006, 'atraso');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) perto(r.R[i][j], eixos[i][j], 0.01, 'eixos');
});

test('acha o trecho certo num registro longo da controladora, mesmo com relógio adiantado', () => {
  const im = imagemPerfeita(30, 30, 0.0002);
  const g = giroscopio({ dur: 30, hz: 250, antes: 60, atraso: 1234.5, deriva: 80e-6, ruido: 0.01 });
  const r = alinhar(im, g, {}); assert.ok(r.total > 0.99, 'explicou ' + r.total);
  perto(r.relogio(0), 1234.5, 0.003, 'começo'); perto(r.relogio(29) - 29, 1234.5 + 29 * 80e-6, 0.003, 'fim');
});

test('escolhe o giroscópio que combina com a imagem', () => {
  const im = imagemPerfeita(20, 30, 0.0003);
  const bom = giroscopio({ dur: 20, hz: 400, ruido: 0.01, semente: 3 });
  const treme = giroscopio({ dur: 20, hz: 400, ruido: 0.01, vibra: 0.15, atraso: 0.2, semente: 4 });
  const a = comparar(im, { celular: bom, controladora: treme }); assert.equal(a.melhor, 'celular');
  assert.ok(a.medidas.celular.tremor > 0.97 && a.medidas.controladora.tremor < a.medidas.celular.tremor - 0.03, JSON.stringify(a.medidas));
  assert.equal(comparar(im, { celular: treme, controladora: bom }).melhor, 'controladora');
});

test('usa a junção quando cada um erra de um jeito', () => {
  const im = imagemPerfeita(20, 30, 0.0002);
  const a = giroscopio({ dur: 20, hz: 400, vibra: 0.1, fv: 5.3, semente: 3 }), b = giroscopio({ dur: 20, hz: 250, vibra: 0.1, fv: 7.9, atraso: 0.1, semente: 9 });
  const r = comparar(im, { celular: a, controladora: b }); assert.equal(r.melhor, 'juntos', JSON.stringify(r.medidas));
  assert.ok(r.medidas.juntos.erroTremor < 0.85 * Math.min(r.medidas.celular.erroTremor, r.medidas.controladora.erroTremor));
});

test('empate fica com o celular, e movimento que não é deste vídeo é recusado', () => {
  const im = imagemPerfeita(20, 30, 0.0004), x = { dur: 20, hz: 400, ruido: 0.005 };
  assert.equal(comparar(im, { celular: giroscopio({ ...x, semente: 1 }), controladora: giroscopio({ ...x, semente: 2 }) }).melhor, 'celular');
  const outro = giroscopio({ ...x, giro: t => giroVerdadeiro(t * 1.37 + 11).reverse() });
  const r = comparar(im, { celular: outro }); assert.equal(r.melhor, null); assert.equal(r.medidas.celular.serve, false);
  const parado = { t: im.t, y: new Float64Array(im.y.length) }; assert.equal(comparar(parado, { celular: giroscopio({ ...x, giro: () => [0, 0, 0] }) }).melhor, null);
});

test('acha a distância focal pelo giroscópio', () => {
  const im = imagemPerfeita(12, 30); for (let i = 0; i < im.y.length / 3; i++) { im.y[3 * i] *= 1.25; im.y[3 * i + 1] *= 1.25; }
  perto(alinhar(im, giroscopio({ dur: 12, hz: 400 }), { janela: 0.3 }).focal, 1.25, 0.01);
});

test('escreve o arquivo do Gyroflow no tempo do vídeo', () => {
  const t = Float64Array.from([-0.01, 0, 0.01]), w = Float64Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const l = escreverGcsv({ t, w, nome: 'v.mp4', leitura: 20 }).split('\n');
  assert.equal(l[0], 'GYROFLOW IMU LOG'); assert.ok(l.includes('orientation,yxz') && l.includes('frame_readout_time,20'));
  const i = l.indexOf('t,gx,gy,gz'); assert.ok(i > 0); const e = +l.find(x => x.startsWith('gscale')).split(',')[1], c = l[i + 1].split(',').map(Number);
  assert.equal(c[0], 0, 'o Gyroflow conta o tempo da primeira leitura: nada antes do primeiro quadro'); perto(c[1] * e, 4, 1e-3); perto(l[i + 2].split(',')[3] * e, 9, 1e-3);
});

test('giroscópio que começa depois do vídeo não adianta o movimento', () => {
  const l = escreverGcsv({ t: Float64Array.from([0.2, 0.21]), w: Float64Array.from([1, 2, 3, 4, 5, 6]), nome: 'v.mp4' }).split('\n'), i = l.indexOf('t,gx,gy,gz');
  assert.deepEqual(l[i + 1], '0,0,0,0'); assert.ok(l.slice(i + 1).some(x => x.startsWith('200000,')));
  assert.deepEqual(l[i + 2], '199999,0,0,0', 'parado até a primeira leitura, sem rampa');
});

test('lê um vídeo de verdade e mede o giro pela imagem', async () => {
  const { medirImagem, dadosDoVideo, tremorDaImagem, ffmpeg } = await import('../lib/video.mjs'), { spawnSync } = await import('node:child_process');
  const pasta = mkdtempSync(tmpdir() + '/spectre-pos-'), arq = pasta + '/v.mp4', L = 320, A = 180, f = 240, n = 45, tempos = Array.from({ length: n }, (_, i) => i / 30);
  try {
    const R = orientacoes(tempos, giroVerdadeiro), cru = Buffer.concat(R.map(r => Buffer.from(quadro(r, L, A, f))));
    const r = spawnSync(ffmpeg, ['-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${L}x${A}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', arq], { input: cru }); assert.equal(r.status, 0, String(r.stderr));
    const d = await dadosDoVideo(arq); assert.deepEqual([d.largura, d.altura, d.t.length], [L, A, n]); assert.ok(Math.abs(d.t[30] - 1) < 1e-3);
    const im = await medirImagem(arq, d, f); assert.equal(im.y.length, 3 * (n - 1));
    const g = giroscopio({ dur: 1.5, hz: 400 }), al = alinhar(im, g, { janela: 0.05 }), m = medir(im, al);
    assert.ok(m.total > 0.99, 'explica ' + m.total); assert.ok(Math.abs(al.atraso) < 0.002, 'atraso ' + al.atraso); assert.ok(tremorDaImagem(im) > 0.005);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('o Gyroflow tira o tremor do vídeo falso', { skip: !existsSync(gyroflow) && 'Gyroflow não instalado' }, async () => {
  const { medirImagem, dadosDoVideo, tremorDaImagem, ffmpeg } = await import('../lib/video.mjs'), { spawnSync } = await import('node:child_process');
  const pasta = mkdtempSync(tmpdir() + '/spectre-pos-'), arq = pasta + '/v.mp4', L = 640, A = 360, f = 480, n = 90, tempos = Array.from({ length: n }, (_, i) => i / 30);
  try {
    const cru = Buffer.concat(orientacoes(tempos, giroVerdadeiro).map(r => Buffer.from(quadro(r, L, A, f))));
    assert.equal(spawnSync(ffmpeg, ['-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${L}x${A}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', arq], { input: cru }).status, 0);
    utimesSync(arq, 1e9, 1e9); // o Gyroflow copia a data do vídeo original para o novo
    const d = await dadosDoVideo(arq), g = giroscopio({ dur: 3, hz: 400 }), saida = await estabilizar({ video: arq, dados: d, movimento: g, focal: f, saida: pasta + '/s.mp4' });
    const antes = tremorDaImagem(await medirImagem(arq, d, f)), depois = tremorDaImagem(await medirImagem(saida, await dadosDoVideo(saida), f));
    assert.ok(depois < 0.2 * antes, `tremor ${antes} -> ${depois}`);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

/** Giro verdadeiro mais um balanço que a câmera não teve, com força `quando(t)` de 0 a 1. */
const some = t => Math.min(1, Math.max(0, (4.1 - t) / 0.2)); // 1 antes dos 4 s, 0 depois, sem degrau
const comDefeito = quando => t => { const g = giroVerdadeiro(t), v = quando(t) * 0.5 * Math.sin(2 * Math.PI * 5.3 * t + 0.7); return [g[0] + v, g[1] - v, g[2] + v]; };

test('escolhe o melhor giroscópio em cada trecho, melhor que qualquer um sozinho e que a média', () => {
  const im = imagemPerfeita(8, 30, 0.001), fontes = {
    celular: giroscopio({ dur: 8, hz: 400, ruido: 0.01, giro: comDefeito(some), semente: 2 }),
    controladora: giroscopio({ dur: 8, hz: 1000, ruido: 0.01, atraso: 12.3, eixos: rodrigues([0.3, 0.1, 1.5]), giro: comDefeito(t => 1 - some(t)), semente: 3 }) };
  const r = comparar(im, fontes, { janelas: { celular: 0.1 } }), e = k => r.medidas[k].erroTremor;
  assert.equal(r.melhor, 'trechos');
  assert.ok(e('trechos') < 0.5 * Math.min(e('celular'), e('controladora'), e('juntos')), JSON.stringify(r.medidas));
  for (const x of r.trechos) if (x.ate <= 3.5 || x.de >= 4.5) assert.equal(x.fonte, x.de < 4 ? 'controladora' : 'celular', JSON.stringify(x));
  let salto = 0; const { t, w } = r.movimento; for (let i = 1; i < t.length; i++) { assert.ok(t[i] - t[i - 1] < 0.003, 'buraco na emenda'); salto = Math.max(salto, Math.abs(w[3 * i] - w[3 * i - 3])); }
  assert.ok(salto < 0.15, 'tranco na emenda: ' + salto);
});

test('não fica trocando quando um giroscópio é bom o tempo todo', () => {
  const im = imagemPerfeita(8, 30, 0.002), r = comparar(im, { celular: giroscopio({ dur: 8, hz: 400, ruido: 0.01 }), controladora: giroscopio({ dur: 8, hz: 1000, ruido: 0.02, atraso: 5, vibra: 0.4 }) }, { janelas: { celular: 0.1 } });
  assert.equal(r.melhor, 'celular'); assert.ok(r.trechos.every(x => x.fonte === 'celular'), JSON.stringify(r.trechos));
});

test('trecho em que a câmera andou perto de algo não decide nem estraga a lente', () => {
  const im = imagemPerfeita(10, 30, 0.001), s = sorteio(4);
  for (let i = 0; i < 90; i++) for (let a = 0; a < 3; a++) im.y[3 * i + a] = im.y[3 * i + a] * 1.8 + 0.03 * Math.sin(i / 5 + a) + 0.01 * (s() - 0.5); // a imagem mexe sem a câmera girar
  const r = comparar(im, { celular: giroscopio({ dur: 10, hz: 400, ruido: 0.01 }), controladora: giroscopio({ dur: 10, hz: 1000, ruido: 0.01, atraso: 5, vibra: 0.4 }) }, { janelas: { celular: 0.1 } });
  assert.equal(r.melhor, 'celular'); perto(r.focal, 1, 0.02, 'focal'); assert.ok(r.trechos.slice(0, 3).every(x => !x.julgado && x.fonte === 'celular'), JSON.stringify(r.trechos));
  assert.ok(r.trechos.slice(3).every(x => x.julgado));
});

/** Pasta com uma gravação do app em pedaços de 1 s, a 30 fps, com um quadro atrasado no meio (a câmera pulou um). */
async function gravacaoFalsa(pedacos, quadros = 30) {
  const pasta = mkdtempSync(tmpdir() + '/spectre-pos-'), linhas = ['arquivo,primeiro_us,ultimo_us,quadros'];
  await Promise.all(Array.from({ length: pedacos }, (_, k) => {
    const f = `voo-filmar-01-h264-p${String(k + 1).padStart(3, '0')}.mp4`, de = 5_000_000 + k * 1_033_333;
    linhas[k + 1] = [f, de, de + (quadros - 1) * 33_333, quadros].join(',');
    return rodar(ffmpeg, ['-loglevel', 'error', '-f', 'lavfi', '-i', `testsrc2=s=160x90:r=30`, '-vf', `trim=start_frame=${k * quadros}:end_frame=${(k + 1) * quadros},setpts=PTS-STARTPTS`, '-c:v', 'libx264', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '90000', `${pasta}/${f}`]);
  }));
  writeFileSync(pasta + '/voo-filmar-01-pedacos.csv', linhas.join('\n') + '\n'); return pasta;
}

test('junta os pedaços num vídeo só, com todos os quadros no tempo certo', async () => {
  const pasta = await gravacaoFalsa(3);
  try {
    assert.deepEqual(gravacoes(pasta), ['voo-filmar-01']);
    const r = await juntar(pasta, 'voo-filmar-01', pasta + '/junto.mp4'), d = await dadosDoVideo(r.arquivo);
    assert.equal(r.quadros, 90); assert.equal(d.t.length, 90); assert.equal(r.incompleto, false);
    for (const [q, s] of [[0, 0], [29, 29 / 30], [30, 1.033333], [60, 2.066666], [89, 2.066666 + 29 / 30]]) perto(d.t[q], s, 0.0005, 'quadro ' + q);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('gravação cortada pela falta de energia: aproveita o que foi salvo e avisa', async () => {
  const pasta = await gravacaoFalsa(3);
  try {
    // o último ficou pela metade e a linha do segundo não chegou a ser anotada
    rmSync(pasta + '/voo-filmar-01-h264-p003.mp4'); writeFileSync(pasta + '/voo-filmar-01-h264-p003.mp4.parcial', 'lixo');
    writeFileSync(pasta + '/voo-filmar-01-pedacos.csv', 'arquivo,primeiro_us,ultimo_us,quadros\nvoo-filmar-01-h264-p001.mp4,5000000,5966657,30\nvoo-filmar-01-h264-p0');
    const r = await juntar(pasta, 'voo-filmar-01', pasta + '/junto.mp4'); assert.equal(r.quadros, 60); assert.equal(r.incompleto, true);
    assert.equal((await dadosDoVideo(r.arquivo)).t.length, 60); assert.ok(readdirSync(pasta).includes('voo-filmar-01-h264-p003.mp4.parcial'), 'não apaga nada da gravação');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('pedaço faltando no meio é erro, não um pulo escondido', async () => {
  const pasta = await gravacaoFalsa(3);
  try { rmSync(pasta + '/voo-filmar-01-h264-p002.mp4'); await assert.rejects(juntar(pasta, 'voo-filmar-01', pasta + '/junto.mp4'), /p002/); assert.ok(!existsSync(pasta + '/junto.mp4')); }
  finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('lê a ficha da câmera e estima a lente', () => {
  const c = lerCamera('camera=0\nlargura=3840\naltura=2160\nfps=30\nfocal_mm=5.56\nsensor_mm=8.224x6.176\nmatriz=4112x3088\nativa=Rect(8, 8 - 4104, 3080)\nrecorte=null\nleitura_ns=27011343\nrelogio=REALTIME\nrelogio_do_quadro_menos_do_video_ns=5000000000\n');
  perto(c.leitura, 27.011, 0.001); perto(c.focal, 5.56 / 8.224 * 4112 * 3840 / 4096, 1, 'focal em pixels'); assert.equal(c.difRelogio, 5);
  const v = lerCamera('largura=3840\nfocal_mm=null\nleitura_ns=null\n'); assert.equal(v.leitura, undefined); perto(v.focal, 3840 * 0.75, 1, 'sem a ficha, um chute de celular comum');
});

test('copia conferindo cada arquivo, continua de onde parou e não apaga nada', async () => {
  const de = mkdtempSync(tmpdir() + '/spectre-pos-'), para = mkdtempSync(tmpdir() + '/spectre-pos-');
  try {
    mkdirSync(de + '/voo-1'); writeFileSync(de + '/voo-1/a.mp4', Buffer.alloc(300_000, 7)); writeFileSync(de + '/voo-1/b.csv', 'x,y\n');
    let r = await copiar(dePasta(de), para); assert.deepEqual([r.copiados, r.repetidos], [2, 0]); assert.deepEqual(readFileSync(para + '/voo-1/a.mp4'), readFileSync(de + '/voo-1/a.mp4'));
    writeFileSync(para + '/voo-1/a.mp4', Buffer.alloc(100_000, 7)); // cópia cortada no meio
    r = await copiar(dePasta(de), para); assert.deepEqual([r.copiados, r.repetidos], [1, 1]); assert.equal(statSync(para + '/voo-1/a.mp4').size, 300_000); assert.ok(existsSync(de + '/voo-1/a.mp4'));
    const ruim = dePasta(de), puxa = ruim.puxar; rmSync(para + '/voo-1', { recursive: true }); ruim.puxar = async (n, d) => { await puxa(n, d); if (n.endsWith('.mp4')) { const b = readFileSync(d); b[1234] ^= 1; writeFileSync(d, b); } };
    writeFileSync(de + '/voo-1/drone.key', 'segredo'); await copiar(dePasta(de), para); assert.ok(!existsSync(para + '/voo-1/drone.key'), 'a chave do rádio não sai do celular'); rmSync(para + '/voo-1', { recursive: true });
    await assert.rejects(copiar(ruim, para), /a\.mp4/); assert.ok(!existsSync(para + '/voo-1/a.mp4'), 'cópia com erro não pode ficar com cara de boa');
  } finally { rmSync(de, { recursive: true, force: true }); rmSync(para, { recursive: true, force: true }); }
});

test('entende o trecho pedido', () => {
  assert.deepEqual(lerTrecho('5-12'), { de: 5, ate: 12 }); assert.deepEqual(lerTrecho('1:05-1:20,5'), { de: 65, ate: 80.5 }); assert.equal(lerTrecho(undefined), null);
  for (const x of ['12-5', 'abc', '5', '5-5']) assert.throws(() => lerTrecho(x), /trecho/);
});

test('da gravação em pedaços ao vídeo pronto, deitado e em pé', { skip: !existsSync(gyroflow) && 'Gyroflow não instalado' }, async () => {
  const pasta = mkdtempSync(tmpdir() + '/spectre-pos-'), L = 640, A = 360, f = 480, n = 150, boot = 1000;
  try {
    mkdirSync(pasta + '/original/voo', { recursive: true }); const o = pasta + '/original/voo/voo-filmar-01', R = orientacoes(Array.from({ length: n }, (_, i) => i / 30), giroVerdadeiro), l = ['arquivo,primeiro_us,ultimo_us,quadros'];
    for (const [k, a, b] of [[1, 0, 90], [2, 90, 150]]) {
      await new Promise((ok, falha) => { const p = spawn(ffmpeg, ['-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${L}x${A}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-bf', '0', '-crf', '12', '-pix_fmt', 'yuv420p', '-video_track_timescale', '90000', `${o}-h264-p00${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }); p.on('close', c => c ? falha(new Error('ffmpeg')) : ok()); for (const r of R.slice(a, b)) p.stdin.write(quadro(r, L, A, f)); p.stdin.end(); });
      l.push(`voo-filmar-01-h264-p00${k}.mp4,${Math.round(a / 30 * 1e6) + 7e6},${Math.round((b - 1) / 30 * 1e6) + 7e6},${b - a}`);
    }
    writeFileSync(o + '-pedacos.csv', l.join('\n') + '\n'); // o relógio do vídeo está em 7 s quando o do sensor está em `boot`; a câmera viu 3 quadros antes de o vídeo começar
    writeFileSync(o + '-quadros.csv', 'quadro,inicio_ns\n' + Array.from({ length: n + 3 }, (_, i) => `${i},${Math.round((boot + (i - 3) / 30) * 1e9)}`).join('\n') + '\n');
    const g = giroscopio({ dur: 5, hz: 400, atraso: boot, ruido: 0.003, eixos: rodrigues([0.1, 0.05, 1.57]), antes: 1 });
    writeFileSync(o + '-movimento.csv', 'tipo,t_ns,x,y,z\n' + Array.from(g.t, (t, i) => `giro,${Math.round(t * 1e9)},${g.w[3 * i]},${g.w[3 * i + 1]},${g.w[3 * i + 2]}`).join('\n') + '\n');
    writeFileSync(o + '-camera.txt', `camera=0\nlargura=${L}\naltura=${A}\nfps=30\nfocal_mm=5.2\nsensor_mm=6.4x4.8\nmatriz=640x480\nativa=Rect(0, 0 - 640, 480)\nleitura_ns=null\nrelogio_do_quadro_menos_do_video_ns=${(boot - 7) * 1e9}\n`);
    const [v] = achar(pasta); assert.equal(v.nome, 'voo-filmar-01'); assert.equal(v.id, 'voo/voo-filmar-01');
    const pr = await preparar(v, pasta); assert.equal((await dadosDoVideo(pr.leve)).t.length, n); assert.ok(existsSync(pr.video));
    const r = await gerar(v, pasta, { trecho: lerTrecho('1-4'), centro: 0.3 }); assert.equal(r.giroscopio, 'celular'); perto(r.focal, f, 0.03 * f, 'focal');
    const [deitado, empe] = await Promise.all([dadosDoVideo(r.deitado), dadosDoVideo(r.emPe)]);
    assert.deepEqual([deitado.largura, deitado.altura], [L, A]); assert.equal(empe.altura, A); perto(empe.largura / empe.altura, 9 / 16, 0.01);
    perto(deitado.t.length, 90, 1, 'quadros do trecho'); perto(empe.t.length, 90, 1);
    assert.ok(r.depois < 0.25 * r.antes, `tremor ${r.antes} -> ${r.depois}`); assert.ok(existsSync(o + '-h264-p001.mp4'), 'a gravação original continua lá');
    const semGiro = { ...v, movimento: null }, r2 = await gerar(semGiro, pasta, { trecho: lerTrecho('1-2') }); assert.equal(r2.giroscopio, null); assert.ok(existsSync(r2.deitado), 'sem giroscópio, entrega o vídeo sem tirar o tremor e diz isso');
    assert.equal(r2.piorou, false);
    // câmera rente a um objeto: o giroscópio serve, mas o vídeo corrigido sai mais tremido (visto no Motorola em 23/12/2026)
    const estraga = async ({ video, saida }) => { await rodar(ffmpeg, ['-loglevel', 'error', '-y', '-i', video, '-vf', "crop=iw-120:ih-120:60+55*sin(n*2.3):60+55*cos(n*1.9),scale=640:360", '-c:v', 'libx264', '-crf', '12', saida]); return saida; };
    const r3 = await gerar(v, pasta, { trecho: lerTrecho('1-3'), estabilizador: estraga }); assert.equal(r3.piorou, true, 'tem que perceber que piorou'); assert.equal(r3.giroscopio, null); assert.equal(r3.depois, r3.antes);
    const d3 = await dadosDoVideo(r3.deitado), im = await medirImagem(r3.deitado, d3, f); perto(tremorDaImagem(im), r3.antes, 0.1 * r3.antes, 'entrega o que foi gravado, nunca um vídeo mais tremido');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('põe o som do microfone no lugar certo, com o relógio dele', async () => {
  const pasta = mkdtempSync(tmpdir() + '/spectre-pos-'), boot = 1000, taxa = 48000 * (1 + 300e-6), t0 = boot - 0.4; // microfone 300 ppm mais rápido, ligado 0,4 s antes do vídeo
  try {
    mkdirSync(pasta + '/original', { recursive: true }); const o = pasta + '/original/voo-filmar-01';
    await rodar(ffmpeg, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:r=30:d=5', '-c:v', 'libx264', '-bf', '0', '-pix_fmt', 'yuv420p', o + '-h264.mp4']);
    writeFileSync(o + '-quadros.csv', 'quadro,inicio_ns\n' + Array.from({ length: 150 }, (_, i) => `${i},${Math.round((boot + i / 30) * 1e9)}`).join('\n') + '\n');
    const n = Math.round(5.6 * taxa), b = Buffer.alloc(44 + 2 * n); b.write('RIFF', 0); b.writeUInt32LE(0xffffffff, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(0xffffffff, 40);
    for (let i = 0; i < n; i++) { const t = t0 + i / taxa - boot; if (t >= 3 && t < 3.2) b.writeInt16LE(Math.round(9000 * Math.sin(2 * Math.PI * 1000 * t)), 44 + 2 * i); }
    writeFileSync(o + '-som.wav', b); writeFileSync(o + '-som.csv', 'amostra,t_ns\n' + [0.2, 1, 2, 3, 4, 5].map(s => `${Math.round(s * taxa)},${Math.round((t0 + s) * 1e9)}`).join('\n') + '\n');
    const [v] = achar(pasta), r = await gerar(v, pasta, { trecho: lerTrecho('1-4'), som: true }); assert.equal(r.som, true);
    const comeco = async arq => { const p = await rodar(ffmpeg, ['-loglevel', 'error', '-i', arq, '-map', '0:a:0', '-f', 's16le', '-ac', '1', '-ar', '48000', '-']); const x = new Int16Array(p.buffer.slice(p.byteOffset, p.byteOffset + (p.length & ~1))); return [x.findIndex(a => Math.abs(a) > 3000) / 48000, x.length / 48000]; };
    for (const arq of [r.deitado, r.emPe]) { const [c, dura] = await comeco(arq); perto(c, 2, 0.01, 'o apito aos 3 s do vídeo sai aos 2 s do trecho'); perto(dura, 3, 0.05, 'o som dura o mesmo que a imagem'); }
    const mudo = await gerar(v, pasta, { trecho: lerTrecho('1-2') }); assert.equal(mudo.som, false, 'sem pedir, sai mudo'); assert.equal((await rodar(ffprobe, ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', mudo.deitado])).toString().trim(), '');
    const semSom = await gerar({ ...v, som: null }, pasta, { trecho: lerTrecho('1-2'), som: true }); assert.equal(semSom.som, false, 'gravação antiga, sem som, continua saindo');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('se a placa de vídeo falhar, tenta de novo sem ela', async () => {
  const l = []; assert.equal(await comPlaca(async p => { l.push(p.join(' ')); if (p.length) throw new Error('Failed to create Direct3D device'); return 'leu'; }), 'leu'); assert.deepEqual(l, ['-hwaccel auto', '']);
  await assert.rejects(comPlaca(async () => { throw new Error('estragado'); }), /estragado/);
});

test('um vídeo estragado não esconde os outros', async () => {
  const raiz = mkdtempSync(tmpdir() + '/spectre-pos-'), o = raiz + '/festa/original/';
  try {
    mkdirSync(o, { recursive: true }); writeFileSync(o + 'a-ruim-h264.mp4', Buffer.alloc(5000, 1)); await rodar(ffmpeg, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:r=30:d=1', '-pix_fmt', 'yuv420p', o + 'b-bom-h264.mp4']);
    const r = await new Promise(ok => { const p = spawn(process.execPath, [new URL('../pos.mjs', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1').replaceAll('%20', ' '), 'listar', 'festa'], { env: { ...process.env, SPECTRE_VIDEOS: raiz } }); let t = ''; p.stdout.on('data', d => { t += d; }); p.stderr.on('data', d => { t += d; }); p.on('close', codigo => ok({ codigo, t })); });
    assert.match(r.t, /b-bom .*320x180/); assert.match(r.t, /a-ruim .*não abre/); assert.ok(existsSync(raiz + '/festa/leve/b-bom.mp4')); assert.ok(!/gerar "festa" a-ruim/.test(r.t), 'não sugere o estragado');
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test('perdas: diz onde faltou quadro, sem acusar o arranque da câmera nem o tremor normal dos horários', () => {
  const t = []; let x = 0; for (let i = 0; i < 300; i++) { t.push(x); x += (i === 0 ? 2 : i === 100 ? 1.776 : i === 200 ? 4 : 1) / 30 + (i % 2 ? 2e-3 : -2e-3); }
  assert.deepEqual(perdas(t).map(p => [+p.em.toFixed(1), p.quantos]), [[3.4, 1], [6.7, 3]]);
  assert.deepEqual(perdas([0, 1 / 30]), []); assert.deepEqual(perdas([]), []);
});
