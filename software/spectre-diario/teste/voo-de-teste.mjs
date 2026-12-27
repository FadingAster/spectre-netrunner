// Grava, sem esperar o tempo passar, o voo inventado da estação (spectre-camera-teste/pc/voo-simulado.mjs).
import { Voo } from '../../spectre-camera-teste/pc/voo.mjs';
import { Simulado } from '../../spectre-camera-teste/pc/voo-simulado.mjs';
import { Gravador } from '../lib/gravador.mjs';

export const VOLTA = Simulado.VOLTA;
/** Roda de `de` a `ate` (ms do voo). mudar(ponto, ms) permite estragar os dados; celular(ms) diz se ele filma; relogio(ms), a hora da câmera dele. */
export function gravar({ pasta, t0 = Date.UTC(2026, 11, 26, 18, 0), de = 0, ate = VOLTA + 5000, simulado = true, mudar = (p) => p, celular = () => null, relogio = () => null, fechar = true }) {
  const voo = new Voo({ simulado }), s = new Simulado(), g = new Gravador({ pasta, simulado }), ids = new Set();
  for (let ms = de; ms <= ate; ms += 100) { for (const p of s.em(ms)) voo.bytes(p, t0 + ms); g.passo(mudar(voo.ponto(t0 + ms), ms), t0 + ms, celular(ms), relogio(ms)); if (g.id) ids.add(g.id); }
  if (fechar) g.fechar(t0 + ate);
  return { g, ids: [...ids], t0 };
}
