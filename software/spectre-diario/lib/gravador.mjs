// Spectre: guarda cada voo enquanto ele acontece. Quem chama é a estação (receber.mjs --voos PASTA), algumas vezes por segundo.
// Um voo vai de armar a desarmar. Cada voo é uma pasta com voo.jsonl: uma linha por instante, só acrescentando, para que uma
// queda de energia perca no máximo os últimos segundos. Quem lê é voos.mjs.
import fs from 'node:fs';
import path from 'node:path';

const PASSO = 500;        // ms entre dois instantes guardados
const RELOGIO = 10_000;   // ms entre duas anotações do relógio da câmera, que põem o vídeo no instante certo do voo
const DISCO = 2000;       // ms: de quanto em quanto tempo manda o Windows pôr no disco de verdade
const REARMAR = 15_000;   // ms: desarmou e armou de novo nesse prazo (bateu e desvirou, por exemplo) é o mesmo voo
const SUMIU = 10 * 60_000; // ms sem sinal até desistir de esperar o drone

const dois = (n) => String(n).padStart(2, '0');
/** 2026-12-26_15-32-07, na hora deste computador. */
export function nomeDoVoo(t) { const d = new Date(t); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}_${dois(d.getHours())}-${dois(d.getMinutes())}-${dois(d.getSeconds())}`; }
const casas = (x, n) => (x === null || x === undefined ? undefined : +x.toFixed(n)); // undefined não vai para o arquivo

/** Um arquivo que só cresce. Escreve em segundo plano, para não segurar o vídeo de pilotar, que anda no mesmo programa. */
class Arquivo {
  #fd; #fila = []; #indo = null; #sujo = false; #tDisco = 0; #falhou;
  constructor(nome, aoFalhar) { this.#fd = fs.openSync(nome, 'ax'); this.#falhou = aoFalhar; }

  linha(o) { this.#fila.push(JSON.stringify(o) + '\n'); this.#andar(); }

  #andar() {
    if (this.#indo || this.#fd === null) return;
    if (this.#fila.length) {
      this.#indo = this.#fila.join(''); this.#fila = [];
      fs.write(this.#fd, this.#indo, (e) => { this.#indo = null; this.#sujo = true; if (e) this.#falhou(e); this.#andar(); });
    } else if (this.#sujo && Date.now() - this.#tDisco >= DISCO) {
      this.#sujo = false; this.#tDisco = Date.now(); this.#indo = '';
      fs.fdatasync(this.#fd, () => { this.#indo = null; this.#andar(); });
    }
  }

  /** Espera tudo ir para o disco. O que estava a caminho vai de novo: quem lê descarta linha repetida. */
  fechar() {
    if (this.#fd === null) return;
    const fd = this.#fd, resto = (this.#indo ?? '') + this.#fila.join(''); this.#fd = null; this.#fila = [];
    try { if (resto) fs.writeSync(fd, resto); fs.fsyncSync(fd); } catch (e) { this.#falhou(e); }
    fs.close(fd, () => {});
  }
}

export class Gravador {
  #pasta; #simulado; #arq = null; #viuParado = false; #desarmou = null; #antes = {}; #tPonto = 0; #tContato = 0; #tRelogio = 0;
  /** O voo que está sendo guardado, ou o último. */
  id = null;
  /** Por que não está guardando (disco cheio, por exemplo), ou null. */
  erro = null;

  constructor({ pasta, simulado = false }) { this.#pasta = pasta; this.#simulado = simulado; }

  get gravando() { return this.#arq !== null; }
  /** Desligou os motores: já dá para completar a ficha. */
  get pronto() { return this.id !== null && (this.#arq === null || this.#desarmou !== null); }

  /** p: Voo.ponto(). celular: { gravando } do que o celular diz, ou null. cel: a hora agora no relógio da câmera dele (ms), ou null. */
  passo(p, agora, celular = null, cel = null) {
    if (p.modo === null) return; // ainda não se sabe se está armado
    if (!this.#arq) {
      if (p.armado && p.contato) this.#comecar(p, agora); else if (!p.armado) this.#viuParado = true;
      if (!this.#arq) return;
    }
    if (p.contato) this.#tContato = agora;
    this.#eventos(p, agora, celular);
    if (cel !== null && agora - this.#tRelogio >= RELOGIO) { this.#tRelogio = agora; this.#arq.linha({ t: agora, cel: Math.round(cel) }); }
    if (agora - this.#tPonto >= PASSO - 20) { this.#tPonto = agora; this.#ponto(p, agora); }
    if (this.#desarmou !== null && agora - this.#desarmou >= REARMAR) this.#terminar('pousou', agora);
    else if (this.#desarmou === null && agora - this.#tContato >= SUMIU) this.#terminar('sumiu', agora);
  }

  #comecar(p, agora) {
    try {
      let id = nomeDoVoo(agora); for (let n = 2; fs.existsSync(path.join(this.#pasta, id)); n++) id = `${nomeDoVoo(agora)}-${n}`;
      fs.mkdirSync(path.join(this.#pasta, id), { recursive: true });
      this.#arq = new Arquivo(path.join(this.#pasta, id, 'voo.jsonl'), (e) => { this.erro = e.message; });
      this.id = id; this.erro = null;
    } catch (e) { this.erro = e.message; return; }
    // no_ar: a estação abriu com o drone já armado. A hora da decolagem e o ponto de partida não são conhecidos.
    this.#arq.linha({ diario: 1, inicio: agora, fuso: -new Date(agora).getTimezoneOffset(), simulado: this.#simulado, no_ar: !this.#viuParado });
    this.#desarmou = null; this.#tPonto = 0; this.#tRelogio = 0; this.#tContato = agora; this.#antes = { armado: false, contato: true, modo: null, bateria: '', filmando: false };
  }

  #eventos(p, agora, celular) {
    const a = this.#antes, anota = (e, x) => this.#arq.linha({ t: agora, e, ...(x === undefined ? {} : { x }) });
    if (p.armado !== a.armado) { anota(p.armado ? 'armou' : 'desarmou'); this.#desarmou = p.armado ? null : agora; }
    if (p.contato !== a.contato) anota(p.contato ? 'voltou_sinal' : 'sem_sinal');
    if (p.modo !== a.modo) anota('modo', p.modo);
    if (p.bateria !== a.bateria && p.bateria) anota('bateria', p.bateria);
    const filmando = celular ? !!celular.gravando : a.filmando; // sem notícia do celular, vale a última
    if (filmando !== a.filmando) anota(filmando ? 'filmou' : 'parou_de_filmar');
    this.#antes = { armado: p.armado, contato: p.contato, modo: p.modo, bateria: p.bateria, filmando };
  }

  #ponto(p, agora) {
    this.#arq.linha({ t: agora, p: p.lat === null ? undefined : [casas(p.lat, 7), casas(p.lon, 7)], alt: casas(p.altura, 0), kmh: casas(p.velocidade, 1), sats: casas(p.sats, 0),
      v: casas(p.v, 1), a: casas(p.a, 1), mah: casas(p.mah, 0), lq: casas(p.lq, 0), dbm: casas(p.dbm, 0) });
  }

  #terminar(fim, agora) { this.#arq.linha({ t: agora, fim }); this.#arq.fechar(); this.#arq = null; this.#viuParado = fim === 'pousou'; }

  /** A estação vai fechar. Com o drone armado, o voo fica sem pouso confirmado. */
  fechar(agora = Date.now()) { if (this.#arq) this.#terminar(this.#desarmou !== null ? 'pousou' : 'fechou', agora); }
}
