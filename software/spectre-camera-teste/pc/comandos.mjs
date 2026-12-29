// Spectre: comandos da estação pelo terminal (o canal está em canal.mjs; a tela com os botões, em receber.ps1).
//
//   node comandos.mjs [--celular <IP>] [--porta 5604]         teclas: g grava/para, v fala/cala, f foco, k qualidade, b borrão,
//                                                             c trava a cor (de novo: mede outra vez), a cor automática, + e - volume, q sai
//   Sem --celular, ou se o endereço dele mudar no Wi-Fi, acha pelo estado que ele manda a este PC.
//   node comandos.mjs --celular <IP> --ajustar "foco=3 vol=80"   muda, espera o celular confirmar e sai (ver Ajustes.java)
//       [--microfone "nome"]                                  (padrão: o primeiro do PC; ver voz.mjs --listar)
//   node comandos.mjs --teste --celular 127.0.0.1 --porta-celular 5614 --porta-local 5615 [--perda 0.3]
//
// "● GRAVANDO" só aparece quando o ESTADO vindo do celular diz que está gravando: o botão sozinho não acende o
// aviso. Sem estado por mais de 1,5 s, avisa que o enlace caiu (a gravação continua no celular). Na NETRUNNER, o
// botão virá do Xbox pelo ESP32-S3; aqui, pelo teclado.
// --perda joga fora essa fração dos pacotes nos dois sentidos (só para teste).

import { avisoDeCalor } from './ajustes.mjs';
import { Canal } from './canal.mjs';

const arg = process.argv.slice(2);
const opcao = (n, padrao) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : padrao; };
const PORTA = Number(opcao('--porta', 5604));
const PORTA_CELULAR = Number(opcao('--porta-celular', PORTA));
const PORTA_LOCAL = Number(opcao('--porta-local', PORTA));
const PERDA = Number(opcao('--perda', 0));
const TESTE = arg.includes('--teste');

const canal = new Canal({ celular: opcao('--celular', null), portaCelular: PORTA_CELULAR, portaLocal: PORTA_LOCAL, perda: PERDA, microfone: opcao('--microfone', null) });
const { ajustador, voz } = canal;

// "NO ALTO-FALANTE" só aparece quando o celular diz que está tocando.
function fala(e) {
  if (canal.erroVoz) return `✖ VOZ: ${canal.erroVoz} · `;
  if (!voz.falando) return '';
  if (e.vol === '0') return '✖ CELULAR SEM VOLUME · ';
  return e.voz === '1' ? '🎤 NO ALTO-FALANTE · ' : Date.now() - canal.tFala > 2000 ? '✖ VOZ NÃO ESTÁ SAINDO · ' : '🎤 abrindo… · ';
}

function linha() {
  if (!canal.vivo()) return 'SEM ESTADO DO CELULAR (enlace caído? a gravação continua no celular)';
  const e = canal.estado;
  const g = e.gravar === '1', juntos = new Set(['gravar', 'falha', 'calor', 'video', 'seg', 'foco', 'lente', 'quali', 'cor', 'cor_travada', 'borrao', 'borrao_falha', 'filma', 'chao', 'exp', 'iso', 'branco']);
  // Primeiro o que decide alguma coisa em voo: numa tela estreita o fim da linha é cortado.
  const extra = [e.filma && `câmera ${e.filma === 'chao' ? 'do chão' : 'da frente'}`, e.foco && `foco ${e.foco}${e.lente ? ` (lente em ${e.lente} m)` : ''}`, e.cor && `cor ${e.cor === 'auto' ? 'automática' : !g || e.cor_travada === '1' ? 'travada' : 'medindo…'}`,
    e.borrao && (e.borrao_falha ? 'BORRÃO: a câmera não aceita limite' : `borrão ${e.borrao === 'auto' ? 'livre' : `até 1/${e.borrao}`}`) + (e.exp ? ` (${e.exp} s, ISO ${e.iso})` : ''),
    e.quali && `${g ? 'próxima em' : 'qualidade'} ${e.quali}`,
    ...Object.entries(e).filter(([k]) => !juntos.has(k)).map(([k, v]) => `${k} ${v}`)].filter(Boolean).join(' · ');
  const muda = ajustador.pedido ? ` (mudando ${Object.entries(ajustador.pedido).map(([k, v]) => `${k} ${v}`).join(', ')}…)` : ajustador.erro ? ` · O CELULAR RECUSOU: ${ajustador.erro}` : '';
  const quente = avisoDeCalor(e);
  return fala(e) + (quente ? quente + ' · ' : '') + (g ? (e.falha ? `✖ NÃO ESTÁ GRAVANDO: ${e.falha}` : `● GRAVANDO ${e.video ?? ''} ${e.seg ?? 0} s`) : '○ parado') + (canal.pendente ? ` (pedido: ${canal.desejado ? 'gravar' : 'parar'}…)` : '')
    + (canal.erro ? ` · ERRO: ${canal.erro}` : '') + muda + (extra ? ' · ' + extra : '');
}

canal.abrir().catch((e) => { console.error(`Não abri a porta ${PORTA_LOCAL}: ${e.code === 'EADDRINUSE' ? 'outra estação já está aberta' : e.message}`); process.exit(2); }).then(() => {
  if (TESTE) return teste();
  if (opcao('--ajustar', null)) return ajustarESair(opcao('--ajustar'));
  console.log(`${canal.celular ? `Canal de comandos com ${canal.celular}` : 'Procurando o celular'}. Teclas: g grava/para · v fala/cala · f foco · k qualidade · b borrão · t câmera da frente ou do chão · c trava a cor · a cor automática · + e - volume · q sai`);
  setInterval(() => { const l = (process.stdout.columns ?? 111) - 1; process.stdout.write('\r' + linha().slice(0, l).padEnd(l)); }, 250);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.on('data', (d) => {
    for (const c of d.toString()) {
      if (c === 'g' || c === 'G') canal.alternar();
      if (c === 'v' || c === 'V') canal.falar();
      if (c === 'f' || c === 'F') canal.seguinte('foco');
      if (c === 'k' || c === 'K') canal.seguinte('quali');
      if (c === 'b' || c === 'B') canal.seguinte('borrao');
      if (c === 't' || c === 'T') canal.seguinte('filma');
      if (c === 'c' || c === 'C') ajustador.pedir({ cor: 'travada' }); // já travada: mede de novo
      if (c === 'a' || c === 'A') ajustador.pedir({ cor: 'auto' });
      if (c === '+' || c === '=') canal.volume(10);
      if (c === '-') canal.volume(-10);
      if (c === 'q' || c === '\u0003') { canal.fechar(); console.log(''); process.exit(0); }
    }
  });
});

async function ajustarESair(texto) {
  const campos = Object.fromEntries(texto.trim().split(/\s+/).map((p) => p.split('=')));
  const r = await Promise.race([ajustador.pedir(campos), new Promise((ok) => { setTimeout(() => ok({ erro: 'o celular não respondeu em 5 s' }), 5000); })]);
  console.log(r.erro ? `NÃO MUDOU: ${r.erro}` : 'Valendo no celular: ' + Object.entries(r.atuais).map((p) => p.join('=')).join(' '));
  process.exit(r.erro ? 1 : 0);
}

// Teste: liga, espera o estado confirmar, desliga, espera de novo. Sai com 0 se as duas mudanças
// chegaram em até 8 s cada, mesmo com perda.
function teste() {
  const esperar = (valor) => new Promise((ok) => {
    const t0 = Date.now();
    const i = setInterval(() => {
      const confirmado = canal.estado && canal.estado.gravar === String(valor) && !canal.pendente;
      if (confirmado || Date.now() - t0 > 8000) { clearInterval(i); ok(confirmado ? Date.now() - t0 : -1); }
    }, 20);
  });
  (async () => {
    canal.gravar(true);
    const a = await esperar(1);
    canal.gravar(false);
    const b = await esperar(0);
    const ok = a >= 0 && b >= 0 && !canal.erro;
    console.log(`RESULTADO ${JSON.stringify({ ligar_ms: a, desligar_ms: b, perda: PERDA, erro: canal.erro, estado: canal.estado })}`);
    console.log(ok ? 'comandos (estação em Node): APROVADO' : 'comandos (estação em Node): REPROVADO');
    process.exit(ok ? 0 : 1);
  })();
}
