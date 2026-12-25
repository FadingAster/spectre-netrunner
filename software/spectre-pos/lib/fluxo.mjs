// Mede quanto a câmera girou entre dois quadros só pela imagem, sem nenhum sensor.
//
// Se a câmera só gira, todo ponto da imagem anda de um jeito que depende de 3 números: o giro em x, y e z. Procuro os 3
// números que melhor encaixam um quadro no seguinte (mínimos quadrados, do borrão grande para o detalhe). Pessoas e
// carros andando não seguem essa regra: os pontos que mais discordam perdem peso.
// Eixos da câmera: x direita, y baixo, z frente. Giro em radianos.

function metade({ d, L, A }) {
  const l = L >> 1, a = A >> 1, o = new Float32Array(l * a);
  for (let j = 0, k = 0; j < a; j++) for (let i = 0; i < l; i++, k++) { const p = 2 * j * L + 2 * i; o[k] = (d[p] + d[p + 1] + d[p + L] + d[p + L + 1]) / 4; }
  return { d: o, L: l, A: a };
}
function resolver(H, b, n) { // Gauss com pivô, sistema pequeno
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(H[r * n + i]) > Math.abs(H[p * n + i])) p = r;
    if (Math.abs(H[p * n + i]) < 1e-9) return null;
    if (p !== i) { for (let c = 0; c < n; c++) [H[i * n + c], H[p * n + c]] = [H[p * n + c], H[i * n + c]]; [b[i], b[p]] = [b[p], b[i]]; }
    for (let r = i + 1; r < n; r++) { const k = H[r * n + i] / H[i * n + i]; for (let c = i; c < n; c++) H[r * n + c] -= k * H[i * n + c]; b[r] -= k * b[i]; }
  }
  for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) b[i] -= H[i * n + c] * b[c]; b[i] /= H[i * n + i]; }
  return b;
}

export class Fluxo {
  /** @param f distância focal em pixels da imagem de entrada */
  constructor(largura, altura, f) { this.L = largura; this.A = altura; this.f = f; this.antes = null; this.ultimo = [0, 0, 0]; }

  /** Recebe um quadro em cinza e devolve o giro [x, y, z] desde o anterior (null no primeiro ou se não deu para medir). */
  proximo(cinza) {
    const nivel = [{ d: Float32Array.from(cinza), L: this.L, A: this.A }];
    while (nivel.at(-1).L >= 80 && nivel.length < 4) nivel.push(metade(nivel.at(-1)));
    const antes = this.antes; this.antes = nivel; if (!antes) return null;
    // Parte do giro anterior e também do zero: num tranco, o que encaixar melhor ganha.
    const a = this.encaixar(antes, nivel, this.ultimo), b = Math.hypot(...this.ultimo) > 0.01 ? this.encaixar(antes, nivel, [0, 0, 0]) : null;
    const r = !b || (a && a.erro <= b.erro) ? a : b; this.ultimo = r ? r.w : [0, 0, 0]; return r ? r.w : null;
  }

  encaixar(P, Q, inicio) {
    let w = [...inicio, 0], erro = Infinity;
    for (let n = P.length - 1; n >= 0; n--) {
      const { d: p, L, A } = P[n], q = Q[n].d, f = this.f / 2 ** n, cx = (L - 1) / 2, cy = (A - 1) / 2, passo = n === 0 ? 2 : 1;
      let corte = 1e9;
      for (let it = 0; it < (n === 0 ? 4 : 8); it++) {
        const H = new Float64Array(16), b = new Float64Array(4), hist = new Uint32Array(256); let conta = 0, soma = 0;
        for (let j = 1; j < A - 1; j += passo) for (let i = 1; i < L - 1; i += passo) {
          const x = (i - cx) / f, y = (j - cy) / f;
          // para onde o ponto (x, y) foi, com o giro atual
          const ux = x * y * w[0] - (1 + x * x) * w[1] + y * w[2], uy = (1 + y * y) * w[0] - x * y * w[1] - x * w[2];
          const X = i + f * ux, Y = j + f * uy; if (!(X >= 1 && Y >= 1 && X < L - 2 && Y < A - 2)) continue;
          const I = X | 0, J = Y | 0, a = X - I, c = Y - J, k = J * L + I;
          const v = (q[k] * (1 - a) + q[k + 1] * a) * (1 - c) + (q[k + L] * (1 - a) + q[k + L + 1] * a) * c;
          const m = j * L + i, e = v - p[m] - w[3], ae = Math.abs(e); hist[Math.min(255, ae * 4) | 0]++; conta++;
          if (ae > corte) continue;
          // inclinação da imagem: média entre os dois quadros, mais estável
          const gx = (p[m + 1] - p[m - 1] + (q[k + 1] - q[k - 1]) * (1 - a) + (q[k + 2] - q[k]) * a) / 4 * f;
          const gy = (p[m + L] - p[m - L] + (q[k + L] - q[k - L]) * (1 - c) + (q[k + 2 * L] - q[k]) * c) / 4 * f;
          const J0 = gx * x * y + gy * (1 + y * y), J1 = -gx * (1 + x * x) - gy * x * y, J2 = gx * y - gy * x;
          const z = corte > 1e8 ? 1 : (1 - (ae / corte) ** 2) ** 2, g = [J0, J1, J2, -1]; soma += z;
          for (let r = 0; r < 4; r++) { const s = z * g[r]; b[r] -= s * e; for (let t = r; t < 4; t++) H[r * 4 + t] += s * g[t]; }
        }
        if (soma < 40) return null;
        for (let r = 1; r < 4; r++) for (let t = 0; t < r; t++) H[r * 4 + t] = H[t * 4 + r];
        let ac = 0, med = 0; while (med < 255 && (ac += hist[med]) < conta / 2) med++;
        const mediana = (med + 0.5) / 4; corte = Math.max(4, 6 * mediana); erro = mediana;
        const d = resolver(H, b, 4); if (!d) return null;
        for (let r = 0; r < 4; r++) w[r] += d[r];
        if (!w.every(Number.isFinite) || Math.hypot(w[0], w[1], w[2]) > 0.6) return null;
        if (Math.hypot(d[0], d[1], d[2]) * f < 0.003) break;
      }
    }
    return { w: w.slice(0, 3), erro };
  }
}
