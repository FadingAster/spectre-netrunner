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
const DENS_CARBONO = 1.6; // g/cm³, HIPÓTESE (igual ao build.py)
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

// ------------------------------------------------------------------ rev. H
// Braço afinado (hardware/drone/cad/spectre-rev-h): 14 mm na borda da aba (r = 51) até BRACO_PONTA
// no início da ponta do motor (r = 71,3), com os rasgos de abraçadeira dos fios. Viga de seção variável,
// carga no eixo do motor; a ruptura acontece na seção com maior σ = M·c/I. Massa total estimada de 278 g.
{
  const R0 = 51, RP = R - 12, Lh = R - R0, W = 1.5, LEN = 3;  // RP: início da ponta de 24 mm
  const variantes = [
    { nome: "Rev. G: 14 mm reto, rasgos em r 62 e 68 a 3,5 mm do eixo", bp: 14, o: 3.5, rasgos: [62, 68] },
    { nome: "Afinado até 10 mm, rasgos como na rev. G", bp: 10, o: 3.5, rasgos: [62, 68] },
    { nome: "Rev. H: afinado até 11 mm, rasgos em r 64 e 69 a 2,5 mm do eixo", bp: 11, o: 2.5, rasgos: [64, 69] },
    { nome: "Rasgo de alívio de 6 mm no meio (r 54 a 68), 14 mm reto", bp: 14, o: 3.5, rasgos: [62, 68], miolo: [54, 68, 6] },
  ];
  const s = ["", `Rev. H: braço afinado (trecho livre ${n1(Lh)} mm; massa total 278 g, ESTIMATIVA)`];
  s.push("", "| Variante | Seção que rompe | Força na ponta | Energia | Queda sobre um motor | Batida lateral | Massa tirada por braço |", "|---|---|---:|---:|---|---|---:|");
  let base = null;
  for (const v of variantes) {
    const n = 1300, dx = Lh / n, sec = [];
    for (let i = 1; i <= n; i++) {
      const x = i * dx, r = R - x;
      let b = r >= RP ? 24 : 14 - (14 - v.bp) * (r - R0) / (RP - R0), vao = 0, vaoIn = 0;
      for (const rc of v.rasgos) if (Math.abs(r - rc) <= LEN / 2) { vao += 2 * W; vaoIn += (2 * v.o + W) ** 3 - (2 * v.o - W) ** 3; }
      if (v.miolo && r >= v.miolo[0] && r <= v.miolo[1]) { vao += v.miolo[2]; vaoIn += v.miolo[2] ** 3; }
      sec.push({ x, r, b, Io: (b - vao) * T ** 3 / 12, Ii: T * (b ** 3 - vaoIn) / 12, A: b - vao });
    }
    const ruptura = (I, c) => sec.reduce((m, q) => { const F = mat.sigma * q[I] / (c(q) * q.x); return F < m.F ? { F, r: q.r } : m; }, { F: Infinity });
    const ro = ruptura("Io", () => T / 2), ri = ruptura("Ii", (q) => q.b / 2);
    const en = (F, I) => sec.reduce((a, q) => a + (F * q.x) ** 2 / (2 * mat.E * q[I]) * dx, 0) / 1000;
    const Eo = en(ro.F, "Io"), Ei = en(ri.F, "Ii");
    const vol = sec.filter((q) => q.r < RP).reduce((a, q) => a + q.A * T * dx, 0);
    base ??= vol;
    const queda = altura(vel(Eo, meff(278, R, k.horizontal))), lat = vel(Ei, meff(278, R, k.vertical));
    s.push(`| ${v.nome} | r ≈ ${n1(ro.r, 0)} mm${Math.abs(ro.r - R0) < 1 ? " (raiz)" : ""} | ${n1(ro.F, 0)} N | ${n1(Eo, 2)} J | ~${n1(queda, 2)} m | ${n1(lat)} m/s | ${n1((base - vol) * DENS_CARBONO / 1000, 2)} g |`);
  }
  s.push("", "Leitura: o rasgo no meio vira a seção que rompe e derruba a queda. O afinado mantém a ruptura na raiz (mesma força, então a junta e a aba não mudam) e absorve mais energia, porque flete mais. Abaixo de 11 mm, a seção dos rasgos de abraçadeira passa a romper antes da raiz.");
  console.log(s.join("\n"));
}

// ------------------------------------------------------------------ rev. I
// Braço de 3,5" do JeNo (hardware/drone/cad/spectre-rev-i): perfil real tirado do DXF por
// hardware/drone/cad/perfil_braco_jeno.py (largura e inércia no plano a cada 0,25 mm de raio).
// Trecho livre a partir da borda da placa do meio (para a força para cima no motor, é ela que segura).
// Massa total estimada de 254 g (reviews/massa_estimada.json da rev. I). Raios de giração da rev. B (ESTIMATIVA).
{
  const { readFileSync } = await import("node:fs");
  const p = JSON.parse(readFileSync(new URL("../hardware/drone/cad/spectre-rev-i/perfil_braco.json", import.meta.url)));
  const Ri = p.r_motor, Tb = 4.0, MASSA_I = 254;
  const s = ["", `Rev. I: braço do JeNo 3,5" (${Tb} mm; motor a ${Ri} mm; massa total ${MASSA_I} g, ESTIMATIVA)`];
  s.push(`- Placas cobrem o braço até r = ${n1(p.cobertura_ate_r.placa_meio, 2)} mm (placa do meio) e ${n1(p.cobertura_ate_r.placa_inferior, 2)} mm (placa inferior).`);
  const linha = (r0, rotulo) => {
    const dx = p.passo_r;
    const sec = p.secoes.filter((q) => q.r > r0 && q.r <= Ri).map((q) => {
      const x = Ri - q.r;                                      // braço de alavanca até o motor
      return { x, r: q.r, b: q.b, Io: (q.b * Tb ** 3) / 12, Ii: q.Ii_por_t * Tb, ci: Math.sqrt((3 * q.Ii_por_t) / q.b) };
    }).filter((q) => q.x > 0.5);
    const ruptura = (I, c) => sec.reduce((m, q) => { const F = (mat.sigma * q[I]) / (c(q) * q.x); return F < m.F ? { F, r: q.r, b: q.b } : m; }, { F: Infinity });
    const ro = ruptura("Io", () => Tb / 2), ri = ruptura("Ii", (q) => q.ci);
    const en = (F, I) => sec.reduce((a, q) => a + ((F * q.x) ** 2 / (2 * mat.E * q[I])) * dx, 0) / 1000;
    const Eo = en(ro.F, "Io"), Ei = en(ri.F, "Ii");
    const queda = altura(vel(Eo, meff(MASSA_I, Ri, k.horizontal))), lat = vel(Ei, meff(MASSA_I, Ri, k.vertical));
    s.push(`| ${rotulo} | r ≈ ${n1(ro.r, 0)} mm (${n1(ro.b)} mm de largura) | ${n1(ro.F, 0)} N | ${n1(Eo, 2)} J | ~${n1(queda, 2)} m | ${n1(lat)} m/s (~${n1(lat * 3.6, 0)} km/h) |`);
  };
  s.push("", "| Trecho livre a partir de | Seção que rompe | Força na ponta | Energia | Queda sobre um motor | Batida lateral |", "|---|---|---:|---:|---|---|");
  linha(p.cobertura_ate_r.placa_meio, "borda da placa do meio");
  linha(p.cobertura_ate_r.placa_inferior, "borda da placa inferior");
  s.push("", "Leitura: o braço do JeNo afina de ~11 mm (junto às placas) até 8 mm (r 57 a 64), quase acompanhando o momento, então rompe junto à borda da placa com metade da força do braço de 14 mm (menos esforço na junta) e absorve mais energia, porque o trecho livre é longo e flete mais. Fica acima da rev. H (~1,9 m), com massa total menor. Mesmas HIPÓTESES de material; a queda real depende do ângulo e do chão.");
  console.log(s.join("\n"));
}

// ------------------------------------------------------------------ rev. K
// Braço da rev. I com 2,5 mm a mais no trecho reto (r = 60). Massa total de 272 g (reviews/massa_estimada.json da rev. K).
{
  const { readFileSync } = await import("node:fs");
  const p = JSON.parse(readFileSync(new URL("../hardware/drone/cad/spectre-rev-k/perfil_braco.json", import.meta.url)));
  const Ri = p.r_motor, Tb = 4.0, MASSA_I = 272;
  const s = ["", `Rev. K: braço do JeNo 3,5" alongado 2,5 mm (${Tb} mm; motor a ${Ri} mm; massa total ${MASSA_I} g, ESTIMATIVA)`];
  s.push(`- Placas cobrem o braço até r = ${n1(p.cobertura_ate_r.placa_meio, 2)} mm (placa do meio) e ${n1(p.cobertura_ate_r.placa_inferior, 2)} mm (placa inferior).`);
  const linha = (r0, rotulo) => {
    const dx = p.passo_r;
    const sec = p.secoes.filter((q) => q.r > r0 && q.r <= Ri).map((q) => {
      const x = Ri - q.r;                                      // braço de alavanca até o motor
      return { x, r: q.r, b: q.b, Io: (q.b * Tb ** 3) / 12, Ii: q.Ii_por_t * Tb, ci: Math.sqrt((3 * q.Ii_por_t) / q.b) };
    }).filter((q) => q.x > 0.5);
    const ruptura = (I, c) => sec.reduce((m, q) => { const F = (mat.sigma * q[I]) / (c(q) * q.x); return F < m.F ? { F, r: q.r, b: q.b } : m; }, { F: Infinity });
    const ro = ruptura("Io", () => Tb / 2), ri = ruptura("Ii", (q) => q.ci);
    const en = (F, I) => sec.reduce((a, q) => a + ((F * q.x) ** 2 / (2 * mat.E * q[I])) * dx, 0) / 1000;
    const Eo = en(ro.F, "Io"), Ei = en(ri.F, "Ii");
    const queda = altura(vel(Eo, meff(MASSA_I, Ri, k.horizontal))), lat = vel(Ei, meff(MASSA_I, Ri, k.vertical));
    s.push(`| ${rotulo} | r ≈ ${n1(ro.r, 0)} mm (${n1(ro.b)} mm de largura) | ${n1(ro.F, 0)} N | ${n1(Eo, 2)} J | ~${n1(queda, 2)} m | ${n1(lat)} m/s (~${n1(lat * 3.6, 0)} km/h) |`);
  };
  s.push("", "| Trecho livre a partir de | Seção que rompe | Força na ponta | Energia | Queda sobre um motor | Batida lateral |", "|---|---|---:|---:|---|---|");
  linha(p.cobertura_ate_r.placa_meio, "borda da placa do meio");
  linha(p.cobertura_ate_r.placa_inferior, "borda da placa inferior");
  console.log(s.join("\n"));
}

// ------------------------------------------------------------------ Apex 5"
// Frame pronto com a placa do celular embaixo da bateria (hardware/drone/cad/spectre-apex5-estudo).
// Braço medido por FOTO do anúncio (1 a 2 mm de erro), 5,5 mm. Além do braço, confere o que é novo aqui: a placa de cima
// levantada, com a bateria empurrando-a contra os dissipadores. Chão rígido (concreto). Tudo ESTIMATIVA.
{
  const { readFileSync } = await import("node:fs");
  const integra = (sec, T, m, fPlano, fFora) => {               // sec: { x: distância até o motor, b, Ii, ci }
    const q = sec.map((s) => ({ ...s, Io: (s.b * T ** 3) / 12 }));
    const F = (I, c) => q.reduce((a, s) => { const f = (m.sigma * s[I]) / (c(s) * s.x); return f < a.F ? { F: f, x: s.x, b: s.b } : a; }, { F: Infinity });
    const en = (f, I) => q.reduce((a, s) => a + ((f * s.x) ** 2 / (2 * m.E * s[I])) * s.dx, 0) / 1000;
    const flex = q.reduce((a, s) => a + ((s.x ** 2) / (m.E * s.Io)) * s.dx, 0);      // mm por N na ponta
    const o = F("Io", () => T / 2), i = F("Ii", (s) => s.ci), Eo = en(o.F, "Io"), Ei = en(i.F, "Ii");
    return { o, i, Eo, Ei, flex, queda: altura(vel(Eo, fFora)), lat: vel(Ei, fPlano) };
  };
  // controle: o braço da rev. K, já calculado acima, tem de dar o mesmo resultado por este caminho
  const pk = JSON.parse(readFileSync(new URL("../hardware/drone/cad/spectre-rev-k/perfil_braco.json", import.meta.url)));
  const secK = pk.secoes.filter((q) => q.r > pk.cobertura_ate_r.placa_meio && q.r <= pk.r_motor - 0.5)
    .map((q) => ({ x: pk.r_motor - q.r, b: q.b, Ii: q.Ii_por_t * 4, ci: Math.sqrt((3 * q.Ii_por_t) / q.b), dx: pk.passo_r }));
  const ctl = integra(secK, 4, mat, meff(272, pk.r_motor, k.vertical), meff(272, pk.r_motor, k.horizontal));

  // [distância do parafuso de dentro, meia largura], igual a BRACO em geometry/build.py; motor em 100,9; placas cobrem até 24,4 e 24,8
  const P = [[14, 6.7], [20, 6.7], [28, 5.6], [45, 5.2], [65, 5.4], [80, 6.0], [87, 8.0], [92, 11.0], [97, 11.6], [104, 11.2]];
  const meia = (s) => { const j = P.findIndex((p) => p[0] >= s); const [a, wa] = P[j - 1], [c, wc] = P[j]; return wa + ((wc - wa) * (s - a)) / (c - a); };
  const MOTOR = 100.9, COBRE = 24.4, T5 = 5.5, dx = 0.25, sec = [];
  for (let s = COBRE + dx / 2; s < MOTOR - 0.5; s += dx) { const b = 2 * meia(s); sec.push({ x: MOTOR - s, b, Ii: (T5 * b ** 3) / 12, ci: b / 2, dx }); }
  const FORA = 0.185, PLANO = 0.252;                             // fração da massa que o motor "sente" (tensor de inércia do CAD)
  const s = ["", "Apex 5\" com a placa do celular (braço de 5,5 mm; motor a 112,5 mm do centro; medidas por foto)"];
  s.push(`- Controle: a rev. K por este caminho dá ~${n1(ctl.queda, 2)} m e ${n1(ctl.lat)} m/s (acima: ~2,53 m e 6,7 m/s).`, "");
  s.push("| Massa | Rompe a | Força no motor | Energia | Queda sobre um motor | Batida lateral |", "|---|---|---:|---:|---|---|");
  let r;
  for (const m of [648, 720]) {
    r = integra(sec, T5, mat, m * PLANO, m * FORA);
    s.push(`| ${m} g | ${n1(MOTOR - r.o.x - COBRE, 0)} mm da borda da placa (${n1(r.o.b)} mm de largura) | ${n1(r.o.F, 0)} N | ${n1(r.Eo, 2)} J | ~${n1(r.queda, 1)} m | ${n1(r.lat)} m/s (~${n1(r.lat * 3.6, 0)} km/h) |`);
  }
  const antigo = [648, 720].map((m) => altura(vel(r.Eo, meff(m, 112.5, k.vertical))));
  s.push("", `- Para comparar com as versões de 3,5" e 4", que usam a distribuição de peso da rev. B: ~${n1(antigo[1])} a ${n1(antigo[0])} m. A tabela usa a distribuição de peso deste modelo, mais severa.`);
  const faixaH = [[400, 70000], [800, 45000]].map(([sigma, E]) => integra(sec, T5, { sigma, E }, 1, 720 * FORA).queda);
  s.push(`- Com carbono pior ou melhor que o suposto (400 MPa e 70 GPa; 800 MPa e 45 GPa): ~${n1(faixaH[0])} a ${n1(faixaH[1])} m, com 720 g.`);
  const ponta = 33.5 + 4.5 + 4;
  s.push(`- Braço no empuxo máximo anunciado (1,98 kg): flete ${n1(1.98 * g * r.flex, 2)} mm. Vibração própria ~${n1(Math.sqrt(1 / (r.flex / 1000) / (ponta / 1000)) / (2 * Math.PI), 0)} Hz.`);
  // junta: placa do meio (2 mm) na borda, com 24,4 - 18,2 mm além do parafuso de fora
  const M5 = r.o.F * (MOTOR - COBRE), R1 = r.o.F + M5 / COBRE, sig = (R1 * ((COBRE - 18.2) / 2)) / ((16 * 2 ** 2) / 6);
  s.push(`- Quando o braço rompe, a borda da placa do meio (2 mm) recebe ~${n1(R1, 0)} N: ~${n1(sig, 0)} MPa (${sig > mat.sigma ? "a placa rompe antes" : sig > 0.7 * mat.sigma ? "aguenta, margem pequena" : "aguenta"}).`);
  const Mp = (mat.sigma * T5 * r.i.b ** 2) / 6, Fp = Mp / 18.2;
  s.push(`- Batida lateral: ~${n1(Fp, 0)} N em cada parafuso do braço (M3 8.8 em cisalhamento duplo ~${n1(2 * 0.6 * 800 * 5.03, 0)} N; furo no carbono ~${n1(3.2 * T5 * 350, 0)} N).`);

  // placa de cima: a bateria pesa no vão de 60 mm entre as colunas do meio; ela verga, encosta nos dissipadores e empurra a placa do celular
  // Antes: chapa e dissipadores apoiados na placa do celular. Depois: chapa presa nas colunas (ideia do autor, 25/12/2026).
  const VAO = 60, LARG = 21, I2 = (LARG * 2 ** 3) / 12, PARADA = 0.003;       // 21 mm: carbono que sobra entre os recortes; parada em 3 mm: HIPÓTESE
  const kCima = [76.8, 172, 384].map((c) => (c * mat.E * I2) / VAO ** 3);      // N/mm: solta, contínua sobre as colunas, engastada
  const kChapa = (t) => {                                                     // alumínio apoiado nas colunas, carga nos 29 mm dos dissipadores
    let d = 0; const h = 0.05, c = 14.5, larg = (y) => (Math.abs(y) < 21 ? 42 : 34);
    for (let y = -VAO / 2 + h / 2; y < VAO / 2; y += h) {
      const u = VAO / 2 - Math.abs(y), p = Math.max(0, c - Math.abs(y));
      d += ((u / 2 - (p * p) / (4 * c)) * (u / 2) * h) / ((70000 * larg(y) * t ** 3) / 12);
    }
    return 1 / d;
  };
  const kPad = (e, E = 0.5) => (E * 30 * 30) / e;                             // almofada de 30 x 30 mm; 0,5 MPa: HIPÓTESE (faixa 0,3 a 1)
  const EXTRA = 0.019 * 1000;                                                 // g: dissipadores e chapa, que antes pesavam na placa do celular
  const forcaCel = (h, carga, caso, kc = kCima[1], E = 0.5) => {              // N na placa do celular
    const a = (h / PARADA) * g, F = carga * (VAO / 78) * a, [folga, kc2, kp] = caso === "antes" ? [1.4, 0, kPad(0.4, E)] : [1.8, kChapa(caso), kPad(0.8, E)];
    const x = F / kc <= folga ? 0 : (F + (kc2 + kp) * folga) / (kc + kc2 + kp) - folga;
    return kp * x + (caso === "antes" ? (EXTRA / 1000) * a : 0);
  };
  const casos = [["De barriga", 0.197], ["De cabeça para baixo", 0.72 - 0.197]];
  s.push("", "Força na placa do celular (concreto, parada em 3 mm, bateria pesando no vão):", "", "| Batida | Altura | Chapa apoiada na placa do celular | Chapa de 1 mm presa nas colunas | Chapa de 2 mm |", "|---|---:|---:|---:|---:|");
  for (const [nome, carga] of casos) for (const h of [0.5, 1, 1.5, 2]) s.push(`| ${nome} | ${n1(h)} m | ${n1(forcaCel(h, carga, "antes"), 0)} N | ${n1(forcaCel(h, carga, 1), 0)} N | ${n1(forcaCel(h, carga, 2), 0)} N |`);
  const faixa = []; for (const kc of kCima) for (const E of [0.3, 0.5, 1]) for (const h of [1, 1.5]) { const d = forcaCel(h, casos[1][1], 1, kc, E); if (d > 0) faixa.push(forcaCel(h, casos[1][1], "antes", kc, E) / d); }
  s.push("", `- De cabeça para baixo, a 1 e 1,5 m, mudando a almofada e o apoio da placa de cima: a força cai de ${n1(Math.min(...faixa))} a ${n1(Math.max(...faixa))} vezes.`);
  for (const [nome, carga] of casos) { const q = kCima.map((k) => (1.8 * k * PARADA) / (carga * (VAO / 78) * g)); s.push(`- ${nome}: a placa de cima encosta nos dissipadores a partir de ~${n1(q[0])} a ${n1(q[2])} m (~${n1(q[1])} no caso do meio).`); }
  s.push(`- Rigidez: placa de cima ~${n1(kCima[1], 0)} N/mm; chapa ~${n1(kChapa(1), 0)} N/mm com 1 mm e ~${n1(kChapa(2), 0)} com 2 mm; almofada ~${n1(kPad(0.8), 0)} N/mm.`);
  const x15 = (() => { const F = casos[1][1] * (VAO / 78) * (1.5 / PARADA) * g, k2 = kChapa(1), kp = kPad(0.8); return (F + (k2 + kp) * 1.8) / (kCima[1] + k2 + kp) - 1.8; })();
  s.push(`- A chapa de 1 mm entorta ${n1(x15, 2)} mm a 1,5 m de cabeça para baixo (almofada tem 0,8).`);
  // colunas emendadas: pórtico com 8 colunas; a emenda M3 de alumínio é o ponto fino
  const Mrosca = ((Math.PI * 2.53 ** 3) / 32) * 310, braco = 28.5 - 44.5 / 2, m8 = 0.197 + 0.03;
  const aSolta = (8 * Mrosca) / braco / m8, aJusta = (8 * 5.03 * 310 * 1.9) / braco / m8, aCinta = (2 * 2 * 60 * 0.4) / 0.197;
  s.push("", `- Batida de frente ou de lado, bateria puxando a placa de cima: a emenda das colunas aguenta ~${n1(aSolta / g, 0)} g se o parafuso afrouxar e bem mais de ${n1(Math.min(aJusta / g, 1000), 0)} g apertada.`);
  s.push(`- As cintas seguram a bateria até ~${n1(aCinta / g, 0)} g (60 N por cinta e atrito de 0,4, HIPÓTESE): ela escapa antes de a coluna romper.`);
  s.push("", "Leitura: em chão rígido, o braço aguenta menos altura que os das versões menores, porque o drone pesa mais que o dobro. Com a chapa presa nas colunas, a placa do celular recebe bem menos força; o que ainda chega vem da bateria pesando no meio da placa de cima. Emendas das colunas: só preocupam se afrouxarem. A lente bate primeiro numa batida de frente (não calculado).");
  console.log(s.join("\n"));
}
