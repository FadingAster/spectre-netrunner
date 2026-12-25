// Spectre: junta o canal de comandos e os avisos para a tela da estação (visor.html). Usado por receber.mjs --comandos.
import { Avisos, Sinal } from './avisos.mjs';
import { Canal, LISTAS } from './canal.mjs';

const tem = (campo) => Object.hasOwn(LISTAS, campo ?? '');

export class Estacao {
  #avisos = new Avisos(); #semCanal = 'os comandos ainda não abriram';
  sinal = new Sinal();
  /** Média do início da exposição até o quadro ser desenhado (ms), ou null. */
  atraso = null;
  /** voo: o que chega do drone pelo ELRS (voo.mjs), ou null. */
  constructor({ voo = null, ...canal }) { this.canal = new Canal(canal); this.voo = voo; }

  /** Falso se a porta dos comandos não abriu: aí a tela mostra só o vídeo. */
  async abrir() {
    try { await this.canal.abrir(); this.#semCanal = null; } catch (e) { this.#semCanal = e.code === 'EADDRINUSE' ? 'outra estação já está aberta' : e.message; }
    return !this.#semCanal;
  }

  tela(agora = Date.now()) {
    const c = this.canal, video = { sinal: this.sinal.medir(agora), atraso: this.atraso, voo: this.voo?.medir(agora) };
    if (this.#semCanal) return this.#avisos.montar({ semCanal: this.#semCanal, ...video }, agora);
    return this.#avisos.montar({ estado: c.estado, tEstado: c.tEstado, pendente: c.pendente, desejado: c.desejado, erro: c.erro, querendo: c.querendo(), pedido: c.ajustador.pedido, recusado: c.ajustador.erro,
      falando: c.voz.falando, erroVoz: c.erroVoz, tFala: c.tFala, tReinicio: c.tReinicio, ...video }, agora);
  }

  /** Comando vindo da página. Falso se não for um dos conhecidos: nada do que ela manda vai direto para o celular. */
  comando(c) {
    if (this.#semCanal || !c || typeof c !== 'object') return false;
    switch (c.acao) {
      case 'gravar': this.canal.alternar(); return true;
      case 'falar': this.canal.falar(); return true;
      case 'volume': if (c.d !== 10 && c.d !== -10) return false; this.canal.volume(c.d); return true;
      case 'seguinte': if (!tem(c.campo)) return false; this.canal.seguinte(c.campo); return true;
      case 'ajuste': if (!tem(c.campo) || !LISTAS[c.campo].includes(c.valor)) return false; this.canal.pedir({ [c.campo]: c.valor }); return true;
      case 'video': if (typeof c.ligar !== 'boolean') return false; this.canal.video(c.ligar); return true;
      case 'reiniciar': this.canal.reiniciar(); return true;
      default: return false;
    }
  }

  fechar() { this.canal.fechar(); }
}
