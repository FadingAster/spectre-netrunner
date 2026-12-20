// Estudo: onde cabe a placa do Xiaomi 12 Pro na rev. K, vista de cima.
// Posições dos motores e raio das hélices: rev. K. Tamanho da placa: ESTIMATIVA (não medida).
// Uso: node scripts/spectre-placa-celular.mjs [larguraMax comprimentoMax]
const motores = [[67.14, 51.86], [67.14, -46.32], [-67.14, -46.32], [-67.14, 51.86]];
const R = 3.5 * 25.4 / 2, FOLGA = 3, CY = 2.77;
const areaDisco = Math.PI * R * R;
const A = Number(process.argv[2]) || 70, B = Number(process.argv[3]) || 50;

// Área de hélice coberta por um retângulo w (x) por h (y) centrado em y = yc.
function coberta(w, h, yc) {
  const p = 0.25; let n = 0;
  for (let x = -w / 2 + p / 2; x < w / 2; x += p)
    for (let y = yc - h / 2 + p / 2; y < yc + h / 2; y += p)
      if (motores.some(([mx, my]) => Math.hypot(x - mx, y - my) < R)) n++;
  return (n * p * p) / (4 * areaDisco) * 100;
}
// Maior comprimento livre (com folga) para uma largura w, na altura das hélices.
function livre(w) {
  const dx = 67.14 - w / 2, r = R + FOLGA;
  if (dx >= r) return Infinity;
  return (51.86 + 46.32) - 2 * Math.sqrt(r * r - dx * dx);
}
console.log(`Corredor entre as hélices da esquerda e da direita, com ${FOLGA} mm de folga: ${(2 * (67.14 - R - FOLGA)).toFixed(1)} mm`);
for (const w of [39, 45, 50, 60, 70]) console.log(`  largura ${w} mm: cabe comprimento de ${livre(w) === Infinity ? 'qualquer tamanho' : livre(w).toFixed(0) + ' mm'}`);
console.log(`\nPlaca deitada de ${A} x ${B} mm, no centro:`);
for (const [w, h, nome] of [[A, B, 'atravessada'], [B, A, 'no comprimento']])
  console.log(`  ${nome}: cobre ${coberta(w, h, CY).toFixed(1)}% da área total das hélices`);
console.log(`Placa em pé (8 mm de espessura): cobre ${coberta(8, A, CY).toFixed(1)}%`);
