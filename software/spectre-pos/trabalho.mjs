// Um trabalho pesado da tela das Gravações, num programa à parte: copiar, preparar, gerar ou procurar. Quem chama é lib/fila.mjs.
// Recebe o pedido, vai dizendo { fazendo }, e termina com { pronto }, { erro } ou { parado }.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { procurar } from './lib/achados.mjs';
import { copiar, dePasta, doCelular } from './lib/copiar.mjs';
import { abriu } from './lib/marcas.mjs';
import { achar, explicar, gerar, preparar } from './lib/processo.mjs';
import { pararProgramas } from './lib/video.mjs';

let parado = false; const parar = () => { parado = true; pararProgramas(); };
const diz = (o) => new Promise((r) => { if (process.connected) process.send(o, r); else r(); }), fazendo = (s) => { if (parado) throw new Error('parado'); diz({ fazendo: s[0].toUpperCase() + s.slice(1) }); };
const mb = (b) => (b < 1e6 ? '1 MB' : (b / 1e6).toFixed(0) + ' MB'), plural = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

/** O app nunca apaga do celular: o que já foi para outro evento não vem de novo. Só vale para pasta com data no nome, que não se repete. */
function semRepetir(origem, raiz, evento) {
  const outros = readdirSync(raiz).filter((n) => n !== evento).map((n) => join(raiz, n, 'original')).filter(existsSync), r = { noutro: 0 };
  const la = (nome, tamanho) => abriu(nome) !== null && outros.some((o) => statSync(join(o, nome), { throwIfNoEntry: false })?.size === tamanho);
  return { r, origem: { ...origem, listar: async () => (await origem.listar()).filter(({ nome, tamanho }) => { const ja = la(nome, tamanho); r.noutro += ja; return !ja; }) } };
}

const FAZ = {
  async copiar({ raiz, evento, de }) {
    const pasta = join(raiz, evento); mkdirSync(raiz, { recursive: true }); fazendo('procurando no celular'); const { r: x, origem } = semRepetir(de ? dePasta(de) : doCelular(), raiz, evento);
    const r = await copiar(origem, join(pasta, 'original'), (n, t) => fazendo(`copiando ${n} (${mb(t)})`)), ruins = [];
    for (const v of existsSync(pasta) ? achar(pasta) : []) { fazendo('preparando ' + v.id); try { await preparar(v, pasta); } catch (e) { if (parado) throw e; ruins.push(v.id); } }
    return [r.copiados ? `${plural(r.copiados, 'arquivo copiado e conferido', 'arquivos copiados e conferidos')}, ${mb(r.bytes)}.` : 'Nada novo no celular.', x.noutro ? `${plural(x.noutro, 'já estava', 'já estavam')} em outro evento.` : '', ruins.length ? `Não abre: ${ruins.join(', ')}.` : ''].filter(Boolean).join(' ');
  },
  async preparar({ raiz, evento, id }) { const pasta = join(raiz, evento); fazendo('criando a cópia para assistir'); await preparar(uma(pasta, id), pasta); return 'Pode assistir.'; },
  async gerar({ raiz, evento, id, trecho, centro, suave, som }) {
    const pasta = join(raiz, evento), r = await gerar(uma(pasta, id), pasta, { trecho, centro, suave, som, aviso: fazendo }); return explicar(r, som).join(' ');
  },
  procurar({ raiz, evento, id }) { const pasta = join(raiz, evento); return procurar(uma(pasta, id), pasta, fazendo); },
};
const uma = (pasta, id) => { const v = achar(pasta).find((x) => x.id === id); if (!v) throw new Error('não achei a gravação ' + id); return v; };

process.on('disconnect', parar); // a tela fechou
process.on('message', async (m) => {
  if (m === 'parar') { parar(); return; }
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* segue na prioridade comum */ } // o FFmpeg e o Gyroflow herdam
  try { const pronto = await FAZ[m.tipo](m); await diz(parado ? { parado } : { pronto }); } catch (e) { await diz(parado ? { parado } : { erro: e.message.split('\n')[0].slice(0, 300) }); }
  process.exit();
});
