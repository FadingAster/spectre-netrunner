// Do que foi copiado do celular até os vídeos prontos. Pastas de um evento:
//   original/  o que veio do celular (nunca é alterado)      leve/    cópias pequenas, para escolher os trechos
//   trabalho/  vídeos emendados e intermediários              pronto/  o resultado
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { lerCamera } from './camera.mjs';
import { comparar, naCamera } from './compara.mjs';
import { estabilizar } from './gyroflow.mjs';
import { gravacoes, juntar } from './juntar.mjs';
import { lerCelular, lerControladora, lerQuadros } from './movimento.mjs';
import { encaixar, relogioDoSom } from './som.mjs';
import { comPlaca, dadosDoVideo, ffmpeg, medirImagem, rodar, tremorDaImagem } from './video.mjs';

const MINIMO_PARA_JULGAR = 10; // s de imagem para acertar relógio e lente, mesmo que o trecho pedido seja menor

/** "5-12" ou "1:05-1:20" → { de, ate } em segundos. */
export function lerTrecho(s) {
  if (s === undefined || s === null) return null;
  const seg = x => { const m = /^(?:(\d+):)?(\d+(?:[.,]\d+)?)$/.exec(x.trim()); return m ? +(m[1] ?? 0) * 60 + +m[2].replace(',', '.') : NaN; }, [de, ate, ...resto] = String(s).split('-').map(seg);
  if (resto.length || !(ate > de)) throw new Error(`não entendi o trecho "${s}"; use por exemplo 5-12 ou 1:05-1:20`);
  return { de, ate };
}

/** Gravações que há em original/, em pedaços ou de um arquivo só. */
export function achar(pasta) {
  const raiz = join(pasta, 'original'), l = []; if (!existsSync(raiz)) return l;
  const pastas = [raiz, ...readdirSync(raiz, { recursive: true, withFileTypes: true }).filter(d => d.isDirectory()).map(d => join(d.parentPath, d.name))];
  for (const dir of pastas) {
    const arq = readdirSync(dir), tem = f => arq.includes(f) ? join(dir, f) : null, soltos = arq.map(f => /^(.+)-(hevc|h264)\.mp4$/.exec(f)).filter(Boolean);
    const nova = (nome, video) => l.push({ nome, id: [...relative(raiz, dir).split(sep).filter(Boolean), nome].join('/'), dir, video, quadros: tem(nome + '-quadros.csv'), movimento: tem(nome + '-movimento.csv'), camera: tem(nome + '-camera.txt'), som: tem(nome + '-som.wav'), tempos: tem(nome + '-som.csv') });
    for (const n of gravacoes(dir)) nova(n, null);
    for (const m of soltos) nova(m[1], join(dir, m[0]));
  }
  return l.sort((a, b) => a.id < b.id ? -1 : 1);
}

export const lugarDe = (pasta, tipo, id, fim) => join(pasta, tipo, ...id.split('/')) + fim;
const lugar = (...a) => { const f = lugarDe(...a); mkdirSync(dirname(f), { recursive: true }); return f; };
/** A gravação não terminou direito (faltou energia ou o app caiu)? O último pedaço, de até uns 10 s, fica de fora. */
export const incompleta = v => !v.video && readdirSync(v.dir).some(f => f.startsWith(v.nome + '-') && f.endsWith('.parcial'));
/** Faz o arquivo com outro nome e só no fim dá o nome certo: um que ficou pela metade não passa por pronto. */
async function fazer(destino, faz) { const t = destino.replace(/\.mp4$/, '.parcial.mp4'); try { await faz(t); renameSync(t, destino); } finally { rmSync(t, { force: true }); } return destino; }

/** Emenda os pedaços e cria a cópia leve. Aproveita o que já estiver feito. */
export async function preparar(v, pasta) {
  let video = v.video; const incompleto = incompleta(v);
  if (!video) { video = lugar(pasta, 'trabalho', v.id, '.mp4'); if (!existsSync(video)) await fazer(video, t => juntar(v.dir, v.nome, t)); }
  const leve = lugar(pasta, 'leve', v.id, '.mp4');
  if (!existsSync(leve)) await fazer(leve, t => comPlaca(placa => rodar(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...placa, '-i', video, '-map', '0:v:0', '-an', '-fps_mode', 'passthrough', '-vf', "scale='min(1280,iw)':-2:flags=area,format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-g', '30', '-enc_time_base', '1:90000', '-video_track_timescale', '90000', '-movflags', '+faststart', t])));
  return { video, leve, incompleto };
}

/** Hora do primeiro quadro do vídeo no relógio da câmera, que é também o do giroscópio e o do som; null se faltar. */
export function horaDoComeco(v, cam) {
  if (!v.quadros) return null;
  const q = lerQuadros(readFileSync(v.quadros, 'utf8')); if (!q.length) return null;
  let zero = q[0]; const lista = join(v.dir, v.nome + '-pedacos.csv');
  if (cam.difRelogio !== undefined && existsSync(lista)) { // a câmera pode ter visto quadros antes de o compressor começar
    const us = +readFileSync(lista, 'utf8').split(/\r?\n/)[1]?.split(',')[1]; for (const t of us > 0 ? [us / 1e6 + cam.difRelogio, us / 1e6] : []) { const perto = q.reduce((m, x) => Math.abs(x - t) < Math.abs(m - t) ? x : m); if (Math.abs(perto - t) < 0.005) { zero = perto; break; } }
  }
  return zero;
}

/** Giroscópio do celular no tempo do vídeo (0 = primeiro quadro), ou null se faltar algo. */
function movimentoDoCelular(v, zero) {
  if (!v.movimento || zero === null) return null;
  const g = lerCelular(readFileSync(v.movimento, 'utf8')).giro; return g.t.length < 2 ? null : { t: g.t.map(t => t - zero), w: g.w };
}

/**
 * Gera o vídeo pronto, deitado e em pé.
 * @param trecho { de, ate } em segundos, ou null para o vídeo todo
 * @param centro onde fica o corte em pé: 0 = esquerda, 0.5 = meio, 1 = direita
 * @param som    põe o som do microfone, se a gravação tiver
 * @param controladora texto do CSV do Blackbox deste voo (opcional)
 * Devolve { deitado, emPe, giroscopio (null = não tirou o tremor), piorou, som, trechos, focal, antes, depois, incompleto }.
 * `piorou`: o giroscópio servia, mas o vídeo corrigido saiu mais tremido (câmera rente a algo); entrega o gravado.
 */
export async function gerar(v, pasta, { trecho = null, centro = 0.5, controladora = null, suave = 0.5, som = false, aviso = () => {}, estabilizador = estabilizar } = {}) {
  const { video, leve, incompleto } = await preparar(v, pasta), [d, dl] = await Promise.all([dadosDoVideo(video), dadosDoVideo(leve)]), fim = d.t.at(-1) + 1 / d.fps;
  if (dl.t.length !== d.t.length) throw new Error(`a cópia leve de ${v.id} tem ${dl.t.length} quadros e o original ${d.t.length}; apague ${leve} e tente de novo`);
  const de = trecho?.de ?? 0, ate = Math.min(trecho?.ate ?? fim, fim); if (de >= fim) throw new Error(`o trecho começa em ${de} s, mas o vídeo tem ${fim.toFixed(1)} s`);
  const cam = v.camera ? lerCamera(readFileSync(v.camera, 'utf8')) : lerCamera(`largura=${d.largura}`), escala = dl.largura / d.largura;
  const zeroCam = horaDoComeco(v, cam), relogio = som && v.som && v.tempos && zeroCam !== null ? relogioDoSom(readFileSync(v.tempos, 'utf8')) : null;
  const fontes = { celular: movimentoDoCelular(v, zeroCam), controladora: controladora && lerControladora(controladora) }; let r = null, focal = cam.focal;
  if (fontes.celular || fontes.controladora) {
    aviso('medindo o movimento na imagem');
    const falta = Math.max(0, MINIMO_PARA_JULGAR - (ate - de)) / 2, m = { de: Math.max(0, de - falta), ate: Math.min(fim, ate + falta) };
    for (let vez = 0; vez < 2; vez++) { r = comparar(await medirImagem(leve, dl, focal * escala, m), fontes, { janelas: { celular: 0.15 } }); if (!r.melhor) break; focal *= r.focal; if (Math.abs(r.focal - 1) < 0.1) break; }
  }
  const nome = trecho ? `-${String(de).replace('.', ',')}s-${String(+ate.toFixed(2)).replace('.', ',')}s` : '', temp = [], janela = { de, ate }; let fonte = video, pula = de, piorou = false, depois;
  try {
    const antes = tremorDaImagem(await medirImagem(leve, dl, focal * escala, janela)); depois = antes;
    if (r?.melhor) {
      aviso(`tirando o tremor (${r.melhor})`); let entrada = video, zero = 0, dc = d;
      if (de > 1.5 || fim - ate > 1.5) { // só o pedaço pedido passa pela parte pesada; o corte sem recomprimir cai num quadro inteiro
        zero = d.chaves.findLast(t => t <= de + 1e-4) ?? 0; entrada = lugar(pasta, 'trabalho', v.id, nome + '-corte.mp4'); temp.push(entrada);
        await rodar(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', (zero + 0.001).toFixed(6), '-i', video, '-t', (ate - zero + 0.2).toFixed(6), '-map', '0:v:0', '-an', '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-video_track_timescale', '90000', entrada]); dc = await dadosDoVideo(entrada);
        const esperado = d.t.filter(t => t >= zero - 1e-4).slice(0, dc.t.length); if (dc.t.some((t, i) => Math.abs(t - (esperado[i] - zero)) > 0.002)) throw new Error('o corte não caiu no quadro esperado');
      }
      const mov = naCamera(r.alinhados[r.melhor], zero, Math.min(ate + 0.5, fim)), estavel = lugar(pasta, 'trabalho', v.id, nome + '-estavel.mp4'); temp.push(estavel);
      await estabilizador({ video: entrada, dados: dc, movimento: { t: mov.t.map(t => t - zero), w: mov.w }, focal, leitura: cam.leitura, saida: estavel, suave, mbps: d.largura > 1920 ? 120 : 50 });
      const fica = tremorDaImagem(await medirImagem(estavel, await dadosDoVideo(estavel), focal, { de: de - zero, ate: ate - zero }));
      if (fica < antes) { fonte = estavel; pula = de - zero; depois = fica; } else piorou = true;
    }
    aviso('gerando deitado e em pé');
    const deitado = lugar(pasta, 'pronto', v.id, nome + '-deitado.mp4'), emPe = lugar(pasta, 'pronto', v.id, nome + '-em-pe.mp4'), larg = 2 * Math.floor(d.altura * 9 / 32), x = Math.round((d.largura - larg) * Math.min(1, Math.max(0, centro)));
    const s = relogio && encaixar(v.som, relogio, zeroCam + de, zeroCam + ate, 1), faixa = r => s ? ['-map', r, '-c:a', 'aac', '-b:a', '192k'] : ['-an'];
    const comum = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], meio = 0.5 / d.fps;
    await fazer(deitado, a => fazer(emPe, b => rodar(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', Math.max(0, pula - meio).toFixed(6), '-t', (ate - de).toFixed(6), '-i', fonte, ...(s ? s.entrada : []), '-filter_complex', `[0:v]split[a][c];[c]crop=${larg}:${d.altura}:${x}:0${d.altura >= 1920 ? ',scale=1080:1920:flags=lanczos' : ''},setsar=1[b]${s ? `;${s.filtro},asplit[s1][s2]` : ''}`, '-map', '[a]', ...faixa('[s1]'), ...comum, a, '-map', '[b]', ...faixa('[s2]'), ...comum, b])));
    return { deitado, emPe, giroscopio: piorou ? null : r?.melhor ?? null, piorou, som: !!s, medidas: r?.medidas, trechos: r?.trechos, focal, antes, depois, incompleto };
  } finally { for (const f of temp) rmSync(f, { force: true }); }
}

/** O que aconteceu em gerar(), em frases. */
export function explicar(r, pediuSom) {
  const como = { celular: 'o giroscópio do celular', controladora: 'o giroscópio da controladora', juntos: 'a média dos dois giroscópios', trechos: 'o melhor giroscópio de cada segundo' }[r.giroscopio];
  return [como ? `Usou ${como}. Tremor ${(100 * (1 - r.depois / r.antes)).toFixed(0)}% menor.` : r.piorou ? 'NÃO tirei o tremor: a câmera passou rente a algo e a correção deixaria o vídeo pior. Entreguei como foi gravado; tente um trecho menor.' : 'NÃO tirei o tremor: nenhum giroscópio combina com este vídeo.',
    ...(pediuSom ? [r.som ? 'Com o som do celular.' : 'SEM SOM: esta gravação não tem o arquivo de som.'] : [])];
}
