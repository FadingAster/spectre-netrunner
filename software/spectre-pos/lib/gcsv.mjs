// Escreve o movimento no formato de texto do Gyroflow (.gcsv), com o tempo contado do primeiro quadro do vídeo.
// Formato: https://docs.gyroflow.xyz/app/technical-details/gcsv-format
//
// Dois detalhes medidos com o vídeo falso no Gyroflow 1.7.1: os nossos eixos (x direita, y baixo, z frente) são "yxz"
// para ele, e o arquivo tem de começar no instante zero; com leituras antes do primeiro quadro, o movimento saiu deslocado.

/** @param leitura tempo que o sensor leva para ler a imagem inteira, em ms (opcional: conserta a "gelatina") */
export function escreverGcsv({ t, w, nome, orientacao = 'yxz', leitura }) {
  let maior = 1; for (const v of w) maior = Math.max(maior, Math.abs(v));
  const escala = maior / 32767, l = ['GYROFLOW IMU LOG', 'version,1.3', 'id,spectre_pos', `orientation,${orientacao}`, 'note,eixos da camera e tempo do video', 'vendor,spectre', `videofilename,${nome}`];
  if (leitura > 0) l.push(`frame_readout_time,${leitura}`, 'frame_readout_direction,0');
  l.push('tscale,0.000001', `gscale,${escala}`, 'ascale,1', 't,gx,gy,gz');
  const us = Array.from(t, s => Math.round(s * 1e6)), k = us.findIndex(u => u >= 0); if (k < 0) throw new Error('o movimento acaba antes de o vídeo começar');
  if (us[k] > 0) { l.push('0,0,0,0'); if (us[k] > 1) l.push(`${us[k] - 1},0,0,0`); }
  for (let i = k; i < us.length; i++) l.push(`${us[i]},${Math.round(w[3 * i] / escala)},${Math.round(w[3 * i + 1] / escala)},${Math.round(w[3 * i + 2] / escala)}`);
  return l.join('\n') + '\n';
}
