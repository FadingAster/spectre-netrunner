// Spectre: leva a voz da estação ao alto-falante do celular do drone, em tempo real.
//
//   node voz.mjs --celular <IP> --arquivo frase.wav     toca uma frase gravada (qualquer formato que o FFmpeg leia)
//   node voz.mjs --listar                               mostra os microfones deste PC
//
// Para falar ao vivo, use comandos.mjs (tecla v). O FFmpeg capta e comprime em Opus (24 kbps, 20 ms por quadro) e
// entrega aqui; cada datagrama leva o quadro atual e uma cópia do anterior, para uma perda não cortar a fala. Vai no
// mesmo canal dos comandos (UDP 5604 no Wi-Fi, entrada do wfb_tx no rádio). Formato em FilaVoz.java.
import { spawn } from 'node:child_process';
import dgram from 'node:dgram';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PASTA = 'C:/Tools/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
export const FFMPEG = process.env.FFMPEG ?? (fs.existsSync(PASTA) ? PASTA : 'ffmpeg');

/** Nomes dos microfones do Windows. */
export const microfones = () => new Promise((ok, falha) => {
  const p = spawn(FFMPEG, ['-hide_banner', '-list_devices', 'true', '-f', 'dshow', '-i', 'dummy'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true }); let s = '';
  p.stderr.setEncoding('utf8').on('data', d => { s += d; }); p.on('error', falha); p.on('close', () => ok([...s.matchAll(/"([^"]+)" \([^)]*audio[^)]*\)/g)].map(m => m[1])));
});

// nobuffer só no microfone: num arquivo, ele joga fora o que foi lido para reconhecer o formato (a frase inteira, se for curta)
export const doMicrofone = nome => ['-fflags', 'nobuffer', '-f', 'dshow', '-audio_buffer_size', '20', '-i', 'audio=' + nome];
// -re sozinho despeja o primeiro meio segundo de uma vez, e o celular descartaria o começo da frase
export const doArquivo = arquivo => ['-readrate', '1', '-readrate_initial_burst', '0.02', '-i', arquivo];

/** Datagrama SPV1 (ver FilaVoz.java). */
export function datagrama(fluxo, n, atual, anterior = Buffer.alloc(0)) {
  const c = Buffer.alloc(14); c.write('SPV1', 0, 'ascii'); c.writeUInt32BE(fluxo, 4); c.writeUInt32BE(n, 8); c.writeUInt16BE(atual.length, 12);
  return Buffer.concat([c, atual, anterior]);
}

export class Voz {
  #enviar; #p; #sock; #fluxo = Math.floor(Math.random() * 2 ** 32); #n = 0; #anterior; #falando = false; #erro = '';
  /** Quadros que já foram para o celular. */
  enviados = 0;
  constructor(enviar) { this.#enviar = enviar; }

  /** Abre o microfone ou o arquivo. O som só sai daqui depois de falar(true). `fim` cumpre quando a entrada acaba. */
  async abrir(entrada) {
    this.#sock = dgram.createSocket('udp4'); await new Promise((ok, falha) => { this.#sock.once('error', falha); this.#sock.bind(0, '127.0.0.1', ok); }); const porta = this.#sock.address().port;
    this.#sock.on('message', m => { if ((m[1] & 127) === 97 && m.length > 12) this.#quadro(m.subarray(12)); }); // o resto é RTCP
    this.#p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...entrada, '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-application', 'voip', '-b:a', '24k', '-vbr', 'off', '-frame_duration', '20',
      '-flush_packets', '1', '-payload_type', '97', '-f', 'rtp', `rtp://127.0.0.1:${porta}?rtcpport=${porta}`], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    this.#p.stderr.setEncoding('utf8').on('data', d => { this.#erro = (this.#erro + d).slice(-500); });
    this.fim = new Promise((ok, falha) => { this.#p.on('error', falha); this.#p.on('close', c => { this.#p = null; if (c === 0 || this.fechada) ok(); else falha(new Error('o FFmpeg não abriu o som: ' + this.#erro.trim())); }); });
    this.fim.catch(() => {}); // quem quiser saber, espera por ele
  }

  get aberta() { return !!this.#p; }
  get falando() { return this.#falando; }
  falar(sim) { this.#falando = sim; if (!sim) this.#anterior = undefined; }
  #quadro(q) {
    if (!this.#falando) return;
    const atual = Buffer.from(q); this.#enviar(datagrama(this.#fluxo, this.#n++, atual, this.#anterior)); this.#anterior = atual; this.enviados++;
  }
  fechar() { this.fechada = true; this.falar(false); this.#p?.kill(); try { this.#sock?.close(); } catch { /* já fechado */ } }
}

async function principal() {
  const arg = process.argv.slice(2), opcao = (n, padrao) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : padrao; };
  if (arg.includes('--listar')) { console.log((await microfones()).join('\n') || 'nenhum microfone'); return; }
  const celular = opcao('--celular'), arquivo = opcao('--arquivo'), porta = Number(opcao('--porta-celular', 5604)), perda = Number(opcao('--perda', 0));
  if (!celular || !arquivo) { console.error('Use --celular <IP do celular> --arquivo <som>. Para falar ao vivo: comandos.mjs, tecla v.'); process.exitCode = 2; return; }
  if (!fs.existsSync(arquivo)) throw new Error('não existe ' + arquivo);
  const sock = dgram.createSocket('udp4'), v = new Voz(b => { if (Math.random() >= perda) sock.send(b, porta, celular); });
  try { await v.abrir(doArquivo(arquivo)); v.falar(true); await v.fim; await new Promise(r => setTimeout(r, 100)); console.log(`${(v.enviados / 50).toFixed(1)} s de som enviados.`); } finally { v.fechar(); sock.close(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal().catch(e => { console.error('ERRO: ' + e.message); process.exitCode = 1; });
