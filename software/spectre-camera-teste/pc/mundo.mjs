// Spectre: os pontos presos no lugar, por cima do vídeo: a casa e os momentos marcados. Só conta: sem rede e sem relógio próprio.
//
// O celular diz, em cada quadro, para onde a câmera apontava (Rumo.java): inclinação certa, mas um norte qualquer. A
// controladora diz para onde o drone aponta, em poucos números por segundo: serve para achar esse norte, devagar.
// Mundo em metros a partir da casa: x leste, y norte, z para cima. Câmera: x direita, y para baixo, z para a frente.
// A mesma ideia do mostrador do iNav (https://github.com/iNavFlight/inav/wiki/OSD-Hud-and-ESP32-radars), sem código dele.
const G = Math.PI / 180, RAIO = 6_371_000;
const PERTO = 10;                       // m; mais perto que isso o erro do GPS é maior que o ponto
const ACERTO = 3000, GIRANDO = 40;      // ms para o norte se acertar; graus/s: girando mais que isso, a notícia da controladora chega velha
const SUAVE = 400, PULO = 30, CEGO = 2000; // ms para desfazer o degrau de uma posição nova; m: acima disso pula de vez; ms sem posição até sumir
const CALADO = 1000;                    // ms sem o rumo do celular: ele pode ter reiniciado, com outro norte
const MARGEM = [0.17, 0.15];            // onde fica a seta de quem está fora da imagem, em fração da largura e da altura

/** Gira o vetor v pelo quatérnio [w, x, y, z]. */
export function girar([w, x, y, z], [a, b, c]) {
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}
const volta = ([w, x, y, z]) => [w, -x, -y, -z], escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Diferença entre dois ângulos, de -180 a 180. */
const falta = (a) => ((a % 360) + 540) % 360 - 180;

/** Direita, baixo e frente da imagem nos eixos do aparelho (x direita, y para cima, z saindo da tela), conforme os quartos de volta do sensor. */
const EIXOS = [[[1, 0, 0], [0, -1, 0]], [[0, -1, 0], [-1, 0, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0]]].map((e) => [...e, [0, 0, -1]]);

/** Metros para leste e para norte, de a até b (pontos próximos). */
export const metros = (a, b) => [(b.lon - a.lon) * G * RAIO * Math.cos(((a.lat + b.lat) / 2) * G), (b.lat - a.lat) * G * RAIO];

/** Onde o drone está entre uma posição e outra do GPS: segue na mesma velocidade, e a posição nova entra sem degrau. */
class Lugar {
  #p = null; #v = [0, 0, 0]; #t = 0; #resto = [0, 0, 0];
  #alvo(t) { const s = Math.min(t - this.#t, CEGO) / 1000; return this.#p.map((x, i) => x + this.#v[i] * s); }
  em(t) { if (!this.#p || t - this.#t > CEGO) return null; const k = Math.exp(-(t - this.#t) / SUAVE); return this.#alvo(t).map((x, i) => x + this.#resto[i] * k); }
  por(p, [vx, vy], t) {
    const era = this.em(t), dt = (t - this.#t) / 1000, sobe = era && dt > 0.05 ? Math.max(-15, Math.min(15, (p[2] - this.#p[2]) / dt)) : 0;
    this.#p = p; this.#v = [vx, vy, sobe]; this.#t = t; this.#resto = era && Math.hypot(...era.map((x, i) => x - p[i])) < PULO ? era.map((x, i) => x - p[i]) : [0, 0, 0];
  }
  esquecer() { this.#p = null; }
}

export class Pontos {
  #lugar = new Lugar(); #tGps = null; #tAtitude = null; #norte = null; #tNorte = 0; #tRumo = -Infinity; #ultimo = null; #inclinacao;
  /** inclinacao: quanto a câmera aponta acima do nariz do drone, em graus. */
  constructor({ inclinacao = 0 } = {}) { this.#inclinacao = inclinacao * G; }

  /** Para onde o nariz do drone aponta no mundo do celular: graus a partir do norte dele, ou null se está quase na vertical. */
  #nariz(r) {
    const [, y, z] = EIXOS[r.quartos], c = Math.cos(this.#inclinacao), s = Math.sin(this.#inclinacao), [e, n] = girar(r.q, z.map((v, i) => v * c + y[i] * s)); return Math.hypot(e, n) < 0.3 ? null : Math.atan2(e, n) / G;
  }

  /**
   * Um quadro do vídeo. rumo: { q, quartos, focal } do celular (ltr.mjs), ou null; focal em larguras da imagem.
   * voo: Voo.lugar(agora); marcas: [{ n, lat, lon, altura }]. Devolve o que desenhar, com x e y de 0 a 1:
   * { tipo: 'casa' | 'marca', n, metros, x, y } dentro da imagem, ou { …, seta: graus } fora dela, em que 0 é para cima.
   */
  quadro(rumo, voo, marcas, agora, proporcao = 16 / 9) {
    if (!voo?.casa) { this.#lugar.esquecer(); this.#tGps = this.#norte = this.#ultimo = null; return []; }
    if (!rumo) return []; if (agora - this.#tRumo > CALADO) this.#norte = this.#ultimo = null; this.#tRumo = agora;
    if (voo.tGps !== this.#tGps) { this.#tGps = voo.tGps; const [e, n] = metros(voo.casa, voo), v = voo.kmh / 3.6; this.#lugar.por([e, n, voo.altura ?? 0], [v * Math.sin(voo.curso * G), v * Math.cos(voo.curso * G)], agora); }
    this.#acertarNorte(rumo, voo, agora); const aqui = this.#lugar.em(agora); if (!aqui || this.#norte === null) return [];
    const casa = { tipo: 'casa', n: 0, onde: [0, 0, 0] }, l = marcas.map((m) => ({ tipo: 'marca', n: m.n, onde: [...metros(voo.casa, m), m.altura ?? 0] }));
    return [...l, casa].flatMap((p) => { const d = p.onde.map((x, i) => x - aqui[i]), longe = Math.hypot(...d); if (longe < PERTO) return []; const r = this.#projetar(rumo, d, proporcao); return r.seta !== undefined && p.tipo !== 'casa' ? [] : [{ tipo: p.tipo, n: p.n, metros: Math.round(longe), ...r }]; });
  }

  #acertarNorte(rumo, voo, agora) {
    const nariz = this.#nariz(rumo), antes = this.#ultimo; if (nariz === null) return;
    const giro = antes && agora > antes.t ? Math.abs(falta(nariz - antes.nariz)) / ((agora - antes.t) / 1000) : 0; if (!antes || agora - antes.t > 50) this.#ultimo = { nariz, t: agora, giro }; const rapido = Math.max(giro, antes?.giro ?? 0) > GIRANDO;
    if (voo.proa === null || voo.tAtitude === this.#tAtitude) return; this.#tAtitude = voo.tAtitude;
    const novo = nariz - voo.proa; if (this.#norte === null) { this.#norte = novo; this.#tNorte = agora; return; }
    // O norte do celular escorrega poucos graus por minuto. No drone simulado, só vale o primeiro: o celular está na mão de alguém.
    if (!rapido && !voo.simulado) this.#norte += falta(novo - this.#norte) * (1 - Math.exp(-(agora - this.#tNorte) / ACERTO)); this.#tNorte = agora;
  }

  #projetar(rumo, d, proporcao) {
    const a = this.#norte * G, c = Math.cos(a), s = Math.sin(a), noCelular = girar(volta(rumo.q), [d[0] * c + d[1] * s, d[1] * c - d[0] * s, d[2]]), [x, y, z] = EIXOS[rumo.quartos].map((e) => escalar(e, noCelular));
    if (z > 0) { const u = 0.5 + (rumo.focal * x) / z, v = 0.5 + (rumo.focal * y * proporcao) / z; if (u > 0 && u < 1 && v > 0 && v < 1) return { x: u, y: v }; }
    const dir = Math.atan2(x, -y), sx = Math.sin(dir), sy = -Math.cos(dir), mx = 0.5 - MARGEM[0], my = (0.5 - MARGEM[1]) / proporcao, k = Math.min(mx / Math.abs(sx || 1e-9), my / Math.abs(sy || 1e-9)); return { x: 0.5 + sx * k, y: 0.5 + sy * k * proporcao, seta: Math.round(dir / G) };
  }
}
