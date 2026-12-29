// A janela única: Voar, Diário e Gravações no mesmo lugar, o que trava com os motores ligados e quando ela se fecha.
//   node --test teste/janela.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Estacao } from '../pc/estacao.mjs';
import { Janela, enderecosDe } from '../pc/janela.mjs';
import { Navegador } from '../pc/visor.mjs';
import { Voo } from '../pc/voo.mjs';
import { pacotes } from '../pc/voo-simulado.mjs';
import { gravar } from '../../spectre-diario/teste/voo-de-teste.mjs';

const nova = (t) => { const p = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-janela-')); t.after(() => fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })); return p; };
const espera = async (f, oque, ms = 8000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 50)); } };
const drone = (voo, modo, agora = Date.now()) => { for (const p of pacotes({ v: 25, a: 0, mah: 0, pct: 100, lq: 100, dbm: -50, lat: -10, lon: -20, alt: 0, kmh: 0, rumo: 0, sats: 12, modo })) voo.bytes(p, agora); };
const estacao = (mais) => new Estacao({ portaCelular: 1, portaLocal: 1, ...mais });

/** A estação, a página dela e as outras partes de verdade ao lado, sem o Edge. */
async function abrir(t, porta, voos, mais = {}) {
  const est = estacao({ voo: mais.voo ?? null }), j = est.janela = new Janela({ estacao: est, voos, videos: path.join(voos, 'nada'), portaDiario: porta + 1, portaGravacoes: porta + 2, enderecos: () => [] });
  const nav = new Navegador(porta, { hevc: false, abrir: false, aoMedir() {}, tela: () => est.tela(), aoComando: (c) => est.comando(c), outras: (...a) => j.atender(...a) });
  t.after(() => { nav.fechar(); nav.servidor.closeAllConnections(); return j.fechar(); });
  const url = `http://127.0.0.1:${porta}`; await espera(async () => (await fetch(url + '/diario/voos').catch(() => null))?.status === 200, 'o Diário abriu ao lado'); await espera(async () => (await fetch(url + '/gravacoes/ola').catch(() => null))?.status === 200, 'as Gravações abriram ao lado');
  return { est, j, nav, url };
}

test('o Diário inteiro funciona na mesma janela, e outro site continua de fora', { timeout: 30_000 }, async (t) => {
  const voos = nova(t), { ids: [id] } = gravar({ pasta: voos, simulado: false }), { url } = await abrir(t, 6970, voos), J = { 'Content-Type': 'application/json' };
  const pagina = await fetch(url + '/diario/'); assert.equal(pagina.status, 200); assert.match(await pagina.text(), /Diário de voo/); assert.match(pagina.headers.get('content-security-policy'), /default-src 'self'/);
  const so = await fetch(url + '/diario', { redirect: 'manual' }); assert.equal(so.status, 302); assert.equal(so.headers.get('location'), '/diario/');
  assert.equal((await (await fetch(url + '/diario/voos')).json()).voos[0].id, id);
  assert.equal((await fetch(`${url}/diario/ficha?id=${id}`, { method: 'POST', headers: J, body: '{"piloto":"Ana","tipo":"lazer"}' })).status, 200); assert.equal((await (await fetch(`${url}/diario/voo?id=${id}`)).json()).ficha.piloto, 'Ana');
  assert.match(await (await fetch(url + '/gravacoes/')).text(), /<h1>Gravações/); assert.deepEqual(await (await fetch(url + '/gravacoes/eventos')).json(), []); assert.equal((await fetch(url + '/gravacoes', { redirect: 'manual' })).headers.get('location'), '/gravacoes/');
  for (const rota of ['/diario/', '/diario/voos', '/gravacoes/', '/gravacoes/fila', '/presenca']) assert.equal((await fetch(url + rota, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403, rota);
  assert.equal(await new Promise((r) => http.get({ host: '127.0.0.1', port: 6970, path: '/diario/voos', headers: { Host: 'mau.exemplo:6970' } }, (x) => { x.resume(); r(x.statusCode); })), 403, 'nome trocado por DNS');
  assert.deepEqual(await (await fetch(url + '/ola')).json(), { spectre: 1 });
});

test('motores ligados: o Diário trava e avisa quem está nele; 30 s sem sinal destravam, porque a última posição está lá', { timeout: 30_000 }, async (t) => {
  const voo = new Voo(), { est, j, url } = await abrir(t, 6973, nova(t), { voo }), ouviu = [];
  drone(voo, 'ACRO*'); assert.equal(est.tela().janela.livre, true);
  const fim = new AbortController(); t.after(() => fim.abort());
  (async () => { const r = (await fetch(url + '/presenca', { signal: fim.signal })).body.getReader(); for (;;) { const { value, done } = await r.read(); if (done) return; for (const m of Buffer.from(value).toString().matchAll(/data: (.*)\n\n/g)) ouviu.push(JSON.parse(m[1]).noAr); } })().catch(() => {});
  await espera(() => ouviu.length === 1, 'diz como está ao ligar'); drone(voo, 'ACRO'); j.passo(); await espera(() => ouviu.length === 2, 'avisa que armou'); j.passo(); assert.deepEqual(ouviu, [false, true]);
  assert.equal(est.tela().janela.livre, false); const p = await fetch(url + '/diario/', { redirect: 'manual' }); assert.equal(p.status, 302); assert.equal(p.headers.get('location'), '/'); assert.equal((await fetch(url + '/diario/voos')).status, 423); assert.equal((await fetch(url + '/gravacoes/fila')).status, 423);
  const agora = Date.now(); assert.equal(est.noAr(agora), true); assert.equal(est.noAr(agora + 25_000), true, 'pode ser só uma falha'); assert.equal(est.noAr(agora + 32_000), false); assert.equal(est.tela(agora + 32_000).janela.livre, true);
  drone(voo, 'ACRO', agora + 40_000); assert.equal(est.noAr(agora + 40_000), true, 'o sinal voltou');
});

test('fecha sozinha 10 s depois da última janela, mas nunca com um drone de verdade no ar', () => {
  let fechou = 0, tela = false; const voo = new Voo(), est = estacao({ voo }), T = Date.now(); est.diario = { gravando: false, pronto: false, erro: null };
  const j = est.janela = new Janela({ estacao: est, aoFechar: () => { fechou++; }, telaLigada: () => tela, enderecos: () => [] });
  j.passo(T + 50_000); assert.equal(fechou, 0, 'o Edge pode demorar para abrir'); tela = true; j.passo(T + 55_000); j.passo(T + 500_000); assert.equal(fechou, 0);
  tela = false; j.passo(T + 509_000); assert.equal(fechou, 0, 'trocando de parte'); est.diario.gravando = true; j.passo(T + 600_000); assert.equal(fechou, 0, 'voando sem janela: continua guardando');
  est.diario.pronto = true; j.passo(T + 609_000); assert.equal(fechou, 0); j.passo(T + 610_500); assert.equal(fechou, 1); j.passo(T + 620_000); assert.equal(fechou, 1, 'uma vez só');
  let aberta = true, cedo = 0; const r = new Janela({ estacao: estacao({}), aoFechar: () => { cedo++; }, telaLigada: () => aberta, enderecos: () => [] }); r.passo(T + 3000); aberta = false; r.passo(T + 12_000); assert.equal(cedo, 0); r.passo(T + 13_500); assert.equal(cedo, 1, 'aberta e fechada logo: não espera o minuto do começo');
  const s = estacao({}), k = s.janela = new Janela({ estacao: s, voos: 'x', aoFechar: () => { fechou++; }, enderecos: () => [] }); k.simular(true); s.diario = { gravando: true, pronto: false, fechar() {} }; k.passo(Date.now() + 61_000); assert.equal(fechou, 2, 'voo inventado não segura a janela'); k.simular(false);
});

test('drone simulado liga e desliga pela janela, com os voos à parte; nunca por cima de um de verdade', async (t) => {
  const voos = nova(t), est = estacao({}), j = est.janela = new Janela({ estacao: est, voos, enderecos: () => [] }), deVerdade = est.marcas = { lista: [], erro: null, marcar() {} };
  assert.equal(est.tela().janela.simulado, false); assert.equal(est.comando({ acao: 'simular', ligar: 'sim' }), false); assert.equal(est.comando({ acao: 'simular', ligar: true }), true); assert.equal(est.comando({ acao: 'simular', ligar: true }), true, 'duas vezes não estraga');
  await espera(() => est.tela().voo?.contato, 'o drone inventado fala'); assert.equal(est.tela().voo.simulado, true); assert.equal(est.tela().janela.simulado, true);
  est.marcar(); await espera(() => fs.existsSync(path.join(voos, 'simulados', 'marcas.jsonl')), 'a marca foi para os simulados'); assert.equal(fs.existsSync(path.join(voos, 'marcas.jsonl')), false);
  assert.equal(est.comando({ acao: 'simular', ligar: false }), true); assert.equal(est.voo, null); assert.equal(est.tela().voo, null); assert.equal(est.marcas, deVerdade);
  est.voo = new Voo(); drone(est.voo, 'ACRO*'); assert.equal(est.comando({ acao: 'simular', ligar: true }), false); assert.equal(est.voo.medir(Date.now()).simulado, false);
  assert.equal(estacao({}).comando({ acao: 'simular', ligar: true }), false, 'sem a janela única, não existe');
});

test('copiloto liga e desliga pela janela, e não aparece se não estiver instalado', async () => {
  const chamadas = [], falso = { ligar() { chamadas.push('ligar'); }, fechar() { chamadas.push('fechar'); }, estado: () => ({ texto: 'Copiloto ouvindo', ruim: false, ouvindo: true }) };
  const est = estacao({}), j = est.janela = new Janela({ estacao: est, copiloto: { instalado: async () => true, criar: () => falso }, enderecos: () => [] }); await new Promise(setImmediate);
  assert.equal(est.tela().janela.copiloto, false); assert.equal(est.comando({ acao: 'ouvir', ligar: true }), true); assert.equal(est.tela().copiloto.ouvindo, true); assert.equal(est.tela().janela.copiloto, true);
  est.comando({ acao: 'ouvir', ligar: true }); assert.equal(est.comando({ acao: 'ouvir', ligar: false }), true); assert.equal(est.tela().copiloto, null); assert.deepEqual(chamadas, ['ligar', 'fechar']);
  const sem = estacao({}); sem.janela = new Janela({ estacao: sem, copiloto: { instalado: async () => false, criar: () => falso }, enderecos: () => [] }); await new Promise(setImmediate);
  assert.equal(sem.tela().janela.copiloto, null); assert.equal(sem.comando({ acao: 'ouvir', ligar: true }), false);
});

test('mostra o endereço para digitar no celular, e não procura de novo durante o voo', () => {
  const v4 = (address, internal = false) => ({ family: 'IPv4', address, internal });
  assert.deepEqual(enderecosDe({ 'vEthernet (WSL (Hyper-V firewall))': [v4('198.51.100.1')], Ethernet: [v4(['169', '254', '3', '4'].join('.'))], 'Loopback Pseudo-Interface 1': [v4('127.0.0.1', true)], WiFi: [{ family: 'IPv6', address: 'fe80::1' }, v4('192.0.2.10')] }), ['192.0.2.10']);
  let leu = 0; const voo = new Voo(), est = estacao({ voo }), T = Date.now(), j = est.janela = new Janela({ estacao: est, enderecos: () => { leu++; return ['192.0.2.10']; } });
  j.passo(T); assert.deepEqual(est.tela(T).janela.enderecos, ['192.0.2.10']); j.passo(T + 1000); est.tela(T + 1000); assert.equal(leu, 1); j.passo(T + 11_000); assert.equal(leu, 2);
  drone(voo, 'ACRO', T + 30_000); for (let k = 30_000; k < 50_000; k += 250) { drone(voo, 'ACRO', T + k); j.passo(T + k); } assert.equal(leu, 2, 'ler a rede leva de 5 a 13 ms: no ar, atrasaria a imagem');
});
