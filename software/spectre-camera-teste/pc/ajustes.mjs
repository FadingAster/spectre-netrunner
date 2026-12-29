// Lado da estação dos ajustes em voo (Ajustes.java): manda o que se quer, repete até o celular responder e diz o que
// ele confirmou. Repetir não faz mal: o celular aplica cada número uma vez só.
export const FOCOS = ['auto', 'longe', '3', '5', '10'], QUALIDADES = ['4k', '4k30', '1080'], BORROES = ['auto', '60', '120', '250'], FILMAS = ['frente', 'chao'];
/** Do vídeo de pilotar (Piloto.java). */
export const QUADROS = ['30', '60', '120'], FORMATOS = ['h264', 'h265'];
/** O seguinte da lista, dando a volta; se o atual não estiver nela, o primeiro. */
export const seguinte = (lista, atual) => lista[(lista.indexOf(atual) + 1) % lista.length];

/** O que dizer do calor, a partir do estado do celular (termico: 0 a 6; calor: o que ele já diminuiu, ver Calor.java). "" = nada. */
export function avisoDeCalor({ termico = 0, calor = '' }) {
  if (termico >= 5) return '🔥🔥 O CELULAR VAI DESLIGAR DE QUENTE: POUSE';
  const [filme, piloto, parado] = ['filme_menor', 'piloto_menor', 'filme_parado'].map((x) => calor.split(',').includes(x));
  if (parado) return '🔥 FILMAGEM PARADA PELO CALOR';
  if (filme || piloto) return `🔥 ${filme && piloto ? 'filmagem e piloto reduzidos' : filme ? 'filmagem reduzida' : 'piloto reduzido'} pelo calor`;
  return termico >= 2 ? '🔥 esquentando' : '';
}

export class Ajustador {
  #enviar; #seq = Date.now(); #tique; #fim;
  /** Campos pedidos e ainda não confirmados, ou null. */
  pedido = null;
  erro = null;
  constructor(enviar) { this.#enviar = enviar; }

  /** Cumpre com { erro, atuais }: erro é null ou o nome do ajuste recusado. */
  pedir(campos) {
    this.pedido = { ...this.pedido, ...campos }; this.erro = null; this.#seq++; // o que ainda não foi confirmado vai junto
    const manda = () => this.#enviar(`SPC1 J ${this.#seq} ${Object.entries(this.pedido).map(([k, v]) => `${k}=${v}`).join(' ')}`);
    clearInterval(this.#tique); this.#tique = setInterval(manda, 100); manda();
    return new Promise(ok => { this.#fim = ok; });
  }

  /** Mensagem do celular já separada: { tipo, n, campos }. Devolve o que passou a valer, ou null se não era a resposta esperada. */
  receber({ tipo, n, campos }) {
    if (tipo !== 'R' || !this.pedido || n !== String(this.#seq)) return null;
    clearInterval(this.#tique); this.pedido = null;
    this.erro = Object.keys(campos).find(k => k.startsWith('_erro:'))?.slice(6) ?? null;
    const atuais = Object.fromEntries(Object.entries(campos).filter(([k]) => !k.startsWith('_')));
    this.#fim({ erro: this.erro, atuais });
    return atuais;
  }

  parar() { clearInterval(this.#tique); }
}
