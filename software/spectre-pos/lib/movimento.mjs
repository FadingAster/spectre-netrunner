// Lê o movimento gravado pelo app (celular) e pela controladora de voo (Blackbox em CSV).
// Saída comum: { t: segundos, w: rad/s, 3 valores por leitura }, no relógio de cada aparelho.

const linhas = txt => txt.split(/\r?\n/);
const serie = (t, v) => ({ t: Float64Array.from(t), w: Float64Array.from(v) });

/** `*-movimento.csv` do app: tipo,t_ns,x,y,z. */
export function lerCelular(txt) {
  const l = linhas(txt);
  if (l[0].trim() !== 'tipo,t_ns,x,y,z') throw new Error('não é um arquivo de movimento do app (esperava tipo,t_ns,x,y,z)');
  const g = [[], []], a = [[], []];
  for (let i = 1; i < l.length; i++) {
    const c = l[i].split(','); if (c.length !== 5) continue; // a última linha pode ter sido cortada
    const alvo = c[0] === 'giro' ? g : c[0] === 'acel' ? a : null; if (!alvo) continue;
    const v = [+c[1] / 1e9, +c[2], +c[3], +c[4]]; if (!v.every(Number.isFinite)) continue;
    alvo[0].push(v[0]); alvo[1].push(v[1], v[2], v[3]);
  }
  return { giro: serie(...g), acel: serie(...a) };
}

/** `*-quadros.csv` do app: instante de início de cada quadro, em segundos, no mesmo relógio do giroscópio. */
export function lerQuadros(txt) {
  const l = linhas(txt); if (l[0].trim() !== 'quadro,inicio_ns') throw new Error('não é um arquivo de quadros do app');
  return Float64Array.from(l.slice(1).filter(x => /^\d+,\d+$/.test(x.trim())).map(x => +x.split(',')[1] / 1e9));
}

/** CSV da controladora (blackbox_decode ou Blackbox Explorer). O gyroADC do Betaflight vem em graus por segundo. */
export function lerControladora(txt) {
  const l = linhas(txt), k = l.findIndex(x => /gyroADC\[0\]/.test(x) && /time/i.test(x));
  if (k < 0) throw new Error('o CSV da controladora não tem as colunas time e gyroADC');
  const nomes = l[k].split(',').map(x => x.trim().replace(/"/g, ''));
  const it = nomes.findIndex(x => /^time\b/i.test(x)), ig = [0, 1, 2].map(a => nomes.findIndex(x => x.startsWith(`gyroADC[${a}]`)));
  if (it < 0 || ig.some(x => x < 0)) throw new Error('o CSV da controladora não tem as colunas time e gyroADC');
  const t = [], w = [], rad = Math.PI / 180; let antes = -Infinity;
  for (let i = k + 1; i < l.length; i++) {
    const c = l[i].split(','); if (c.length < nomes.length - 1) continue;
    const s = +c[it] / 1e6, g = ig.map(j => +c[j] * rad);
    if (!Number.isFinite(s) || !g.every(Number.isFinite) || s <= antes) continue; // quadro estragado no registro
    antes = s; t.push(s); w.push(...g);
  }
  return serie(t, w);
}
