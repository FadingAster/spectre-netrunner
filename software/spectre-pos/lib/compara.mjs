// Compara os giroscópios usando a imagem como juiz.
//
// A imagem diz quanto a câmera girou de um quadro ao outro. Para cada giroscópio, acho o acerto de relógio, a posição em
// que ele está montado (rotação R) e a distância focal que melhor explicam a imagem, e meço o que sobra. O que importa é
// o tremor: tiro o movimento lento (média de 0,5 s) antes de comparar. Há mais dois candidatos: "juntos" (média, com mais
// peso para quem erra menos) e "trechos" (o melhor de cada segundo, emendado num movimento só).

const JANELA_TREMOR = 0.5;      // s
const MOVIMENTO_MINIMO = 3e-4;  // rad por quadro: abaixo disso não há movimento para julgar
const EXPLICA_MINIMO = 0.6;     // abaixo disso o movimento não é deste vídeo (ou a imagem não deixa medir)
const GANHO_MINIMO = 0.97;      // só troca de giroscópio se o erro cair 3% ou mais
const TRECHO = 1;               // s
const GANHO_TRECHO = 0.9;       // num trecho curto a medida é mais incerta: só foge do melhor geral por 10% ou mais
const JULGA_MINIMO = 0.8;       // abaixo disso o trecho não serve de juiz (câmera andando perto de algo, imagem escura)
const EMENDA = 0.1;             // s de transição entre um giroscópio e outro
const GANHO_VISIVEL = 1e-4;     // e se tirar pelo menos isto de tremor (rad por quadro): ~0,1 pixel em 1080p

/** Soma acumulada do giro, para tirar a média entre dois instantes quaisquer. */
class Acumulado {
  constructor({ t, w }) {
    this.t = t; this.w = w; const n = t.length, c = this.c = new Float64Array(3 * n);
    for (let i = 1; i < n; i++) for (let a = 0; a < 3; a++) c[3 * i + a] = c[3 * i - 3 + a] + (w[3 * i + a] + w[3 * i - 3 + a]) / 2 * (t[i] - t[i - 1]);
    this.passo = n > 1 ? (t[n - 1] - t[0]) / (n - 1) : 1;
  }
  /** Índice da leitura logo antes de `s`, ou -1 fora do registro ou num buraco dele. */
  indice(s) {
    const { t } = this, n = t.length; if (n < 2 || !(s >= t[0]) || s >= t[n - 1]) return -1;
    let i = Math.min(n - 2, Math.max(0, Math.floor((s - t[0]) / this.passo)));
    if (t[i] > s || t[i + 1] <= s) { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= s) a = m; else b = m; } i = a; }
    return t[i + 1] - t[i] > 0.05 ? -1 : i;
  }
  em(s, o) {
    const i = this.indice(s); if (i < 0) return false; const { t, w, c } = this, h = s - t[i], k = h / (t[i + 1] - t[i]);
    for (let a = 0; a < 3; a++) { const v = w[3 * i + a]; o[a] = c[3 * i + a] + h * (v + (w[3 * i + 3 + a] - v) * k / 2); }
    return true;
  }
  leitura(s, o) {
    const i = this.indice(s); if (i < 0) return false; const { t, w } = this, k = (s - t[i]) / (t[i + 1] - t[i]);
    for (let a = 0; a < 3; a++) o[a] = w[3 * i + a] * (1 - k) + w[3 * i + 3 + a] * k;
    return true;
  }
}

/** O que o giroscópio diz que a câmera girou entre os quadros i e i+1 (nos eixos dele). Quadro sem leitura vira NaN. */
function entreQuadros(ac, im, relogio, passo = 1) {
  const n = im.t.length - 1, G = new Float64Array(3 * n).fill(NaN), a = [0, 0, 0], b = [0, 0, 0];
  for (let i = 0; i < n; i += passo) if (ac.em(relogio(im.t[i]), a) && ac.em(relogio(im.t[i + 1]), b)) for (let k = 0; k < 3; k++) G[3 * i + k] = b[k] - a[k];
  return G;
}
const vale = (im, G, i) => !Number.isNaN(G[3 * i]) && !Number.isNaN(im.y[3 * i]);

/** Melhor matriz M com imagem = M · giro, e quanto ela explica (1 = tudo). Cobertura baixa conta como não explicado. */
function encaixe(im, G, passo = 1) {
  const g2 = new Float64Array(9), yg = new Float64Array(9), { y } = im; let yy = 0, n = 0, pares = 0;
  for (let i = 0; i < G.length / 3; i += passo) {
    if (Number.isNaN(y[3 * i])) continue; pares++; if (Number.isNaN(G[3 * i])) continue; n++;
    for (let r = 0; r < 3; r++) { const v = y[3 * i + r]; yy += v * v; for (let c = 0; c < 3; c++) { g2[3 * r + c] += G[3 * i + r] * G[3 * i + c]; yg[3 * r + c] += v * G[3 * i + c]; } }
  }
  if (n < 20 || n < 0.8 * pares || !(yy > 0)) return { explica: -Infinity };
  const tr = (g2[0] + g2[4] + g2[8]) * 1e-6 + 1e-15, S = [[g2[0] + tr, g2[1], g2[2]], [g2[3], g2[4] + tr, g2[5]], [g2[6], g2[7], g2[8] + tr]], I = inversa(S);
  if (!I) return { explica: -Infinity };
  const M = [0, 1, 2].map(r => [0, 1, 2].map(c => yg[3 * r] * I[0][c] + yg[3 * r + 1] * I[1][c] + yg[3 * r + 2] * I[2][c]));
  let ex = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ex += M[r][c] * yg[3 * r + c];
  return { explica: ex / yy, M };
}
function inversa(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); if (!D) return null;
  return [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map(l => l.map(v => v / D));
}

/** Rotação que melhor leva os giros `g` nos `y` (método de Horn: maior autovetor de uma matriz 4×4). */
function rotacao(H) { // H[r][c] = Σ y_r · g_c
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = H;
  const K = [[xx + yy + zz, zy - yz, xz - zx, yx - xy], [zy - yz, xx - yy - zz, xy + yx, xz + zx], [xz - zx, xy + yx, yy - xx - zz, yz + zy], [yx - xy, xz + zx, yz + zy, zz - xx - yy]];
  const s = K.flat().reduce((m, v) => m + Math.abs(v), 0) + 1e-30; let q = [1, 0.31, -0.17, 0.23];
  for (let it = 0; it < 4000; it++) { const p = K.map((l, r) => l.reduce((a, v, c) => a + v * q[c], 0) + s * q[r]), n = Math.hypot(...p), d = p.reduce((a, v, c) => a + Math.abs(v / n - q[c]), 0); q = p.map(v => v / n); if (d < 1e-13) break; }
  const [w, x, y, z] = q;
  return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
}

/** Acha o maior valor de `nota` perto de `x`, andando em passos cada vez menores. */
function afinar(nota, x, passo, fim) {
  let v = nota(x);
  while (passo > fim) { const a = nota(x - passo), b = nota(x + passo); if (a > v && a >= b) { v = a; x -= passo; } else if (b > v) { v = b; x += passo; } else passo /= 2; }
  return [x, v];
}

/**
 * Acerta o relógio e a montagem de um giroscópio.
 * @param im     { t: instante dos quadros (s), y: giro medido na imagem, 3 por par de quadros }
 * @param g      { t, w } do giroscópio, no relógio dele
 * @param janela procura só em ±janela segundos (relógio já quase certo); sem ela, procura no registro inteiro
 */
export function alinhar(im, g, { janela } = {}) {
  const ac = new Acumulado(g), n = im.t.length, meio = (im.t[0] + im.t[n - 1]) / 2, passo = janela ? 0.008 : 0.012;
  const de = janela ? -janela : g.t[0] - im.t[0] - 0.2 * (im.t[n - 1] - im.t[0]), ate = janela ? janela : g.t.at(-1) - im.t[n - 1] + 0.2 * (im.t[n - 1] - im.t[0]);
  const pular = Math.max(1, Math.floor(n / 900)), notaDe = (relogio, p) => encaixe(im, entreQuadros(ac, im, relogio, p), p).explica;
  let atraso = 0, nota = -Infinity;
  for (let a = de; a <= ate; a += passo) { const v = notaDe(t => t + a, pular); if (v > nota) { nota = v; atraso = a; } }
  if (!Number.isFinite(nota)) return { total: 0, atraso: 0, deriva: 0, relogio: t => t, ac, R: null, focal: 1 };
  [atraso, nota] = afinar(a => notaDe(t => t + a, 1), atraso, passo / 2, 2e-5);
  let deriva = 0;
  if (!janela && im.t[n - 1] - im.t[0] > 8) { // aparelhos diferentes: um relógio corre um pouco mais que o outro
    const melhorAtraso = d => afinar(a => notaDe(t => t + a + d * (t - meio), 1), atraso, 1e-3, 2e-5);
    const [d, v] = afinar(d => melhorAtraso(d)[1], 0, 64e-6, 1e-6); if (v > nota + 1e-5) { deriva = d; atraso = melhorAtraso(d)[0]; }
  }
  const relogio = t => t + atraso + deriva * (t - meio), G = entreQuadros(ac, im, relogio), { M, explica } = encaixe(im, G);
  const focal = (Math.hypot(...M[0]) + Math.hypot(...M[1])) / 2, H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < n - 1; i++) if (vale(im, G, i)) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) H[r][c] += im.y[3 * i + r] / (r < 2 ? focal : 1) * G[3 * i + c];
  return { total: explica, atraso: relogio(0), deriva, relogio, ac, R: rotacao(H), focal };
}

/** O que sobra da imagem, quadro a quadro, depois de tirar o que o giroscópio alinhado explica. */
function sobra(im, al) {
  const G = entreQuadros(al.ac, im, al.relogio), n = G.length / 3, E = new Float64Array(3 * n).fill(NaN); let ee = 0, yy = 0, k = 0, pares = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(im.y[3 * i])) pares++; if (!vale(im, G, i)) continue; k++;
    for (let r = 0; r < 3; r++) { const p = (al.R[r][0] * G[3 * i] + al.R[r][1] * G[3 * i + 1] + al.R[r][2] * G[3 * i + 2]) * (r < 2 ? al.focal : 1), e = E[3 * i + r] = im.y[3 * i + r] - p; ee += e * e; yy += im.y[3 * i + r] ** 2; }
  }
  return { E, ee, yy, k, pares, n };
}
/** Quanto do movimento e do tremor da imagem um giroscópio já alinhado explica. */
export function medir(im, al) {
  const fora = { total: 0, tremor: 0, erroTremor: Infinity, movimento: 0, cobertura: 0, serve: false };
  if (!al.R) return fora;
  const { E, ee, yy, k, pares } = sobra(im, al); if (k < 20) return fora;
  const Y = im.y.map((v, i) => Number.isNaN(E[i]) ? NaN : v), et = quadrados(semLento(E, im)), yt = quadrados(semLento(Y, im));
  const movimento = Math.sqrt(yy / k), total = 1 - ee / yy;
  return { total, tremor: 1 - et / yt, erroTremor: Math.sqrt(et / k), movimento, cobertura: k / pares, serve: movimento > MOVIMENTO_MINIMO && total > EXPLICA_MINIMO && k > 0.8 * pares };
}
/** Tira a média móvel (o movimento lento): sobra o tremor. */
function semLento(v, im) {
  const n = v.length / 3, meia = Math.max(1, Math.round(JANELA_TREMOR / 2 * n / (im.t[n] - im.t[0]))), o = new Float64Array(3 * n).fill(NaN);
  for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) {
    if (Number.isNaN(v[3 * i + a])) continue; let m = 0, k = 0;
    for (let j = Math.max(0, i - meia); j <= Math.min(n - 1, i + meia); j++) if (!Number.isNaN(v[3 * j + a])) { m += v[3 * j + a]; k++; }
    o[3 * i + a] = v[3 * i + a] - m / k;
  }
  return o;
}
const quadrados = v => v.reduce((s, x) => Number.isNaN(x) ? s : s + x * x, 0);

/** Divide o vídeo em trechos de ~1 s e mede cada fonte em cada um. Um trecho só é julgado se alguma fonte o explica bem. */
function medirTrechos(im, alinhados) {
  const n = im.t.length - 1, dur = im.t[n] - im.t[0], N = Math.max(1, Math.round(dur / TRECHO)), nomes = Object.keys(alinhados).filter(k => alinhados[k].R);
  const E = Object.fromEntries(nomes.map(k => [k, sobra(im, alinhados[k]).E])), R = Object.fromEntries(nomes.map(k => [k, semLento(E[k], im)])), l = [];
  for (let j = 0; j < N; j++) l.push({ de: im.t[0] + dur * j / N, ate: im.t[0] + dur * (j + 1) / N, erro: {}, total: {}, pares: [] });
  for (let i = 0; i < n; i++) l[Math.min(N - 1, Math.floor(((im.t[i] + im.t[i + 1]) / 2 - im.t[0]) / dur * N))].pares.push(i);
  for (const x of l) {
    for (const k of nomes) { let e = 0, r = 0, y = 0, c = 0; for (const i of x.pares) { if (Number.isNaN(E[k][3 * i])) continue; c++; for (let a = 0; a < 3; a++) { e += E[k][3 * i + a] ** 2; r += R[k][3 * i + a] ** 2; y += im.y[3 * i + a] ** 2; } }
      const vale = c >= 5 && c > 0.8 * x.pares.length; x.erro[k] = vale ? Math.sqrt(r / c) : Infinity; x.total[k] = vale && y > 0 ? 1 - e / y : -Infinity; }
    x.julgado = Math.max(-Infinity, ...Object.values(x.total)) > JULGA_MINIMO;
  }
  return l;
}

/** Emenda as fontes escolhidas em cada trecho, com uma transição curta entre elas. */
function emendar(trechos, alinhados, de, ate, hz = 500) {
  const nomes = [...new Set(trechos.map(x => x.fonte))], n = Math.floor((ate - de) * hz) + 1, t = [], w = [], o = [0, 0, 0]; let j = 0;
  const peso = (nome, s) => { // rampa de EMENDA segundos centrada em cada troca
    while (j < trechos.length - 1 && s >= trechos[j].ate) j++; const x = trechos[j], antes = trechos[j - 1], depois = trechos[j + 1]; let vizinho = null, k = 0;
    if (antes && s - x.de < EMENDA / 2) { vizinho = antes; k = 0.5 - (s - x.de) / EMENDA; } else if (depois && x.ate - s < EMENDA / 2) { vizinho = depois; k = 0.5 - (x.ate - s) / EMENDA; }
    return (x.fonte === nome ? 1 - k : 0) + (vizinho?.fonte === nome ? k : 0);
  };
  for (let i = 0; i < n; i++) {
    const s = de + i / hz, v = [0, 0, 0]; let soma = 0;
    for (const nome of nomes) { const p = peso(nome, s); if (!(p > 0)) continue; const al = alinhados[nome]; if (!al.ac.leitura(al.relogio(s), o)) continue; soma += p; for (let r = 0; r < 3; r++) v[r] += p * (al.R[r][0] * o[0] + al.R[r][1] * o[1] + al.R[r][2] * o[2]); }
    if (soma > 0) { t.push(s); w.push(...v.map(x => x / soma)); }
  }
  return { t: Float64Array.from(t), w: Float64Array.from(w) };
}

/** Leituras de um giroscópio alinhado, já nos eixos da câmera e no tempo do vídeo. */
export function naCamera(al, de, ate, hz = 500) {
  const n = Math.max(0, Math.floor((ate - de) * hz) + 1), t = [], w = [], o = [0, 0, 0];
  for (let i = 0; i < n; i++) { const s = de + i / hz; if (al.ac.leitura(al.relogio(s), o)) { t.push(s); for (let r = 0; r < 3; r++) w.push(al.R[r][0] * o[0] + al.R[r][1] * o[1] + al.R[r][2] * o[2]); } }
  return { t: Float64Array.from(t), w: Float64Array.from(w) };
}
// O erro medido inclui o da própria imagem, igual para todos; erros independentes somam em quadrado.
const ganha = (novo, atual) => novo < GANHO_MINIMO * atual && Math.sqrt(Math.max(0, atual ** 2 - novo ** 2)) > GANHO_VISIVEL;
const UM = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** A mesma imagem, valendo só nos trechos dados. */
function soCom(im, trechos) { const y = new Float64Array(im.y.length).fill(NaN); for (const x of trechos) for (const i of x.pares) for (let a = 0; a < 3; a++) y[3 * i + a] = im.y[3 * i + a]; return { t: im.t, y }; }

/** Média das fontes, com peso 1/erro². */
function juntar(bons, alinhados, medidas, de, ate) {
  const lidos = bons.map(n => naCamera(alinhados[n], de, ate)), peso = bons.map(n => 1 / medidas[n].erroTremor ** 2), soma = peso.reduce((a, b) => a + b);
  const mapa = new Map(); lidos.forEach((l, k) => l.t.forEach((t, i) => { const c = Math.round(t * 1e5), v = mapa.get(c) ?? { t, n: 0, w: [0, 0, 0] }; v.n++; for (let a = 0; a < 3; a++) v.w[a] += peso[k] / soma * l.w[3 * i + a]; mapa.set(c, v); }));
  const juntos = [...mapa.values()].filter(v => v.n === bons.length).sort((a, b) => a.t - b.t);
  return pronto({ t: Float64Array.from(juntos, v => v.t), w: Float64Array.from(juntos.flatMap(v => v.w)) }, bons.reduce((s, n, k) => s + alinhados[n].focal * peso[k] / soma, 0));
}
/** Movimento que já está nos eixos da câmera e no tempo do vídeo. */
const pronto = (g, focal) => g.t.length > 1 ? { ac: new Acumulado(g), relogio: t => t, R: UM, focal, atraso: 0, deriva: 0 } : null;

/**
 * Compara as fontes ({ celular, controladora }) e escolhe. `janelas` diz em quais o relógio já é o do vídeo.
 * Devolve { melhor: nome ou null, medidas, trechos: [{ de, ate, fonte, julgado, erro }], movimento: { t, w } nos eixos da câmera, focal }.
 */
export function comparar(im, fontes, { janelas = {} } = {}) {
  const de = im.t[0] - 0.5, ate = im.t.at(-1) + 0.5, validas = Object.entries(fontes).filter(([, g]) => g && g.t.length > 1);
  const alinhados = {}, juizes = {}; for (const [nome, g] of validas) { alinhados[nome] = alinhar(im, g, { janela: janelas[nome] }); juizes[nome] = im; }
  // Trecho ruim estraga a lente e o relógio. Alinho cada fonte de novo só com os trechos em que ela está bem.
  let trechos = medirTrechos(im, alinhados);
  for (let volta = 0; volta < 2; volta++) {
    for (const [nome, g] of validas) {
      const bons = trechos.filter(x => x.julgado && x.erro[nome] < 2 * Math.min(...Object.values(x.erro))); if (bons.length === trechos.length || bons.length < Math.max(3, 0.25 * trechos.length)) continue;
      juizes[nome] = soCom(im, bons); alinhados[nome] = alinhar(juizes[nome], g, { janela: janelas[nome] });
    }
    trechos = medirTrechos(im, alinhados);
  }
  const julgados = trechos.filter(x => x.julgado), juiz = julgados.length ? soCom(im, julgados) : im; // a disputa é nos mesmos trechos para todos
  const medidas = Object.fromEntries(Object.entries(alinhados).map(([n, al]) => [n, { ...medir(juiz, al), serve: medir(juizes[n], al).serve }])), bons = Object.keys(medidas).filter(n => medidas[n].serve);
  const candidato = (nome, al) => { if (al) { alinhados[nome] = al; medidas[nome] = medir(juiz, al); } };
  const eleger = nomes => nomes.reduce((m, n) => medidas[n]?.serve && (!m || ganha(medidas[n].erroTremor, medidas[m].erroTremor)) ? n : m, null);
  if (bons.length > 1) candidato('juntos', juntar(bons, alinhados, medidas, de, ate));
  let melhor = eleger(['celular', 'controladora', 'juntos']);
  if (melhor) {
    trechos = medirTrechos(im, Object.fromEntries(Object.entries(alinhados).filter(([n]) => medidas[n].serve)));
    for (const x of trechos) {
      const [nome] = Object.entries(x.erro).reduce((a, b) => b[1] < a[1] ? b : a);
      x.fonte = x.julgado && x.erro[nome] < GANHO_TRECHO * x.erro[melhor] && ganha(x.erro[nome], x.erro[melhor]) ? nome : melhor;
    }
    if (trechos.some(x => x.fonte !== melhor)) { candidato('trechos', pronto(emendar(trechos, alinhados, de, ate), alinhados[melhor].focal)); melhor = eleger([melhor, 'trechos']); }
  }
  return { melhor, medidas, alinhados, trechos, movimento: melhor && naCamera(alinhados[melhor], de, ate), focal: melhor && alinhados[melhor].focal };
}
