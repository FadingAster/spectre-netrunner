// Do momento marcado na estação ao trecho do vídeo.  node --test teste/marcas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { momentos, trechosDe } from '../lib/marcas.mjs';
import { ffmpeg, rodar } from '../lib/video.mjs';

const hora = (h, m, s = 0) => new Date(2026, 11, 26, h, m, s).getTime(), v = (id) => ({ id });
const A = v('wifi-20261226-150000/voo-filmar-01'), marca = (t, cel, filmando = true) => ({ t, cel, filmando });

test('a marca cai no segundo do vídeo pelo relógio da câmera, não pela hora do computador', () => {
  // a câmera começou aos 42075,11 s do relógio do celular; o relógio do PC pode estar minutos errado
  assert.deepEqual(momentos(A, [A], [marca(hora(15, 3), 42_080_110)], 42075.11, 20), [5]);
});
test('fica de fora: antes ou depois do vídeo, sem gravar, sem o relógio do celular', () => {
  const l = [marca(hora(15, 3), 42_070_000), marca(hora(15, 3), 42_100_000), marca(hora(15, 3), 42_080_110, false), marca(hora(15, 3), null)];
  assert.deepEqual(momentos(A, [A], l, 42075.11, 20), []);
});
test('o celular reiniciou e o relógio dele repetiu: a marca é da gravação daquela hora', () => {
  const B = v('wifi-20261226-170000/voo-filmar-01'), l = [marca(hora(15, 3), 105_000), marca(hora(17, 2), 107_000)];
  assert.deepEqual(momentos(A, [A, B], l, 100, 20), [5]); assert.deepEqual(momentos(B, [A, B], l, 100, 20), [7]);
  assert.deepEqual(momentos(A, [A], [marca(hora(15, 3) + 3 * 86_400_000, 105_000)], 100, 20), [], 'de outro dia');
});
test('gravação sem a data no nome da pasta ou sem o horário da câmera: nenhuma marca', () => {
  assert.deepEqual(momentos(v('voo-filmar-01'), [], [marca(hora(15, 3), 105_000)], 100, 20), []); assert.deepEqual(momentos(A, [A], [marca(hora(15, 3), 105_000)], null, 20), []);
});
test('o trecho pega o que veio antes da marca, junta os vizinhos e não sai do vídeo', () => {
  assert.deepEqual(trechosDe([30], 60), [{ de: 22, ate: 34 }]); assert.deepEqual(trechosDe([3, 58], 60), [{ de: 0, ate: 7 }, { de: 50, ate: 60 }]);
  assert.deepEqual(trechosDe([30, 40, 55.5], 60), [{ de: 22, ate: 44 }, { de: 47.5, ate: 59.5 }]); assert.deepEqual(trechosDe([], 60), []);
});

test('listar mostra as marcas e gerar --marcas corta cada uma', async () => {
  const raiz = mkdtempSync(tmpdir() + '/spectre-marcas-'), o = raiz + '/festa/original/wifi-20261226-150000/', voos = raiz + '/voos';
  const pos = (...a) => new Promise((ok) => { const p = spawn(process.execPath, [fileURLToPath(new URL('../pos.mjs', import.meta.url)), ...a], { env: { ...process.env, SPECTRE_VIDEOS: raiz, SPECTRE_VOOS: voos } }); let t = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { t += d; }); p.on('exit', (c) => ok({ c, t })); });
  try {
    mkdirSync(o, { recursive: true }); mkdirSync(voos + '/simulados', { recursive: true });
    for (const n of ['voo-filmar-01', 'voo-filmar-02']) await rodar(ffmpeg, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:r=30:d=30', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', o + n + '-h264.mp4']);
    for (const [n, t0] of [['voo-filmar-01', 1000], ['voo-filmar-02', 2000]]) writeFileSync(o + n + '-quadros.csv', 'quadro,inicio_ns\n' + Array.from({ length: 900 }, (_, i) => `${i},${Math.round((t0 + i / 30) * 1e9)}`).join('\n') + '\n');
    let r = await pos('gerar', 'festa', '--marcas'); assert.equal(r.c, 1); assert.match(r.t, /nenhum momento marcado/i);
    writeFileSync(voos + '/marcas.jsonl', JSON.stringify(marca(hora(15, 5), 1_010_000)) + '\n'); writeFileSync(voos + '/simulados/marcas.jsonl', JSON.stringify(marca(hora(15, 6), 1_025_000)) + '\n');
    r = await pos('listar', 'festa'); assert.equal(r.c, 0, r.t); assert.match(r.t, /voo-filmar-01 [^]*marcados: 0:10\.0, 0:25\.0[^]*voo-filmar-02/); assert.equal(r.t.match(/^ +marcados:/gm).length, 1); assert.match(r.t, /--marcas/);
    r = await pos('gerar', 'festa', '--marcas'); assert.equal(r.c, 0, r.t); const pronto = join(raiz, 'festa/pronto/wifi-20261226-150000');
    assert.deepEqual(readdirSync(pronto).sort(), ['voo-filmar-01-17s-29s-deitado.mp4', 'voo-filmar-01-17s-29s-em-pe.mp4', 'voo-filmar-01-2s-14s-deitado.mp4', 'voo-filmar-01-2s-14s-em-pe.mp4']);
    r = await pos('gerar', 'festa', '--marcas', '--trecho', '1-2'); assert.equal(r.c, 1); assert.match(r.t, /--trecho/); assert.ok(existsSync(o + 'voo-filmar-01-h264.mp4'));
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});
