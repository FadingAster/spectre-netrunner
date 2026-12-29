// Spectre: um voo inventado, nos mesmos pacotes que o ELRS manda, para a tela da estação sem drone e sem rádio
// (receber.ps1 -Elrs simulado). Fala como o Betaflight 2026.12: altura do mar no GPS, a do barômetro à parte. Decola, vai a 180 m, perde o sinal por instantes, volta com a bateria no fim e pousa.
import { quadro, TIPO } from './crsf.mjs';

/** Os pacotes de um instante. dbm positivo não existe: manda o módulo, como o rádio faz. baro (m) só vai se existir. */
export function pacotes(e) {
  const b = Buffer.alloc(8), g = Buffer.alloc(15);
  b.writeInt16BE(Math.round(e.v * 10), 0); b.writeInt16BE(Math.round(e.a * 10), 2); b.writeUIntBE(Math.round(e.mah), 4, 3); b[7] = Math.round(e.pct);
  g.writeInt32BE(Math.round(e.lat * 1e7), 0); g.writeInt32BE(Math.round(e.lon * 1e7), 4); g.writeUInt16BE(Math.round(e.kmh * 10), 8); g.writeUInt16BE(Math.round((e.rumo ?? 0) * 100), 10); g.writeUInt16BE(Math.round(e.alt) + 1000, 12); g[14] = e.sats;
  const h = Buffer.alloc(3), t = Buffer.alloc(6), graus = (((e.proa ?? 0) + 540) % 360) - 180; t.writeInt16BE(Math.round((graus * Math.PI / 180) * 1e4), 4); h.writeUInt16BE(Math.round((e.baro ?? 0) * 10) + 10_000, 0);
  return [quadro(TIPO.SINAL, Buffer.from([-e.dbm, -e.dbm, e.lq, 10, 0, 5, 3, -e.dbm, e.lq, 10])), quadro(TIPO.BATERIA, b), quadro(TIPO.GPS, g), quadro(TIPO.MODO, Buffer.from(e.modo + '\0')), ...(e.proa === undefined ? [] : [quadro(TIPO.ATITUDE, t)]), ...(e.baro === undefined ? [] : [quadro(TIPO.BARO, h)])];
}

/** Valor em t (s) numa linha quebrada [[t, valor], …]. */
const linha = (pontos, t) => { const i = pontos.findIndex(([x]) => x > t); if (i < 0) return pontos.at(-1)[1]; if (i === 0) return pontos[0][1]; const [[a, x], [b, y]] = [pontos[i - 1], pontos[i]]; return x + ((y - x) * (t - a)) / (b - a); };
const LONGE = [[14, 0], [60, 180], [84, 180], [130, 0]], ALTO = [[9, 0], [16, 25], [120, 25], [138, 0]], SINAL = [[0, 100], [30, 99], [55, 84], [70, 62], [75, 38], [79, 60], [95, 88], [110, 99]];
const BATERIA = [[0, 25.2], [9, 25.1], [12, 24], [60, 22.4], [100, 21], [108, 20.6], [122, 19.6], [139, 19.5], [142, 20.4]];
const MODOS = [[0, 'ACRO!'], [5, 'ACRO*'], [9, 'ACRO'], [79, '!FS!'], [82, 'ANGL'], [140, 'ANGL*']];
const LADO = [[14, 320], [60, 320], [84, 395], [130, 395]]; // graus: vai para noroeste, dá um arco e volta
const PARTIDA = { lat: -10, lon: -20 }, MAR = 760; // no meio do Atlântico, de propósito; MAR: altura do chão, em metros

/** Põe o drone inventado para falar com um Voo, no ritmo de verdade. qual: 'simulado' ou 'parado'. Devolve como parar. */
export function inventar(voo, qual = 'simulado') {
  const s = qual === 'parado' ? new Parado() : new Simulado(), t0 = Date.now(); let k = 0;
  const t = setInterval(() => { for (; k * 100 <= Date.now() - t0; k++) for (const p of s.em(k * 100)) voo.bytes(p, Date.now()); }, 50); t.unref(); return () => clearInterval(t);
}

/**
 * Um drone parado no ar, 60 m ao sul da casa e a 2 m de altura, para experimentar os pontos na imagem com o celular na mão:
 * a casa fica no lugar para onde ele apontava no começo, e tem de continuar lá quando ele gira.
 */
export class Parado {
  em(t) {
    const voa = t >= 2000, [sinal, bateria, gps, modo, atitude, baro] = pacotes({ v: 24, a: voa ? 20 : 0.4, mah: 0, pct: 100, lat: PARTIDA.lat - (voa ? 60 / 111_195 : 0), lon: PARTIDA.lon, alt: MAR, baro: voa ? 2 : 0, kmh: 0, sats: 14, lq: 100, dbm: -45, modo: voa ? 'ACRO' : 'ACRO*', proa: 0 });
    return [t % 300 === 0 && sinal, t % 500 === 0 && bateria, t % 500 === 200 && modo, t % 500 === 300 && gps, t % 500 === 300 && baro, t % 200 === 100 && atitude].filter(Boolean);
  }
}

export class Simulado {
  static VOLTA = 155_000; // ms; depois recomeça com outra bateria

  /** Os pacotes que chegam no instante t (ms, de 100 em 100). Em ritmos diferentes, como no rádio. */
  em(t) {
    const ms = t % Simulado.VOLTA, s = ms / 1000;
    if (s >= 76 && s < 79) return []; // sem sinal nenhum
    const onde = (x) => { const d = linha(LONGE, x), a = linha(LADO, x) * Math.PI / 180; return [d * Math.sin(a), d * Math.cos(a)]; }; // metros para leste e para norte
    const [x, y] = onde(s), [ax, ay] = onde(s - 0.5), longe = linha(LONGE, s), treme = Math.sin(s * 2.1);
    const e = {
      v: linha(BATERIA, s) + (s > 10 && s < 138 ? treme * 0.2 : 0), a: s > 9 && s < 140 ? 22 + treme * 8 : 0.4, mah: Math.max(0, Math.min(s, 140) - 9) * 6.4, pct: linha([[9, 100], [140, 12]], s),
      lat: PARTIDA.lat + y / 111_195, lon: PARTIDA.lon + x / (111_195 * Math.cos(PARTIDA.lat * Math.PI / 180)), alt: linha(ALTO, s) + MAR, baro: linha(ALTO, s) + 0.3, kmh: Math.hypot(x - ax, y - ay) * 7.2, rumo: (Math.atan2(x - ax, y - ay) * 180 / Math.PI + 360) % 360, sats: Math.min(14, 3 + Math.floor(s * 2)),
      lq: Math.round(linha(SINAL, s)), dbm: Math.round(-45 - longe * 0.25 - (100 - linha(SINAL, s)) * 0.3), modo: MODOS.findLast(([x]) => s >= x)[1], proa: linha(LADO, s) % 360,
    };
    const [sinal, bateria, gps, modo, atitude, baro] = pacotes(e);
    return [ms % 300 === 0 && sinal, ms % 500 === 0 && bateria, ms % 500 === 200 && gps, ms % 500 === 200 && baro, ms % 1000 === 100 && modo, ms % 200 === 100 && atitude].filter(Boolean);
  }
}
