// Spectre: canal de comandos e estado com o celular (protocolo SPC1, ver Comandos.java), sem tela nem teclado.
// Usado pelo terminal (comandos.mjs) e pela tela da estação (receber.mjs --comandos).
//
// O comando é o estado desejado ("gravar=1"), reenviado a cada 100 ms até o celular confirmar; repetir não faz mal.
// Sem endereço, ou se ele mudar no Wi-Fi, acha o celular pelo estado que ele manda a este PC.
import dgram from 'node:dgram';
import { Ajustador, BORROES, FILMAS, FOCOS, FORMATOS, QUADROS, QUALIDADES, seguinte } from './ajustes.mjs';
import { Voz, doMicrofone, microfones } from './voz.mjs';

/** O que cada ajuste aceita, na ordem em que a tecla troca. */
export const LISTAS = { foco: FOCOS, quali: QUALIDADES, borrao: BORROES, cor: ['auto', 'travada'], filma: FILMAS, fps: QUADROS, formato: FORMATOS };
export const SEM_CONTATO = 1500; // ms sem estado

/** "SPC1 X n k=v ..." -> { tipo, n, campos } ou null. */
export function ler(s) {
  const x = s.trim().split(' ');
  if (x.length < 3 || x[0] !== 'SPC1') return null;
  const campos = {};
  for (const p of x.slice(3)) { const k = p.indexOf('='); if (k > 0) campos[p.slice(0, k)] = p.slice(k + 1); else campos['_' + p] = ''; }
  return { tipo: x[1], n: x[2], campos };
}

export class Canal {
  #o; #sock; #aberto = false; #seq = Date.now(); #tique; #tDele = 0; // o número cresce mesmo se a estação reiniciar
  /** Último estado que o celular mandou (tudo texto) e quando chegou. */
  estado = null; tEstado = 0;
  desejado = 0; pendente = false; erro = null;
  erroVoz = null; tFala = 0;
  /** Quando daqui se pediu para reiniciar o app (ms), ou 0. */
  tReinicio = 0;
  /** opcoes: celular (IP ou null), portaCelular, portaLocal, perda (0 a 1, de propósito, só para teste), microfone (nome). */
  constructor(opcoes = {}) {
    this.#o = { celular: null, portaCelular: 5604, portaLocal: 5604, perda: 0, microfone: null, ...opcoes };
    this.ajustador = new Ajustador((s) => this.enviar(Buffer.from(s, 'ascii')));
    this.voz = new Voz((b) => this.enviar(b));
  }
  get celular() { return this.#o.celular; }
  #perde() { return this.#o.perda > 0 && Math.random() < this.#o.perda; }
  enviar(b) { if (this.#aberto && this.#o.celular && !this.#perde()) this.#sock.send(b, this.#o.portaCelular, this.#o.celular); }

  /** Rejeita com o código do sistema (EADDRINUSE: outra estação aberta). */
  abrir() {
    this.#sock = dgram.createSocket('udp4');
    return new Promise((ok, falha) => {
      this.#sock.on('error', (e) => { if (!this.#aberto) falha(e); }); // depois de aberta: endereço sem caminho não derruba a estação
      this.#sock.on('message', (m, de) => this.#chegou(m, de));
      this.#sock.bind(this.#o.portaLocal, () => {
        this.#aberto = true;
        this.#tique = setInterval(() => { if (this.pendente) this.#mandar(); }, 100);
        ok();
      });
    });
  }

  /** O celular deu notícia há pouco? */
  vivo(agora = Date.now()) { return !!this.estado && agora - this.tEstado <= SEM_CONTATO; }

  #mandar() { this.enviar(Buffer.from(`SPC1 C ${this.#seq} gravar=${this.desejado}`, 'ascii')); }
  gravar(sim) { this.desejado = sim ? 1 : 0; this.#seq++; this.pendente = true; this.erro = null; this.#mandar(); }
  /** Vale o que o celular está fazendo, e não o último toque daqui: ele pode já estar gravando quando a estação abre. */
  querendo() { return this.pendente || !this.vivo() ? !!this.desejado : this.estado.gravar === '1' || !!this.estado.falha; }
  alternar() { this.gravar(!this.querendo()); }

  /** O valor que vai valer: o já pedido ou, senão, o que o celular informou. */
  valor(k) { return this.ajustador.pedido?.[k] ?? this.estado?.[k]; }
  pedir(campos) { return this.ajustador.pedir(campos); }
  seguinte(campo) { return this.pedir({ [campo]: seguinte(LISTAS[campo], this.valor(campo)) }); }
  volume(d) { return this.pedir({ vol: String(Math.min(100, Math.max(0, Math.round((Number(this.valor('vol') ?? 50) + d) / 10) * 10))) }); }

  /** Liga ou para o vídeo de pilotar. O canal continua de pé, e a gravação também. */
  video(sim) { return this.pedir({ piloto: sim ? '1' : '0' }); }
  /** Reinicia o app do celular. O número é o do pedido: repetido, o celular não reinicia de novo. */
  reiniciar() { this.tReinicio = Date.now(); return this.pedir({ reiniciar: String(this.tReinicio) }); }

  #chegou(m, de) {
    if (this.#perde()) return;
    const r = ler(m.toString('ascii'));
    if (!r) return;
    if (de.address === this.#o.celular) this.#tDele = Date.now();
    else if (r.tipo === 'E' && Date.now() - this.#tDele > 1500) { this.#o.celular = de.address; this.#tDele = Date.now(); } // mudou de endereço, ou ninguém disse qual era
    const valendo = this.ajustador.receber(r);
    if (valendo && this.estado) Object.assign(this.estado, valendo); // o próximo estado pode demorar 0,5 s, e a tecla seguinte parte daqui
    if (r.tipo === 'A' && this.pendente && String(this.#seq) === r.n) {
      // Só vale a resposta no estado pedido ou com erro (defesa extra; o celular já responde assim).
      const e = Object.keys(r.campos).find((k) => k.startsWith('_erro:'));
      if (e) { this.erro = e.slice(6); this.pendente = false; } else if (r.campos.gravar === String(this.desejado)) this.pendente = false;
    } else if (r.tipo === 'E') { if (this.tReinicio && this.tEstado > 0 && !this.vivo()) this.tReinicio = 0; /* o app sumiu e voltou */ this.estado = r.campos; this.tEstado = Date.now(); }
  }

  /** Voz ao vivo: fala ou cala. O microfone só abre na primeira vez. */
  async falar() {
    this.erroVoz = null;
    try {
      if (!this.voz.aberta) {
        const nome = this.#o.microfone ?? (await microfones())[0];
        if (!nome) throw new Error('nenhum microfone neste PC');
        await this.voz.abrir(doMicrofone(nome));
        this.voz.fim.catch((e) => { this.erroVoz = e.message; this.voz.falar(false); });
      }
      this.voz.falar(!this.voz.falando);
      this.tFala = Date.now();
    } catch (e) { this.erroVoz = e.message; }
  }

  fechar() { clearInterval(this.#tique); this.ajustador.parar(); this.voz.fechar(); this.#aberto = false; try { this.#sock?.close(); } catch { /* não chegou a abrir */ } }
}
