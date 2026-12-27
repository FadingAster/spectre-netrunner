// Spectre: lê os voos guardados (gravador.mjs) e a ficha que o piloto preenche depois do pouso.
//   <pasta>/<voo>/voo.jsonl      o que o drone mandou; nunca é alterado
//   <pasta>/<voo>/ficha.json     quem pilotou, tipo de voo, problemas…
//   <pasta>/<voo>/caixa-preta/   arquivos do cartão da controladora        <pasta>/<voo>/registro.pdf
import fs from 'node:fs';
import path from 'node:path';
import { lerMarcas } from './marcas.mjs';
import { metros } from './rever.mjs';

export const TIPOS = { lazer: 'Lazer', treino: 'Treino', teste: 'Teste do drone', filmagem: 'Filmagem', trabalho: 'Trabalho pago' };
const TEXTOS = { piloto: 80, observador: 80, lugar: 120, problema: 1000, conserto: 1000, notas: 2000, aeronave: 60, cadastro: 40, jornada: 60 }; // e quantas letras cabem
const NOME = /^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d(-\d+)?$/;
const PULO = 200;   // m entre dois instantes seguidos: mais que isso é erro do GPS
const ANDANDO = 3;  // km/h: parado, o GPS passeia sozinho e somaria distância

/** As linhas inteiras do arquivo, em ordem. Linha cortada no meio (faltou energia) ou repetida fica de fora. */
export function lerLinhas(texto) {
  const l = [...new Set(texto.split('\n'))].flatMap((x) => { try { const o = JSON.parse(x); return o && typeof o === 'object' ? [o] : []; } catch { return []; } });
  const cabeca = l.find((o) => o.diario === 1);
  return cabeca ? { cabeca, linhas: l.filter((o) => typeof o.t === 'number').sort((a, b) => a.t - b.t) } : null;
}

const maior = (l) => l.reduce((m, x) => (x === undefined || (m !== null && x <= m) ? m : x), null);
const menor = (l) => l.reduce((m, x) => (x === undefined || (m !== null && x >= m) ? m : x), null);

/** Tudo o que se sabe do voo. O que não veio é null. */
export function resumir({ cabeca, linhas }) {
  const eventos = linhas.filter((o) => o.e), relogios = linhas.filter((o) => typeof o.cel === 'number'), todos = linhas.filter((o) => !o.e && !o.fim && o.cel === undefined), fim = linhas.findLast((o) => o.fim);
  const armou = eventos.find((o) => o.e === 'armou')?.t ?? cabeca.inicio, ultimo = linhas.at(-1)?.t ?? cabeca.inicio;
  // Rearmar em seguida é o mesmo voo: vale o último desarme, se nada armou depois dele.
  const troca = eventos.findLast((o) => o.e === 'armou' || o.e === 'desarmou'), pouso = troca?.e === 'desarmou' ? troca.t : null;
  const ouviu = todos.findLast((o) => o.lq !== undefined)?.t ?? armou, ate = pouso ?? (fim?.fim === 'sumiu' ? ouviu : ultimo);
  const pontos = todos.filter((o) => o.t >= armou && o.t <= ate), comLugar = pontos.filter((o) => o.p), casa = cabeca.no_ar ? null : comLugar[0]?.p ?? null;
  let percorrido = 0; for (let i = 1; i < comLugar.length; i++) { const d = metros(comLugar[i - 1].p, comLugar[i].p); if (d < PULO && comLugar[i].kmh >= ANDANDO) percorrido += d; }
  const longe = casa ? maior(comLugar.map((o) => metros(casa, o.p))) : null, altura = maior(pontos.map((o) => o.alt)), segundos = Math.max(0, Math.round((ate - armou) / 1000));
  const comV = pontos.filter((o) => o.v !== undefined), final = todos.findLast((o) => o.p);
  const filmagens = []; for (const o of eventos) { if (o.e === 'filmou') filmagens.push({ de: o.t, ate }); else if (o.e === 'parou_de_filmar' && filmagens.length) filmagens.at(-1).ate = o.t; }
  return {
    inicio: armou, fim: ate, segundos, simulado: !!cabeca.simulado, noAr: !!cabeca.no_ar,
    // Sem desarme, não se sabe se pousou: 'sumiu' (10 min sem sinal), 'fechou' (a estação foi fechada) ou 'cortou' (faltou energia).
    pousou: pouso !== null, motivo: pouso !== null ? 'pousou' : fim?.fim ?? 'cortou',
    // Ligou os motores e não saiu do lugar: aparece na lista, mas não pede ficha. Sem GPS nem altura não dá para saber: conta como voo.
    noChao: pouso !== null && (segundos < 5 || (altura !== null && altura < 2 && longe !== null && longe < 5)),
    altura, longe, percorrido: comLugar.length > 1 ? percorrido : null, kmh: maior(pontos.map((o) => o.kmh)),
    vInicio: comV[0]?.v ?? null, vFim: comV.at(-1)?.v ?? null, vMenor: menor(comV.map((o) => o.v)), mah: maior(pontos.map((o) => o.mah)), lqMenor: menor(pontos.map((o) => o.lq)),
    semSinal: eventos.filter((o) => o.e === 'sem_sinal' && o.t <= ate).length, casa, ultimaPosicao: final ? { p: final.p, t: final.t } : null, filmagens, eventos, pontos,
    relogios, // { t, cel }: a mesma hora no relógio deste computador e no da câmera do celular
  };
}

const guardados = new Map(); // arquivo -> { marca, voo }: só relê o que mudou
function lerVoo(dir) {
  const f = path.join(dir, 'voo.jsonl'); let s; try { s = fs.statSync(f); } catch { return null; }
  const marca = `${s.size} ${s.mtimeMs}`, g = guardados.get(f); if (g?.marca === marca) return g.voo;
  const l = lerLinhas(fs.readFileSync(f, 'utf8')), voo = l && resumir(l); guardados.set(f, { marca, voo }); return voo;
}
const lerFicha = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'ficha.json'), 'utf8')); } catch { return null; } };

export class Diario {
  constructor(pasta) { this.pasta = pasta; }

  /** A pasta do voo, ou null se o nome não for de um voo guardado aqui. */
  dir(id) { if (typeof id !== 'string' || !NOME.test(id)) return null; const d = path.join(this.pasta, id); return fs.existsSync(path.join(d, 'voo.jsonl')) ? d : null; }

  /** Do mais novo para o mais velho, sem os instantes. */
  lista() {
    let nomes; try { nomes = fs.readdirSync(this.pasta); } catch { return []; }
    return nomes.filter((n) => NOME.test(n)).map((id) => { const voo = lerVoo(path.join(this.pasta, id)); if (!voo) return null; const { pontos, eventos, relogios, ...r } = voo, ficha = lerFicha(path.join(this.pasta, id)); return { id, ...r, piloto: ficha?.piloto ?? null, falta: !ficha && !r.noChao }; })
      .filter(Boolean).sort((a, b) => b.inicio - a.inicio);
  }

  voo(id) {
    const dir = this.dir(id), voo = dir && lerVoo(dir); if (!voo) return null;
    let caixas = []; try { caixas = fs.readdirSync(path.join(dir, 'caixa-preta')).filter((f) => !f.endsWith('.parcial')); } catch { /* nenhuma */ }
    const marcas = lerMarcas(this.pasta).map((m) => m.t).filter((t) => t >= voo.inicio && t <= voo.fim), eventos = [...voo.eventos, ...marcas.map((t) => ({ t, e: 'marcou' }))].sort((a, b) => a.t - b.t);
    return { id, ...voo, eventos, marcas, ficha: lerFicha(dir), caixas, sugestao: this.#sugestao(id) };
  }

  /** O que costuma repetir de um voo para o outro, tirado da última ficha preenchida. */
  #sugestao(id) {
    for (const { id: outro } of this.lista()) { const f = outro !== id && lerFicha(path.join(this.pasta, outro)); if (f) return { piloto: f.piloto, tipo: f.tipo, aeronave: f.aeronave, cadastro: f.cadastro, lugar: f.lugar }; }
    return { aeronave: 'Spectre' };
  }

  /** Confere e salva. Devolve { ficha } ou { erro }. Só quem pilotou é obrigatório. */
  salvar(id, x, agora = Date.now()) {
    const dir = this.dir(id); if (!dir) return { erro: 'Este voo não existe.' };
    if (!x || typeof x !== 'object') return { erro: 'Ficha estragada.' };
    const f = {};
    for (const [c, max] of Object.entries(TEXTOS)) { const v = x[c] ?? ''; if (typeof v !== 'string') return { erro: 'Ficha estragada.' }; if (v.trim().length > max) return { erro: `Texto grande demais em "${c}": cabem ${max} letras.` }; f[c] = v.trim(); }
    if (!f.piloto) return { erro: 'Falta dizer quem pilotou.' };
    if (!Object.hasOwn(TIPOS, x.tipo ?? '')) return { erro: 'Falta escolher o tipo de voo.' };
    f.tipo = x.tipo; f.teveProblema = !!x.teveProblema; if (!f.teveProblema) f.problema = '';
    f.videos = Array.isArray(x.videos) ? x.videos.filter((v) => typeof v === 'string' && v.length < 300).slice(0, 50) : [];
    // Vale para o que está escrito agora: mudar a ficha pede assinar de novo.
    const antes = lerFicha(dir), mudou = !antes || [...Object.keys(TEXTOS), 'tipo', 'teveProblema'].some((c) => antes[c] !== f[c]);
    f.assinado = x.assinar === true ? (!mudou && antes.assinado ? antes.assinado : { nome: f.piloto, quando: agora }) : null;
    f.salvo = agora;
    const nome = path.join(dir, 'ficha.json'); fs.writeFileSync(nome + '.parcial', JSON.stringify(f, null, 2) + '\n'); fs.renameSync(nome + '.parcial', nome);
    return { ficha: f };
  }
}
