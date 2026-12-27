// Falas de teste, feitas pela própria boca do copiloto, prontas para entrar no ouvido.
import { HZ_BOCA, HZ_OUVIDO } from '../lib/voz.mjs';
export const silencio = (s) => Buffer.alloc(2 * Math.round(s * HZ_OUVIDO));
/** Do som da boca (22 kHz) para o do ouvido (16 kHz), num volume de conversa. */
export function paraOuvido(b) {
  const x = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = Math.floor((x.length * HZ_OUVIDO) / HZ_BOCA), y = new Int16Array(n);
  for (let i = 0; i < n; i++) { const p = (i * HZ_BOCA) / HZ_OUVIDO, k = Math.floor(p); y[i] = ((x[k] ?? 0) * (1 - p + k) + (x[k + 1] ?? 0) * (p - k)) * 0.5; }
  return Buffer.from(y.buffer);
}
