// Spectre: recebe no PC o vídeo de pilotar do app de teste e divide o atraso por etapa.
//
//   node receber.mjs [--porta 5600] [--hevc] [--sem-video] [--segundos N] [--pasta DIR] [--ffplay CAMINHO]
//
// Porta 5600: vídeo RTP. Repassado na hora para o ffplay em 127.0.0.1:5602 (o repasse custa microssegundos).
// Porta 5601: horários de cada quadro e acerto de relógio com o celular (ver Telemetria.java).
// Só recebe e responde ao acerto de relógio; não manda comandos ao celular.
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

const arg = process.argv.slice(2);
const opcao = (n, padrao) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : padrao; };
const PORTA = Number(opcao('--porta', 5600));
const HEVC = arg.includes('--hevc');
const SEM_VIDEO = arg.includes('--sem-video');
const SEGUNDOS = Number(opcao('--segundos', 0));
const PASTA = opcao('--pasta', null);
const FFPLAY = opcao('--ffplay', null);
const agora = () => process.hrtime.bigint(); // ns, relógio do PC que não volta para trás

// ------------------------------------------------------------------ vídeo
const video = dgram.createSocket({ type: 'udp4', recvBufferSize: 8 << 20 });
const repasse = dgram.createSocket('udp4');
const PORTA_FFPLAY = PORTA + 2;
const chegadas = new Map(); // carimbo RTP -> { pacotes, fim (ns do PC) }
let ultimoSeq = -1, pacotesRecebidos = 0, pacotesPerdidos = 0;

video.on('message', (m) => {
  const t = agora();
  if (!SEM_VIDEO) repasse.send(m, PORTA_FFPLAY, '127.0.0.1');
  if (m.length < 12) return;
  const seq = m.readUInt16BE(2), ts = m.readUInt32BE(4), marcador = (m[1] & 0x80) !== 0;
  pacotesRecebidos++;
  if (ultimoSeq >= 0) {
    const pulo = (seq - ultimoSeq - 1 + 65536) % 65536;
    if (pulo > 0 && pulo < 30000) pacotesPerdidos += pulo;
  }
  ultimoSeq = seq;
  let c = chegadas.get(ts);
  if (!c) { c = { pacotes: 0, fim: 0n }; chegadas.set(ts, c); }
  c.pacotes++;
  c.fim = t; // fica a hora do último pacote do quadro que chegou
  if (marcador) c.marcador = true;
  juntar(ts);
});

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
const etapas = ['exposição', 'leitura', 'processamento', 'compressor', 'saída', 'Wi-Fi', 'até o PC'];
let janela = etapas.map(() => []);
const todos = [];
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
  ];
  quadrosInteiros++;
  v.forEach((x, i) => { if (Number.isFinite(x)) janela[i].push(x); });
  todos.push([q.n, q.ts, ...v.map((x) => x.toFixed(3)), q.bytes, q.pacotes]);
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

let linhasTela = 0, iniciou = Date.now();
const acumulado = etapas.map(() => []);
setInterval(() => {
  limpar();
  const r = janela.map(resumo);
  janela.forEach((l, i) => acumulado[i].push(...l));
  janela = etapas.map(() => []);
  const fps = r[6] ? r[6].n : 0;
  const perda = pacotesRecebidos + pacotesPerdidos > 0 ? (100 * pacotesPerdidos) / (pacotesRecebidos + pacotesPerdidos) : 0;
  if (linhasTela++ % 15 === 0) {
    console.log('\nms (média)   exposição  leitura  processam.  compressor  saída  Wi-Fi  = até o PC (95%)  | fps  perdidos: câmera compressor Wi-Fi(pacotes, quadros)  relógio ±');
  }
  const f = (x) => (x ? x.media.toFixed(1) : '?').padStart(9);
  const l = ultimaLinha;
  console.log(
    `${new Date().toLocaleTimeString('pt-BR')}  ${f(r[0])}${f(r[1])}${f(r[2]).padStart(12)}${f(r[3]).padStart(12)}${f(r[4]).padStart(7)}${f(r[5]).padStart(7)}` +
    `  = ${(r[6] ? r[6].media.toFixed(1) : '?').padStart(6)} (${r[6] ? r[6].p95.toFixed(1) : '?'})  | ${String(fps).padStart(4)}` +
    `  ${String(l ? l.pulados : 0).padStart(7)} ${String(l ? l.perdidosComp : 0).padStart(10)}   ${perda.toFixed(2)}% ${quadrosIncompletos}` +
    `   ${idaVolta >= 0 ? (idaVolta / 2e6).toFixed(2) : '?'} ms`,
  );
  if (SEGUNDOS && Date.now() - iniciou >= SEGUNDOS * 1000) terminar();
}, 1000);

// ------------------------------------------------------------------ fim
function terminar() {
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
    erro_do_relogio_ms: idaVolta >= 0 ? +(idaVolta / 2e6).toFixed(3) : null,
  };
  console.log('\nRESUMO ' + JSON.stringify(final));
  console.log('Decodificar + tela: atraso total pelo relógio menos "até o PC".');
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
video.bind(PORTA);
tele.bind(PORTA + 1);
console.log(`Esperando o vídeo na porta UDP ${PORTA} e os horários na ${PORTA + 1}. Ctrl+C para terminar e ver o resumo.`);
if (!SEM_VIDEO) {
  const sdp = path.join(process.env.TEMP || process.env.TMPDIR || '/tmp', `spectre-${PORTA_FFPLAY}.sdp`);
  const codec = HEVC ? 'H265' : 'H264';
  fs.writeFileSync(sdp, `v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=Spectre\r\nc=IN IP4 127.0.0.1\r\nt=0 0\r\nm=video ${PORTA_FFPLAY} RTP/AVP 96\r\na=rtpmap:96 ${codec}/90000\r\n${HEVC ? '' : 'a=fmtp:96 packetization-mode=1\r\n'}`);
  const exe = FFPLAY || path.join(process.env.USERPROFILE || '', 'ferramentas', 'ffmpeg-master-latest-win64-gpl', 'bin', 'ffplay.exe');
  // Sem buffer: mostra cada quadro assim que chega e descarta os atrasados.
  const p = spawn(exe, ['-hide_banner', '-loglevel', 'warning', '-protocol_whitelist', 'file,udp,rtp',
    '-fflags', 'nobuffer', '-flags', 'low_delay', '-framedrop', '-probesize', '32', '-analyzeduration', '0',
    '-sync', 'ext', '-reorder_queue_size', '0', '-max_delay', '0', '-window_title', 'Spectre - video de pilotar', '-i', sdp],
  { stdio: 'inherit' });
  p.on('error', (e) => console.log('ffplay não abriu (' + e.message + '); seguindo só com as medidas.'));
  p.on('exit', () => terminar());
}
