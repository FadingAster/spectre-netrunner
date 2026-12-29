// Onde aparecem pessoas, bichos e veículos numa gravação. Olha uma imagem por segundo, inteira e em pedaços: visto do alto, tudo é pequeno.
// Quem reconhece é achar/achar.py (RF-DETR small), que roda em Linux: no Windows, dentro do WSL.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lugarDe, preparar } from './processo.mjs';
import { dadosDoVideo, ffmpeg, rodar, vigiar } from './video.mjs';

/** Os números são os do COCO, a coleção de fotos em que o programa aprendeu. */
export const GRUPOS = { pessoa: [1], bicho: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25], carro: [3, 6, 8], moto: [4], bicicleta: [2], barco: [9] }; // carro: também ônibus e caminhão
const NOME = { 1: 'pessoa', 2: 'bicicleta', 3: 'carro', 4: 'moto', 6: 'ônibus', 8: 'caminhão', 9: 'barco', 16: 'pássaro', 17: 'gato', 18: 'cachorro', 19: 'cavalo', 20: 'ovelha', 21: 'boi', 22: 'elefante', 23: 'urso', 24: 'zebra', 25: 'girafa' };
const NOTA = 0.5;     // abaixo disso, lixeira e cadeira de praia já passam por gente (medido em 29/12/2026)
const PASSO = 0.955;  // s entre imagens; quebrado, para não empatar com o instante de um quadro
const SOBRA = 0.12;   // quanto um pedaço invade o vizinho: quem está na emenda aparece inteiro em um deles
const JUNTA = 3.5;    // s sem aparecer que ainda contam como o mesmo momento
const LADO = 512, FOTO = 240, POR_PEDACO = 0.4; // s de trabalho por pedaço neste notebook: 0,3 na tomada, 0,48 na bateria (29/12/2026)
const mil = (s) => Math.round(s * 1000) / 1000, dezmil = (s) => Math.round(s * 1e4) / 1e4;

/** A imagem inteira e os pedaços dela, de uns 960 x 720. */
export function pedacos(largura, altura) {
  const nx = Math.max(1, Math.round(largura / 960)), ny = Math.max(1, Math.round(altura / 720)), r = [{ x: 0, y: 0, w: largura, h: altura }]; if (nx * ny === 1) return r;
  const faixa = (i, n, t) => { const a = Math.round(Math.max(0, ((i - SOBRA) * t) / n)); return [a, Math.round(Math.min(t, ((i + 1 + SOBRA) * t) / n)) - a]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, w] = faixa(i, nx, largura), [y, h] = faixa(j, ny, altura); r.push({ x, y, w, h }); }
  return r;
}

/** Quanto deve demorar a procura, em segundos. */
export const demora = ({ largura, altura, segundos }) => pedacos(largura, altura).length * POR_PEDACO * segundos;

/** Do que veio de cada pedaço ao que há na imagem: [grupo, nota, x, y, largura, altura, número do COCO], de 0 a 1. O mesmo objeto visto em dois pedaços vira um. */
export function juntarPedacos(brutos, peds, largura, altura) {
  const l = [], fica = [];
  for (const [i, c, nota, x, y, w, h] of brutos) { const g = Object.keys(GRUPOS).find((k) => GRUPOS[k].includes(c)), p = peds[i]; if (g && nota >= NOTA) l.push([g, nota, (p.x + x * p.w) / largura, (p.y + y * p.h) / altura, (w * p.w) / largura, (h * p.h) / altura, c]); }
  for (const a of l.sort((m, n) => n[1] - m[1])) {
    const repete = fica.some((b) => { if (a[0] !== b[0]) return false; const lado = (k) => Math.max(0, Math.min(a[k] + a[k + 2], b[k] + b[k + 2]) - Math.max(a[k], b[k])), area = lado(2) * lado(3), A = a[4] * a[5], B = b[4] * b[5]; return area > 0.5 * (A + B - area) || area > 0.7 * Math.min(A, B); });
    if (!repete) fica.push(a.map((v) => (typeof v === 'number' ? dezmil(v) : v)));
  }
  return fica;
}

/** { pessoa: [{ de, ate, em, quantos, nome, caixas }] }: `em` é a imagem com o melhor exemplo, o primeiro das `caixas` dela; `quantos`, o maior número de uma vez. */
export function momentosDe(t, achados) {
  const r = {};
  for (const g of Object.keys(GRUPOS)) {
    const l = []; let atual = null;
    achados.forEach((lista, i) => {
      const meus = lista.filter((a) => a[0] === g).sort((a, b) => b[1] - a[1]); if (!meus.length) return;
      if (!atual || t[i] - atual.ate > JUNTA) l.push(atual = { de: mil(t[i]), nota: 0, quantos: 0 });
      atual.ate = mil(t[i]); atual.quantos = Math.max(atual.quantos, meus.length); if (meus[0][1] > atual.nota) Object.assign(atual, { em: mil(t[i]), nota: meus[0][1], nome: NOME[meus[0][6]], caixas: meus.map((a) => a.slice(2, 6)) });
    });
    if (l.length) r[g] = l.map(({ nota, ...m }) => m);
  }
  return r;
}

const RODAR = fileURLToPath(new URL('../achar/rodar.sh', import.meta.url)), DISTRO = 'Ubuntu-24.04';
function abrirAchador(n) {
  const o = { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }; if (process.env.SPECTRE_ACHADOR) return spawn(process.execPath, [process.env.SPECTRE_ACHADOR, n], o); // testes
  if (process.platform !== 'win32') return spawn('bash', [RODAR, n], o);
  return spawn('wsl.exe', ['-d', DISTRO, '--exec', 'bash', RODAR.replace(/^([A-Z]):/i, (_, d) => '/mnt/' + d.toLowerCase()).replaceAll('\\', '/'), n], o);
}

/** Passa pelo programa o que falta do vídeo; `brutos` traz o que já foi olhado e recebe o resto. Devolve o instante de cada imagem. */
function olhar(video, peds, soChaves, brutos, aoOlhar) {
  const n = peds.length, corta = peds.map((p, i) => `[a${i}]crop=${p.w}:${p.h}:${p.x}:${p.y}:exact=1,scale=${LADO}:${LADO}:flags=area[b${i}]`).join(';'), nomes = (l) => peds.map((_, i) => `[${l}${i}]`).join('');
  const filtro = `[0:v:0]select='isnan(prev_selected_t)+gte(t-prev_selected_t,${PASSO})',showinfo=checksum=0,select='gte(n,${brutos.length})',format=rgb24,split=${n}${nomes('a')};${corta};${nomes('b')}${n > 1 ? `vstack=${n}` : 'null'}`;
  return new Promise((ok, falha) => {
    const t = []; let resto = '', log = '', erroF = '', erroP = '', lidos = null;
    const p = vigiar(abrirAchador(String(n))); let f = null; p.stdin.on('error', () => {});
    const acabou = () => { if (lidos !== null && brutos.length === lidos) p.stdin.end(); };
    p.stderr.setEncoding('utf8').on('data', (d) => { erroP = (erroP + d.replaceAll('\0', '')).slice(-600); });
    p.stdout.setEncoding('utf8').on('data', (d) => {
      const l = (resto + d).split('\n'); resto = l.pop();
      try { for (const o of l.map((x) => JSON.parse(x))) { if (Array.isArray(o)) { brutos.push(o); aoOlhar(o, t[brutos.length - 1] - t[0] || 0); acabou(); } else comecar(); } } catch (e) { erroP = e.message; p.kill(); } // mandaram parar
    });
    p.on('error', () => falha(new Error('Não achei o Linux do WSL (Ubuntu-24.04).')));
    p.on('close', () => { if (lidos !== null && brutos.length === lidos && lidos) ok(t.map((x) => x - t[0])); else { f?.kill(); falha(new Error(erroF || erroP.trim().split('\n').at(-1) || 'O programa que acha as coisas parou de repente.')); } });
    function comecar() {
      f = vigiar(spawn(ffmpeg, ['-hide_banner', '-nostats', '-loglevel', 'info', ...(soChaves ? ['-skip_frame', 'nokey'] : []), '-i', video, '-filter_complex', filtro, '-an', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }));
      f.stderr.setEncoding('utf8').on('data', (d) => { const l = (log + d).split('\n'); log = l.pop(); for (const x of l) { const m = /Parsed_showinfo.* pts_time:\s*([\d.]+)/.exec(x); if (m) t.push(+m[1]); } });
      f.on('error', (e) => { erroF = e.message; p.kill(); });
      f.on('close', (c) => { if (c !== 0 || !t.length) { erroF = 'Não consegui ler este vídeo.'; p.stdin.end(); } else { lidos = t.length; acabou(); } });
      f.stdout.on('error', () => {}); f.stdout.pipe(p.stdin, { end: false });
    }
  });
}

/** Os momentos, os recortes (<grupo>-<posição>.jpg) e tudo o que o programa viu em cada imagem, para refazer os momentos sem olhar de novo. */
const lugares = (pasta, id) => { const base = lugarDe(pasta, 'trabalho', id, '-achados'); return { json: base + '.json', fotos: base, tudo: base + '.jsonl' }; };
/** Os momentos de momentosDe(), ou null se ainda não procurou. */
export function lerAchados(pasta, id) { const { json } = lugares(pasta, id); return existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')).momentos : null; }
export function recorte(pasta, id, nome) { const f = /^[a-z]+-\d+$/.test(nome) && join(lugares(pasta, id).fotos, nome + '.jpg'); return f && existsSync(f) ? f : null; }

/** Procura na gravação inteira e guarda. Se parar no meio, continua dali na próxima vez. Devolve o resultado em uma frase. */
export async function procurar(v, pasta, aviso = () => {}) {
  const { video } = await preparar(v, pasta), d = await dadosDoVideo(video), fim = d.t.at(-1) + 1 / d.fps, peds = pedacos(d.largura, d.altura), { json, fotos, tudo } = lugares(pasta, v.id);
  const soChaves = d.chaves.length > 0 && [...d.chaves, fim].every((c, i, l) => i === 0 || c - l[i - 1] < 1.6); // o app grava um quadro inteiro por segundo: basta abrir esses
  const marca = JSON.stringify({ versao: 1, bytes: statSync(video).size, pedacos: peds.length, passo: PASSO }), linhas = existsSync(tudo) ? readFileSync(tudo, 'utf8').split('\n').slice(0, -1) : [], brutos = linhas[0] === marca ? linhas.slice(1).map((l) => JSON.parse(l)) : [];
  mkdirSync(dirname(tudo), { recursive: true }); writeFileSync(tudo, [marca, ...brutos.map((b) => JSON.stringify(b)), ''].join('\n')); // sem a linha que tenha ficado pela metade
  const minuto = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`; let t0, s0; aviso('abrindo o programa que reconhece');
  const t = await olhar(video, peds, soChaves, brutos, (o, s) => {
    appendFileSync(tudo, JSON.stringify(o) + '\n'); if (t0 === undefined) { t0 = Date.now(); s0 = s; }
    const falta = s - s0 > 3 ? ((Date.now() - t0) / 60_000 / (s - s0)) * (fim - s) : null; aviso(`olhando ${minuto(s)} de ${minuto(fim)}${falta === null ? '' : falta < 1 ? ', falta menos de 1 min' : `, faltam uns ${Math.ceil(falta)} min`}`);
  });
  const momentos = momentosDe(t, brutos.map((b) => juntarPedacos(b, peds, d.largura, d.altura))), novas = fotos + '.parcial', cortes = [];
  aviso('recortando os momentos'); rmSync(novas, { recursive: true, force: true }); mkdirSync(novas);
  for (const [g, l] of Object.entries(momentos)) l.forEach((m, k) => {
    const [x, y, w, h] = m.caixas[0], lado = Math.round(Math.min(d.largura, d.altura, Math.max(120, 2.2 * Math.max(w * d.largura, h * d.altura)))), canto = (c, total) => Math.round(Math.min(total - lado, Math.max(0, c * total - lado / 2)));
    cortes.push(['-hide_banner', '-loglevel', 'error', '-y', '-ss', Math.max(0, m.em - 0.5 / d.fps).toFixed(4), '-i', video, '-map', '0:v:0', '-frames:v', '1', '-vf', `crop=${lado}:${lado}:${canto(x + w / 2, d.largura)}:${canto(y + h / 2, d.altura)}:exact=1,scale=${FOTO}:${FOTO}:flags=lanczos,format=yuvj420p`, '-q:v', '3', join(novas, `${g}-${k}.jpg`)]);
  });
  try {
    for (let i = 0; i < cortes.length; i += 3) await Promise.all(cortes.slice(i, i + 3).map((a) => rodar(ffmpeg, a)));
    rmSync(json, { force: true }); rmSync(fotos, { recursive: true, force: true }); renameSync(novas, fotos);
  } finally { rmSync(novas, { recursive: true, force: true }); }
  writeFileSync(json + '.parcial', JSON.stringify({ versao: 1, momentos })); renameSync(json + '.parcial', json);
  const frase = Object.entries(momentos).map(([g, l]) => `${g} em ${l.length} ${l.length === 1 ? 'momento' : 'momentos'}`).join(', '); return frase ? frase[0].toUpperCase() + frase.slice(1) + '.' : 'Não achei pessoa, bicho nem veículo.';
}
