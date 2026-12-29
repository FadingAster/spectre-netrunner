// Spectre: desenha os pontos presos no lugar (mundo.mjs) no mesmo quadro do vídeo, para os dois andarem juntos.
const AMBAR = '#f4b122', SOMBRA = 'rgba(0,0,0,.65)';

function traco(c, desenho, z) { for (const [cor, l] of [[SOMBRA, 5], [AMBAR, 2]]) { c.strokeStyle = cor; c.lineWidth = l * z; c.beginPath(); desenho(); c.stroke(); } }
function texto(c, t, x, y, z) { c.font = `600 ${17 * z}px Bahnschrift, "Segoe UI", sans-serif`; c.strokeStyle = SOMBRA; c.lineWidth = 4 * z; c.strokeText(t, x, y); c.fillStyle = AMBAR; c.fillText(t, x, y); }
const casa = (c, x, y, z) => { c.moveTo(x - 9 * z, y); c.lineTo(x, y - 9 * z); c.lineTo(x + 9 * z, y); c.moveTo(x - 6 * z, y - 2 * z); c.lineTo(x - 6 * z, y + 7 * z); c.lineTo(x + 6 * z, y + 7 * z); c.lineTo(x + 6 * z, y - 2 * z); };
const distancia = (m) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

/** l: [{ tipo, n, metros, x, y, seta? }], com x e y de 0 a 1. */
export function desenharPontos(c, l, largura, altura) {
  const z = largura / 1280; c.save(); c.lineJoin = 'round'; c.textBaseline = 'middle';
  for (const p of l) {
    const x = p.x * largura, y = p.y * altura;
    if (p.seta !== undefined) { // fora da imagem: a ponta diz para que lado virar
      const a = (p.seta * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), em = (f, l) => [x + dx * f * z - dy * l * z, y + dy * f * z + dx * l * z];
      traco(c, () => { c.moveTo(...em(14, -11)); c.lineTo(...em(25, 0)); c.lineTo(...em(14, 11)); casa(c, x, y, z); }, z); c.textAlign = 'center'; texto(c, distancia(p.metros), x, y + (dy > 0.5 ? -22 : 24) * z, z); continue;
    }
    const topo = y - 30 * z; c.textAlign = 'left'; // o pé da haste é o lugar exato
    traco(c, () => { c.moveTo(x, y); c.lineTo(x, topo + (p.tipo === 'casa' ? 7 : 10) * z); if (p.tipo === 'casa') casa(c, x, topo, z); else { c.moveTo(x + 10 * z, topo); c.arc(x, topo, 10 * z, 0, 7); } }, z);
    if (p.tipo === 'marca') { c.textAlign = 'center'; texto(c, String(p.n), x, topo + z, z * 0.8); c.textAlign = 'left'; } texto(c, distancia(p.metros), x + 16 * z, topo + z, z);
  }
  c.restore();
}
