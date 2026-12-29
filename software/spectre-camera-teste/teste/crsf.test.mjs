// Leitor dos dados do ELRS (formato CRSF). node --test teste/crsf.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Leitor, TIPO, ler, quadro } from '../pc/crsf.mjs';

const hex = (s) => Buffer.from(s.replace(/\s/g, ''), 'hex');
// Pacotes dos testes do Betaflight 4.5 (rx_crsf_unittest.cc): o verificador não saiu do nosso código.
const REAL = hex('c8 09 17 24 00 a0 d9 e9 ff 0f d1'), REAL2 = hex('c8 0c 32 c8 ec 0a 70 01 00 1e 84 80 22 72');
const BATERIA = quadro(TIPO.BATERIA, hex('00e0 00f5 00032c 2b'));

test('aceita pacotes reais do Betaflight, mesmo picados byte a byte', () => {
  const l = new Leitor(), v = [];
  for (const b of Buffer.concat([REAL, REAL2])) v.push(...l.receber(Buffer.from([b])));
  assert.deepEqual(v.map((q) => [q.tipo, q.dados.length]), [[0x17, 7], [0x32, 10]]); assert.equal(l.estragados, 0);
});

test('lixo e pacote estragado são pulados sem perder o seguinte', () => {
  const ruim = Buffer.from(BATERIA); ruim[4] ^= 1;
  const l = new Leitor(), v = l.receber(Buffer.concat([hex('00 c8 ff 13'), ruim, BATERIA, hex('ea'), BATERIA]));
  assert.equal(v.length, 2); assert.ok(l.estragados >= 1);
  assert.equal(l.receber(Buffer.concat([hex('c8 00'), BATERIA])).length, 1, 'tamanho impossível');
});

test('lê bateria, posição, sinal e modo nas unidades certas', () => {
  const um = (q) => ler(new Leitor().receber(q)[0]);
  assert.deepEqual(um(BATERIA), { bateria: { v: 22.4, a: 24.5, mah: 812, pct: 43 } });
  const gps = Buffer.alloc(15); gps.writeInt32BE(-101234567, 0); gps.writeInt32BE(-200000001, 4); gps.writeUInt16BE(423, 8); gps.writeUInt16BE(27050, 10); gps.writeUInt16BE(1025, 12); gps[14] = 14;
  assert.deepEqual(um(quadro(TIPO.GPS, gps)), { gps: { lat: -10.1234567, lon: -20.0000001, kmh: 42.3, rumo: 270.5, alt: 25, sats: 14 } });
  assert.deepEqual(um(quadro(TIPO.SINAL, hex('3e 50 62 0a 00 05 03 40 63 fa'))), { sinal: { lq: 98, dbm: -62 } });
  assert.deepEqual(um(quadro(TIPO.SINAL, hex('3e 50 62 0a 01 05 03 40 63 fa'))), { sinal: { lq: 98, dbm: -80 } }, 'antena em uso');
  assert.deepEqual(um(quadro(TIPO.MODO, Buffer.from('ACRO*\0'))), { modo: { nome: 'ACRO', armado: false } });
  assert.deepEqual(um(quadro(TIPO.MODO, Buffer.from('STAB\0'))), { modo: { nome: 'STAB', armado: true } });
});

test('motores ligados ou não: os finais que o Betaflight usa desde a 2025.12, e o modo de emergência, que não diz', () => {
  const modo = (s) => ler({ tipo: TIPO.MODO, dados: Buffer.from(s + '\0') }).modo;
  assert.deepEqual(modo('ACRO!'), { nome: 'ACRO', armado: false }, 'algo impede de ligar os motores'); assert.deepEqual(modo('ANGL?'), { nome: 'ANGL', armado: false }, 'sem satélites para a volta sozinha');
  assert.deepEqual(modo('ANGL'), { nome: 'ANGL', armado: true }); assert.deepEqual(modo('!FS!'), { nome: '!FS!', armado: null }); assert.deepEqual(modo('!FS!*'), { nome: '!FS!', armado: false }, 'Betaflight 4.5');
});

test('altura do barômetro: de 10 em 10 cm, ou em metros quando passa de 2276 m', () => {
  const alt = (n) => { const b = Buffer.alloc(3); b.writeUInt16BE(n, 0); return ler({ tipo: TIPO.BARO, dados: b }).baro.alt; };
  assert.equal(alt(10_253), 25.3); assert.equal(alt(9_980), -2); assert.equal(alt(0x8000 | 3000), 3000); assert.equal(ler({ tipo: TIPO.BARO, dados: Buffer.alloc(1) }), null);
});

test('tipo desconhecido ou curto demais não vira dado', () => {
  assert.equal(ler({ tipo: 0x29, dados: Buffer.alloc(6) }), null); assert.equal(ler({ tipo: TIPO.GPS, dados: Buffer.alloc(5) }), null); assert.equal(ler({ tipo: TIPO.BATERIA, dados: Buffer.alloc(0) }), null);
});
