// A tela da estação num Edge escondido, com um celular falso respondendo.  node --test teste/tela.test.mjs  (Windows)
// SPECTRE_FOTOS=<pasta> guarda uma imagem de cada estado.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Estacao } from '../pc/estacao.mjs';
import { Navegador } from '../pc/visor.mjs';
import { Celular, ate } from './celular-falso.mjs';
import { abrirEdge, EDGE } from './edge.mjs';

const pular = !fs.existsSync(EDGE) && 'sem o Edge', FOTOS = process.env.SPECTRE_FOTOS;
let cel, est, nav, e;
const espera = async (f, oque = String(f), ms = 4000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('não aconteceu: ' + oque); await new Promise((r) => setTimeout(r, 40)); } };
const foto = async (n) => { if (FOTOS) await e.foto(path.join(FOTOS, n + '.png')); };
const aberta = () => e.v("document.body.classList.contains('aberta')");
const marcado = (campo) => e.v(`[...document.querySelectorAll('.ajuste[data-ajuste=${campo}] .on')].map(b=>b.textContent).join()`);
const tecla = (campo) => e.texto(`[data-seguinte=${campo}] small`), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
// O que está à vista: caixas que se cruzam e textos cortados.
const caixas = (s) => e.v(`[...document.querySelectorAll(${JSON.stringify(s)})].filter(x=>x.checkVisibility()).map(x=>{const r=x.getBoundingClientRect();return{n:x.className.baseVal??x.className,x:r.left,y:r.top,X:r.right,Y:r.bottom}})`);
const cruza = (l) => { const m = []; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (l[i].x < l[j].X - 0.5 && l[j].x < l[i].X - 0.5 && l[i].y < l[j].Y - 0.5 && l[j].y < l[i].Y - 0.5) m.push(l[i].n + ' x ' + l[j].n); return m; };
/** Linhas da conferência em que o nome encosta no número. */
const encostado = () => e.v(`[...document.querySelectorAll('.conferir>div')].filter(c=>c.checkVisibility()).filter(c=>{const r=document.createRange();r.selectNodeContents(c.firstChild);return c.querySelector('b').getBoundingClientRect().left-r.getBoundingClientRect().right<8}).map(c=>c.textContent)`);
const cortado = () => e.v(`(()=>{const m=[];for(const c of document.querySelectorAll('.tecla,.cx,.linha,.ajuste,.conferir>div,.modulo,.vidro,.ajustes,.pes button')){if(!c.checkVisibility())continue;const r=c.getBoundingClientRect();for(const f of c.querySelectorAll('*')){if(!f.checkVisibility())continue;const q=f.getBoundingClientRect();if(q.width&&(q.left<r.left-1||q.right>r.right+1||q.bottom>r.bottom+1))m.push(c.className+': '+f.textContent)}if(c.scrollWidth>c.clientWidth+1)m.push('largo '+c.className+': '+c.textContent)}for(const t of document.querySelectorAll('.anel text')){if(t.checkVisibility()&&t.getBBox().width>76)m.push('anel: '+t.textContent)}for(const l of document.querySelectorAll('.linha,.ajuste,.conferir>div')){if(!l.checkVisibility()||l.children.length<2)continue;const[a,b]=[...l.children].map(x=>x.getBoundingClientRect());if(a.right>b.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1)m.push('encosta '+l.textContent)}return m})()`);

before(async () => {
  if (pular) return;
  cel = await Celular.abrir(6830, 6831, { gravando: true }); // já estava gravando quando a estação abriu
  est = new Estacao({ portaCelular: 6830, portaLocal: 6831, diario: { pronto: false, erro: null, fechar() {} }, abrirDiario() {}, marcas: { lista: [], erro: null, marcar() {} } }); /* todas as teclas, para conferir se cabem */ await est.abrir();
  nav = new Navegador(6833, { hevc: false, abrir: false, aoMedir() {}, tela: () => est.tela(), aoComando: (c) => est.comando(c) });
  e = await abrirEdge('http://127.0.0.1:6833/', 6839);
  await espera(() => e.ve('.rec'), 'a tela apareceu');
});
after(async () => { if (pular) return; await e.fechar(); nav.fechar(); est.fechar(); cel.fechar(); });

test('voando: gravação e os quatro números sempre visíveis, sem as teclas', { skip: pular }, async () => {
  await espera(async () => /^00:0\d$/.test(await e.texto('.rec [data-tempo]')), 'tempo de gravação');
  assert.equal(await e.texto('.rec small'), '4K 30');
  assert.deepEqual(await e.v("[...document.querySelectorAll('.status .linha')].filter(x=>x.checkVisibility()).map(x=>x.textContent)"), ['Vídeo—', 'Celular34 °C', 'Espaço212 GB', 'Perdidos0']);
  assert.equal(await e.ve('.teclas'), false); assert.equal(await e.ve('.aviso'), false); assert.deepEqual(await cortado(), []);
  await foto('1-voando');
});

test('G com o celular já gravando: o primeiro toque para', { skip: pular }, async () => {
  await e.tecla('g'); await ate(() => !cel.gravando); await espera(async () => (await e.texto('.rec [data-tempo]')) === 'Sem gravar', 'mostra que parou');
  await e.tecla('g'); await ate(() => cel.gravando); await espera(async () => /^00:0/.test(await e.texto('.rec [data-tempo]')), 'mostra que grava');
});

test('tecla segurada não liga e desliga; Ctrl+tecla não é comando', { skip: pular }, async () => {
  for (let i = 0; i < 6; i++) await e.comando('Input.dispatchKeyEvent', { type: 'keyDown', key: 'g', autoRepeat: true });
  const antes = { ...cel.ajustes };
  await e.tecla('g', { modifiers: 2 }); await e.tecla('c', { modifiers: 2 }); await e.tecla('b', { modifiers: 2 });
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(cel.gravando, true); assert.deepEqual(cel.ajustes, antes);
});

test('o mouse mostra as teclas, elas mudam os ajustes e somem sozinhas', { skip: pular }, async () => {
  await e.mouse(300, 300); await e.mouse(400, 320); assert.equal(await e.ve('.teclas'), true);
  await e.clicar('[data-seguinte=foco]'); await ate(() => cel.ajustes.foco === 'longe'); await espera(async () => (await tecla('foco')) === 'Longe', 'foco na tecla');
  await e.clicar('[data-seguinte=cor]'); await ate(() => cel.ajustes.cor === 'travada');
  await e.clicar('[data-volume="10"]'); await ate(() => cel.ajustes.vol === '60'); await espera(async () => (await e.texto('[data-vol]')) === '60%', 'volume mostrado');
  await foto('2-teclas'); assert.deepEqual(await cortado(), []); assert.deepEqual(cruza(await caixas('.tecla, .placa, .volume')), []);
  await espera(async () => !(await e.ve('.teclas')), 'as teclas sumiram', 5000); assert.equal(await e.v("getComputedStyle(document.body).cursor"), 'none');
});

test('Tab abre o painel sem nada por cima do vídeo; J abre os ajustes; Esc fecha um de cada vez', { skip: pular }, async () => {
  await e.tecla('Tab'); assert.equal(await aberta(), true); assert.equal(await e.ve('.teclas'), true); assert.equal(await e.ve('.vidro'), false);
  const l = await caixas('#quadro, .modulo, .teclas'); assert.deepEqual([l[0].x, l[0].y, l[0].X, l[0].Y], [288, 16, 1264, 565]); assert.equal(l.length, 4); assert.deepEqual(cruza(l), []);
  assert.equal(await e.texto('.cabeca small'), 'sem dados'); assert.equal(await e.texto('.modulo [data-status=drone] [data-v]'), '—', 'sem ELRS, mostrador sem número'); await foto('3-painel');
  await e.tecla('j'); assert.equal(await e.ve('.ajustes'), true); assert.equal(await e.texto('.ajustes h2 span'), 'Ainda não', 'sem vídeo chegando'); assert.equal(await e.v("[...document.querySelectorAll('.conferir .falta')].map(x=>x.dataset.confere).join()"), 'sinal');
  await e.clicar('.ajuste [data-valor="1080"]'); await ate(() => cel.ajustes.quali === '1080');
  await e.tecla('b'); await ate(() => cel.ajustes.borrao === '60'); await espera(async () => (await marcado('borrao')) === '1/60', 'borrão marcado');
  assert.deepEqual(await cortado(), []); await foto('4-ajustes');
  await e.tecla('Escape'); assert.equal(await e.ve('.ajustes'), false); assert.equal(await aberta(), true); await e.tecla('Escape'); assert.equal(await aberta(), false);
  assert.deepEqual(await e.v("(()=>{const r=document.querySelector('#quadro').getBoundingClientRect();return[r.left,r.top,r.width,r.height]})()"), [0, 0, 1280, 720]);
});

test('vídeo de pilotar: quadros, formato, parar e reiniciar; o que pode cegar quem pilota pede dois cliques', { skip: pular }, async () => {
  const bt = (a) => e.texto('.piloto [data-acao=' + a + ']'), clica = (a) => e.clicar('.piloto [data-acao=' + a + ']');
  assert.equal(await e.ve('.piloto'), false); await e.tecla('j'); assert.equal(await e.ve('.piloto'), true); assert.equal(await aberta(), false, 'os ajustes também abrem com o vídeo inteiro');
  await e.clicar('.piloto [data-valor="120"]'); await ate(() => cel.ajustes.fps === '120'); await espera(async () => (await marcado('fps')) === '120', '120 marcado');
  await e.clicar('.piloto [data-valor=h265]'); await ate(() => cel.ajustes.formato === 'h265'); await espera(async () => (await marcado('formato')) === 'H.265', 'H.265 marcado');
  assert.equal(await marcado('pontos'), 'Mostrar'); await e.clicar('.piloto [data-ajuste=pontos] [data-valor="0"]'); await espera(async () => (await marcado('pontos')) === 'Esconder' && !est.comPontos, 'pontos escondidos'); await e.tecla('p'); await espera(async () => (await marcado('pontos')) === 'Mostrar' && est.comPontos, 'a tecla P mostra de novo');
  cel.extra.trocando = '1'; await espera(async () => (await marcado('fps')) === '' && await e.v("!!document.querySelector('.piloto [data-valor=\"120\"].indo')"), 'mostra que está trocando'); delete cel.extra.trocando;
  await clica('video'); await clica('video'); await pausa(200); assert.equal(await bt('video'), 'Confirma?'); assert.equal(cel.ajustes.piloto, '1', 'um clique duplo sem querer não para');
  assert.deepEqual(await cortado(), []); await foto('8-piloto');
  await espera(async () => (await bt('video')) === 'Parar vídeo', 'desiste sozinho', 5000); assert.equal(cel.ajustes.piloto, '1');
  await clica('video'); await pausa(500); await clica('video'); await ate(() => cel.ajustes.piloto === '0'); await espera(async () => (await e.texto('.aviso')) === 'Vídeo de pilotar parado' && (await bt('video')) === 'Ligar vídeo', 'parado');
  await clica('video'); await ate(() => cel.ajustes.piloto === '1');
  await clica('reiniciar'); await pausa(500); assert.equal(cel.reinicios, 0); await clica('reiniciar'); await ate(() => cel.reinicios === 1);
  await espera(async () => (await e.texto('.aviso')) === 'Reiniciando o app do celular', 'reiniciando');
  await e.tecla('Escape'); await espera(async () => !(await e.ve('.aviso')), 'sem aviso');
});

test('o foco diz que é da filmagem, mostra o digitado no celular e, gravando, onde a lente parou', { skip: pular }, async () => {
  const nota = (x) => espera(async () => (await e.texto('[data-nota]')) === x, x);
  cel.ajustes.foco = '2.5'; await nota('foco em 2,5 m'); assert.equal(await marcado('foco'), ''); assert.equal(await tecla('foco'), '2,5 m');
  await e.tecla('f'); await ate(() => cel.ajustes.foco === 'auto'); await nota('');
  cel.extra.lente = '8.6'; await nota('lente em 8,6 m'); cel.extra.lente = 'inf'; await nota('lente no infinito'); await e.tecla('j'); assert.deepEqual(await cortado(), []); await e.tecla('j'); delete cel.extra.lente; await nota('');
  assert.match(await e.texto('.ajustes h3'), /^Filmagem \(não muda esta imagem\)/);
});

test('T troca a câmera que filma: a da frente ou a do chão', { skip: pular }, async () => {
  if (!cel.gravando) { await e.tecla('g'); await ate(() => cel.gravando); }
  await espera(async () => (await tecla('filma')) === 'Frente' && (await e.texto('.rec small')) === '4K 30', 'começa na da frente');
  await e.tecla('t'); await ate(() => cel.ajustes.filma === 'chao'); await espera(async () => (await tecla('filma')) === 'Chão' && (await e.texto('.rec small')) === '4K 30 chão', 'diz que filma o chão');
  assert.deepEqual(await cortado(), []); await foto('9-chao');
  await e.tecla('j'); assert.equal(await marcado('filma'), 'Chão'); assert.deepEqual(await cortado(), []); await foto('10-chao-ajustes'); await e.tecla('j');
  await e.tecla('t'); await ate(() => cel.ajustes.filma === 'frente');
  cel.extra.chao = '0'; await espera(() => e.v("document.querySelector('[data-seguinte=filma]').disabled"), 'sem câmera de zoom, apagada'); await e.tecla('t'); await pausa(300); assert.equal(cel.ajustes.filma, 'frente'); delete cel.extra.chao; await espera(() => e.v("!document.querySelector('[data-seguinte=filma]').disabled"), 'a tecla voltou');
});

test('o que o celular não aceita fica apagado e não manda nada', { skip: pular }, async () => {
  cel.extra.borrao_falha = 'nao_aceita'; await espera(() => e.v("!!document.querySelector('.ajustes .nao-aceita')"), 'apagado'); const antes = cel.ajustes.borrao;
  await e.tecla('b'); await e.v("document.querySelector('.ajuste[data-ajuste=borrao] [data-valor=\"250\"]').click()"); await new Promise((r) => setTimeout(r, 300));
  assert.equal(cel.ajustes.borrao, antes); delete cel.extra.borrao_falha;
});

test('calor e falta de contato: o aviso certo, na cor certa, e os números velhos somem', { skip: pular }, async () => {
  Object.assign(cel.extra, { termico: '3', calor: 'filme_menor', bat_c: '43.0' });
  await espera(async () => (await e.texto('.aviso')) === 'Esquentou: filmagem reduzida' && await e.ve('.aviso'), 'aviso de calor'); assert.equal(await e.v("document.querySelector('.status [data-status=celular]').classList.contains('ruim')"), true); await foto('4-calor');
  assert.deepEqual(cruza(await caixas('.aviso, .vidro, .rec')), []);
  cel.extra.termico = '5'; await espera(async () => (await e.texto('.aviso')).endsWith('POUSE'), 'pouse'); assert.equal(await e.v("document.querySelector('.aviso').classList.contains('grave')"), true); await foto('5-pouse');
  cel.mudo = true; await espera(async () => (await e.texto('.aviso')).startsWith('Sem contato com o celular. A gravação continua'), 'sem contato');
  assert.equal(await e.texto('.status [data-status=celular] b'), '—'); assert.equal(await e.texto('.rec [data-tempo]'), '--:--'); await foto('6-sem-contato');
  cel.mudo = false; Object.assign(cel.extra, { termico: '0', bat_c: '34.0' }); delete cel.extra.calor; await espera(async () => !(await e.ve('.aviso')), 'volta ao normal');
});

test('página recarregada em voo volta com o estado certo, e nada deu erro', { skip: pular }, async () => {
  await e.comando('Page.reload'); await espera(async () => /^00:\d\d$/.test(await e.texto('.rec [data-tempo]')), 'voltou gravando'); assert.equal(cel.gravando, true); assert.deepEqual(e.erros, []);
});

const NO_AR = { simulado: true, visto: true, contato: true, lq: 100, dbm: -104, armado: true, modo: 'STAB', v: 25.2, celula: 4.2, mah: 1100, bateria: '', altura: 120, velocidade: 142, sats: 14, distancia: 1180, direcao: 90, proa: 45, voando: 754 };
const sem = async () => { est.voo = null; await espera(async () => !(await e.ve('.simulado')), 'sem ELRS, some'); if (await e.ve('.ajustes')) await e.tecla('j'); if (await aberta()) await e.tecla('Tab'); };

test('com o ELRS: mostradores certos nas duas vistas, nada encavalado nem cortado', { skip: pular }, async () => {
  let voo = NO_AR; est.voo = { medir: () => voo }; est.marcas.lista = Array.from({ length: 12 }, () => ({ t: Date.now() + 500, filmando: true, cel: 1 })); // já conta como marca velha quando o teste olha
  const v = (id, onde = '.vidro') => e.v(`[...document.querySelectorAll('${onde} [data-status=${id}] :is([data-v],[data-u])')].map(x=>x.textContent).join('|')`);
  try {
    await espera(async () => (await v('drone')) === '25,2|V', 'bateria'); assert.equal(await v('controle'), '100|%'); assert.equal(await v('distancia'), '1180|m'); assert.equal(await v('velocidade'), '142|km/h'); assert.equal(await v('modo'), 'Nivelado|'); assert.equal(await v('tempo'), '12:34|'); assert.equal(await e.texto('.simulado'), 'Drone simulado');
    const aVista = '.rec, .simulado, .vidro, .aviso, .teclas, .ajustes';
    await espera(async () => !(await e.ve('.teclas')), 'sem teclas', 5000); assert.deepEqual(cruza(await caixas(aVista)), []); assert.deepEqual(await cortado(), []);
    assert.equal(await e.texto('.vidro [data-alcance]'), '2 km'); const alvo = await e.v("document.querySelector('.vidro [data-alvo]').getAttribute('transform')"); assert.equal(alvo, 'translate(75.7 50.0) rotate(45)', 'a leste, um pouco além do meio');
    voo = { ...NO_AR, bussola: 200 }; await espera(async () => (await e.v("document.querySelector('.vidro [data-alvo]').getAttribute('transform')")).endsWith('rotate(200)'), 'a seta segue o nariz, não o GPS'); voo = { ...NO_AR, proa: null, bussola: 200 }; await pausa(400); assert.equal(await e.v("document.querySelector('.vidro [data-seta]').style.display"), '', 'parado no ar, a seta continua');
    voo = { ...NO_AR, contato: false, lq: null, dbm: null }; await espera(async () => (await e.texto('.aviso')) === 'Drone sem sinal do controle', 'sem sinal'); assert.equal(await v('controle'), 'sem|sinal'); assert.equal(await e.v("document.querySelector('.vidro [data-status=controle]').classList.contains('pior')"), true); assert.deepEqual(cruza(await caixas(aVista)), []); await foto('9-drone-sem-sinal');
    voo = { ...NO_AR, direcao: null, distancia: null, proa: null }; await espera(async () => (await v('distancia')) === '—|', 'sem partida'); assert.equal(await e.v("document.querySelector('.vidro [data-alvo]').style.display"), 'none', 'radar não inventa posição');
    voo = { ...NO_AR, bussola: 223 }; await e.mouse(500, 300); await e.mouse(520, 310); await e.tecla('j'); await espera(async () => (await e.texto('.ajustes h2 span')) === 'No ar' && (await e.texto('[data-confere=bussola] b')) === '223° sudoeste', 'ajustes'); assert.equal(await e.ve('.teclas'), true); assert.deepEqual(await cortado(), []); assert.deepEqual(await encostado(), []); await foto('15-voando-ajustes'); assert.deepEqual(cruza(await caixas(aVista)), []); await e.tecla('j');
    await e.tecla('Tab'); await espera(async () => (await v('distancia', '.modulo')) === '1180|m', 'painel'); const l = await caixas('#quadro, .modulo, .teclas'); assert.deepEqual(cruza(l), []); assert.ok(l.every((c) => c.x >= 0 && c.y >= 0 && c.X <= 1280 && c.Y <= 720)); assert.deepEqual(await cortado(), []); assert.equal(await e.texto('[data-acao=marcar] small'), '12 marcas'); await foto('10-drone-painel');
    voo = { ...NO_AR, modo: '!FS!' }; await espera(async () => (await v('modo', '.modulo')) === 'Falha|', 'falha'); assert.deepEqual(await cortado(), []); await foto('11-drone-emergencia');
    voo = { ...NO_AR, modo: 'HOR' }; await espera(async () => (await v('modo', '.modulo')) === 'Horizonte|', 'horizonte'); assert.deepEqual(await cortado(), []);
  } finally { await sem(); }
});

test('a vista troca sozinha: no chão o painel com os ajustes, armou vídeo inteiro, pousou painel; sem sinal não troca', { skip: pular }, async () => {
  const chao = { ...NO_AR, armado: false, modo: 'STAB', voando: null, distancia: null, direcao: null, proa: null, bussola: 223 }; let voo = chao; est.voo = { medir: () => voo };
  try {
    await espera(aberta, 'no chão, painel'); assert.equal(await e.ve('.ajustes'), true); assert.equal(await e.texto('[data-confere=bussola] b'), '223° sudoeste'); assert.deepEqual(await cortado(), []); assert.deepEqual(await encostado(), []); await foto('12-chao');
    voo = NO_AR; await espera(async () => !(await aberta()), 'armou'); assert.equal(await e.ve('.ajustes'), false);
    await e.tecla('Tab'); await pausa(600); assert.equal(await aberta(), true, 'trocada na mão, fica'); await e.tecla('Tab');
    voo = { ...chao, contato: false, lq: null, dbm: null }; await pausa(5600); assert.equal(await aberta(), false, 'sem sinal pode estar no ar');
    voo = chao; await pausa(2500); voo = NO_AR; await pausa(3500); assert.equal(await aberta(), false, 'bateu e rearmou logo: continua');
    voo = chao; await espera(aberta, 'pousou', 7000); assert.equal(await e.ve('.ajustes'), false); assert.deepEqual(e.erros, []);
  } finally { await sem(); }
});

test('copiloto por voz: a linha dele, a tecla O e o aviso quando ele para', { skip: pular }, async () => {
  let estado = { texto: 'Copiloto ouvindo', ruim: false, ouvindo: true }, vezes = 0; assert.equal(await e.ve('.copiloto'), false, 'desligado por padrão');
  est.copiloto = { estado: () => estado, alternar: () => { vezes++; estado = { texto: 'Copiloto calado', ruim: false, ouvindo: false }; }, fechar() {} }; est.voo = { medir: () => NO_AR };
  const aVista = '.rec, .simulado, .vidro, .aviso, .teclas, .ajustes, .copiloto', linha = () => e.texto('.copiloto span');
  try {
    await espera(async () => (await linha()) === 'Copiloto ouvindo' && !(await aberta()) && !(await e.ve('.teclas')), 'ouvindo', 6000); await e.tecla('o'); await espera(async () => (await linha()) === 'Copiloto calado', 'calou'); assert.equal(vezes, 1); assert.equal(await e.ve('.teclas'), false, 'a tecla O não cobre o vídeo');
    estado = { texto: 'Copiloto: 2 minutos e 5 segundos', ruim: false, ouvindo: true }; await espera(async () => (await linha()).endsWith('5 segundos'), 'resposta'); assert.deepEqual(cruza(await caixas(aVista)), []); assert.deepEqual(await cortado(), []); await foto('13-copiloto');
    estado = { texto: 'Copiloto parou: ' + 'o microfone fechou de repente por algum motivo comprido '.repeat(3), ruim: true, ouvindo: false }; await espera(() => e.v("document.querySelector('.copiloto').classList.contains('ruim')"), 'parou'); assert.deepEqual(cruza(await caixas(aVista)), []);
    await e.tecla('Tab'); await espera(aberta, 'painel'); assert.deepEqual(cruza(await caixas('#quadro, .modulo, .teclas')), []); assert.deepEqual(cruza(await caixas('.rec, .copiloto, .modulo, .teclas')), []); estado = { texto: 'Copiloto: gravando', ruim: false, ouvindo: true }; await espera(async () => (await linha()) === 'Copiloto: gravando'); await foto('14-copiloto-painel'); await e.clicar('.copiloto'); await espera(() => vezes === 2, 'o clique também cala'); assert.deepEqual(e.erros, []);
  } finally { est.copiloto = null; await sem(); }
});
