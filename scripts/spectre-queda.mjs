#!/usr/bin/env node
// Estimativa de queda e impacto nos braços do Spectre (rev. B), sem dependências.
// Uso: node scripts/spectre-queda.mjs
//
// Modelo: braço como viga em balanço, engastado na borda da aba das placas.
// Impacto rígido: a energia cinética da "massa efetiva" vai toda para a flexão do braço.
// Isso ignora hélice, sino do motor, chão macio e atrito, então os números absolutos são
// conservadores e servem para COMPARAR variantes, não para prever uma queda real.
// Propriedades do carbono são HIPÓTESE (placa 3K típica); conferir com o fornecedor.

const MPA = 1; // N/mm²
const mat = { E: 55000 * MPA, sigma: 600 * MPA };        // HIPÓTESE: módulo e resistência à flexão
const faixa = { E: [45000, 70000], sigma: [400, 800] }; // HIPÓTESE: faixa típica para sensibilidade

// Geometria da rev. B (hardware/drone/cad/spectre-rev-b/geometry/build.py)
const R = 83.3;                 // centro → eixo do motor
const BORDA_ABA = 41 + 8;       // aba de 16 mm termina em semicírculo de raio 8 centrado em r = 41
const L = R - BORDA_ABA;        // trecho livre do braço até o motor
const T = 4.0;                  // DECISÃO do autor: braço de 4 mm
const RAIZ = 22.0, PARAF = [27.0, 39.0];

// Massas (g). ESTIMATIVAS: catálogo + modelo; frame da rev. B; eletrônica a pesar.
const massa = {
  lipo: 250,                    // configuração com LiPo 850 (~250 g, a confirmar na balança)
  liion: 330,                   // com Li-ion 4S1P (~184 g de células)
  ponta: 9.1 + 1.5 + 3.0,       // motor + hélice + parte do braço que acompanha a ponta
};
// Raios de giração estimados (mm) a partir da distribuição de massas do modelo (ver docs).
const k = { horizontal: 34.4, vertical: 43.5 };

const g = 9.81;
const viga = (b, t) => ({ I_fora: (b * t ** 3) / 12, c_fora: t / 2, I_plano: (t * b ** 3) / 12, c_plano: b / 2 });
// Energia que o braço absorve até romper: E = σ² (I/c²) L / (6 E). Para seção retangular, I/c² = b·t/3
// nas duas direções, então a energia é proporcional ao volume do trecho livre.
const energia = (I, c, m = mat) => (m.sigma ** 2 * (I / c ** 2) * L) / (6 * m.E) / 1000; // J
const forca = (I, c, m = mat) => (m.sigma * I) / (L * c);                                  // N
const meff = (m, r, kk) => m / (1 + (r / kk) ** 2);                                         // g
const vel = (E, mg) => Math.sqrt((2 * E) / (mg / 1000));                                     // m/s
const altura = (v) => (v * v) / (2 * g);                                                     // m
const n1 = (v, d = 1) => v.toFixed(d).replace(".", ",");

const linhas = [];
const L_ = (s = "") => linhas.push(s);
L_(`Spectre rev. B: estimativa de impacto nos braços (ESTIMATIVA; carbono E = ${mat.E / 1000} GPa, σ = ${mat.sigma} MPa, HIPÓTESE)`);
L_(`Trecho livre do braço: ${n1(L)} mm (R ${R} − borda da aba ${BORDA_ABA}). Espessura ${T} mm.`);
L_("");
L_("| Largura | Energia até romper | Queda plana (só a ponta) | Queda sobre um motor, LiPo | Idem, Li-ion | Batida lateral, LiPo |");
L_("|---:|---:|---|---|---|---|");
for (const b of [12, 14]) {
  const v = viga(b, T);
  const E = energia(v.I_fora, v.c_fora);
  const plana = vel(E, massa.ponta);
  const umLipo = vel(E, meff(massa.lipo, R, k.horizontal));
  const umLiion = vel(E, meff(massa.liion, R, k.horizontal));
  const lateral = vel(energia(v.I_plano, v.c_plano), meff(massa.lipo, R, k.vertical));
  L_(`| ${b} mm | ${n1(E, 2)} J | ${n1(plana)} m/s (~${n1(altura(plana))} m) | ${n1(umLipo)} m/s (~${n1(altura(umLipo))} m) | ${n1(umLiion)} m/s (~${n1(altura(umLiion))} m) | ${n1(lateral)} m/s (~${n1(lateral * 3.6, 0)} km/h) |`);
}
L_("");
{
  const h = (sg, E) => altura(vel(energia(viga(14, T).I_fora, T / 2, { E, sigma: sg }), meff(massa.lipo, R, k.horizontal)));
  L_(`Sensibilidade (braço de 14 mm, queda sobre um motor, LiPo): ` + faixa.sigma.map((sg) => `σ ${sg} MPa: ${n1(h(sg, faixa.E[1]))}–${n1(h(sg, faixa.E[0]))} m`).join("; ") + ` (E de ${faixa.E[1] / 1000} a ${faixa.E[0] / 1000} GPa).`);
}
L_("");
L_("Junta: esforço quando o braço de 14 mm chega à ruptura");
const v14 = viga(14, T);
const Ff = forca(v14.I_fora, v14.c_fora);
const M = Ff * L;
const R2 = M / (BORDA_ABA - RAIZ);   // reação na raiz (placa oposta)
const R1 = Ff + R2;                  // reação na borda da aba (placa que segura a ponta)
L_(`- Fora do plano (ponta empurrada para cima): força na ponta ${n1(Ff, 0)} N; a borda da aba da placa de fixação recebe ~${n1(R1, 0)} N.`);
for (const tp of [2, 3]) {
  for (const balanco of [10, 6.5]) {
    const Z = (16 * tp ** 2) / 6;
    const s = (R1 * (balanco / 2)) / Z;  // carga distribuída no balanço da aba além do parafuso externo
    L_(`  - Placa de ${tp} mm, aba ${n1(balanco)} mm além do parafuso externo: ~${n1(s, 0)} MPa na aba (${s > mat.sigma ? "ROMPE antes do braço" : s > 0.7 * mat.sigma ? "aguenta, margem pequena" : "aguenta o braço"}).`);
  }
}
const Fp = forca(v14.I_plano, v14.c_plano);
const Mp = Fp * L;
L_(`- No plano (batida lateral): força na ponta ${n1(Fp, 0)} N, momento ${n1(Mp / 1000, 1)} N·m na junta.`);
const capParafuso = 2 * 0.6 * 800 * 5.03; // M3 classe 8.8, área do núcleo 5,03 mm², cisalhamento duplo (HIPÓTESE)
const capFuro = 3.2 * T * 350;            // esmagamento do furo no braço de carbono, ~350 MPa (HIPÓTESE)
for (const esp of [PARAF[1] - PARAF[0], 20]) {
  const Fb = Mp / esp;
  L_(`  - Parafusos a ${esp} mm um do outro: ~${n1(Fb, 0)} N por parafuso (parafuso M3 em cisalhamento duplo ~${n1(capParafuso, 0)} N; furo do braço ~${n1(capFuro, 0)} N).`);
}
console.log(linhas.join("\n"));

// ------------------------------------------------------------------ rev. C
// Junta reforçada (hardware/drone/cad/spectre-rev-c): parafuso externo a 43 mm, aba até 51 mm,
// batente central com lingueta de 6 × 5 mm na raiz do braço (contato lateral em r ≈ 19,5 mm).
{
  const c = { externo: 43, borda: 43 + 8, linguetaR: 19.5, lingueta: [6, 5] };
  const Lc = R - c.borda;
  const s = [];
  s.push("", `Rev. C: trecho livre ${n1(Lc)} mm; balanço da aba além do parafuso externo 8 mm.`);
  const Ic = viga(14, T);
  const Fc = (mat.sigma * Ic.I_fora) / (Lc * Ic.c_fora);
  const R1c = Fc + (Fc * Lc) / (c.borda - RAIZ);
  s.push(`- Energia até romper o braço de 14 mm: ${n1((mat.sigma ** 2 * (Ic.I_fora / Ic.c_fora ** 2) * Lc) / (6 * mat.E) / 1000, 2)} J. Na ruptura, a borda da aba recebe ~${n1(R1c, 0)} N.`);
  for (const tp of [2, 2.5, 3]) {
    const sg = (R1c * 4) / ((16 * tp ** 2) / 6);
    s.push(`  - Placa de fixação de ${n1(tp)} mm: ~${n1(sg, 0)} MPa na aba (${sg > mat.sigma ? "ROMPE antes do braço" : sg > 0.7 * mat.sigma ? "aguenta, margem pequena" : "aguenta o braço"}).`);
  }
  const Mp = (mat.sigma * Ic.I_plano) / Ic.c_plano; // momento no plano na ruptura (independe de L)
  const Fl = Mp / (c.externo - c.linguetaR);
  s.push(`- No plano: ${n1(Mp / 1000, 1)} N·m reagidos pelo par lingueta–parafuso externo (${n1(c.externo - c.linguetaR)} mm): ~${n1(Fl, 0)} N.`);
  s.push(`  - Parafuso externo: ~${n1(Fl, 0)} N contra ~${n1(2 * 0.6 * 800 * 5.03, 0)} N do M3 em cisalhamento duplo e ~${n1(3.2 * T * 350, 0)} N de esmagamento do furo.`);
  for (const w of [6, 8]) {
    s.push(`  - Lingueta de ${w} mm: cisalhamento ~${n1(Fl / (w * T), 0)} MPa (carbono no plano, HIPÓTESE ~100–150 MPa); contato no batente ~${n1(Fl / (c.lingueta[1] * T), 0)} MPa.`);
  }
  console.log(s.join("\n"));
}
