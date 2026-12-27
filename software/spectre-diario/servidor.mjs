// Spectre: a página do Diário de voo. Só atende neste computador (127.0.0.1) e não manda nada para fora.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { conferirCaixa, lerCaixa, videosDoVoo } from './lib/anexos.mjs';
import { fazerPdf, papel } from './lib/papel.mjs';
import { Diario, TIPOS } from './lib/voos.mjs';

const ARQUIVOS = { '/': ['pagina.html', 'text/html'], '/pagina.css': ['pagina.css', 'text/css'], '/pagina.js': ['pagina.js', 'text/javascript'], '/desenho.mjs': ['lib/desenho.mjs', 'text/javascript'], '/rever.js': ['rever.js', 'text/javascript'], '/rever.mjs': ['lib/rever.mjs', 'text/javascript'] };
const MAIOR_CAIXA = 1024 ** 3;
// O mapa de ruas é a única coisa que vem de fora, e só quando a pessoa liga.
const REGRAS = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; frame-ancestors 'none'";

/** Abre com o programa padrão do computador. */
export function abrirArquivo(f) { const [c, a] = process.platform === 'win32' ? ['explorer.exe', [f]] : ['xdg-open', [f]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); }

/** Entrega o vídeo no pedaço que o navegador pedir: sem isso ele não consegue pular para outro instante. */
function mandarVideo(q, r, arquivo) {
  const total = fs.statSync(arquivo).size, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? ''), pediu = m && (m[1] || m[2]);
  const de = !pediu ? 0 : m[1] ? +m[1] : Math.max(0, total - +m[2]), ate = pediu && m[1] && m[2] ? Math.min(+m[2], total - 1) : total - 1;
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  if (de > ate) { r.writeHead(416, { ...h, 'Content-Range': 'bytes */' + total }); r.end(); return; }
  r.writeHead(pediu ? 206 : 200, { ...h, 'Content-Length': ate - de + 1, ...(pediu ? { 'Content-Range': `bytes ${de}-${ate}/${total}` } : {}) });
  const s = fs.createReadStream(arquivo, { start: de, end: ate }); s.on('error', () => r.destroy()); r.on('close', () => s.destroy()); s.pipe(r);
}

/** pastas: { voos, videos }. Devolve o servidor http, já escutando. */
export function servir({ porta, voos, videos, abrir = abrirArquivo }) {
  const reais = new Diario(voos), falsos = new Diario(path.join(voos, 'simulados')), de = (q) => (q.get('simulado') === '1' ? falsos : reais);
  const json = (r, codigo, o) => { r.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); };
  const corpo = (q, max) => new Promise((ok, ruim) => { const p = []; let n = 0; q.on('data', (d) => { n += d.length; if (n > max) { ruim(new Error('grande demais')); q.destroy(); } else p.push(d); }); q.on('end', () => ok(Buffer.concat(p))); q.on('error', ruim); });

  // Cada pulo no vídeo é um pedido: procurar a gravação de novo a cada um atrasaria a imagem.
  const copias = new Map(); // voo e vídeo -> arquivo
  const videosDe = (voo) => { const l = videosDoVoo(videos, voo); for (const v of l) if (v.leve) copias.set(voo.id + '\n' + v.id, v.leve); return l; };
  const copiaDe = (voo, id) => { const k = voo.id + '\n' + id; if (!copias.has(k)) videosDe(voo); const f = copias.get(k); return f && fs.existsSync(f) ? f : null; };

  /** Recebe o arquivo do cartão, confere e guarda na pasta do voo. */
  async function guardarCaixa(q, r, d, voo, busca) {
    const nome = path.basename(busca.get('nome') ?? '').replace(/[^\w.-]/g, '_').slice(-80); if (!/\.(bbl|bfl|txt)$/i.test(nome)) return json(r, 400, { erro: 'O arquivo da caixa-preta termina em .BBL ou .BFL.' });
    const pasta = path.join(d.dir(voo.id), 'caixa-preta'), destino = path.join(pasta, nome), parcial = destino + '.parcial'; fs.mkdirSync(pasta, { recursive: true });
    try {
      const dados = await corpo(q, MAIOR_CAIXA), x = conferirCaixa(lerCaixa(dados), voo);
      if (x?.erro) return json(r, 400, x); if (x?.duvida && busca.get('mesmo_assim') !== '1') return json(r, 409, x);
      fs.writeFileSync(parcial, dados); fs.renameSync(parcial, destino); return json(r, 200, d.voo(voo.id));
    } finally { fs.rmSync(parcial, { force: true }); }
  }

  const s = http.createServer(async (q, r) => {
    const { pathname: rota, searchParams: busca } = new URL(q.url, 'http://x');
    // Outro site aberto no mesmo navegador não pode ler os voos nem mexer neles.
    if (q.headers.host !== `127.0.0.1:${s.address()?.port}` || !['same-origin', 'none', undefined].includes(q.headers['sec-fetch-site'])) { r.writeHead(403); r.end(); return; }
    try {
      if (q.method === 'GET' && Object.hasOwn(ARQUIVOS, rota)) { const [f, tipo] = ARQUIVOS[rota]; r.writeHead(200, { 'Content-Type': tipo + '; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': REGRAS }); r.end(fs.readFileSync(new URL(f, import.meta.url))); return; }
      if (q.method === 'GET' && rota === '/ola') return json(r, 200, { diario: 1 });
      const d = de(busca);
      if (q.method === 'GET' && rota === '/voos') return json(r, 200, { tipos: TIPOS, voos: d.lista(), simulados: falsos.lista().length });
      const voo = d.voo(busca.get('id')); if (!voo) return json(r, 404, { erro: 'Este voo não existe.' });
      if (q.method === 'GET') {
        if (rota === '/voo') return json(r, 200, voo);
        if (rota === '/videos') return json(r, 200, videosDe(voo).map(({ arquivo, leve, ...v }) => ({ ...v, abre: !!arquivo, toca: !!leve })));
        if (rota === '/video') { const f = copiaDe(voo, busca.get('video')); return f ? mandarVideo(q, r, f) : json(r, 404, { erro: 'Não achei este vídeo.' }); }
        if (rota === '/papel') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(papel(voo)); return; }
      } else if (q.method === 'POST') {
        if (rota === '/caixa') return await guardarCaixa(q, r, d, voo, busca);
        if (q.headers['content-type'] !== 'application/json') return json(r, 400, { erro: 'Pedido estranho.' });
        const x = JSON.parse((await corpo(q, 100_000)).toString() || '{}');
        if (rota === '/ficha') { const f = d.salvar(voo.id, x); return json(r, f.erro ? 400 : 200, f); }
        if (rota === '/pdf') { const f = path.join(d.dir(voo.id), 'registro.pdf'); await fazerPdf(`http://127.0.0.1:${s.address().port}/papel?${new URLSearchParams({ id: voo.id, simulado: busca.get('simulado') ?? '0' })}`, f); abrir(f); return json(r, 200, { arquivo: f }); }
        if (rota === '/abrir') { const v = videosDoVoo(videos, voo).find((y) => y.id === x.video); if (!v?.arquivo) return json(r, 404, { erro: 'Não achei este vídeo.' }); abrir(v.arquivo); return json(r, 200, {}); }
      }
      json(r, 404, { erro: 'Pedido desconhecido.' });
    } catch (e) { if (!r.headersSent) json(r, 500, { erro: e.message }); else r.end(); }
  });
  s.listen(porta, '127.0.0.1'); return s;
}
