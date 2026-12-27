// Spectre: o caminho do voo e os gráficos, em SVG. Usado pela página (pagina.js) e pelo registro em papel (papel.mjs).
const LADRILHO = 256, RAIO = 6_378_137;
const mundo = ([lat, lon]) => { const s = Math.sin((lat * Math.PI) / 180); return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; }; // Mercator, de 0 a 1
const redondo = (x) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((k) => k * p).findLast((k) => k <= x); };
export const relogio = (s) => { s = Math.max(0, Math.round(s)); const d = (n) => String(n).padStart(2, '0'); return (s >= 3600 ? Math.floor(s / 3600) + ':' + d(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + d(s % 60); };
export const num = (x, casas = 0) => (x === null || x === undefined ? '—' : x.toFixed(casas).replace('.', ','));
export const distancia = (m) => (m === null || m === undefined ? '—' : m < 1000 ? num(m) + ' m' : num(m / 1000, 2) + ' km');

/** voo: resumir(). Devolve { svg, onde(ponto) → [x, y] }, ou null se o drone nunca teve posição. ruas: põe o mapa da internet por baixo. marcas: mostra os momentos marcados. */
export function mapa(voo, { largura = 640, altura = 420, ruas = false, marcas = false } = {}) {
  const l = voo.pontos.filter((o) => o.p); if (!l.length) return null;
  const w = l.map((o) => mundo(o.p)), xs = w.map((a) => a[0]), ys = w.map((a) => a[1]), limite = (v) => [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))];
  const [x0, x1] = limite(xs), [y0, y1] = limite(ys), cy = (y0 + y1) / 2, cx = (x0 + x1) / 2, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * cy)));
  const porMetro = 1 / (2 * Math.PI * RAIO * Math.cos(lat)), folga = 48, menor = 40 * porMetro; // nunca mais perto que 40 m de lado
  const k = Math.min((largura - 2 * folga) / Math.max(x1 - x0, menor), (altura - 2 * folga) / Math.max(y1 - y0, menor)); // pixels por mundo
  const tela = ([x, y]) => [largura / 2 + (x - cx) * k, altura / 2 + (y - cy) * k], f = (n) => n.toFixed(1), pxMetro = porMetro * k;
  let fundo = '';
  if (ruas) {
    const z = Math.max(0, Math.min(19, Math.round(Math.log2(k / LADRILHO)))), n = 2 ** z, t = k / n, i0 = Math.floor((cx - largura / 2 / k) * n), i1 = Math.floor((cx + largura / 2 / k) * n), j0 = Math.floor((cy - altura / 2 / k) * n), j1 = Math.floor((cy + altura / 2 / k) * n);
    for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = i0; i <= i1; i++) { const [x, y] = tela([i / n, j / n]); fundo += `<image href="https://tile.openstreetmap.org/${z}/${((i % n) + n) % n}/${j}.png" x="${f(x)}" y="${f(y)}" width="${f(t + 0.5)}" height="${f(t + 0.5)}"/>`; }
    fundo = `<g class="ruas">${fundo}</g>`;
  } else {
    const passo = redondo(110 / pxMetro) * pxMetro, d = []; // quadriculado contado da decolagem
    const [ox, oy] = tela(w[0]); for (let x = ox % passo; x < largura; x += passo) d.push(`M${f(x)} 0V${altura}`); for (let y = oy % passo; y < altura; y += passo) d.push(`M0 ${f(y)}H${largura}`);
    fundo = `<path class="grade" d="${d.join('')}"/>`;
  }
  // Onde faltou posição por mais de 3 s, o traço é pontilhado: ninguém sabe por onde passou.
  let certo = '', incerto = ''; l.forEach((o, i) => { const [x, y] = tela(w[i]); if (!i) { certo = `M${f(x)} ${f(y)}`; return; } if (o.t - l[i - 1].t > 3000) { const [a, b] = tela(w[i - 1]); incerto += `M${f(a)} ${f(b)}L${f(x)} ${f(y)}`; certo += `M${f(x)} ${f(y)}`; } else certo += `L${f(x)} ${f(y)}`; });
  const [ax, ay] = tela(w[0]), [bx, by] = tela(w.at(-1)), junto = Math.hypot(ax - bx, ay - by) < 26;
  const nome = (x, y, texto, baixo) => `<text x="${f(Math.min(largura - 60, Math.max(60, x)))}" y="${f(baixo ? y + 24 : y - 13)}" text-anchor="middle">${texto}</text>`;
  const metros = redondo(120 / pxMetro), barra = metros * pxMetro, saiu = voo.noAr ? 'Primeiro sinal' : 'Decolagem', chegou = voo.pousou ? 'Pouso' : 'Último sinal';
  const momentos = marcas ? (voo.marcas ?? []).map((t) => { const i = l.reduce((m, o, j) => (Math.abs(o.t - t) < Math.abs(l[m].t - t) ? j : m), 0), [x, y] = tela(w[i]); return `<path class="momento" d="M${f(x)} ${f(y - 7)}l7 7-7 7-7-7z"/>`; }).join('') : '';
  const svg = `<svg class="mapa" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Caminho do voo, norte para cima">${fundo}<path class="incerto" d="${incerto}"/><path class="halo" d="${certo}"/><path class="caminho" d="${certo}"/>
<circle class="saida" cx="${f(ax)}" cy="${f(ay)}" r="7"/><rect class="chegada${voo.pousou ? '' : ' perdido'}" x="${f(bx - 5)}" y="${f(by - 5)}" width="10" height="10"/>
${junto && voo.pousou ? nome(ax, Math.max(ay, by), `${saiu} e pouso`, true) : nome(ax, ay, saiu, ay >= by) + nome(bx, by, chegou, by > ay)}
<g class="escala"><path d="M16 ${altura - 14}v-6h${f(barra)}v6"/><text x="${f(16 + barra + 8)}" y="${altura - 13}">${distancia(metros)}</text><path d="M${largura - 24} 40V18M${largura - 30} 25l6-8 6 8"/><text x="${largura - 24}" y="56" text-anchor="middle">N</text></g>
${momentos}<g class="cursor" hidden><circle r="6"/></g>${ruas ? `<text class="credito" x="${largura - 8}" y="${altura - 8}" text-anchor="end">© OpenStreetMap</text>` : ''}</svg>`;
  return { svg, onde: (o) => tela(mundo(o.p)) };
}

/** Os quatro gráficos. Um assunto por gráfico, todos no mesmo tempo. */
export const GRAFICOS = [
  { id: 'alt', nome: 'Altura', un: 'm', casas: 0, minimo: 10 },
  { id: 'kmh', nome: 'Velocidade', un: 'km/h', casas: 0, minimo: 20 },
  { id: 'v', nome: 'Bateria', un: 'V', casas: 1, livre: true, minimo: 2 }, // não parte do zero: o que importa é a queda
  { id: 'lq', nome: 'Sinal do controle', un: '%', casas: 0, topo: 100 },
];

/** Devolve { svg, x(t), y(valor) }, ou null se esse dado nunca chegou. embaixo: pontos reservados sob as horas; mais(x): o que desenhar por cima. */
export function grafico(voo, g, { largura = 420, altura = 130, embaixo = 0, mais = () => '' } = {}) {
  const l = voo.pontos.filter((o) => o[g.id] !== undefined); if (l.length < 2) return null;
  const v = l.map((o) => o[g.id]), hi = v.reduce((a, b) => Math.max(a, b)), lo = v.reduce((a, b) => Math.min(a, b));
  let de = g.livre ? Math.floor(lo) : Math.min(0, lo), ate = g.topo ?? Math.max(hi, de + g.minimo); const passo = redondo((ate - de) / 2); ate = g.topo ?? Math.ceil(ate / passo) * passo; de = Math.floor(de / passo) * passo;
  const E = 40, D = 10, C = 8, B = 20 + embaixo, x = (t) => E + ((t - voo.inicio) / Math.max(1, voo.fim - voo.inicio)) * (largura - E - D), y = (n) => C + ((ate - n) / (ate - de)) * (altura - C - B), f = (n) => n.toFixed(1);
  let linhas = '', d = ''; for (let n = de; n <= ate + 1e-9; n += passo) linhas += `<path class="${n === de ? 'base' : 'grade'}" d="M${E} ${f(y(n))}H${largura - D}"/><text x="${E - 6}" y="${f(y(n) + 4)}" text-anchor="end">${num(n)}</text>`;
  l.forEach((o, i) => { d += `${!i || o.t - l[i - 1].t > 3000 ? 'M' : 'L'}${f(x(o.t))} ${f(y(o[g.id]))}`; });
  const s = voo.segundos, cada = [5, 10, 15, 30, 60, 120, 300, 600, 1200].find((c) => s / c <= 5) ?? 3600; let horas = ''; for (let t = 0; t <= s; t += cada) horas += `<text x="${f(x(voo.inicio + t * 1000))}" y="${altura - 4 - embaixo}" text-anchor="${t ? 'middle' : 'start'}">${relogio(t)}</text>`;
  return { svg: `<svg class="grafico" data-grafico="${g.id}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="${g.nome} ao longo do voo">${linhas}${horas}<path class="linha" d="${d}"/>${mais(x)}<g class="cursor" hidden><path d="M0 ${C}V${altura - B}"/><circle r="4"/></g></svg>`, x, y, de: E, ate: largura - D };
}

/** A altura do voo inteiro, com a faixa de onde há vídeo e os momentos marcados. Devolve também t(x), para o mouse. Sem altura, fica só o tempo. */
export function linhaDoTempo(voo, videos, { largura = 1200, altura = 140 } = {}) {
  const f = (n) => n.toFixed(1), base = altura - 8;
  const semAltura = voo.pontos.filter((o) => o.alt !== undefined).length < 2;
  const mais = (x) => {
    const de = (t) => x(Math.min(voo.fim, Math.max(voo.inicio, t))), faixas = videos.filter((v) => v.comeco !== null).map((v) => `<rect class="faixa-video${v.certo ? '' : ' incerta'}" x="${f(de(v.comeco))}" y="${f(base - 6)}" width="${f(de(v.comeco + v.ms) - de(v.comeco))}" height="8"/>`).join('');
    return `<text x="46" y="24">${semAltura ? 'O drone não mandou a altura' : 'Altura (m)'}</text>${faixas}${faixas ? `<text x="34" y="${f(base + 2)}" text-anchor="end">Vídeo</text>` : ''}${(voo.marcas ?? []).map((t) => `<path class="momento" d="M${f(x(t))} 1l7 7-7 7-7-7z"/>`).join('')}`;
  };
  const g = semAltura ? grafico({ ...voo, pontos: [voo.inicio, voo.fim].map((t) => ({ t, alt: 0 })) }, GRAFICOS[0], { largura, altura, embaixo: 14, mais }) : grafico(voo, GRAFICOS[0], { largura, altura, embaixo: 14, mais });
  const svg = semAltura ? g.svg.replace(/<path class="linha"[^>]*>/, '').replace(/<text[^>]*text-anchor="end">[\d,]+<\/text>/g, '') : g.svg;
  return { ...g, svg, t: (px) => voo.inicio + Math.min(1, Math.max(0, (px - g.de) / (g.ate - g.de))) * (voo.fim - voo.inicio) };
}
