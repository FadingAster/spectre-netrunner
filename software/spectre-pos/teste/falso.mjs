// Vídeo e giroscópios falsos, com o movimento conhecido, para testar o programa sem celular.
// A câmera só gira, olhando um céu de manchas (ruído suave em 3D). Eixos da câmera: x direita, y baixo, z frente.

export function sorteio(semente) { // mulberry32
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function normal(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

/** Velocidade de giro da câmera (rad/s) em t: panorâmica lenta + tremor de 2 a 9 Hz. */
export function giroVerdadeiro(t, tremor = 1) {
  const s = Math.sin, p = 2 * Math.PI;
  return [
    0.12 * s(p * 0.31 * t) + tremor * (0.22 * s(p * 4.1 * t + 1) + 0.16 * s(p * 7.3 * t)),
    0.30 * s(p * 0.17 * t + 0.5) + tremor * (0.20 * s(p * 3.3 * t + 2) + 0.18 * s(p * 8.7 * t + 0.3)),
    0.08 * s(p * 0.23 * t + 2) + tremor * (0.25 * s(p * 2.7 * t) + 0.12 * s(p * 6.1 * t + 1.1)),
  ];
}

const mul = (A, B) => [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
export function rodrigues([x, y, z]) {
  const a = Math.hypot(x, y, z); if (a < 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c; x /= a; y /= a; z /= a;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}

/** Orientação câmera→mundo em cada instante pedido, integrando a velocidade verdadeira. */
export function orientacoes(tempos, giro) {
  let R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t = 0; const h = 0.0005, saida = [];
  for (const alvo of tempos) {
    while (t < alvo - 1e-9) { const d = Math.min(h, alvo - t), w = giro(t + d / 2); R = mul(R, rodrigues(w.map(v => v * d))); t += d; }
    saida.push(R);
  }
  return saida;
}

// textura: ruído de valor em 3D, com tabela periódica
const N = 32, tab = (() => { const r = sorteio(7), a = new Float32Array(N ** 3); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
function ruido(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const g = (a, b, c) => tab[(((X + a) & 31) * N + ((Y + b) & 31)) * N + ((Z + c) & 31)];
  const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w);
}

/** Desenha um quadro em cinza (Uint8Array) da câmera com orientação R e focal f em pixels. */
export function quadro(R, largura, altura, f) {
  const o = new Uint8Array(largura * altura), cx = (largura - 1) / 2, cy = (altura - 1) / 2;
  for (let j = 0, k = 0; j < altura; j++) for (let i = 0; i < largura; i++, k++) {
    let x = (i - cx) / f, y = (j - cy) / f, z = 1; const n = 1 / Math.hypot(x, y, z); x *= n; y *= n; z *= n;
    const X = R[0][0] * x + R[0][1] * y + R[0][2] * z + 9, Y = R[1][0] * x + R[1][1] * y + R[1][2] * z + 9, Z = R[2][0] * x + R[2][1] * y + R[2][2] * z + 9;
    o[k] = 255 * (0.55 * ruido(X * 5, Y * 5, Z * 5) + 0.3 * ruido(X * 13, Y * 13, Z * 13) + 0.15 * ruido(X * 31, Y * 31, Z * 31));
  }
  return o;
}

/**
 * Giroscópio falso. `eixos` gira a leitura (a peça fica torta em relação à câmera), `atraso` desloca o relógio,
 * `ruido` é o ruído branco (rad/s) e `vibra` soma um balanço que a câmera NÃO teve, como um corpo que treme sozinho.
 */
export function giroscopio({ giro = giroVerdadeiro, dur, hz, eixos = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], atraso = 0, deriva = 0, ruido: s = 0, vibra = 0, fv = 5.3, antes = 0.5, semente = 1 }) {
  const r = sorteio(semente), n = Math.floor((dur + 2 * antes) * hz), t = new Float64Array(n), w = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) {
    const tv = i / hz - antes, g = giro(tv), v = vibra * Math.sin(2 * Math.PI * fv * tv + 0.7);
    t[i] = tv * (1 + deriva) + atraso;
    for (let a = 0; a < 3; a++) w[3 * i + a] = eixos[0][a] * (g[0] + v) + eixos[1][a] * (g[1] - v) + eixos[2][a] * (g[2] + v) + s * normal(r);
  }
  return { t, w };
}
