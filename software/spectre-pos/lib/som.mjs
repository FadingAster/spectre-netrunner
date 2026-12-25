// Encaixa no vídeo o som que o app gravou em separado (<nome>-som.wav e <nome>-som.csv).

/** Relógio do microfone: a amostra 0 foi captada em `t0` (s, relógio da câmera) e entram `taxa` amostras por segundo. */
export function relogioDoSom(csv) {
  const p = csv.split(/\r?\n/).slice(1).map(l => l.split(',').map(Number)).filter(x => x.length === 2 && x[1] > 0); if (!p.length) return null;
  const mt = p.reduce((s, x) => s + x[1] / 1e9, 0) / p.length, ma = p.reduce((s, x) => s + x[0], 0) / p.length; let sta = 0, stt = 0;
  for (const [a, t] of p) { sta += (t / 1e9 - mt) * (a - ma); stt += (t / 1e9 - mt) ** 2; }
  const medida = stt > 1 ? sta / stt : 48000, taxa = Math.abs(medida / 48000 - 1) < 0.002 ? medida : 48000; // fora disso é anotação ruim, não o cristal do celular
  return { t0: mt - ma / taxa, taxa };
}

/** Argumentos do FFmpeg para pôr o som de `de` até `ate` (s, no relógio da câmera): { entrada, filtro }; o filtro lê [n:a]. */
export function encaixar(wav, { t0, taxa }, de, ate, n) {
  const pula = Math.max(0, de - t0) * taxa / 48000, falta = Math.max(0, t0 - de), dura = ate - de;
  return {
    entrada: ['-ignore_length', '1', '-ss', pula.toFixed(6), '-t', (dura * taxa / 48000 + 0.1).toFixed(6), '-i', wav],
    filtro: `[${n}:a]asetrate=${Math.round(taxa)},aresample=48000${falta ? `,adelay=${Math.round(falta * 1000)}` : ''},apad=whole_dur=${dura.toFixed(6)},atrim=end=${dura.toFixed(6)}`,
  };
}
