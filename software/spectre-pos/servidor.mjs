// Spectre: a página das Gravações. Só atende neste computador (127.0.0.1), não manda nada para fora e não apaga nada.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { abrirArquivo, corpo, deFora, json, mandarVideo } from '../spectre-diario/lib/web.mjs';
import { recorte } from './lib/achados.mjs';
import { Fila } from './lib/fila.mjs';
import { Acervo, nomeServe, prontos } from './lib/gravacoes.mjs';
import { lugarDe } from './lib/processo.mjs';

const ARQUIVOS = { '/': ['pagina.html', 'text/html'], '/pagina.css': ['pagina.css', 'text/css'], '/base.css': ['../spectre-diario/pagina.css', 'text/css'], '/pagina.js': ['pagina.js', 'text/javascript'] };
const REGRAS = "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";
const entre = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
/** Mostra o arquivo escolhido dentro da pasta dele. */
function mostrarNaPasta(f) { if (process.platform !== 'win32') return abrirArquivo(path.dirname(f)); spawn('explorer.exe', [`/select,"${f}"`], { stdio: 'ignore', detached: true, windowsVerbatimArguments: true }).on('error', () => {}).unref(); }

/** videos, voos: as pastas. celular: uma pasta no lugar do celular (testes). Devolve o servidor http, já escutando; .fila é a fila de trabalhos. */
export function servir({ porta, videos, voos, celular = null, fila = new Fila(), abrir = abrirArquivo, mostrar = mostrarNaPasta }) {
  const acervo = new Acervo(videos, voos), raiz = path.resolve(videos);

  /** Confere o pedido antes de pôr na fila. Devolve [título, pedido], ou o texto do erro. */
  function conferir(x) {
    if (!nomeServe(x.evento)) return 'O nome do evento só pode ter letras, números, espaço, ponto, traço e sublinhado.';
    if (x.tipo === 'copiar') return ['Copiar do celular', { tipo: 'copiar', raiz, evento: x.evento, ...(celular ? { de: celular } : {}) }];
    const v = acervo.uma(x.evento, x.id); if (!v) return 'Não achei esta gravação.';
    if (x.tipo === 'preparar') return ['Preparar ' + v.nome, { tipo: 'preparar', raiz, evento: x.evento, id: v.id }];
    if (x.tipo === 'procurar') return ['Procurar em ' + v.nome, { tipo: 'procurar', raiz, evento: x.evento, id: v.id }];
    if (x.tipo !== 'gerar') return 'Pedido desconhecido.';
    const t = x.trecho ?? null; if (t && !(entre(t.de, 0, 1e5) && entre(t.ate, 0, 1e5) && t.ate - t.de >= 0.5)) return 'O trecho precisa ter pelo menos meio segundo.';
    if (!entre(x.centro, 0, 1) || !entre(x.suave, 0.05, 3)) return 'Pedido estranho.';
    return ['Gerar ' + v.nome, { tipo: 'gerar', raiz, evento: x.evento, id: v.id, trecho: t && { de: t.de, ate: t.ate }, centro: x.centro, suave: x.suave, som: x.som === true }];
  }

  const s = http.createServer(async (q, r) => {
    const { pathname: rota, searchParams: busca } = new URL(q.url, 'http://x');
    if (deFora(q, s)) { r.writeHead(403); r.end(); return; }
    try {
      if (q.method === 'GET') {
        if (Object.hasOwn(ARQUIVOS, rota)) { const [f, tipo] = ARQUIVOS[rota]; r.writeHead(200, { 'Content-Type': tipo + '; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': REGRAS }); r.end(fs.readFileSync(new URL(f, import.meta.url))); return; }
        if (rota === '/ola') return json(r, 200, { gravacoes: 1 });
        if (rota === '/eventos') return json(r, 200, acervo.eventos());
        if (rota === '/fila') return json(r, 200, fila.lista());
        if (rota === '/gravacoes') { const l = await acervo.gravacoes(busca.get('evento')); return l ? json(r, 200, l) : json(r, 404, { erro: 'Este evento não existe.' }); }
        if (rota === '/video') { const v = acervo.uma(busca.get('evento'), busca.get('id')), f = v && lugarDe(acervo.pasta(busca.get('evento')), 'leve', v.id, '.mp4'); return f && fs.existsSync(f) ? mandarVideo(q, r, f) : json(r, 404, { erro: 'Não achei este vídeo.' }); }
        if (rota === '/recorte') { const v = acervo.uma(busca.get('evento'), busca.get('id')), f = v && recorte(acervo.pasta(busca.get('evento')), v.id, busca.get('qual')); if (!f) return json(r, 404, { erro: 'Não achei este recorte.' }); r.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' }); r.end(fs.readFileSync(f)); return; }
      } else if (q.method === 'POST') {
        if (q.headers['content-type'] !== 'application/json') return json(r, 400, { erro: 'Pedido estranho.' });
        const x = JSON.parse((await corpo(q, 10_000)).toString() || '{}');
        if (rota === '/trabalho') { const c = conferir(x); return typeof c === 'string' ? json(r, 400, { erro: c }) : json(r, 200, { id: fila.por(...c) }); }
        if (rota === '/tirar') return json(r, fila.tirar(x.id) ? 200 : 404, {});
        if (rota === '/abrir') {
          const v = acervo.uma(x.evento, x.id), p = v && prontos(v, acervo.pasta(x.evento)).find((y) => y.de === x.de && y.ate === x.ate), f = p && (x.qual === 'emPe' ? p.emPe : x.qual === 'deitado' ? p.deitado : p.deitado ?? p.emPe);
          if (!f) return json(r, 404, { erro: 'Não achei este vídeo.' }); (x.qual === 'pasta' ? mostrar : abrir)(f); return json(r, 200, {});
        }
      }
      json(r, 404, { erro: 'Pedido desconhecido.' });
    } catch (e) { if (!r.headersSent) json(r, 500, { erro: e.message }); else r.end(); }
  });
  s.fila = fila; s.on('close', () => fila.fechar()); s.listen(porta, '127.0.0.1'); return s;
}
