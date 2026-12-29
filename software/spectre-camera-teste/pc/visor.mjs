// Spectre: junta os pacotes em quadros e os entrega ao visor (visor/visor.c), que decodifica e mostra na hora.
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { nalsH264, annexB, inicioDaCarga, lerRumo } from './ltr.mjs';
import { Ordem } from './ordem.mjs';
import { formato } from './recomeco.mjs';

/** Junta as cargas RTP de um quadro H.265 (RFC 7798: NAL inteira e FU) nas NALs dele. */
export function nalsH265(cargas) {
  const nals = [];
  let p = null;
  for (const c of cargas) {
    if (((c[0] >> 1) & 0x3f) !== 49) { nals.push(c); continue; }
    if (c[2] & 0x80) { p = [Buffer.from([(c[0] & 0x81) | ((c[2] & 0x3f) << 1), c[1]])]; nals.push(p); }
    p?.push(c.subarray(3));
  }
  return nals.map((n) => (Array.isArray(n) ? Buffer.concat(n) : n));
}

/** Junta os pacotes sem número de quadro (app sem "ltr"): um quadro acaba no marcador ou quando o carimbo muda. */
export class Montador {
  constructor(aoQuadro) { this.aoQuadro = aoQuadro; this.recomecar(); }
  /** O app começou um vídeo novo: o pedaço de quadro que sobrou do anterior não vale. */
  recomecar() { this.ts = -1; this.cargas = []; this.rumo = null; }

  pacote(m) {
    const ts = m.readUInt32BE(4);
    if (this.cargas.length && ts !== this.ts) this.fechar(); // o fim do quadro anterior se perdeu
    this.ts = ts;
    this.rumo ??= lerRumo(m);
    this.cargas.push(m.subarray(inicioDaCarga(m)));
    if (m[1] & 0x80) this.fechar();
  }

  fechar() { const c = this.cargas, r = this.rumo; this.cargas = []; this.rumo = null; this.aoQuadro(c, this.ts, r); }
}

export class Visor {
  /** aoMostrar({ n, chegou, comecou, decodificou, mostrou, md5 }), horas em ns (BigInt) do relógio do PC. */
  constructor(exe, args, { hevc, aoMostrar, aoSair, aoFalhar }) {
    this.hevc = hevc;
    this.ordem = new Ordem();
    this.soltas = []; // SPS/PPS que vieram num quadro sem imagem: vão junto com o próximo
    this.entregues = 0;
    if (exe === null) return; // Navegador
    this.p = spawn(exe, [...(hevc ? ['--codec', 'hevc'] : []), ...args], { stdio: ['pipe', 'pipe', 'inherit'] });
    this.p.on('error', (e) => { if (this.p?.pid) return; this.p = null; aoFalhar(e); });
    this.p.on('exit', () => { if (this.p) { this.p = null; aoSair(); } });
    this.p.stdin.on('error', () => {});
    let resto = '';
    this.p.stdout.on('data', (d) => {
      const linhas = (resto + d.toString('ascii')).split('\n');
      resto = linhas.pop();
      for (const l of linhas) {
        const x = l.trim().split(' ');
        if (x[0] !== 'V') continue;
        aoMostrar({ n: Number(x[1]), chegou: BigInt(x[2]), comecou: BigInt(x[3]), decodificou: BigInt(x[4]), mostrou: BigInt(x[5]), md5: x[6] ?? '' });
      }
    });
  }

  /** O app começou um vídeo novo. */
  recomecar() { this.ordem = new Ordem(); this.soltas = []; }

  /** Entrega um quadro. n: número que volta no aoMostrar; chegou: hora do último pacote (ns). Falso se não tinha imagem. */
  quadro(n, cargas, chegou) {
    let nals = this.hevc ? nalsH265(cargas) : nalsH264(cargas);
    const imagem = nals.some((x) => (this.hevc ? ((x[0] >> 1) & 0x3f) < 32 : (x[0] & 0x1f) >= 1 && (x[0] & 0x1f) <= 5));
    if (!imagem) { this.soltas = [...this.soltas, ...nals].slice(-16); return false; }
    nals = [...this.soltas, ...nals];
    this.soltas = [];
    if (!this.hevc) nals = this.ordem.arrumar(nals);
    this.entregues++;
    this.mandar(registro('SPQ1', annexB(nals), n, this.hevc, chegou)); // o formato, só a página lê: ela troca no meio
    return true;
  }

  mandar(b) { this.p?.stdin.write(b); }

  fechar() { const p = this.p; this.p = null; p?.stdin.end(); }
}

/** Um registro do fluxo para a página: 'SPQ1', um quadro de vídeo, ou 'SPM1', os pontos do quadro n (JSON). */
function registro(marca, dados, n, hevc = false, chegou = 0n) { const c = Buffer.alloc(24); c.write(marca, 0, 'ascii'); c.writeUInt32LE(dados.length, 4); c.writeUInt32LE(n >>> 0, 8); c.writeUInt32LE(hevc ? 1 : 0, 12); c.writeBigInt64LE(chegou, 16); return Buffer.concat([c, dados]); }

const ARQUIVOS = { '/': ['./visor.html', 'text/html'], '/tela.css': ['./tela.css', 'text/css'], '/tela.js': ['./tela.js', 'text/javascript'], '/pontos.js': ['./pontos.js', 'text/javascript'], '/abas.js': ['./abas.js', 'text/javascript'], '/abas.css': ['./abas.css', 'text/css'], '/icone.svg': ['./icone.svg', 'image/svg+xml'] };
const json = (r, codigo, o) => { r.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); };

/** Abre numa janela sem as barras do navegador. */
export const abrirPagina = (url) => { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', 'msedge', '--app=' + url]] : ['xdg-open', [url]]; return spawn(c, a, { stdio: 'ignore', windowsHide: true }).on('error', () => {}); };

/** A mesma coisa numa página do navegador (visor.html), para quando o Windows bloqueia o visor. Só atende em 127.0.0.1. */
export class Navegador extends Visor {
  /**
   * aoRecomecar: uma página ligou com o vídeo já andando e precisa de um quadro-chave. legenda(): texto por cima do vídeo.
   * tela(): o que a tela da estação mostra (avisos.mjs), ou null para só o vídeo. aoComando(c): botão da página; falso recusa.
   * outras(q, r, rota): as outras partes da janela única (janela.mjs); verdadeiro se atendeu.
   */
  constructor(porta, { hevc, aoMedir, aoRecomecar = () => {}, legenda = () => '', tela = () => null, aoComando = () => false, outras = () => false, abrir = true }) {
    super(null, [], { hevc });
    this.saida = null; // a página ligada agora
    this.servidor = http.createServer((q, r) => {
      const rota = q.url.split('?')[0];
      // Outro site aberto no mesmo navegador não pode puxar nem derrubar o vídeo.
      if (q.headers.host !== `127.0.0.1:${porta}` || !['same-origin', 'none', undefined].includes(q.headers['sec-fetch-site'])) { r.writeHead(403); r.end(); return; }
      if (outras(q, r, rota)) return;
      if (rota === '/video') {
        this.saida?.end();
        this.saida = r;
        r.socket.setNoDelay(true);
        r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
        r.flushHeaders();
        if (this.entregues) aoRecomecar();
        r.on('close', () => { if (this.saida === r) this.saida = null; });
      } else if (rota === '/medidas' && q.method === 'POST') {
        let t = '';
        q.on('data', (d) => { if (t.length < 1e6) t += d; });
        q.on('end', () => { try { for (const [dec, des] of JSON.parse(t)) aoMedir(Number(dec), Number(des)); } catch { /* medida estragada */ } json(r, 200, { legenda: legenda(), tela: tela() }); });
      } else if (rota === '/comando' && q.method === 'POST') {
        let t = '', c;
        q.on('data', (d) => { if (t.length < 1000) t += d; });
        q.on('end', () => {
          try { c = q.headers['content-type'] === 'application/json' ? JSON.parse(t) : null; } catch { c = null; }
          json(r, aoComando(c) ? 200 : 400, tela());
        });
      } else if (Object.hasOwn(ARQUIVOS, rota) && q.method === 'GET') {
        const [arquivo, tipo] = ARQUIVOS[rota];
        r.writeHead(200, { 'Content-Type': tipo + '; charset=utf-8', 'Cache-Control': 'no-store' });
        r.end(fs.readFileSync(new URL(arquivo, import.meta.url)));
      } else { r.writeHead(404); r.end(); }
    });
    this.servidor.listen(porta, '127.0.0.1', () => {
      const url = `http://127.0.0.1:${porta}/`;
      console.log('Tela do receptor: ' + url);
      if (abrir) abrirPagina(url);
    });
  }

  /** O formato pode mudar no meio, a pedido da estação: vale o que o vídeo diz. pontos: o que desenhar neste quadro (mundo.mjs). */
  quadro(n, cargas, chegou, pontos = []) {
    const f = formato(cargas);
    if (f && (f === 'h265') !== !!this.hevc) { this.hevc = f === 'h265'; this.recomecar(); }
    if (pontos.length) this.mandar(registro('SPM1', Buffer.from(JSON.stringify(pontos)), n)); // antes do quadro: chega com ele
    return super.quadro(n, cargas, chegou);
  }

  mandar(b) { this.saida?.write(b); }

  fechar() { this.saida?.end(); this.servidor.close(); }
}
