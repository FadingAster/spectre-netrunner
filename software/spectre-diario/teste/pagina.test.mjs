// A página do Diário num Edge escondido, o PDF e a ligação com a estação.   node --test teste/pagina.test.mjs   (Windows)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { abrirEdge, EDGE } from '../../spectre-camera-teste/teste/edge.mjs';
import { servir } from '../servidor.mjs';
import { Marcas } from '../lib/marcas.mjs';
import { Diario } from '../lib/voos.mjs';
import { gravar, VOLTA } from './voo-de-teste.mjs';

const pular = !fs.existsSync(EDGE) && 'sem o Edge', AQUI = path.dirname(fileURLToPath(import.meta.url));
const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-pagina-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })); return p; };
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 50)); } };
async function abrir(t, porta, voos, mais = {}) { const abertos = [], s = servir({ porta, voos, videos: path.join(voos, 'nada'), abrir: (f) => abertos.push(f), ...mais }); await new Promise((r) => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); }); return { url: `http://127.0.0.1:${porta}`, abertos }; }

test('o servidor recusa outro site, outro nome de computador, voo inexistente e arquivo estranho', async (t) => {
  const voos = nova(t), { ids: [id] } = gravar({ pasta: voos, simulado: false }), { url } = await abrir(t, 6901, voos), q = `?id=${id}`, J = { 'Content-Type': 'application/json' };
  const cod = async (rota, o) => (await fetch(url + rota, o)).status;
  assert.equal(await cod('/voos', { headers: { 'Sec-Fetch-Site': 'cross-site' } }), 403); assert.equal(await cod('/voos', { headers: { 'Sec-Fetch-Site': 'same-site' } }), 403);
  assert.equal(await new Promise((r) => http.get({ host: '127.0.0.1', port: 6901, path: '/voos', headers: { Host: 'mau.exemplo:6901' } }, (x) => { x.resume(); r(x.statusCode); })), 403, 'nome trocado por DNS');
  assert.equal(await cod('/voo?id=../../x'), 404); assert.equal(await cod('/voo'), 404); assert.equal(await cod('/../servidor.mjs'), 404); assert.equal(await cod('/voo?simulado=1&id=' + id), 404, 'um voo real não aparece entre os simulados');
  assert.equal(await cod('/ficha' + q, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"piloto":"a","tipo":"lazer"}' }), 400); assert.equal(await cod('/ficha' + q, { method: 'POST', headers: J, body: '{"tipo":"lazer"}' }), 400); assert.equal(await cod('/ficha' + q, { method: 'POST', headers: J, body: '{"piloto":"a","tipo":"lazer"}' }), 200);
  const log = 'H Product:Blackbox flight data recorder by Nicholas Sherlock\nH Log start datetime:2020-01-01T00:00:00.000+00:00\n', B = { method: 'POST', body: log }; assert.equal(await cod(`/caixa${q}&nome=LOG1.BFL`, B), 409); assert.equal(await cod(`/caixa${q}&nome=x.exe`, B), 400); assert.equal(await cod(`/caixa${q}&nome=a.bfl`, { method: 'POST', body: 'foto' }), 400);
  assert.equal(await cod(`/caixa${q}&mesmo_assim=1&nome=${encodeURIComponent('../../LOG1.BFL')}`, B), 200); assert.deepEqual(fs.readdirSync(path.join(voos, id, 'caixa-preta')), ['LOG1.BFL']);
});

test('na página: escolhe o voo, preenche, salva e gera o PDF', { skip: pular, timeout: 90_000 }, async (t) => {
  const voos = nova(t); gravar({ pasta: voos, simulado: false, ate: 2 * VOLTA + 5000 }); const { url, abertos } = await abrir(t, 6902, voos), e = await abrirEdge(url + '/', 6912); t.after(() => e.fechar());
  await espera(() => e.v(`document.querySelectorAll('.item').length === 2 && !!document.querySelector('.mapa')`), 'a lista e o mapa'); assert.match(await e.texto('#resumo'), /^2 voos, .* 2 para completar$/);
  const por = (n, v) => e.v(`(()=>{const c=document.querySelector('[name=${n}]');c.value=${JSON.stringify(v)};c.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await e.clicar('form .botao.cheio'); await espera(async () => /Falta dizer quem pilotou/.test(await e.texto('#recado')), 'pede o piloto'); assert.equal(await e.v(`document.activeElement.name`), 'piloto');
  assert.equal(await e.ve('[name=problema]'), false); await e.v(`document.querySelector('[name=teveProblema][value="1"]').click()`); assert.equal(await e.ve('[name=problema]'), true, 'teve problema: abre a descrição');
  await por('piloto', 'Ana <b>'); await por('problema', 'Hélice trincou'); await e.v(`document.querySelector('[name=assinar]').click()`);
  await e.v(`document.querySelector('form').requestSubmit()`); await espera(async () => (await e.texto('#recado')) === 'Voo salvo.', 'salvou'); assert.match(await e.texto('#resumo'), /1 para completar$/); assert.equal(await e.v(`document.querySelector('[name=piloto]').value`), 'Ana <b>'); assert.equal(await e.v(`document.querySelectorAll('form b b, #lista b').length`), 0);
  await e.v(`document.querySelector('[data-faz=pdf]').click()`); await espera(() => abertos.length === 1, 'o PDF abriu', 45_000); const pdf = fs.readFileSync(abertos[0]); assert.equal(pdf.subarray(0, 5).toString(), '%PDF-'); if (process.env.SPECTRE_FOTOS) fs.copyFileSync(abertos[0], path.join(process.env.SPECTRE_FOTOS, 'registro.pdf'));
  // O segundo voo já vem com o nome do piloto.
  await e.v(`document.querySelectorAll('.item')[1].click()`); await espera(() => e.v(`document.querySelectorAll('.item')[1].getAttribute('aria-current') === 'true' && document.querySelector('[name=piloto]').value === 'Ana <b>' && document.querySelector('[name=problema]').value === ''`), 'sugestão');
  assert.deepEqual(e.erros, []);
});

test('os momentos marcados aparecem no mapa; clicar em um mostra aquele instante, e ele fica', { skip: pular, timeout: 40_000 }, async (t) => {
  const voos = nova(t), { ids: [id] } = gravar({ pasta: voos, simulado: false }), { inicio } = new Diario(voos).voo(id), m = new Marcas(voos); for (const s of [42, 75]) await m.marcar({ t: inicio + s * 1000, cel: null, filmando: false });
  const { url } = await abrir(t, 6906, voos), e = await abrirEdge(url + '/', 6916); t.after(() => e.fechar());
  await espera(() => e.v(`document.querySelectorAll('.mapa .momento').length === 2`), 'as marcas no mapa'); assert.equal(await e.v(`[...document.querySelectorAll('[data-momento]')].map((b) => b.textContent).join()`), '0:42,1:15');
  await e.v(`document.querySelectorAll('[data-momento]')[1].click()`); assert.match(await e.texto('[data-instante]'), /^1:15/); assert.equal(await e.v(`document.querySelectorAll('.cursor:not([hidden])').length`), 5);
  await e.mouse(400, 20); await e.mouse(420, 30); assert.match(await e.texto('[data-instante]'), /^1:15/, 'mexer o mouse não apaga'); if (process.env.SPECTRE_FOTOS) await e.foto(path.join(process.env.SPECTRE_FOTOS, 'diario-marcas.png'));
  await e.v(`document.querySelectorAll('[data-momento]')[1].click()`); assert.match(await e.texto('[data-instante]'), /^Passe o mouse/, 'clicar de novo solta'); assert.match(await e.texto('.rola'), /0:42Momento marcado/); assert.deepEqual(e.erros, []);
});

test('o mouse mostra o mesmo instante no mapa e nos gráficos', { skip: pular, timeout: 40_000 }, async (t) => {
  const voos = nova(t); gravar({ pasta: voos, simulado: false }); const { url } = await abrir(t, 6903, voos), e = await abrirEdge(url + '/', 6913); t.after(() => e.fechar());
  await espera(() => e.v(`!!document.querySelector('[data-grafico=alt]')`), 'os gráficos'); await e.v(`document.querySelector('[data-grafico=alt]').scrollIntoView({block:'center'})`);
  const r = JSON.parse(await e.v(`JSON.stringify(document.querySelector('[data-grafico=alt]').getBoundingClientRect())`)); await e.mouse(r.x + r.width / 2, r.y + r.height / 2); await espera(async () => /^1:0\d .*Altura 25 m/.test((await e.texto('[data-instante]')).replace(/\s+/g, ' ')), 'o instante do meio');
  assert.equal(await e.v(`document.querySelectorAll('.cursor:not([hidden])').length`), 5); await e.mouse(20, 20); await espera(() => e.v(`document.querySelectorAll('.cursor:not([hidden])').length === 0`), 'some ao sair'); assert.deepEqual(e.erros, []);
});

test('a estação guarda o voo sozinha; a tecla D só vale no chão', { skip: pular, timeout: 60_000 }, async (t) => {
  const voos = nova(t), P = 6920, rx = spawn(process.execPath, [path.join(AQUI, '../../spectre-camera-teste/pc/receber.mjs'), '--visor', 'navegador', '--sem-video', '--comandos', '--elrs', 'simulado', '--voos', voos, '--porta', String(P)], { stdio: ['ignore', 'pipe', 'pipe'] }); let texto = ''; rx.stdout.on('data', (d) => { texto += d; }); t.after(() => rx.kill());
  await espera(() => texto.includes('Tela do receptor'), 'a estação abriu'); const e = await abrirEdge(`http://127.0.0.1:${P + 3}/`, 6914); t.after(() => e.fechar());
  await espera(() => e.v(`!!document.querySelector('[data-acao=diario]:not([hidden])')`), 'a tecla do Diário'); assert.equal(await e.v(`document.querySelector('[data-acao=diario]').disabled`), false, 'no chão'); if (process.env.SPECTRE_FOTOS) await e.foto(path.join(process.env.SPECTRE_FOTOS, 'estacao-diario.png'));
  const pasta = path.join(voos, 'simulados'); await espera(() => fs.existsSync(pasta) && fs.readdirSync(pasta).length === 1, 'o voo começou a ser guardado', 20_000); await espera(() => e.v(`document.querySelector('[data-acao=diario]').disabled`), 'no ar a tecla não vale');
  const manda = await e.v(`fetch('/comando',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"acao":"diario"}'}).then((r)=>r.status)`); assert.equal(manda, 400);
  await new Promise((r) => setTimeout(r, 3000)); const l = fs.readFileSync(path.join(pasta, fs.readdirSync(pasta)[0], 'voo.jsonl'), 'utf8').trim().split('\n'); assert.ok(l.length > 5, 'escreve enquanto voa'); assert.equal(JSON.parse(l[0]).simulado, true); assert.deepEqual(fs.readdirSync(voos), ['simulados'], 'nada inventado entre os voos de verdade'); assert.deepEqual(e.erros, []);
});
