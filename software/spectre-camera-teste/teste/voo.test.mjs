// O que a estação sabe do voo pelo ELRS. node --test teste/voo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Voo } from '../pc/voo.mjs';
import { pacotes, Parado, Simulado } from '../pc/voo-simulado.mjs';

const T = 1_000_000;
/** Um drone falso: diga só o que muda. */
function drone(opcoes) {
  const v = new Voo(opcoes), e = { v: 25.2, a: 0, mah: 0, pct: 100, lq: 100, dbm: -50, lat: -10, lon: -20, alt: 0, kmh: 0, rumo: 0, sats: 12, modo: 'ACRO*' };
  return { v, e, em(t, mais = {}) { Object.assign(e, mais); for (const p of pacotes(e)) v.bytes(p, t); return v.medir(t); } };
}

test('antes do primeiro dado, não inventa nada', () => {
  const m = new Voo().medir(T); assert.equal(m.visto, false); assert.equal(m.contato, false); assert.equal(m.v, null); assert.equal(m.distancia, null); assert.equal(m.voando, null);
});

test('bateria por célula; só reclama se ficar baixa por 3 s, e não pisca na beirada', () => {
  const d = drone(); assert.equal(d.em(T).celula, 4.2);
  assert.equal(d.em(T + 1000, { v: 20.7 }).bateria, ''); assert.equal(d.em(T + 3900).bateria, '', 'acelerada puxa a tensão'); assert.equal(d.em(T + 4000).bateria, 'ruim');
  assert.equal(d.em(T + 5000, { v: 21.3 }).bateria, 'ruim'); assert.equal(d.em(T + 6000, { v: 21.8 }).bateria, '');
  d.em(T + 7000, { v: 19.7 }); assert.equal(d.em(T + 10_000).bateria, 'pior'); assert.equal(d.em(T + 11_000, { v: 20.7 }).bateria, 'ruim');
  assert.equal(drone({ celulas: 4 }).em(T, { v: 16.8 }).celula, 4.2);
  const usb = drone().em(T, { v: 0 }); assert.equal(usb.v, 0); assert.equal(usb.bateria, '', 'só no cabo USB: não é bateria no fim');
});

test('dado velho some; o sinal some em 1,5 s e o resto em 5 s', () => {
  const d = drone(); d.em(T);
  assert.equal(d.v.medir(T + 1500).contato, true); assert.equal(d.v.medir(T + 1501).contato, false); assert.equal(d.v.medir(T + 1501).lq, null);
  assert.equal(d.v.medir(T + 5000).v, 25.2); const m = d.v.medir(T + 5001); assert.equal(m.v, null); assert.equal(m.altura, null); assert.equal(m.sats, null); assert.equal(m.visto, true);
  assert.equal(d.em(T + 6000, { lq: 0 }).contato, false, '0% é sem sinal');
});

test('distância conta de onde armou; quem abriu a tela com o drone no ar não recebe distância inventada', () => {
  const d = drone(); assert.equal(d.em(T).distancia, null, 'no chão, desarmado'); d.em(T + 100, { modo: 'ACRO' });
  const m = d.em(T + 200, { lat: -10 + 100 / 111_195, alt: 25, kmh: 42.3 }); assert.equal(Math.round(m.distancia), 100); assert.equal(m.altura, 25); assert.equal(m.velocidade, 42.3);
  assert.equal(Math.round(d.em(T + 300, { lat: -10, lon: -20 + 100 / (111_195 * Math.cos(Math.PI / 18)) }).distancia), 100);
  assert.equal(drone().em(T, { modo: 'ACRO' }).distancia, null, 'já estava no ar');
  const cego = drone(); cego.em(T, { sats: 0, lat: 0, lon: 0 }); cego.em(T + 100, { modo: 'ACRO' }); assert.equal(cego.em(T + 200, { sats: 12, lat: -10, lon: -20 }).distancia, null, 'armou sem GPS');
  assert.equal(cego.em(T + 300).altura, null, 'sem a altura do chão, a do GPS pode ser a do mar'); assert.equal(cego.em(T + 400, { sats: 0, lat: 0, lon: 0, baro: 12 }).altura, 12, 'o barômetro não precisa de GPS');
});

test('altura é a do chão de onde armou, mesmo que o drone mande a do mar', () => {
  const d = drone(); assert.equal(d.em(T, { alt: 758 }).altura, 0, 'parado'); d.em(T + 1000, { alt: 760 }); d.em(T + 1100, { modo: 'ANGL' });
  assert.equal(d.em(T + 2000, { alt: 785 }).altura, 25); assert.equal(d.em(T + 3000, { alt: 751 }).altura, -9, 'desceu o morro'); assert.equal(d.em(T + 4000, { sats: 2 }).altura, null, 'poucos satélites');
  assert.equal(drone().em(T, { alt: 785, modo: 'ANGL' }).altura, null, 'tela aberta com o drone no ar: não se sabe a do chão');
});

test('com barômetro, a altura vem dele; se ele parar de mandar, volta a do GPS', () => {
  const d = drone(); d.em(T, { alt: 760, baro: 0.4 }); d.em(T + 100, { modo: 'ACRO' }); assert.equal(d.em(T + 1000, { alt: 779, baro: 25.6 }).altura, 25);
  d.em(T + 1100, { baro: undefined }); assert.equal(d.em(T + 6200, { alt: 790 }).altura, 30);
  assert.equal(drone().em(T, { alt: 785, baro: 25.4, modo: 'ACRO' }).altura, 25, 'tela aberta no ar: ele conta de onde o drone foi ligado');
});

test('Betaflight novo: ligar na bancada não vira voo, e perder o controle não muda se os motores estão ligados', () => {
  const d = drone(); assert.equal(d.em(T, { modo: 'ACRO!' }).armado, false); assert.equal(d.v.medir(T).voando, null); assert.equal(d.em(T + 500, { modo: '!FS!' }).armado, false, 'controle desligado na bancada');
  d.em(T + 1000, { modo: 'ACRO?' }); assert.equal(d.em(T + 2000, { modo: 'ACRO' }).armado, true); const m = d.em(T + 3000, { modo: '!FS!' }); assert.equal(m.armado, true); assert.equal(m.modo, '!FS!'); assert.equal(d.em(T + 4000, { modo: 'ACRO!' }).armado, false);
  const s = drone(); s.em(T, { modo: '!FS!' }); assert.equal(s.v.ponto(T).modo, null, 'o diário espera saber se estão ligados'); assert.equal(s.v.medir(T).modo, '!FS!');
});

test('radar: para que lado da partida está e para onde anda; parado, a proa do GPS não vale', () => {
  const d = drone(); assert.equal(d.em(T).direcao, null, 'no chão'); d.em(T + 100, { modo: 'ACRO' }); const p = 100 / 111_195, l = p / Math.cos(Math.PI / 18), lado = (t, lat, lon) => Math.round(d.em(t, { lat: -10 + lat, lon: -20 + lon }).direcao);
  assert.equal(lado(T + 200, p, 0), 0, 'norte'); assert.equal(lado(T + 300, 0, l), 90, 'leste'); assert.equal(lado(T + 400, -p, 0), 180, 'sul'); assert.equal(lado(T + 500, 0, -l), 270, 'oeste');
  assert.equal(d.em(T + 600, { kmh: 20, rumo: 270.5 }).proa, 270.5); assert.equal(d.em(T + 700, { kmh: 3 }).proa, null); assert.equal(d.v.medir(T + 700).bussola, null, 'a controladora não disse'); assert.ok(Math.abs(d.em(T + 800, { proa: 200 }).bussola - 200) < 0.02, 'parado, a bússola vale'); assert.equal(d.v.medir(T + 9000).direcao, null, 'dado velho');
});

test('tempo de voo: conta do armar ao desarmar, mesmo sem sinal, e para', () => {
  const d = drone(); d.em(T); assert.equal(d.v.medir(T).voando, null); d.em(T + 1000, { modo: 'AIR' });
  assert.equal(d.v.medir(T + 61_000).voando, 60); assert.equal(d.v.medir(T + 61_000).armado, true, 'sem notícia, vale o último: pode estar no ar');
  assert.equal(d.em(T + 91_000, { modo: 'AIR*' }).voando, 90); assert.equal(d.v.medir(T + 200_000).voando, 90);
  d.em(T + 201_000, { modo: 'AIR' }); assert.equal(d.v.medir(T + 211_000).voando, 10);
});

test('voo simulado: decola, volta, passa pelos sustos, e diz que é simulado', () => {
  const v = new Voo({ simulado: true }), s = new Simulado(), viu = { niveis: new Set(), modos: new Set(), longe: 0, semSinal: 0 };
  for (let t = 0; t < Simulado.VOLTA; t += 100) { for (const p of s.em(t)) v.bytes(p, T + t); const m = v.medir(T + t); viu.niveis.add(m.bateria); viu.modos.add(m.modo); viu.longe = Math.max(viu.longe, m.distancia ?? 0); viu.alto = Math.max(viu.alto ?? 0, m.altura ?? 0); if (m.armado && !m.contato && t > 5000) viu.semSinal++; }
  assert.deepEqual([...viu.niveis].sort(), ['', 'pior', 'ruim']); for (const x of ['ACRO', '!FS!', 'ANGL']) assert.ok(viu.modos.has(x), x);
  assert.ok(viu.longe > 120 && viu.longe < 400, String(viu.longe)); assert.ok(viu.semSinal > 5 && viu.semSinal < 40, String(viu.semSinal));
  assert.equal(viu.alto, 25, 'do chão, não do mar');
  const fim = v.medir(T + Simulado.VOLTA); assert.equal(fim.armado, false); assert.equal(fim.simulado, true); assert.ok(v.medir(T + Simulado.VOLTA).voando > 60);
});

test('o drone parado, para testar os pontos com o celular na mão: a casa fica 60 m à frente', () => {
  const v = new Voo({ simulado: true }), s = new Parado(); for (let t = 0; t <= 4000; t += 100) for (const p of s.em(t)) v.bytes(p, T + t);
  const l = v.lugar(T + 4000); assert.equal(l.proa, 0); assert.equal(l.altura, 2); assert.equal(l.simulado, true); assert.ok(Math.abs((l.casa.lat - l.lat) * 111_195 - 60) < 0.1); assert.equal(v.medir(T + 4000).armado, true);
});
