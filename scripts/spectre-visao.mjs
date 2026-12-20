#!/usr/bin/env node
// Quanto das hélices e motores aparece na imagem da câmera FPV do Spectre, sem dependências.
// Uso: node scripts/spectre-visao.mjs [--lente 2.1|2.8|ga12pro] [--incl 30 --x 0 --y 54 --z 24] [--R 80.67 --ang 53.83]
//
// Para cada pixel de uma grade da imagem, traça o raio a partir da lente e verifica se ele
// atravessa o envelope de uma hélice (disco Ø89,5 × 6 mm) ou de um motor (Ø18,25 × 18,5 mm).
// Resultado: porcentagem da imagem coberta. ESTIMATIVA: lentes modeladas pela ficha
// (2,8 mm retilínea ~90° H; 2,1 mm Commonlands 129° H em projeção equidistante, que dá
// ~148° na diagonal, um pouco mais que os 142° da ficha, portanto conservador).
// Geometria padrão da rev. C (R = 83,3 mm, braços a 55°, hélices de z 25,5 a 31,5 mm, motores de 6 a 24,5 mm).
// Rev. I (base JeNo 3,5"): --R 80.67 --ang 53.83 (y medido a partir do centro dos motores).

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, l) => (x.startsWith("--") ? [...a, [x.slice(2), l[i + 1]]] : a), []));
const R = +(args.R ?? 83.3), A0 = +(args.ang ?? 55), ANG = [A0, 180 - A0, 180 + A0, 360 - A0];
const rad = (g) => (g * Math.PI) / 180;
const motores = ANG.map((a) => [R * Math.sin(rad(a)), R * Math.cos(rad(a))]);
const obst = [
  ...motores.map(([x, y]) => ({ x, y, r: 89.5 / 2, z0: 25.5, z1: 31.5, tipo: "helice" })),
  ...motores.map(([x, y]) => ({ x, y, r: 18.25 / 2, z0: 6, z1: 24.5, tipo: "motor" })),
];
const LENTES = {
  "2.8": { nome: "2,8 mm (retilínea, ~90° H)", proj: "reti", hH: 45, hV: Math.atan(1.59 / 2.8) * 180 / Math.PI },
  "2.1": { nome: "2,1 mm (Commonlands, 129° H)", proj: "equi", hH: 64.5 },
  // HIPÓTESE sem ficha: uma 1,8 mm para sensor 1/2,8" ficaria por volta de 160° H. Conferir a ficha
  // (FOV e círculo de imagem ≥ 6,4 mm) antes de usar; só para comparação.
  "1.8": { nome: "1,8 mm (HIPÓTESE ~160° H, sem ficha)", proj: "equi", hH: 80 },
  // Grande-angular do Xiaomi 12 Pro: 115° na diagonal (Xiaomi), imagem corrigida (retilínea), vídeo 16:9
  // recortado do sensor 4:3 -> ~103° H x ~71° V. ESTIMATIVA.
  "ga12pro": { nome: "grande-angular do 12 Pro (~103° H, retilínea)", proj: "reti", hH: Math.atan(Math.tan(rad(57.5)) * 0.8) * 180 / Math.PI, hV: Math.atan(Math.tan(rad(57.5)) * 0.45) * 180 / Math.PI },
};
const W = 16, H = 9; // proporção 16:9 do IMX415

function raio(lente, u, v) { // u, v em [-1, 1]
  if (lente.proj === "reti") {
    const d = [u * Math.tan(rad(lente.hH)), 1, v * Math.tan(rad(lente.hV))];
    const n = Math.hypot(...d);
    return d.map((c) => c / n);
  }
  const ru = u * W, rv = v * H, r = Math.hypot(ru, rv);
  const th = rad(lente.hH) * (r / W), ph = Math.atan2(rv, ru);
  return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
}

function bate(o, d, ob, alcance = 400) {
  // Intervalo de t em que o raio está entre z0 e z1.
  let t0 = 0, t1 = alcance;
  if (Math.abs(d[2]) < 1e-9) { if (o[2] < ob.z0 || o[2] > ob.z1) return false; }
  else {
    let a = (ob.z0 - o[2]) / d[2], b = (ob.z1 - o[2]) / d[2];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return false;
  }
  // Distância do centro do disco ao segmento em planta.
  const px = o[0] + d[0] * t0, py = o[1] + d[1] * t0, qx = o[0] + d[0] * t1, qy = o[1] + d[1] * t1;
  const sx = qx - px, sy = qy - py, L2 = sx * sx + sy * sy;
  let k = L2 > 0 ? ((ob.x - px) * sx + (ob.y - py) * sy) / L2 : 0;
  k = Math.max(0, Math.min(1, k));
  return Math.hypot(px + k * sx - ob.x, py + k * sy - ob.y) <= ob.r;
}

export function cobertura(lente, incl, y, z, N = 96, x = 0) {
  const c = Math.cos(rad(incl)), s = Math.sin(rad(incl));
  let hel = 0, mot = 0, tot = 0;
  const M = Math.round((N * H) / W);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const u = -1 + (2 * i + 1) / N, v = -1 + (2 * j + 1) / M;
    const [dx, dy, dz] = raio(lente, u, v);
    const d = [dx, dy * c - dz * s, dy * s + dz * c]; // inclina para cima em torno de x
    tot++;
    const o = [x, y, z];
    if (obst.some((ob) => ob.tipo === "helice" && bate(o, d, ob))) hel++;
    else if (obst.some((ob) => ob.tipo === "motor" && bate(o, d, ob))) mot++;
  }
  return { helice: (100 * hel) / tot, motor: (100 * mot) / tot };
}

const f = (v) => (v < 0.05 ? "0" : v.toFixed(1).replace(".", ","));
if (args.incl) {
  const L = LENTES[args.lente || "2.1"];
  const r = cobertura(L, +args.incl, +(args.y ?? 54), +(args.z ?? 24), 96, +(args.x ?? 0));
  console.log(`${L.nome}, incl. ${args.incl}°, lente em x = ${args.x ?? 0}, y = ${args.y ?? 54}, z = ${args.z ?? 24}: hélices ${f(r.helice)}%, motores ${f(r.motor)}% da imagem`);
} else {
  for (const k of [args.lente || "2.1"]) {
    const L = LENTES[k];
    console.log(`Lente ${L.nome}: % da imagem coberta por hélices (+ motores), ESTIMATIVA`);
    const posicoes = [[54, 24], [54, 32], [54, 40], [60, 32], [60, 40], [66, 40]];
    console.log(`| Inclinação | ${posicoes.map(([y, z]) => `y ${y} / z ${z}`).join(" | ")} |`);
    console.log(`|---:|${posicoes.map(() => "---:").join("|")}|`);
    for (const incl of [0, 10, 20, 30, 40, 50]) {
      console.log(`| ${incl}° | ${posicoes.map(([y, z]) => { const r = cobertura(L, incl, y, z); return `${f(r.helice)}${r.motor >= 0.05 ? ` (+${f(r.motor)})` : ""}`; }).join(" | ")} |`);
    }
  }
}
