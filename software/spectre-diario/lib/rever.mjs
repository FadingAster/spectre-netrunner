// Spectre: o que mostrar em cada instante do voo. Usado pela página (rever.js), por voos.mjs e pelos testes; não toca em arquivos.
export const SEGURA = 3000; // ms: por quanto tempo vale o último valor que o drone mandou

/** Metros entre dois pontos [lat, lon] próximos. */
export function metros([la, lo], [lb, lp]) { const g = Math.PI / 180; return Math.hypot((lp - lo) * Math.cos(((la + lb) / 2) * g), lb - la) * g * 6_371_000; }

/** O voo no instante t (ms). Os números são os últimos que chegaram; só a posição é ligada entre dois pontos, para o drone andar liso no mapa. */
export function instante(voo, t) {
  const l = voo.pontos; let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].t <= t) a = m + 1; else b = m; }
  const o = l[a - 1], q = l[a]; if (!o || t - o.t > SEGURA) return {};
  const k = o.p && q?.p && q.t - o.t <= SEGURA ? (t - o.t) / (q.t - o.t) : 0, p = k ? [o.p[0] + (q.p[0] - o.p[0]) * k, o.p[1] + (q.p[1] - o.p[1]) * k] : o.p;
  return { ...o, p, longe: p && voo.casa ? metros(voo.casa, p) : undefined };
}

/** O vídeo que estava sendo gravado em t, ou null. Com dois ao mesmo tempo, o que começou depois. */
export function videoEm(videos, t) { return videos.filter((v) => v.comeco !== null && t >= v.comeco && t < v.comeco + v.ms).sort((a, b) => b.comeco - a.comeco)[0] ?? null; }
