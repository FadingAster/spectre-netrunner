#!/usr/bin/env node
// Estudo paramétrico de geometrias do frame do Spectre, sem dependências.
// Uso:
//   node scripts/spectre-geometria.mjs              tabela Markdown no terminal
//   node scripts/spectre-geometria.mjs --svg        também grava hardware/drone/geometrias-dimensionadas.svg
//   node scripts/spectre-geometria.mjs --self-test  confere os números publicados em docs/01-drone.md
//
// Modelo: vista superior (planta). x = lateral (direita +), y = longitudinal (frente +), em mm.
// Os volumes de cada nível são projetados no plano das hélices, o que é conservador:
// peças em alturas diferentes podem, na prática, ficar mais perto dos discos.
// Os resultados são ESTIMATIVAS geométricas. Não substituem CAD 3D, tolerâncias,
// deformação, resistência nem ensaio. Cada entrada traz fonte e nível de evidência.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ---------------------------------------------------------------- entradas
// Hélice: maior diâmetro de catálogo entre as candidatas (Gemfan 3520-3, 89,5 mm). CATÁLOGO.
const DISCO = 89.5;
// Aro: folga radial e largura. HIPÓTESE de estudo, as mesmas de docs/01-drone.md.
const ARO_FOLGA = 4.0;
const ARO_LARGURA = 2.5;
// Folgas mínimas em planta. HIPÓTESE de estudo (a definir com tolerâncias reais).
const MARGEM_VOLUME = 3.0; // disco ou aro até qualquer volume central
const MARGEM_ARO_ARO = 3.0; // entre aros (ou discos) vizinhos

// Volumes centrais: retângulos [nome, cx, cy, largura x, comprimento y, evidência].
const VOLUMES = [
  ["Baia da bateria (LiPo 850 e 18650 4S1P 2×2)", 0, 0, 37, 65, "PROPOSTA (envelope dos packs de catálogo)"],
  ["Cube G4 3IN1", 0, 0, 33.2, 33.2, "CATÁLOGO BETAFPV"],
  ["Placa MC800S (SSC338Q + IMX415)", 0, 0, 38, 38, "HIPÓTESE 38×38 mm, medir a placa recebida"],
  ["Rádio BL-M8812EU2", 0, -16, 32, 32, "CATÁLOGO LB-LINK; dissipador e ventoinha a medir"],
  ["GPS GM10 Nano V3.1", 0, -40, 12, 16, "CATÁLOGO Flywoo; posição HIPÓTESE"],
  ["Módulo do nariz (câmera + suporte)", 0, 43.5, 30, 22, "HIPÓTESE, medir câmera e lente"],
];
// Câmera: frente da lente na borda dianteira do módulo do nariz.
const CAMERA_Y = 43.5 + 22 / 2;

// Geometrias: ângulos dos motores medidos a partir da frente, em graus, no sentido horário.
// Todos os motores ficam no mesmo raio R. As proporções são HIPÓTESES de estudo.
const GEOMETRIAS = [
  { nome: "True X", angulos: [45, 135, 225, 315], nota: "Quadrado simétrico." },
  { nome: "Wide X", angulos: [55, 125, 235, 305], nota: "Largura/comprimento ≈ 1,43." },
  { nome: "Stretch X", angulos: [35, 145, 215, 325], nota: "Comprimento/largura ≈ 1,43." },
  { nome: "Deadcat", angulos: [60, 135, 225, 300], nota: "Dianteiros a 60°, traseiros a 135°." },
  { nome: "H", angulos: [55, 125, 235, 305], nota: "Mesmas posições do Wide X; difere na estrutura (travessas)." },
  { nome: "Plus (+)", angulos: [0, 90, 180, 270], nota: "Motor dianteiro no eixo da câmera." },
];

// ---------------------------------------------------------------- geometria
const rad = (g) => (g * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const motores = (angulos, R) => angulos.map((a) => ({ x: R * Math.sin(rad(a)), y: R * Math.cos(rad(a)) }));
function distRet(p, [, cx, cy, w, l]) {
  const dx = Math.max(Math.abs(p.x - cx) - w / 2, 0);
  const dy = Math.max(Math.abs(p.y - cy) - l / 2, 0);
  return Math.hypot(dx, dy);
}
const raioDisco = (d = DISCO) => d / 2;
const raioAro = (d = DISCO) => d / 2 + ARO_FOLGA + ARO_LARGURA;

// Pior folga de cada restrição para um conjunto de motores e um raio de círculo r.
function folgas(ms, r, volumes = VOLUMES) {
  const res = [];
  for (const v of volumes) {
    const f = Math.min(...ms.map((m) => distRet(m, v))) - r;
    res.push({ restricao: v[0], folga: f, minimo: MARGEM_VOLUME });
  }
  let entre = Infinity;
  for (let i = 0; i < ms.length; i++)
    for (let j = i + 1; j < ms.length; j++) entre = Math.min(entre, Math.hypot(ms[i].x - ms[j].x, ms[i].y - ms[j].y) - 2 * r);
  res.push({ restricao: "Entre hélices vizinhas", folga: entre, minimo: MARGEM_ARO_ARO });
  return res;
}
const atende = (ms, r) => folgas(ms, r).every((f) => f.folga >= f.minimo - 1e-9);

// Menor R tal que todas as restrições valem para qualquer raio entre R e RMAX.
function raioMinimo(angulos, r) {
  const RMAX = 250, PASSO = 0.01;
  let R = RMAX;
  if (!atende(motores(angulos, R), r)) return null;
  while (R - PASSO > 10 && atende(motores(angulos, R - PASSO), r)) R -= PASSO;
  return Math.round(R * 100) / 100;
}

// Meio-ângulo horizontal livre a partir da câmera, olhando para a frente (+y).
// Planta: ignora a diferença de altura entre lente e hélices, logo é conservador.
function fovLivre(ms, r) {
  let meio = 90;
  for (const m of ms) {
    const dx = Math.abs(m.x), dy = m.y - CAMERA_Y, d = Math.hypot(dx, dy);
    if (d <= r) return 0;
    const centro = Math.atan2(dx, dy); // 0 = à frente
    meio = Math.min(meio, Math.max(0, deg(centro - Math.asin(r / d))));
  }
  return 2 * meio;
}

function analisar(g) {
  const out = { ...g };
  out.Rdisco = raioMinimo(g.angulos, raioDisco());
  out.Raro = raioMinimo(g.angulos, raioAro());
  const ms = motores(g.angulos, out.Raro);
  out.motores = ms;
  const ra = raioAro();
  out.largura = Math.max(...ms.map((m) => m.x)) - Math.min(...ms.map((m) => m.x)) + 2 * ra;
  out.comprimento = Math.max(...ms.map((m) => m.y)) - Math.min(...ms.map((m) => m.y)) + 2 * ra;
  out.alavancaRoll = ms.reduce((s, m) => s + Math.abs(m.x), 0) / ms.length;
  out.alavancaPitch = ms.reduce((s, m) => s + Math.abs(m.y), 0) / ms.length;
  out.fov = fovLivre(ms, ra);
  const fs_ = folgas(ms, ra);
  out.limitante = fs_.reduce((a, b) => (b.folga - b.minimo < a.folga - a.minimo ? b : a)).restricao;
  return out;
}

// ---------------------------------------------------------------- self-test
// Reproduz os valores publicados em docs/01-drone.md (cálculo manual anterior):
// X simétrico de 156 mm e 180 mm na diagonal, disco nominal 88,9 mm, pack 64×30 centrado,
// rádio 32×32 centrado 16 mm atrás; aro de estudo sobre disco de 90 mm (Ø externo 103 mm).
function selfTest() {
  const vols = [["Pack 64×30", 0, 0, 30, 64], ["Rádio 32×32", 0, -16, 32, 32]];
  const casos = [
    { diag: 156, r: 88.9 / 2, esperado: [1.9, 1.0], rotulo: "156 mm, disco 88,9" },
    { diag: 156, r: 103 / 2, esperado: [-5.1, -6.0], rotulo: "156 mm, aro Ø103 (invasão)" },
    { diag: 180, r: 103 / 2, esperado: [6.5, 5.7], rotulo: "180 mm, aro Ø103" },
  ];
  let ok = true;
  for (const c of casos) {
    const ms = motores([45, 135, 225, 315], c.diag / 2);
    const f = folgas(ms, c.r, vols).slice(0, 2).map((x) => x.folga);
    const passa = f.every((v, i) => Math.abs(v - c.esperado[i]) <= 0.1);
    ok &&= passa;
    console.log(`${passa ? "OK  " : "FALHA"} ${c.rotulo}: bateria ${f[0].toFixed(2)} (esperado ${c.esperado[0]}), rádio ${f[1].toFixed(2)} (esperado ${c.esperado[1]})`);
  }
  const ext = 180 * Math.SQRT1_2 + 103; // distância lateral entre eixos + Ø externo do aro
  const passaExt = Math.abs(ext - 230) <= 0.5;
  ok &&= passaExt;
  console.log(`${passaExt ? "OK  " : "FALHA"} 180 mm: largura externa ${ext.toFixed(1)} mm (esperado ~230)`);
  console.log(ok ? "Autoteste aprovado." : "Autoteste reprovado.");
  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------- saída
const n1 = (v) => (v == null ? "—" : v.toFixed(1).replace(".", ","));
function tabela(rs) {
  const L = [];
  L.push(`Estudo de geometria do Spectre · disco ${n1(DISCO)} mm · aro Ø${n1(2 * raioAro())} mm externo · margens ${n1(MARGEM_VOLUME)}/${n1(MARGEM_ARO_ARO)} mm (HIPÓTESE)`);
  L.push("");
  L.push("| Geometria | R mín. sem aros (mm) | R mín. com aros (mm) | Diagonal equivalente com aros (mm) | Externo com aros L × C (mm) | Alavanca roll / pitch (mm) | FOV horizontal livre dos aros (°) | Restrição limitante |");
  L.push("|---|---:|---:|---:|---|---|---:|---|");
  for (const r of rs)
    L.push(`| ${r.nome} | ${n1(r.Rdisco)} | ${n1(r.Raro)} | ${n1(2 * r.Raro)} | ${n1(r.largura)} × ${n1(r.comprimento)} | ${n1(r.alavancaRoll)} / ${n1(r.alavancaPitch)} | ${n1(r.fov)} | ${r.limitante} |`);
  L.push("");
  L.push("R = distância do centro do frame ao eixo de cada motor. FOV livre = abertura horizontal, a partir da lente, sem aros na imagem (planta; conservador).");
  L.push("Volumes considerados:");
  for (const v of VOLUMES) L.push(`- ${v[0]}: ${v[3]} × ${v[4]} mm em (${v[1]}, ${v[2]}) — ${v[5]}`);
  return L.join("\n");
}

function svg(rs) {
  const COL = 3, PW = 420, PH = 500, TOP = 110;
  const W = COL * PW + 40, H = TOP + Math.ceil(rs.length / COL) * PH + 60;
  const ra = raioAro(), rd = raioDisco();
  const esc = 1.05; // px por mm (escala comum a todos os painéis)
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title description">`);
  out.push(`  <title id="title">Spectre — geometrias dimensionadas com aros</title>`);
  out.push(`  <desc id="description">Seis geometrias na menor distância entre motores que respeita as margens de estudo com aros removíveis. Mostra discos, aros, volumes centrais projetados e o campo de visão horizontal livre a partir da câmera. Gerado por scripts/spectre-geometria.mjs.</desc>`);
  out.push(`  <defs><style>
    text { font-family: 'Segoe UI', Arial, sans-serif; fill: #182e3e; }
    .title { font-size: 30px; font-weight: 700; } .heading { font-size: 20px; font-weight: 700; }
    .small { font-size: 13px; fill: #526575; } .tiny { font-size: 11px; fill: #526575; }
    .disc { fill: #e2f0f5; stroke: #8ab3c5; stroke-width: 1; stroke-dasharray: 4 3; }
    .ring { fill: none; stroke: #324b5a; stroke-width: ${(ARO_LARGURA * esc).toFixed(2)}; stroke-opacity: .55; }
    .vol { fill: #d8e3eb; fill-opacity: .55; stroke: #647c8e; stroke-width: 1; }
    .hyp { fill: #fff3d6; fill-opacity: .6; stroke: #ac7a22; stroke-width: 1; stroke-dasharray: 5 3; }
    .arm { stroke: #647c8e; stroke-width: 7; stroke-linecap: round; }
    .motor { fill: #607988; stroke: #324b5a; stroke-width: 1; }
    .fov { fill: #f8cd65; fill-opacity: .25; stroke: #ccaf65; stroke-width: 1; stroke-dasharray: 5 4; }
  </style></defs>`);
  out.push(`  <rect width="${W}" height="${H}" fill="#f0f4f6"/>`);
  out.push(`  <text x="24" y="44" class="title">Geometrias dimensionadas · Spectre</text>`);
  out.push(`  <text x="24" y="70" class="small">Menor distância entre motores com aros (Ø${n1(2 * ra)} mm externo) e margens de ${n1(MARGEM_VOLUME)} mm · escala comum · frente para cima · estimativa em planta, ${new Date().toISOString().slice(0, 10)}</text>`);
  out.push(`  <text x="24" y="90" class="small">Tracejado laranja = volume com cota HIPOTÉTICA (medir). Cinza = cota de catálogo ou proposta. Leque amarelo = FOV horizontal livre dos aros.</text>`);
  rs.forEach((r, i) => {
    const ox = 20 + (i % COL) * PW + PW / 2, oy = TOP + Math.floor(i / COL) * PH + 225;
    const topo = TOP + Math.floor(i / COL) * PH;
    const P = (x, y) => `${(ox + x * esc).toFixed(1)},${(oy - y * esc).toFixed(1)}`;
    out.push(`  <g>`);
    out.push(`    <rect x="${ox - PW / 2 + 6}" y="${topo}" width="${PW - 12}" height="${PH - 14}" rx="10" fill="#fff" stroke="#c9d6df"/>`);
    out.push(`    <text x="${ox - PW / 2 + 22}" y="${topo + 30}" class="heading">${r.nome}</text>`);
    // campo de visão
    const meio = rad(r.fov / 2), raioFov = 95;
    const cx = ox, cy = oy - CAMERA_Y * esc;
    out.push(`    <path class="fov" d="M ${cx} ${cy} L ${(cx - Math.sin(meio) * raioFov).toFixed(1)} ${(cy - Math.cos(meio) * raioFov).toFixed(1)} A ${raioFov} ${raioFov} 0 0 1 ${(cx + Math.sin(meio) * raioFov).toFixed(1)} ${(cy - Math.cos(meio) * raioFov).toFixed(1)} Z"/>`);
    for (const m of r.motores) out.push(`    <line class="arm" x1="${ox}" y1="${oy}" x2="${P(m.x, m.y).split(",")[0]}" y2="${P(m.x, m.y).split(",")[1]}"/>`);
    for (const v of VOLUMES) {
      const [, vx, vy, w, l, ev] = v;
      out.push(`    <rect class="${ev.startsWith("HIPÓTESE") ? "hyp" : "vol"}" x="${(ox + (vx - w / 2) * esc).toFixed(1)}" y="${(oy - (vy + l / 2) * esc).toFixed(1)}" width="${(w * esc).toFixed(1)}" height="${(l * esc).toFixed(1)}"/>`);
    }
    for (const m of r.motores) {
      const [x, y] = P(m.x, m.y).split(",");
      out.push(`    <circle class="disc" cx="${x}" cy="${y}" r="${(rd * esc).toFixed(1)}"/>`);
      out.push(`    <circle class="ring" cx="${x}" cy="${y}" r="${((ra - ARO_LARGURA / 2) * esc).toFixed(1)}"/>`);
      out.push(`    <circle class="motor" cx="${x}" cy="${y}" r="${(18.25 / 2 * esc).toFixed(1)}"/>`);
    }
    const base = topo + PH - 88;
    out.push(`    <text x="${ox - PW / 2 + 22}" y="${base}" class="small">R = ${n1(r.Raro)} mm · diagonal eq. ${n1(2 * r.Raro)} mm · externo ${n1(r.largura)} × ${n1(r.comprimento)} mm</text>`);
    out.push(`    <text x="${ox - PW / 2 + 22}" y="${base + 18}" class="small">Sem aros: R = ${n1(r.Rdisco)} mm · FOV livre dos aros: ${n1(r.fov)}°</text>`);
    out.push(`    <text x="${ox - PW / 2 + 22}" y="${base + 36}" class="tiny">Limita: ${r.limitante}.</text>`);
    out.push(`    <text x="${ox - PW / 2 + 22}" y="${base + 52}" class="tiny">${r.nota}</text>`);
    out.push(`  </g>`);
  });
  out.push(`  <text x="24" y="${H - 22}" class="tiny">Estimativa geométrica para escolher a geometria. Alturas, tolerâncias, fixação dos aros, juntas dos braços, deformação e resistência ficam para o CAD 3D e os ensaios.</text>`);
  out.push(`</svg>`);
  return out.join("\n") + "\n";
}

// ---------------------------------------------------------------- main
const args = process.argv.slice(2);
if (args.includes("--self-test")) selfTest();
const rs = GEOMETRIAS.map(analisar);
console.log(tabela(rs));
if (args.includes("--svg")) {
  const dest = path.join(ROOT, "hardware/drone/geometrias-dimensionadas.svg");
  fs.writeFileSync(dest, svg(rs));
  console.log(`\nSVG gravado em ${path.relative(ROOT, dest).split(path.sep).join("/")}`);
}
