// Spectre: recebe no PC o vídeo de pilotar do app de teste e divide o atraso por etapa.
//
//   node receber.mjs [--porta 5600] [--hevc] [--sem-video] [--segundos N] [--pasta DIR] [--ffplay CAMINHO]
//
// Porta 5600: vídeo RTP. Repassado na hora para o ffplay em 127.0.0.1:5602 (o repasse custa microssegundos).
// Porta 5601: horários de cada quadro e acerto de relógio com o celular (ver Telemetria.java).
// Sem --ltr, só recebe e responde ao acerto de relógio; não manda comandos ao celular.
//
//   --ltr                 devolve ao celular quais quadros chegaram bons (SPC1 V, porta 5604), para o app recuperar
//                         a imagem por LTR; o app precisa da opção "ltr".
//   --retorno IP:PORTA    manda o retorno para outro lugar (rádio: entrada do wfb_tx); padrão: IP do vídeo, 5604
//   --perda 0.02          joga fora essa fração dos pacotes de vídeo e do retorno, de propósito (teste)
//   --salvar-tudo ARQ     grava o H.264 recebido antes da perda de propósito, para comparar com --salvar-bons (teste)
//   --perda-depois S      a perda de propósito só começa S segundos depois do primeiro pacote (teste)
//   --atraso-retorno MS   atrasa o retorno (teste)
//   --salvar-bons ARQ     grava só os quadros bons em H.264 e os números deles em ARQ.txt (teste)
//   --faixas N            o app corta a imagem em N faixas (opção "faixas=N"), cada uma um vídeo próprio na mesma
//                         porta (tipo de carga RTP 96 + faixa). Abre uma janela por faixa, encostadas, e mede também
//                         "até a 1ª faixa": da exposição começar até a faixa de cima estar inteira no PC.
//                         --salvar-bons grava a faixa N em ARQ.fN
//   --visor EXE           mostra com o nosso visor (visor/visor.c) em vez do ffplay: cada quadro aparece assim que é
//                         decodificado, e com --ltr só os quadros bons (a imagem congela até a recuperação, em vez de
//                         estragar). Mede também decodificar e desenhar. Com --sem-video, decodifica sem abrir janela
//                         ou "navegador", para mostrar numa página do Edge (visor.html), sem programa próprio
//   --comandos            só com "--visor navegador": a página vira a tela da estação, com gravação, ajustes, voz, números e
//                         avisos (estacao.mjs). Usa a porta do vídeo + 4 (5604), a mesma do comandos.mjs: só um dos dois abre
//   --elrs simulado       com --comandos: mostra também um drone inventado, nos mesmos pacotes do ELRS (voo.mjs). A entrada
//                         pela serial espera a placa da NETRUNNER. Com parado, ele fica no ar no mesmo lugar, com a casa à frente:
//                         é para experimentar os pontos na imagem (mundo.mjs) com o celular na mão
//   --voos PASTA          com --elrs: guarda cada voo em PASTA, para o Diário de voo (software/spectre-diario). Os inventados
//                         ficam à parte, em PASTA/simulados. Os momentos marcados (tecla M) vão para PASTA/marcas.jsonl
//   --porta-celular N     onde o celular escuta os comandos (padrão 5604)     --microfone "nome"   (ver voz.mjs --listar)
//   --copiloto            copiloto por voz (spectre-copiloto): ouve "copiloto, marca" pelo microfone deste PC; precisa de --comandos
//   --janela              a janela única (software/spectre.ps1): --visor navegador --comandos --ltr, com o Diário e as Gravações ao lado, os botões do
//                         copiloto e do drone simulado, e fecha sozinha. Precisa de --voos. Se já houver uma aberta, só a mostra. Ver janela.mjs
//   --videos PASTA        com --janela: onde estão os vídeos copiados do celular (padrão: local/pos)
//   --visor-opcoes "..."  opções passadas ao visor (--tela-cheia, --sincronismo, --desenho direct3d11...)
//   --salvar-visor ARQ    um quadro por linha: número, chegou, começou, decodificou, mostrou (ns) e md5 da imagem (teste)
//   --ar "CENA; CENA"      o vídeo vem do app pelo WFB-ng, com o ar simulado: distância, obstáculos e velocidade
//                         (ex.: "50m; 300m arvore; 300m arvore+parede 10m/s"; ver ar.mjs). No app, "wfb:<IP do PC>".
//                         No fim de cada cena mostra o que o ar perdeu, o que a correção de erros consertou e o que sobrou
//   --ar-opcoes "..."     potencia=20 (dBm), antenas=4 (dBi), perdas=3 (dB), fila=50 (ms), semente=1
//   --perda-faixa N       a perda de propósito atinge só os pacotes de vídeo da faixa N (teste)
//
// Etapas, por quadro (ms):
//   exposição     o sensor juntando luz (definida pela exposição)
//   leitura       o sensor lendo da primeira à última linha
//   processamento do fim da leitura até o sistema de câmera dar o quadro por pronto (ESTIMATIVA: pela hora do resumo do quadro)
//   compressor    de pronto até o compressor entregar
//   saída         empacotar e entregar ao Wi-Fi, ainda no celular
//   Wi-Fi         do último pacote sair do app até o último pacote chegar no PC
//   = até o PC    da exposição começar até o quadro inteiro estar no PC
// Depois disso, decodificar e mostrar na tela: medir com o relógio (relogio.html) e subtrair "até o PC".

import dgram from 'node:dgram';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Cadeia, lerExtensao, nalsH264, annexB } from './ltr.mjs';
import { Ordem } from './ordem.mjs';
import { Montador, Navegador, Visor, abrirPagina, nalsH265 } from './visor.mjs';
import { dividir } from './faixas.mjs';
import { Fluxos } from './recomeco.mjs';
import { Estacao } from './estacao.mjs';
import { Voo } from './voo.mjs';
import { inventar } from './voo-simulado.mjs';
import { Janela } from './janela.mjs';
import { Gravador } from '../../spectre-diario/lib/gravador.mjs';
import { Marcas } from '../../spectre-diario/lib/marcas.mjs';
import { ArSimulado, lerCenas } from './ar.mjs';

const arg = process.argv.slice(2);
const opcao = (n, padrao) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : padrao; };
const PORTA = Number(opcao('--porta', 5600));
const HEVC = arg.includes('--hevc');
const SEM_VIDEO = arg.includes('--sem-video');
const SEGUNDOS = Number(opcao('--segundos', 0));
const PASTA = opcao('--pasta', null);
const FFPLAY = opcao('--ffplay', null);
const JANELA = arg.includes('--janela');
const LTR = JANELA || arg.includes('--ltr'); // sem o "ltr" no app, o vídeo aparece igual: só não há recuperação
const RETORNO = opcao('--retorno', null);
const PERDA = Number(opcao('--perda', 0));
const PERDA_DEPOIS = Number(opcao('--perda-depois', 0));
const ATRASO_RETORNO = Number(opcao('--atraso-retorno', 0));
const SALVAR_BONS = opcao('--salvar-bons', null);
const SALVAR_TUDO = opcao('--salvar-tudo', null);
const FAIXAS = Number(opcao('--faixas', 1));
const PERDA_FAIXA = Number(opcao('--perda-faixa', -1));
const VISOR = JANELA ? 'navegador' : opcao('--visor', null);
const SALVAR_VISOR = opcao('--salvar-visor', null);
let cenasAr = null;
try { const t = opcao('--ar', null); if (t !== null) cenasAr = lerCenas(t); } catch (e) { console.error(e.message); process.exit(2); }
if (cenasAr && !cenasAr.length) { console.error('--ar precisa de pelo menos uma cena, por exemplo "100m".'); process.exit(2); }
if (VISOR && FAIXAS > 1) { console.error('--visor ainda não junta faixas.'); process.exit(2); }
const COMANDOS = JANELA || arg.includes('--comandos');
if (COMANDOS && VISOR !== 'navegador') { console.error('--comandos precisa de --visor navegador.'); process.exit(2); }
if (JANELA && !opcao('--voos', null)) { console.error('--janela precisa de --voos.'); process.exit(2); }
if (JANELA) { // uma estação só: abrir de novo mostra a que já está de pé
  const url = `http://127.0.0.1:${PORTA + 3}/`, ja = await fetch(url + 'ola').then((r) => r.json()).then((x) => x.spectre === 1).catch(() => false);
  if (ja) { console.log('O Spectre já estava aberto.'); if (!SEM_VIDEO) await new Promise((ok) => abrirPagina(url).on('close', ok)); process.exit(0); }
}
/** Outro programa já usa esta porta: sem ela não há o que mostrar. */
const semPorta = (e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${e.port} já está em uso. Feche o outro receptor de vídeo e abra de novo.` : e.message); process.exit(3); };
const agora = () => process.hrtime.bigint(); // ns, relógio do PC que não volta para trás
/** A hora agora no relógio da câmera (ms), pelo último acerto, ou null. Depois de 10 min sem notícia o celular pode ter reiniciado. */
const relogioDoCelular = () => (idaVolta >= 0 && agora() - ultimaLinha.chegou < 600_000_000_000n ? Number(agora() - ultimaLinha.dif) / 1e6 : null);

// ------------------------------------------------------------------ vídeo
const video = dgram.createSocket({ type: 'udp4', recvBufferSize: 8 << 20 });
const repasse = dgram.createSocket('udp4');
const PORTA_FFPLAY = PORTA + 2;
const chegadas = new Map(); // carimbo RTP -> { pacotes, fim, fim1 (faixa 0) } (ns do PC)
let pacotesRecebidos = 0, pacotesPerdidos = 0, avisouFaixas = false;

// Sorteio repetível, para dois testes com a mesma perda serem comparáveis.
let semente = 12345, primeiroPacote = 0;
const perde = () => {
  if (!primeiroPacote) primeiroPacote = Date.now();
  if (Date.now() - primeiroPacote < PERDA_DEPOIS * 1000) return false;
  semente = (Math.imul(semente, 1103515245) + 12345) >>> 0;
  return PERDA > 0 && (semente >>> 8) / 0x1000000 < PERDA;
};

// ------------------------------------------------------------------ tela da estação
// No ar simulado, os comandos entram pelo mesmo caminho do rádio (ver ar.mjs).
const ELRS = opcao('--elrs', null);
if (ELRS && (!['simulado', 'parado'].includes(ELRS) || !COMANDOS)) { console.error('--elrs só aceita "simulado" ou "parado" por enquanto, e precisa de --comandos'); process.exit(1); }
const voo = ELRS ? new Voo({ simulado: true }) : null;
if (voo) inventar(voo, ELRS);
const VOOS = opcao('--voos', null), pastaVoos = VOOS && (ELRS ? path.join(VOOS, 'simulados') : VOOS);
const abrirDiario = VOOS ? () => spawn(process.execPath, [fileURLToPath(new URL('../../spectre-diario/diario.mjs', import.meta.url)), '--voos', VOOS, ...(ELRS ? ['--simulados'] : [])], { stdio: 'ignore', detached: true, windowsHide: true }).on('error', () => {}).unref() : null;
const estacao = COMANDOS ? new Estacao({ voo, diario: voo && VOOS ? new Gravador({ pasta: pastaVoos, simulado: !!ELRS }) : null, abrirDiario, marcas: VOOS ? new Marcas(pastaVoos) : null, relogio: relogioDoCelular, celular: cenasAr ? '127.0.0.1' : null, portaCelular: cenasAr ? PORTA + 12 : Number(opcao('--porta-celular', 5604)), portaLocal: PORTA + 4, microfone: opcao('--microfone', null) }) : null;
if (estacao) setInterval(() => estacao.guardar(), 100).unref(); // a janela única liga o diário depois
if (JANELA) {
  const { doComputador, instalado } = await import('../../spectre-copiloto/lib/copiloto.mjs');
  estacao.janela = new Janela({ estacao, voos: VOOS, videos: opcao('--videos', null), portaDiario: PORTA + 6, portaGravacoes: PORTA + 7, telaLigada: () => !!visor?.saida, aoFechar: () => { console.log('A janela fechou.'); terminar(); },
    copiloto: { instalado, criar: () => doComputador(estacao, { microfone: opcao('--microfone', null) }) } });
  setInterval(() => estacao.janela.passo(), 250).unref();
}
if (arg.includes('--copiloto')) {
  if (!estacao) { console.error('--copiloto precisa de --comandos.'); process.exit(2); }
  const { doComputador, instalado } = await import('../../spectre-copiloto/lib/copiloto.mjs');
  if (!(await instalado())) { console.error('O copiloto ainda não foi instalado: ver software/spectre-copiloto/README.md'); process.exit(2); }
  estacao.copiloto = doComputador(estacao, { microfone: opcao('--microfone', null) }); estacao.copiloto.ligar();
}
let quadroFurado = false; // faltou pacote desde o fim do quadro anterior

// ------------------------------------------------------------------ visor
let usarVisor = !!VISOR; // falso se ele não abrir: aí o vídeo vai para o ffplay
let visor = null, chegouAgora = 0n, nVisor = 0, visorPulados = 0, visorSegurados = 0;
const doVisor = new Map(); // número dado ao visor -> { n (do app, se houver), ts }
const sensorNoPc = new Map(); // carimbo RTP -> início da exposição no relógio do PC
const mostrados = new Map(); // carimbo RTP -> hora em que o quadro foi entregue à tela
const etapasVisor = ['decodificar', 'desenhar', 'do último pacote à tela', 'da exposição à tela'];
let janelaVisor = etapasVisor.map(() => []);
const arqVisor = SALVAR_VISOR ? fs.openSync(SALVAR_VISOR, 'w') : null;
function paraOVisor(cargas, ts, n, rumo) {
  if (visor?.quadro(nVisor, cargas, chegouAgora, estacao?.pontos(rumo ?? null))) { doVisor.set(nVisor, { n: n ?? nVisor, ts }); nVisor++; }
}
// Com --ltr, só quadro bom. Sem --ltr ninguém pede a recuperação: mostra o que vier.
function daCadeia(q) { if (q.pacotes.length && (q.bom || !LTR)) paraOVisor(q.pacotes, q.ts, q.n, q.rumo); }
const montador = new Montador((cargas, ts, rumo) => paraOVisor(cargas, ts, undefined, rumo));
function aoMostrar(v) {
  const q = doVisor.get(v.n);
  doVisor.delete(v.n);
  if (arqVisor !== null && q) fs.writeSync(arqVisor, `${q.n} ${v.chegou} ${v.comecou} ${v.decodificou} ${v.mostrou} ${v.md5}\n`);
  if (!v.decodificou) { visorSegurados++; return; }
  janelaVisor[0].push(Number(v.decodificou - v.comecou) / 1e6);
  if (!v.mostrou) { if (!SEM_VIDEO) visorPulados++; return; }
  janelaVisor[1].push(Number(v.mostrou - v.decodificou) / 1e6);
  janelaVisor[2].push(Number(v.mostrou - v.chegou) / 1e6);
  if (q) { mostrados.set(q.ts, v.mostrou); ateATela(q.ts); }
}
// Os horários do celular podem chegar antes ou depois de o quadro ser mostrado.
function ateATela(ts) {
  const s = sensorNoPc.get(ts), m = mostrados.get(ts);
  if (s === undefined || m === undefined) return;
  sensorNoPc.delete(ts); mostrados.delete(ts);
  janelaVisor[3].push(Number(m - s) / 1e6);
}

// ------------------------------------------------------------------ ar simulado: o que aconteceu em cada cena
let ar = null, naCena = null;
const cenas = [], fechandoCena = [];
function contarNaCena(q) {
  if (!naCena || !q.bom) return;
  const t = Date.now();
  naCena.bons++;
  naCena.buraco = Math.max(naCena.buraco, t - naCena.ultimoBom);
  naCena.ultimoBom = t;
}
const contas = () => { const c = faixas[0].cadeia; return { ruins: c.ruins, quebras: c.quebras, porLtr: c.porLtr, porChave: c.porChave, tempos: todos.length }; };
function encerrarNaCena() {
  if (!naCena) return;
  naCena.buraco = Math.max(naCena.buraco, (ar.ultimoVideo ?? 0) - naCena.ultimoBom); // o celular pode ter parado antes
  naCena.depois = contas();
  fechandoCena.push(naCena);
  naCena = null;
}
function comecarCena(c) {
  encerrarNaCena();
  naCena = { bons: 0, buraco: 0, ultimoBom: Date.now(), antes: contas() };
  console.log(`cena: ${c.nome} (${c.distancia} m, ${c.obstaculo} dB no caminho, ${c.velocidade} m/s)`);
}
function fecharCena(cena, x) {
  const c = fechandoCena.shift(), d = (k) => c.depois[k] - c.antes[k], pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : '0') + '%';
  const t = resumo(todos.slice(c.antes.tempos, c.depois.tempos).map((l) => Number(l[8])));
  const r = { cena: cena.nome, segundos: x.segundos, sinal: x.desce.sinal, ar_ocupado: x.ar_ocupado, desce: x.desce, sobe: x.sobe,
    consertados: x.consertados, faltaram: x.faltaram, bons: c.bons, estragados: d('ruins'), quebras: d('quebras'), ltr: d('porLtr'), chave: d('porChave'),
    maior_buraco_ms: c.buraco, ate_o_pc_ms: t ? { media: +t.media.toFixed(1), p95: +t.p95.toFixed(1) } : null };
  cenas.push(r);
  console.log(`  cena "${r.cena}": sinal ${r.sinal.toFixed(0)} dBm · ar ocupado ${pct(r.ar_ocupado, 1)}, espera ${x.desce.fila_ms} ms · o ar perdeu ${pct(x.desce.perdidos, x.desce.n)}` +
    `${x.desce.cheias ? `, a fila descartou ${pct(x.desce.cheias, x.desce.n)}` : ''} · consertados ${r.consertados}, faltaram ${r.faltaram} pacotes` +
    ` · quadros bons ${r.bons}, estragados ${r.estragados} · quebras ${r.quebras} (LTR ${r.ltr}, quadro-chave ${r.chave})` +
    ` · maior tempo sem imagem nova ${r.maior_buraco_ms} ms${t ? ` · até o PC ${r.ate_o_pc_ms.media} ms (95%: ${r.ate_o_pc_ms.p95})` : ''}`);
}

// ------------------------------------------------------------------ LTR: quais quadros ficaram bons
// Cada faixa é um vídeo independente: sequência, referências e retorno próprios.
function novaCadeia(arquivo, i, tambem = null) {
  if (!arquivo) return tambem ? new Cadeia(tambem, true) : new Cadeia();
  const nome = arquivo + (i ? '.f' + i : '');
  const h = fs.openSync(nome, 'w'), n = fs.openSync(nome + '.txt', 'w'), ordem = new Ordem();
  return new Cadeia((q) => {
    tambem?.(q);
    if (!q.bom) return;
    fs.writeSync(h, annexB(HEVC ? nalsH265(q.pacotes) : ordem.arrumar(nalsH264(q.pacotes))));
    fs.writeSync(n, q.n + '\n');
  }, true);
}
const faixas = Array.from({ length: FAIXAS }, (_, i) => ({ i, cadeia: novaCadeia(SALVAR_BONS, i, VISOR || cenasAr ? (q) => { if (VISOR) daCadeia(q); if (i === 0) contarNaCena(q); } : null), fluxos: new Fluxos(), ultimoSeq: -1, ultimoRetorno: 0 }));
const antesDaPerda = SALVAR_TUDO ? faixas.map((f) => novaCadeia(SALVAR_TUDO, f.i)) : [];
let celular = null, seqRetorno = Date.now() * 1000;
function mandarRetorno(f) {
  if (!LTR || f.cadeia.visto < 0 || (!RETORNO && !celular && !ar)) return;
  f.ultimoRetorno = Date.now();
  const b = Buffer.from(`SPC1 V ${seqRetorno++} ${FAIXAS > 1 ? `faixa=${f.i} ` : ''}${f.cadeia.retorno()}`, 'ascii');
  if (PERDA_FAIXA < 0 && perde()) return;
  if (ar) { ar.comando(b); return; }
  const [ip, porta] = RETORNO ? RETORNO.split(':') : [celular, 5604];
  const vai = () => repasse.send(b, Number(porta), ip);
  if (ATRASO_RETORNO > 0) setTimeout(vai, ATRASO_RETORNO); else vai();
}
// Quebrado: repete a cada 20 ms, porque o retorno também se perde. Bom: a cada 100 ms confirma os quadros guardados.
if (LTR) setInterval(() => { for (const f of faixas) if (Date.now() - f.ultimoRetorno >= (f.cadeia.bom ? 100 : 20)) mandarRetorno(f); }, 10);

video.on('message', (m, de) => { celular = de.address; chegouVideo(m); });
function chegouVideo(m) {
  const n = m.length < 12 ? 0 : (m[1] & 0x7f) - 96;
  antesDaPerda[n]?.pacote(m, Number(agora()) / 1e6);
  if ((PERDA_FAIXA < 0 || PERDA_FAIXA === n) && perde()) return;
  const t = agora();
  const f = faixas[n];
  if (!f) {
    if (!avisouFaixas) { avisouFaixas = true; console.log(`O app está mandando pelo menos ${n + 1} faixas: abra o receptor com -Faixas ${n + 1}.`); }
    return;
  }
  const fluxo = f.fluxos.olhar(m);
  if (fluxo === 'velho') return;
  if (fluxo === 'novo') {
    f.cadeia.recomecar(); f.ultimoSeq = -1; montador.recomecar(); visor?.recomecar(); quadroFurado = false;
    console.log('O app começou um vídeo novo.');
  }
  chegouAgora = t;
  if (visor && m.length >= 12 && !lerExtensao(m)) montador.pacote(m);
  const antes = f.cadeia.bom;
  if (f.cadeia.pacote(m, Number(t) / 1e6) && antes !== f.cadeia.bom) mandarRetorno(f);
  if (!SEM_VIDEO && !usarVisor) repasse.send(m, PORTA_FFPLAY + 10 * n, '127.0.0.1');
  if (m.length < 12) return;
  const seq = m.readUInt16BE(2), ts = m.readUInt32BE(4), marcador = (m[1] & 0x80) !== 0;
  pacotesRecebidos++;
  if (f.ultimoSeq >= 0) {
    const pulo = (seq - f.ultimoSeq - 1 + 65536) % 65536;
    if (pulo > 0 && pulo < 30000) { pacotesPerdidos += pulo; quadroFurado = true; }
  }
  f.ultimoSeq = seq;
  let c = chegadas.get(ts);
  if (!c) { c = { pacotes: 0, fim: 0n, fim1: 0n }; chegadas.set(ts, c); }
  c.pacotes++;
  c.fim = t; // fica a hora do último pacote do quadro que chegou
  if (n === 0) c.fim1 = t;
  if (marcador) { c.marcador = true; estacao?.sinal.quadro(!quadroFurado, Date.now()); quadroFurado = false; }
  juntar(ts);
}

// ------------------------------------------------------------------ horários e relógio
const tele = dgram.createSocket('udp4');
const horarios = new Map(); // carimbo RTP -> linha do celular
let ultimaLinha = null, idaVolta = -1;

tele.on('message', (m, de) => {
  const t2 = agora();
  const s = m.toString('ascii');
  if (s.startsWith('S ')) {
    // acerto de relógio: devolve na hora o horário do celular e o do PC
    tele.send(`R ${s.slice(2).trim()} ${t2}`, de.port, de.address);
    return;
  }
  if (!s.startsWith('Q ')) return;
  const x = s.trim().split(' ').slice(1).map((v) => BigInt(v));
  const q = {
    n: Number(x[0]), ts: Number(x[1]), sensor: x[2], exp: x[3], leitura: x[4], pronto: x[5], comprimido: x[6],
    enviado: x[7], bytes: Number(x[8]), pacotes: Number(x[9]), pulados: Number(x[10]), perdidosComp: Number(x[11]),
    dif: x[12], idaVolta: Number(x[13]), chegou: t2,
  };
  ultimaLinha = q;
  idaVolta = q.idaVolta;
  horarios.set(q.ts, q);
  juntar(q.ts);
});

// ------------------------------------------------------------------ junção por quadro
const ms = (ns) => Number(ns) / 1e6;
const etapas = ['exposição', 'leitura', 'processamento', 'compressor', 'saída', 'Wi-Fi', 'até o PC', ...(FAIXAS > 1 ? ['até a 1ª faixa'] : [])];
let janela = etapas.map(() => []);
const todos = []; // só quando alguém vai ler no fim: a janela única fica horas aberta, e são até 120 quadros por segundo
const SOMAR = !JANELA;
let quadrosInteiros = 0, quadrosIncompletos = 0, quadrosSemHorario = 0;

function juntar(ts) {
  const q = horarios.get(ts), c = chegadas.get(ts);
  if (!q || !c || c.pacotes < q.pacotes) return; // espera o quadro inteiro
  horarios.delete(ts); chegadas.delete(ts);
  if (idaVolta < 0) return; // relógio ainda não acertado
  const noPc = (tCel) => tCel + q.dif; // horário do celular convertido para o relógio do PC
  const v = [
    ms(q.exp),
    ms(q.leitura),
    q.pronto > 0n ? ms(q.pronto - q.sensor - q.exp - q.leitura) : NaN,
    q.pronto > 0n ? ms(q.comprimido - q.pronto) : NaN,
    ms(q.enviado - q.comprimido),
    ms(c.fim - noPc(q.enviado)),
    ms(c.fim - noPc(q.sensor)),
    ...(FAIXAS > 1 ? [ms(c.fim1 - noPc(q.sensor))] : []),
  ];
  quadrosInteiros++;
  if (usarVisor) { sensorNoPc.set(ts, noPc(q.sensor)); ateATela(ts); }
  v.forEach((x, i) => { if (Number.isFinite(x)) janela[i].push(x); });
  if (SOMAR) todos.push([q.n, q.ts, ...v.map((x) => x.toFixed(3)), q.bytes, q.pacotes]);
}

// quadro que ficou para trás sem completar: perdido no Wi-Fi (ou horário perdido)
function limpar() {
  const limite = agora() - 1_000_000_000n;
  for (const [ts, q] of horarios) if (q.chegou < limite) {
    horarios.delete(ts);
    const c = chegadas.get(ts);
    if (c) { quadrosIncompletos++; chegadas.delete(ts); } else quadrosIncompletos++;
  }
  for (const [ts, c] of chegadas) if (c.fim < limite) { chegadas.delete(ts); if (c.marcador) quadrosSemHorario++; }
}

function resumo(lista) {
  if (!lista.length) return null;
  const a = [...lista].sort((p, q) => p - q);
  return { media: a.reduce((s, x) => s + x, 0) / a.length, p95: a[Math.floor(a.length * 0.95)], n: a.length };
}

const acumuladoVisor = etapasVisor.map(() => []);
let linhasTela = 0, iniciou = Date.now();
const acumulado = etapas.map(() => []);
setInterval(() => {
  limpar();
  const r = janela.map(resumo);
  if (SOMAR) janela.forEach((l, i) => acumulado[i].push(...l));
  janela = etapas.map(() => []);
  const fps = r[6] ? r[6].n : 0;
  const perda = pacotesRecebidos + pacotesPerdidos > 0 ? (100 * pacotesPerdidos) / (pacotesRecebidos + pacotesPerdidos) : 0;
  if (usarVisor) {
    const v = janelaVisor.map(resumo);
    if (SOMAR) janelaVisor.forEach((l, i) => acumuladoVisor[i].push(...l));
    janelaVisor = etapasVisor.map(() => []);
    if (estacao) estacao.atraso = r[6] && v[0] && v[1] ? r[6].media + v[0].media + v[1].media : null;
    for (const m of [sensorNoPc, mostrados, doVisor]) while (m.size > 600) m.delete(m.keys().next().value);
    if (v[0]) console.log('visor: ' + etapasVisor.map((e, i) => (v[i] ? `${e} ${v[i].media.toFixed(1)} (95%: ${v[i].p95.toFixed(1)})` : '')).filter(Boolean).join(' · ') + ` ms · ${v[1] ? v[1].n : 0} na tela, pulados ${visorPulados}, segurados ${visorSegurados}`);
  }
  if (JANELA && !fps) return; // horas aberta sem vídeo: não enche o registro
  if (LTR) for (const { i, cadeia } of faixas) {
    const q = cadeia.resumo();
    console.log((FAIXAS > 1 ? `faixa ${i}: ` : '') + (q.quadros === 0 ? 'LTR: o vídeo chega sem número de quadro (ligue a opção "ltr" no app).'
      : `LTR: ${cadeia.bom ? 'imagem boa' : 'IMAGEM QUEBRADA'} · quebras ${q.quebras} · recuperou por LTR ${q.recuperou_ltr}, por quadro-chave ${q.recuperou_chave}` +
        ` · estragados ${q.estragados}/${q.quadros} · recuperação ${q.recuperacao_ms ? q.recuperacao_ms.media + ' ms (95%: ' + q.recuperacao_ms.p95 + ')' : '-'}`));
  }
  if (linhasTela++ % 15 === 0) {
    console.log('\nms (média)   exposição  leitura  processam.  compressor  saída  Wi-Fi  = até o PC (95%)  | fps  perdidos: câmera compressor Wi-Fi(pacotes, quadros)  relógio ±');
  }
  const f = (x) => (x ? x.media.toFixed(1) : '?').padStart(9);
  const l = ultimaLinha;
  console.log(
    `${new Date().toLocaleTimeString('pt-BR')}  ${f(r[0])}${f(r[1])}${f(r[2]).padStart(12)}${f(r[3]).padStart(12)}${f(r[4]).padStart(7)}${f(r[5]).padStart(7)}` +
    `  = ${(r[6] ? r[6].media.toFixed(1) : '?').padStart(6)} (${r[6] ? r[6].p95.toFixed(1) : '?'})${FAIXAS > 1 ? ` 1ª faixa ${r[7] ? r[7].media.toFixed(1) : '?'}` : ''}  | ${String(fps).padStart(4)}` +
    `  ${String(l ? l.pulados : 0).padStart(7)} ${String(l ? l.perdidosComp : 0).padStart(10)}   ${perda.toFixed(2)}% ${quadrosIncompletos}` +
    `   ${idaVolta >= 0 ? (idaVolta / 2e6).toFixed(2) : '?'} ms`,
  );
  if (SEGUNDOS && Date.now() - iniciou >= SEGUNDOS * 1000) terminar();
}, 1000);

// ------------------------------------------------------------------ fim
let terminando = false;
async function terminar() {
  if (terminando) return;
  terminando = true;
  if (ar) { encerrarNaCena(); await ar.fechar(); }
  const r = acumulado.map(resumo);
  const final = {
    etapas_ms: Object.fromEntries(etapas.map((e, i) => [e, r[i] ? { media: +r[i].media.toFixed(2), p95: +r[i].p95.toFixed(2) } : null])),
    quadros_inteiros: quadrosInteiros,
    perdidos: {
      camera_pulados: ultimaLinha ? ultimaLinha.pulados : 0,
      compressor: ultimaLinha ? ultimaLinha.perdidosComp : 0,
      wifi_pacotes: pacotesPerdidos,
      wifi_pacotes_pct: +((100 * pacotesPerdidos) / Math.max(1, pacotesRecebidos + pacotesPerdidos)).toFixed(3),
      wifi_quadros: quadrosIncompletos,
      sem_horario: quadrosSemHorario,
    },
    ...(usarVisor ? { visor: { entregues: nVisor, mostrados: acumuladoVisor[1].length + janelaVisor[1].length, pulados: visorPulados, segurados: visorSegurados,
      etapas_ms: Object.fromEntries(etapasVisor.map((e, i) => { const x = resumo([...acumuladoVisor[i], ...janelaVisor[i]]); return [e, x ? { media: +x.media.toFixed(2), p95: +x.p95.toFixed(2) } : null]; })) } } : {}),
    ...(faixas[0].cadeia.quadros ? { cadeia: faixas[0].cadeia.resumo() } : {}),
    ...(FAIXAS > 1 ? { faixas: faixas.map((f) => f.cadeia.resumo()) } : {}),
    ...(ar ? { cenas, ida_e_volta_pelo_wsl_ms: ar.desvio() === null ? null : +ar.desvio().toFixed(2) } : {}),
    erro_do_relogio_ms: idaVolta >= 0 ? +(idaVolta / 2e6).toFixed(3) : null,
  };
  console.log('\nRESUMO ' + JSON.stringify(final));
  if (!usarVisor) console.log('Decodificar + tela: atraso total pelo relógio menos "até o PC".');
  visor?.fechar();
  estacao?.fechar(); await estacao?.janela?.fechar();
  if (PASTA) {
    fs.mkdirSync(PASTA, { recursive: true });
    fs.writeFileSync(path.join(PASTA, 'etapas-por-quadro.csv'),
      ['quadro,rtp_ts,' + etapas.join(',') + ',bytes,pacotes', ...todos.map((l) => l.join(','))].join('\n') + '\n');
    fs.writeFileSync(path.join(PASTA, 'resumo.json'), JSON.stringify(final, null, 2) + '\n');
    console.log('Salvo em ' + PASTA);
  }
  process.exit(0);
}
process.on('SIGINT', terminar);

// ------------------------------------------------------------------ início
video.on('error', semPorta).bind(PORTA);
tele.on('error', semPorta).bind(PORTA + 1);
if (cenasAr) ar = new ArSimulado(PORTA, cenasAr, opcao('--ar-opcoes', ''), {
  aoVideo: chegouVideo, aoComecar: comecarCena, aoFechar: fecharCena,
  aoPronto: () => { iniciou = Date.now(); console.log('ar simulado: pronto. No app, no campo do IP: wfb:<IP deste PC>'); },
  aoSair: (motivo) => { console.error('ar simulado: ' + motivo); process.exit(1); },
});
console.log(`Esperando o vídeo na porta UDP ${PORTA} e os horários na ${PORTA + 1}. Ctrl+C para terminar e ver o resumo.`);
// Uma janela por faixa, sem borda e encostadas. As medidas supõem o vídeo de 1280x720 do app.
function semVisor(e) {
  console.log(`O visor não abriu (${e.message}).${process.platform === 'win32' && e.code === 'UNKNOWN' ? ' O Windows costuma responder assim quando o Controle de Aplicativo Inteligente bloqueia um programa sem assinatura.' : ''} Usando o ffplay, que atrasa bem mais.`);
  usarVisor = false; visor = null;
  if (!SEM_VIDEO) abrirFFplay();
}
estacao?.abrir().then((ok) => { if (!ok) console.log(estacao.tela().aviso.texto + '. Feche o comandos.mjs para usar os botões da tela.'); });
if (!VISOR) { if (!SEM_VIDEO) abrirFFplay(); }
else if (VISOR === 'navegador') visor = new Navegador(PORTA + 3, { hevc: HEVC, abrir: !SEM_VIDEO, legenda: () => ar?.legenda() ?? '',
  tela: () => estacao?.tela() ?? null, aoComando: (c) => estacao?.comando(c) ?? false, outras: (...a) => estacao?.janela?.atender(...a) ?? false,
  aoRecomecar: () => { if (LTR) { faixas[0].cadeia.esquecer(Number(agora()) / 1e6); mandarRetorno(faixas[0]); } },
  aoMedir: (dec, des) => { janelaVisor[0].push(dec); janelaVisor[1].push(des); } });
if (VISOR === 'navegador') visor.servidor.on('error', semPorta);
else if (VISOR) try { visor = new Visor(VISOR, [...(SEM_VIDEO ? ['--sem-janela'] : []), ...(SALVAR_VISOR ? ['--md5'] : []),
  ...opcao('--visor-opcoes', '').split(' ').filter(Boolean)], { hevc: HEVC, aoMostrar, aoSair: terminar, aoFalhar: semVisor });
} catch (e) { semVisor(e); }
function abrirFFplay() { for (let i = 0, topo = 40; i < FAIXAS; i++) {
  const porta = PORTA_FFPLAY + 10 * i, altura = dividir(720, FAIXAS)[i];
  const sdp = path.join(process.env.TEMP || process.env.TMPDIR || '/tmp', `spectre-${porta}.sdp`);
  const codec = HEVC ? 'H265' : 'H264';
  fs.writeFileSync(sdp, `v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=Spectre\r\nc=IN IP4 127.0.0.1\r\nt=0 0\r\nm=video ${porta} RTP/AVP ${96 + i}\r\na=rtpmap:${96 + i} ${codec}/90000\r\n${HEVC ? '' : `a=fmtp:${96 + i} packetization-mode=1\r\n`}`);
  const exe = FFPLAY || path.join('C:\\Tools', 'ffmpeg-master-latest-win64-gpl', 'bin', 'ffplay.exe');
  // Sem buffer: mostra cada quadro assim que chega e descarta os atrasados.
  const p = spawn(exe, ['-hide_banner', '-loglevel', 'warning', '-protocol_whitelist', 'file,udp,rtp',
    '-fflags', 'nobuffer', '-flags', 'low_delay', '-framedrop', '-probesize', '32', '-analyzeduration', '0',
    '-sync', 'ext', '-reorder_queue_size', '0', '-max_delay', '0', '-window_title', 'Spectre - video de pilotar',
    ...(FAIXAS > 1 ? ['-noborder', '-left', '40', '-top', String(topo), '-x', '1280', '-y', String(altura)] : []), '-i', sdp],
  { stdio: 'inherit' });
  p.on('error', (e) => console.log('ffplay não abriu (' + e.message + '); seguindo só com as medidas.'));
  p.on('exit', () => terminar());
  topo += altura;
} }
