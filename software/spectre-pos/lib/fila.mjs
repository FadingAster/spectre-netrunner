// A fila de trabalhos da tela das Gravações: um de cada vez, num programa à parte (trabalho.mjs).
// Com os motores ligados nada roda: o que estava no meio para, limpa o que fez pela metade e recomeça depois do pouso.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TRABALHO = fileURLToPath(new URL('../trabalho.mjs', import.meta.url)), GUARDA = 6; // terminados que ficam à vista
const novo = () => spawn(process.execPath, [TRABALHO], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });

export class Fila {
  #l = []; #n = 0; #filho = null; #parada = false; #fechada = false; #criar;
  constructor(criar = novo) { this.#criar = criar; }

  get parada() { return this.#parada; }
  /** estado: espera, fazendo, pronto ou erro. texto: o que está fazendo, o resultado ou o motivo. */
  lista() { return this.#l.map(({ id, titulo, evento, pedido, estado, texto, t0, seg }) => ({ id, tipo: pedido.tipo, gravacao: pedido.id, titulo, evento, estado, texto, seg: estado === 'fazendo' ? Math.round((Date.now() - t0) / 1000) : seg })); }

  /** pedido: o que vai para trabalho.mjs. O mesmo pedido duas vezes (clique duplo) é um só. */
  por(titulo, pedido) {
    const chave = JSON.stringify(pedido), ja = this.#l.find((x) => x.chave === chave && ['espera', 'fazendo'].includes(x.estado)); if (ja) return ja.id;
    const x = { id: ++this.#n, titulo, evento: pedido.evento, pedido, chave, estado: 'espera', texto: '', seg: 0 }; this.#l.push(x);
    const velhos = this.#l.filter((y) => ['pronto', 'erro'].includes(y.estado)); for (const y of velhos.slice(0, Math.max(0, velhos.length - GUARDA))) this.#tirar(y);
    this.#seguir(); return x.id;
  }

  /** Desiste de um trabalho, ou tira da lista um que já terminou. */
  tirar(id) { const x = this.#l.find((y) => y.id === id); if (!x) return false; if (x.estado === 'fazendo') { x.fora = true; this.#interromper(); } else this.#tirar(x); return true; }
  #tirar(x) { this.#l.splice(this.#l.indexOf(x), 1); }
  #interromper() { if (this.#filho?.connected) this.#filho.send('parar'); }

  /** Os motores ligaram (true) ou desligaram (false). */
  parar(sim) { this.#parada = sim; if (sim) this.#interromper(); else this.#seguir(); }
  fechar() { this.#fechada = true; this.#interromper(); }

  #seguir() {
    const x = this.#l.find((y) => y.estado === 'espera'); if (!x || this.#filho || this.#parada || this.#fechada) return;
    const p = this.#filho = this.#criar(); let fim = null; Object.assign(x, { estado: 'fazendo', texto: '', t0: Date.now() });
    const acabou = () => {
      if (this.#filho !== p) return; this.#filho = null; x.seg = Math.round((Date.now() - x.t0) / 1000);
      if (x.fora) this.#tirar(x);
      else if (fim?.pronto !== undefined) Object.assign(x, { estado: 'pronto', texto: fim.pronto });
      else if (fim?.parado) Object.assign(x, { estado: 'espera', texto: '' }); // os motores ligaram no meio
      else Object.assign(x, { estado: 'erro', texto: fim?.erro ?? 'O programa parou de repente.' });
      this.#seguir();
    };
    p.on('message', (m) => { if (m.fazendo !== undefined) x.texto = m.fazendo; else fim = m; });
    p.on('error', acabou); p.on('exit', acabou); p.send(x.pedido);
  }
}
