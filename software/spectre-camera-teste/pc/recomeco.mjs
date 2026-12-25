// Spectre: percebe que o app começou um vídeo novo (religou depois de uma queda, ou mudou o formato ou os quadros por segundo).
// Nessa hora a numeração dos pacotes e a dos quadros voltam ao começo. Sem saber disso, o receptor tomaria o vídeo novo por
// pacotes atrasados do velho e a imagem ficaria parada por muitos segundos.

/** O número de cada envio (ssrc) é sorteado pelo app: se mudou, é outro vídeo. */
export class Fluxos {
  #atual = null; #velho = null;
  /** 'primeiro', 'mesmo', 'novo' ou 'velho' (pacote atrasado do vídeo anterior: jogar fora). */
  olhar(m) {
    if (m.length < 12) return 'mesmo';
    const s = m.readUInt32BE(8);
    if (s === this.#atual) return 'mesmo';
    if (s === this.#velho) return 'velho';
    const primeiro = this.#atual === null;
    this.#velho = this.#atual; this.#atual = s;
    return primeiro ? 'primeiro' : 'novo';
  }
}

/** 'h264' ou 'h265', se estas cargas trazem o começo de um quadro-chave (SPS ou VPS); senão null. */
export function formato(cargas) {
  for (const c of cargas) {
    if (c[0] === 0x40 && c[1] === 0x01) return 'h265'; // VPS; em H.264 seria o tipo 0, que não existe
    if ((c[0] & 0x9f) === 7) return 'h264';            // SPS; em H.265 o primeiro byte é sempre par
  }
  return null;
}
