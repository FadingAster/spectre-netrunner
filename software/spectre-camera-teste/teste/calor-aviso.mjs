// O que a estação mostra quando o celular esquenta (pc/ajustes.mjs).
import { avisoDeCalor } from '../pc/ajustes.mjs';
const casos = [[{ termico: '0' }, ''], [{}, ''], [{ termico: '2' }, 'esquentando'], [{ termico: '3', calor: 'filme_menor' }, 'filmagem reduzida'], [{ termico: '3', calor: 'filme_menor,piloto_menor' }, 'filmagem e piloto reduzidos'],
  [{ termico: '4', calor: 'filme_menor,piloto_menor,filme_parado' }, 'FILMAGEM PARADA'], [{ termico: '1', calor: 'filme_menor' }, 'filmagem reduzida'], [{ termico: '5' }, 'POUSE'], [{ termico: '4' }, 'esquentando']];
const ruins = casos.filter(([e, quer]) => { const v = avisoDeCalor(e); return quer ? !v.includes(quer) || v.includes('POUSE') !== (quer === 'POUSE') : v !== ''; });
for (const [e, quer] of ruins) console.log('FALHOU ', JSON.stringify(e), 'devia dizer', quer, 'e disse', avisoDeCalor(e));
console.log(ruins.length ? 'aviso de calor na estação: REPROVADO' : 'aviso de calor na estação: APROVADO'); process.exit(ruins.length ? 1 : 0);
