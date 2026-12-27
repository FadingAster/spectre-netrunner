#!/usr/bin/env node
// Spectre: do celular aos vídeos prontos. Ver README.md.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { lerMarcas } from '../spectre-diario/lib/marcas.mjs';
import { lerCamera } from './lib/camera.mjs';
import { copiar, dePasta, doCelular } from './lib/copiar.mjs';
import { momentos, trechosDe } from './lib/marcas.mjs';
import { achar, gerar, horaDoComeco, lerTrecho, preparar } from './lib/processo.mjs';
import { dadosDoVideo, perdas } from './lib/video.mjs';

const RAIZ = process.env.SPECTRE_VIDEOS ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../local/pos');
const VOOS = process.env.SPECTRE_VOOS ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../local/voos');
const AJUDA = `Uso:
  node pos.mjs copiar <evento> [--de <pasta>]     copia do celular (ou de uma pasta), confere e cria as cópias leves
  node pos.mjs listar <evento>                    mostra as gravações
  node pos.mjs gerar  <evento> [gravação] [opções]   tira o tremor e gera deitado e em pé

Opções do gerar:
  --trecho 5-12          só dos 5 aos 12 s (também 1:05-1:20); sem isso, o vídeo todo
  --marcas               um vídeo para cada momento marcado na estação (tecla M): 8 s antes até 4 s depois
  --centro 0.3           onde cortar o vídeo em pé: 0 esquerda, 0.5 meio, 1 direita
  --controladora v.csv   Blackbox deste voo, para comparar os dois giroscópios
  --som                  põe o som gravado pelo celular
  --suave 0.5            0.1 quase igual ao gravado, 1 câmera flutuando

Os vídeos ficam em ${RAIZ}\\<evento>. Nada é apagado do celular.`;

const { values: o, positionals: [acao, evento, qual] } = parseArgs({ allowPositionals: true, options: { de: { type: 'string' }, trecho: { type: 'string' }, centro: { type: 'string' }, controladora: { type: 'string' }, suave: { type: 'string' }, som: { type: 'boolean' }, marcas: { type: 'boolean' }, celular: { type: 'boolean' } } });
const numero = (nome, padrao, min, max) => { if (o[nome] === undefined) return padrao; const v = +o[nome].replace(',', '.'); if (!(v >= min && v <= max)) throw new Error(`--${nome} vai de ${min} a ${max}`); return v; };
const mb = b => (b / 1e6).toFixed(0) + ' MB', tempo = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

const faltas = t => { const p = perdas(t), n = p.reduce((s, x) => s + x.quantos, 0), onde = p.slice(0, 6).map(x => tempo(x.em)).join(', '); return n ? `\n    ${n === 1 ? 'faltou 1 quadro' : `faltaram ${n} quadros`} em ${onde}${p.length > 6 ? ` e mais ${p.length - 6} pontos` : ''}` : ''; };

/** Os segundos marcados neste vídeo, e quanto ele dura. */
const marcados = (v, todas, d) => { const fim = d.t.at(-1) + 1 / d.fps, zero = horaDoComeco(v, v.camera ? lerCamera(readFileSync(v.camera, 'utf8')) : {}); return { fim, l: momentos(v, todas, [VOOS, join(VOOS, 'simulados')].flatMap(lerMarcas), zero, fim) }; };

async function principal() {
  const faz = o.celular && !acao ? 'copiar' : acao, nome = evento ?? (o.celular ? new Date().toLocaleDateString('sv') : undefined); // o app sugere "pos.mjs --celular"
  if (!['copiar', 'listar', 'gerar'].includes(faz) || !nome) { console.log(AJUDA); process.exitCode = acao ? 1 : 0; return; }
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(nome)) throw new Error('o nome do evento só pode ter letras, números, espaço, ponto, traço e sublinhado');
  const pasta = join(RAIZ, nome); if (faz !== 'copiar' && !existsSync(pasta)) throw new Error('não existe o evento ' + pasta);
  if (faz === 'copiar') {
    if (o.de && !existsSync(o.de)) throw new Error('não existe a pasta ' + o.de);
    mkdirSync(join(pasta, 'original'), { recursive: true });
    const r = await copiar(o.de ? dePasta(o.de) : doCelular(), join(pasta, 'original'), (n, t) => console.log(`copiando ${n} (${mb(t)})`));
    console.log(`Copiados e conferidos: ${r.copiados} arquivos, ${mb(r.bytes)}. Já estavam aqui: ${r.repetidos}.`);
  }
  const todas = achar(pasta); if (!todas.length) throw new Error('nenhuma gravação em ' + join(pasta, 'original'));
  const escolhidas = qual ? todas.filter(v => v.id === qual || v.nome === qual || v.id.includes(qual)) : todas; if (!escolhidas.length) throw new Error(`nenhuma gravação chamada "${qual}"; tem: ${todas.map(v => v.id).join(', ')}`);
  if (faz !== 'gerar') {
    const boas = []; let temMarca = false;
    for (const v of escolhidas) {
      let p, d; try { p = await preparar(v, pasta); d = await dadosDoVideo(p.video); } catch (e) { console.log(`${v.id}  ESTRAGADA, não abre: ${e.message.split('\n')[0].slice(0, 120)}`); continue; }
      const { l } = marcados(v, todas, d); temMarca ||= l.length > 0;
      boas.push(v); console.log(`${v.id}  ${tempo(d.t.at(-1) + 1 / d.fps)}  ${d.largura}x${d.altura} a ${d.fps.toFixed(0)}  ${v.movimento ? 'com giroscópio' : 'SEM giroscópio'}${v.som ? ', com som' : ', sem som'}${p.incompleto ? '  (não terminou direito: perdeu os últimos segundos)' : ''}${faltas(d.t)}${l.length ? `\n    marcados: ${l.map(tempo).join(', ')}` : ''}\n    leve: ${p.leve}`);
    }
    if (!boas.length) throw new Error('nenhuma gravação abriu');
    console.log(`\nAbra as cópias leves, anote os segundos de que gostou e rode, por exemplo:\n  node pos.mjs gerar "${nome}" ${boas.at(-1).id} --trecho 5-12${temMarca ? `\nPara cortar todos os momentos marcados:\n  node pos.mjs gerar "${nome}" --marcas` : ''}`); return;
  }
  const trecho = lerTrecho(o.trecho), centro = numero('centro', 0.5, 0, 1), suave = numero('suave', 0.5, 0.05, 3), controladora = o.controladora ? readFileSync(o.controladora, 'utf8') : null; let ruins = 0, feitos = 0;
  if (trecho && o.marcas) throw new Error('use --marcas ou --trecho, não os dois');
  if (trecho && escolhidas.length > 1) throw new Error(`--trecho vale para uma gravação só; diga qual: ${escolhidas.map(v => v.id).join(', ')}`);
  for (const v of escolhidas) {
    try {
      const trechos = !o.marcas ? [trecho] : await preparar(v, pasta).then((p) => dadosDoVideo(p.video)).then((d) => { const { l, fim } = marcados(v, todas, d); return trechosDe(l, fim); });
      for (const trecho of trechos) {
      const t0 = Date.now(); feitos++; console.log(v.id + (o.marcas ? `, ${tempo(trecho.de)} a ${tempo(trecho.ate)}` : ''));
      const r = await gerar(v, pasta, { trecho, centro, suave, controladora, som: o.som, aviso: s => console.log('  ' + s + '...') });
      const como = { celular: 'o giroscópio do celular', controladora: 'o giroscópio da controladora', juntos: 'a média dos dois giroscópios', trechos: 'o melhor giroscópio de cada segundo' }[r.giroscopio];
      console.log(r.giroscopio ? `  Usou ${como}. Tremor ${(100 * (1 - r.depois / r.antes)).toFixed(0)}% menor.` : r.piorou ? '  NÃO tirei o tremor: a câmera passou rente a algo e a correção deixaria o vídeo pior. Entreguei como foi gravado; tente um trecho menor.' : '  NÃO tirei o tremor: nenhum giroscópio combina com este vídeo.');
      if (o.som) console.log(r.som ? '  Com o som do celular.' : '  SEM SOM: esta gravação não tem o arquivo de som.');
      console.log(`  deitado: ${r.deitado}\n  em pé:   ${r.emPe}\n  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      }
    } catch (e) { ruins++; console.error('  ERRO: ' + e.message); }
  }
  if (o.marcas && !feitos && !ruins) throw new Error('nenhum momento marcado nestas gravações');
  if (ruins) process.exitCode = 1;
}
principal().catch(e => { console.error('ERRO: ' + e.message); process.exitCode = 1; });
