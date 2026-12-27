// Spectre: liga ao voo o que foi gravado fora da maleta: os vídeos do celular (copiados por spectre-pos) e a caixa-preta.
import fs from 'node:fs';
import path from 'node:path';
import { lerCamera } from '../../spectre-pos/lib/camera.mjs';
import { achar, horaDoComeco } from '../../spectre-pos/lib/processo.mjs';

const MESMA_DURACAO = 3000; // ms
const ANTES = 12 * 3600_000; // o app pode ter sido aberto horas antes do voo
const FOLGA = 60_000; // ms: diferença entre a hora do celular e a deste computador

/** Quanto durou a gravação (ms), pela lista de pedaços do app, ou null. */
function duracao(v) {
  let t; try { t = fs.readFileSync(path.join(v.dir, v.nome + '-pedacos.csv'), 'utf8'); } catch { return null; }
  const l = t.split(/\r?\n/).slice(1).map((x) => x.split(',')).filter((c) => c.length === 4 && +c[2] > 0); return l.length ? (+l.at(-1)[2] - +l[0][1]) / 1000 : null;
}

/**
 * A hora deste computador (ms) em que a gravação começou, ou null. A estação anota o relógio da câmera de tempos em tempos
 * durante o voo; vale a anotação mais perto, porque ele volta a zero se o celular reiniciar.
 */
function comecoPeloRelogio(v, voo) {
  if (!voo.relogios?.length) return null;
  let zero; try { zero = horaDoComeco(v, v.camera ? lerCamera(fs.readFileSync(v.camera, 'utf8')) : {}); } catch { return null; } if (zero === null) return null;
  const r = voo.relogios.reduce((m, x) => (Math.abs(x.cel - zero * 1000) < Math.abs(m.cel - zero * 1000) ? x : m)); return r.t + zero * 1000 - r.cel;
}

/**
 * As gravações que podem ser deste voo. A pasta do celular traz a hora em que o app abriu, não a da gravação.
 * comeco: em que instante deste computador ela começou, ou null se não dá para saber que é deste voo. certo: veio do relógio da
 * câmera; senão, da filmagem que a estação viu, quando uma única gravação tem a mesma duração. leve: a cópia que a página toca.
 */
export function videosDoVoo(raiz, voo) {
  let eventos; try { eventos = fs.readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { return []; }
  const l = [];
  for (const evento of eventos) for (const v of achar(path.join(raiz, evento))) {
    const m = /(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)/.exec(v.id); if (!m) continue;
    const [, a, me, d, h, mi, s] = m.map(Number), abriu = new Date(a, me - 1, d, h, mi, s).getTime(); if (abriu > voo.fim || abriu < voo.inicio - ANTES) continue;
    const copia = path.join(raiz, evento, 'leve', ...v.id.split('/')) + '.mp4', leve = fs.existsSync(copia) ? copia : null, ms = duracao(v);
    const c = ms === null ? null : comecoPeloRelogio(v, voo), certo = c !== null && c >= abriu - FOLGA && c < voo.fim && c + ms > voo.inicio;
    l.push({ id: evento + '/' + v.id, abriu, ms, arquivo: leve ?? v.video, leve, comeco: certo ? c : null, certo, sugerido: certo, outraHora: c !== null && !certo });
  }
  for (const f of voo.filmagens) { const bate = l.filter((v) => !v.outraHora && v.ms !== null && Math.abs(v.ms - (f.ate - f.de)) <= MESMA_DURACAO); if (bate.length === 1 && !bate[0].certo) Object.assign(bate[0], { sugerido: true, comeco: f.de }); }
  return l.map(({ outraHora, ...v }) => v).sort((a, b) => (a.id < b.id ? -1 : 1));
}

const COMECO = Buffer.from('H Product:Blackbox flight data recorder');
/** Os voos dentro de um arquivo da caixa-preta do Betaflight: { inicio (ms) ou null }. A hora só existe se o GPS acertou o relógio dela. */
export function lerCaixa(b) {
  const l = []; for (let i = b.indexOf(COMECO); i >= 0; i = b.indexOf(COMECO, i + COMECO.length)) {
    const m = /H Log start datetime:(\S+)/.exec(b.toString('latin1', i, i + 8000)), t = m && !m[1].startsWith('0000') ? Date.parse(m[1]) : NaN; l.push({ inicio: Number.isNaN(t) ? null : t });
  }
  return l;
}
/** O que há de estranho em juntar este arquivo a este voo, ou null. */
export function conferirCaixa(logs, voo) {
  if (!logs.length) return { erro: 'Este arquivo não é uma caixa-preta do Betaflight.' };
  const horas = logs.map((x) => x.inicio).filter((t) => t !== null); if (!horas.length || horas.some((t) => t >= voo.inicio - 120_000 && t <= voo.fim + 120_000)) return null;
  const h = new Date(horas[0]).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); return { duvida: `Este arquivo diz que é de ${h}, e não deste voo.` };
}
