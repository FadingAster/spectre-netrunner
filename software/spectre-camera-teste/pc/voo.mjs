// Spectre: o que se sabe do voo pelos dados do ELRS (crsf.mjs). Sem rede e sem relógio próprio. O que não chegou, ou chegou
// há muito tempo, é null: número velho não passa por atual.
import { Leitor, ler } from './crsf.mjs';

const SEM_SINAL = 1500, VELHO = 5000, FIRME = 3000; // ms
const BAIXA = 3.5, FIM = 3.3, FOLGA = 0.1; // V por célula; os dois limites são os de fábrica do Betaflight (battery.c)
const SATELITES = 4, ANDANDO = 5; // km/h; mais devagar que isso, a direção que o GPS dá é ruído

/** De a até b, pontos próximos: metros e direção (graus, 0 = norte, 90 = leste). */
function entre(a, b) { const g = Math.PI / 180, x = (b.lon - a.lon) * g * Math.cos(((a.lat + b.lat) / 2) * g), y = (b.lat - a.lat) * g; return { metros: Math.hypot(x, y) * 6_371_000, direcao: ((Math.atan2(x, y) / g) + 360) % 360 }; }

export class Voo {
  #leitor = new Leitor(); #ultimo = {}; #simulado; #celulas;
  #abaixo = { ruim: null, pior: null }; // desde quando a tensão está abaixo de cada limite
  #armado = false; #sabe = false; #viuParado = false; #armou = null; #pousou = null; #chao = null; #casa = null;
  #solo = null; // última altura do barômetro com o drone parado: { alt, t }
  #pe = { baro: 0, gps: null }; // a altura do chão de onde armou, em cada fonte

  constructor({ celulas = 6, simulado = false } = {}) { this.#celulas = celulas; this.#simulado = simulado; }

  /** Bytes da serial, em pedaços de qualquer tamanho. */
  bytes(b, agora) {
    for (const p of this.#leitor.receber(b)) {
      const d = ler(p);
      if (!d) continue;
      const [[nome, valor]] = Object.entries(d);
      this.#ultimo[nome] = { ...valor, t: agora };
      if (nome === 'bateria') this.#tensao(valor.v / this.#celulas, agora);
      else if (nome === 'gps' && !this.#armado && this.#temPosicao(valor)) this.#chao = { ...valor, t: agora };
      else if (nome === 'baro' && !this.#armado) this.#solo = { ...valor, t: agora };
      else if (nome === 'modo' && valor.armado !== null) this.#modo(valor.armado, agora);
    }
  }

  /** Acelerar derruba a tensão por um instante: só vale se ficar baixa, e só passa com folga. */
  #tensao(v, agora) {
    for (const [nivel, limite] of [['ruim', BAIXA], ['pior', FIM]]) {
      if (v < 1 || v >= limite + FOLGA) this.#abaixo[nivel] = null; // menos de 1 V: ligado só no cabo USB
      else if (v < limite) this.#abaixo[nivel] ??= agora;
      else if (agora - (this.#abaixo[nivel] ?? agora) < FIRME) this.#abaixo[nivel] = null;
    }
  }

  #modo(armado, agora) {
    this.#sabe = true;
    if (armado && !this.#armado) {
      this.#armou = agora; this.#pousou = null;
      // Só é o ponto de partida se vimos o drone parado ali: com a tela aberta no meio do voo, a distância sairia errada.
      this.#casa = this.#viuParado && this.#chao && agora - this.#chao.t <= VELHO ? this.#chao : null;
      this.#pe = { baro: this.#viuParado && this.#solo && agora - this.#solo.t <= VELHO ? this.#solo.alt : 0, gps: this.#casa?.alt ?? null };
    } else if (!armado && this.#armado) this.#pousou = agora;
    if (!armado) this.#viuParado = true;
    this.#armado = armado;
  }

  #temPosicao(g) { return g.sats >= SATELITES && (g.lat !== 0 || g.lon !== 0); }

  /**
   * Metros acima do chão de onde armou, ou null. O barômetro vale mais: é mais fino, e já conta de onde o drone foi ligado.
   * A do GPS pode ser a do mar, então só serve se vimos a do chão antes de armar.
   */
  #altura(baro, gps) {
    if (!this.#sabe) return null;
    const pe = this.#armado ? this.#pe : { baro: this.#solo?.alt ?? 0, gps: this.#chao?.alt ?? null };
    return baro ? baro.alt - pe.baro : gps && this.#temPosicao(gps) && pe.gps !== null ? gps.alt - pe.gps : null;
  }

  #novo(nome, agora, ms = VELHO) { const d = this.#ultimo[nome]; return d && agora - d.t <= ms ? d : null; }

  /** Onde o drone está e de onde saiu, para os pontos na imagem (mundo.mjs). Sem arredondar; null se não há posição. Só com os motores ligados. */
  lugar(agora) {
    const g = this.#novo('gps', agora), a = this.#novo('atitude', agora, SEM_SINAL); if (!this.#armado || !g || !this.#temPosicao(g)) return null;
    return { casa: this.#casa, lat: g.lat, lon: g.lon, altura: this.#altura(this.#novo('baro', agora), g), kmh: g.kmh, curso: g.rumo, tGps: g.t, proa: a?.proa ?? null, tAtitude: a?.t ?? null, armou: this.#armou, simulado: this.#simulado };
  }

  /** proa: para onde o drone anda, pelo GPS. bussola: para onde o nariz aponta, pela controladora; sem bússola ligada, ela manda um número assim mesmo. */
  medir(agora) {
    const novo = (nome, ms) => this.#novo(nome, agora, ms);
    const s = novo('sinal', SEM_SINAL), b = novo('bateria'), g = novo('gps'), contato = !!s && s.lq > 0;
    const daCasa = g && this.#casa && this.#temPosicao(g) ? entre(this.#casa, g) : null;
    const alt = this.#altura(novo('baro'), g), firme = (n) => this.#abaixo[n] !== null && agora - this.#abaixo[n] >= FIRME;
    return {
      simulado: this.#simulado, visto: Object.keys(this.#ultimo).length > 0, contato, lq: contato ? s.lq : null, dbm: contato ? s.dbm : null,
      armado: this.#armado, modo: this.#ultimo.modo?.nome ?? null,
      v: b ? b.v : null, celula: b ? b.v / this.#celulas : null, mah: b ? b.mah : null, bateria: b ? (firme('pior') ? 'pior' : firme('ruim') ? 'ruim' : '') : '',
      altura: alt === null ? null : Math.round(alt) + 0 /* sem "-0" */, velocidade: g ? g.kmh : null, sats: g ? g.sats : null,
      distancia: daCasa?.metros ?? null, direcao: daCasa?.direcao ?? null, proa: g && g.kmh >= ANDANDO ? g.rumo : null, bussola: novo('atitude', SEM_SINAL)?.proa ?? null,
      voando: this.#armou === null ? null : Math.floor(((this.#pousou ?? agora) - this.#armou) / 1000),
    };
  }

  /** O instante cru, para o diário de voo (spectre-diario): o mesmo da tela, mais a posição e a corrente. */
  ponto(agora) {
    const m = this.medir(agora), g = this.#ultimo.gps, vale = m.sats !== null && this.#temPosicao(g);
    return { ...m, modo: this.#sabe ? m.modo : null, lat: vale ? g.lat : null, lon: vale ? g.lon : null, a: m.v === null ? null : this.#ultimo.bateria.a };
  }
}
