// Do momento marcado na estação (spectre-diario/lib/marcas.mjs) ao segundo do vídeo.
const ANTES = 8, DEPOIS = 4;     // s: quem marca aperta depois que a cena aconteceu
const FOLGA = 60_000, DIA = 86_400_000; // ms: diferença entre a hora do celular e a do PC; quanto o app pode ficar aberto

/** Quando o app abriu, pelo nome da pasta (wifi-20261226-150000), ou null. */
export const abriu = (id) => { const m = /(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)/.exec(id); if (!m) return null; const [, a, me, d, h, mi, s] = m.map(Number); return new Date(a, me - 1, d, h, mi, s).getTime(); };

/**
 * Os segundos do vídeo `v` que foram marcados.
 * zero: hora do primeiro quadro no relógio da câmera (s), ou null; fim: duração (s); todas: as gravações do evento.
 * O relógio da câmera volta a zero quando o celular reinicia: a hora do PC diz de qual vez que o app abriu é a marca.
 */
export function momentos(v, todas, marcas, zero, fim) {
  const t0 = abriu(v.id); if (t0 === null || zero === null) return [];
  const ate = Math.min(t0 + DIA, ...todas.map((x) => abriu(x.id)).filter((t) => t !== null && t > t0)) - FOLGA;
  return marcas.filter((m) => m.filmando && m.cel !== null && m.t >= t0 - FOLGA && m.t < ate).map((m) => +(m.cel / 1000 - zero).toFixed(3)).filter((s) => s >= 0 && s <= fim).sort((a, b) => a - b);
}

/** Um trecho para cada momento; os que se encostam viram um só. */
export function trechosDe(l, fim) {
  const r = []; for (const s of l) { const de = +Math.max(0, s - ANTES).toFixed(1), ate = +Math.min(fim, s + DEPOIS).toFixed(1); if (r.length && de <= r.at(-1).ate) r.at(-1).ate = ate; else r.push({ de, ate }); }
  return r;
}
