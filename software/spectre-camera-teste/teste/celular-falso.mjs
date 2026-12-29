// Celular de mentira para os testes da estação: responde como o Comandos.java, sem câmera.
import dgram from 'node:dgram';

export const ate = async (f, ms = 5000) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) throw new Error('não aconteceu em ' + ms + ' ms: ' + f); await new Promise((r) => setTimeout(r, 15)); } };

export class Celular {
  gravando = false; ajustes = { foco: 'auto', quali: '4k', cor: 'auto', borrao: 'auto', filma: 'frente', vol: '50', piloto: '1', fps: '60', formato: 'h264' };
  /** Quantas vezes o app reiniciou, e o último pedido atendido (repetido não reinicia de novo). */
  reinicios = 0; #pedidoReinicio = null;
  extra = { livre_gb: '212.0', termico: '0', bat_c: '34.0' }; recusar = null; mudo = false; comandos = 0; voz = 0;
  #seqJ = ''; #desde = 0; #n = 0;

  static async abrir(porta, portaEstacao, inicio = {}) {
    const c = Object.assign(new Celular(), inicio);
    c.sock = dgram.createSocket('udp4');
    await new Promise((ok, falha) => { c.sock.once('error', falha); c.sock.bind(porta, '127.0.0.1', ok); });
    c.sock.on('error', () => {}); c.sock.on('message', (m, de) => c.#chegou(m, de));
    if (c.gravando) c.#desde = Date.now();
    c.relogio = setInterval(() => { if (!c.mudo) c.sock.send(c.estado(), portaEstacao, '127.0.0.1'); }, 100);
    return c;
  }
  estado() {
    const g = this.gravando ? { video: '2160p30', seg: Math.floor((Date.now() - this.#desde) / 1000), perdidos: 0 } : {};
    return `SPC1 E ${this.#n++} gravar=${this.gravando ? 1 : 0} ` + Object.entries({ ...this.ajustes, ...g, ...this.extra }).map(([k, v]) => `${k}=${v}`).join(' ');
  }
  #chegou(m, de) {
    if (m.subarray(0, 4).toString() === 'SPV1') { this.voz++; return; }
    if (this.mudo) return;
    const x = m.toString('ascii').split(' ');
    if (x[1] === 'C') {
      this.comandos++; const quer = x[3] === 'gravar=1';
      if (quer !== this.gravando) { this.gravando = quer; this.#desde = Date.now(); }
      this.sock.send(`SPC1 A ${x[2]} gravar=${quer ? 1 : 0} ok`, de.port, de.address);
    } else if (x[1] === 'J') {
      const { reiniciar, ...campos } = Object.fromEntries(x.slice(3).map((p) => p.split('='))), ruim = this.recusar && this.recusar in campos;
      if (x[2] !== this.#seqJ && !ruim) Object.assign(this.ajustes, campos);
      this.#seqJ = x[2];
      this.sock.send(`SPC1 R ${x[2]} ${ruim ? 'erro:' + this.recusar : 'ok'} ` + Object.entries(this.ajustes).map(([k, v]) => `${k}=${v}`).join(' '), de.port, de.address);
      if (reiniciar && reiniciar !== this.#pedidoReinicio) { this.#pedidoReinicio = reiniciar; this.reinicios++; this.mudo = true; setTimeout(() => { this.mudo = false; }, 1800); }
    }
  }
  fechar() { clearInterval(this.relogio); this.sock.close(); }
}
