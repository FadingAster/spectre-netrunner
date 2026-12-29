// Spectre: tela da estação por cima do vídeo (visor.html). A imagem é da câmera de PILOTAR; foco, cor, qualidade e borrão
// são da câmera de FILMAR, que não aparece aqui. Só mostra o que a estação responde (avisos.mjs) e manda os botões de volta;
// quem sabe o que vale é o celular.
//
// Duas vistas: VOANDO (vídeo inteiro, mostradores nos cantos, teclas só quando o mouse mexe) e PAINEL (vídeo menor,
// tudo à vista; classe "aberta"). Com o ELRS a tela troca sozinha: armou, vídeo inteiro; desarmou, painel.
// Teclas: G V M (marca o momento) O (copiloto por voz: cala ou volta a ouvir) T (câmera da frente ou do chão) F K B C A + - P (pontos na imagem) D (Diário de voo, no chão) J (ajustes) Tab (troca a vista) Esc. Tela cheia: F11.

import { montarAbas } from '/abas.js';

const AJUSTES = [
  ['filma', 'Câmera', [['frente', 'Frente'], ['chao', 'Chão']]],
  ['foco', 'Foco', [['auto', 'Auto'], ['3', '3 m'], ['5', '5 m'], ['10', '10 m'], ['longe', 'Longe']]],
  ['cor', 'Cor', [['auto', 'Auto'], ['travada', 'Travada']]],
  ['quali', 'Qualidade', [['4k', '4K 60'], ['4k30', '4K 30'], ['1080', '1080p']]],
  ['borrao', 'Limite de borrão', [['auto', 'Livre'], ['60', '1/60'], ['120', '1/120'], ['250', '1/250']]],
];
const FOCO = AJUSTES.find(([id]) => id === 'foco');
const PILOTO = [['fps', 'Quadros', [['30', '30'], ['60', '60'], ['120', '120']]], ['formato', 'Formato', [['h264', 'H.264'], ['h265', 'H.265']]], ['pontos', 'Pontos na imagem', [['1', 'Mostrar'], ['0', 'Esconder']]]];
const NADA = { texto: '—', nota: '', nivel: '' };
const QUIETA = 3000, POUSOU = 5000; // ms: sem mexer até as teclas sumirem; desarmado até voltar ao painel
const HISTORIA = 44, PASSO = 500; // barras do sinal do controle e ms de cada uma
const ALCANCES = [50, 100, 200, 500, 1000, 2000, 5000]; // m na borda do radar
const ui = document.getElementById('ui'), quadroVideo = document.getElementById('quadro'), corpo = document.body;
const todos = (s) => [...ui.querySelectorAll(s)], um = (s) => ui.querySelector(s);
const por = (e, texto) => { if (e && e.textContent !== texto) e.textContent = texto; };

const marcas = '<circle cx="50" cy="50" r="47" fill="none" stroke="#f4b122" stroke-opacity=".5" stroke-dasharray="1 5.15"/>';
const anel = (t, id, nome) => `<svg class="anel" data-status="${id}" width="${t}" height="${t}" viewBox="0 0 100 100"><circle class="disco" cx="50" cy="50" r="39"/>${marcas}<circle class="trilho" cx="50" cy="50" r="41.5"/><circle class="arco" data-arco="${id}" cx="50" cy="50" r="41.5" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/><text class="nome" x="50" y="36">${nome}</text><text data-v x="50" y="59">—</text><text class="un" data-u x="50" y="73"></text></svg>`;
const radar = (t) => `<svg class="anel radar" width="${t}" height="${t}" viewBox="0 0 100 100" role="img" aria-label="Radar: norte para cima, casa no centro"><circle class="tubo" cx="50" cy="50" r="43.5"/>${marcas}<g class="grade"><circle cx="50" cy="50" r="29"/><circle cx="50" cy="50" r="14.5"/><path d="M6.5 50h87M50 6.5v87"/></g><path d="M50 44.5l5.500 4.800v5.700h-11v-5.700z" class="casa"/><path class="fio" data-fio d=""/><g data-alvo style="display:none"><path data-seta d="M0-8.500l6 13-6-3.500-6 3.500z"/><circle data-ponto r="4.500"/></g><text class="un" data-alcance x="50" y="88"></text></svg>`;
/** Contorno de linha fina com os cantos cortados. */
const quadro = (x, y, w, h, c = 14) => `<svg class="contorno" style="left:${x}px;top:${y}px" width="${w}" height="${h}" aria-hidden="true"><path d="M${c} .5H${w - 0.5}V${h - c}L${w - c} ${h - 0.5}H.5V${c}Z"/><path class="forte" d="M.5 ${c + 26}V${c}L${c} .5H${c + 26}M${w - 0.5} ${h - c - 26}V${h - c}L${w - c} ${h - 0.5}H${w - c - 26}"/></svg>`;
const caixa = (id, nome) => `<div class="cx" data-status="${id}"><span>${nome}</span><b><span data-v>—</span><small data-u></small></b></div>`;
const linha = (id, nome, barra) => `<div class="linha" data-status="${id}"><span>${nome}</span><b data-v>—</b>${barra ? `<u><i data-barra="${id}"></i></u>` : ''}</div>`;
const tecla = (nome, letra, attrs, classe = '') => `<button class="tecla ${classe}" ${attrs}><kbd>${letra}</kbd><span>${nome}</span><small></small></button>`;
const ajuste = ([id, nome, opcoes]) => `<div class="ajuste" data-ajuste="${id}"><span>${nome}</span><div>${opcoes.map(([v, t]) => `<button data-valor="${v}">${t}</button>`).join('')}</div></div>`;
const confere = ([id, nome]) => `<div data-confere="${id}" class="${['drone', 'controle', 'gps', 'bussola'].includes(id) ? 'do-drone' : ''}">${nome}<b></b></div>`;

ui.innerHTML = `
<div class="painel">${quadro(287, 15, 978, 551)}
  <div class="modulo drone"><div class="cabeca"><span>SPECTRE</span><i class="listras"></i><small>sem dados</small></div>
    <div class="quatro">${anel(104, 'drone', 'Bateria')}${anel(104, 'controle', 'Controle')}${radar(104)}${anel(104, 'velocidade', 'Veloc.')}</div>
    <div class="historia" role="img" aria-label="Sinal do controle nos últimos segundos">${'<i></i>'.repeat(HISTORIA)}</div><div class="duas">${caixa('altura', 'Altura')}${caixa('distancia', 'Distância')}</div></div>${quadro(16, 16, 256, 384)}
  <div class="modulo resto"><div class="duas">${caixa('modo', 'Modo')}${caixa('tempo', 'Voando há')}</div>${linha('celula', 'Por célula')}${linha('gps', 'Satélites')}${linha('sinal', 'Vídeo', 1)}${linha('celular', 'Calor do celular', 1)}${linha('espaco', 'Espaço livre')}${linha('perdidos', 'Quadros perdidos')}</div>${quadro(16, 414, 256, 290)}${quadro(287, 580, 978, 124)}</div>
<div class="voando"><div class="vidro alto status">${linha('sinal', 'Vídeo')}${linha('celular', 'Celular')}${linha('espaco', 'Espaço')}${linha('perdidos', 'Perdidos')}<div class="do-drone">${linha('gps', 'Satélites')}</div></div>
  <div class="vidro esq do-drone">${radar(96)}${anel(96, 'drone', 'Bateria')}${anel(96, 'controle', 'Controle')}</div><div class="vidro dir do-drone">${caixa('altura', 'Altura')}${caixa('distancia', 'Distância')}${caixa('velocidade', 'Velocidade')}${caixa('modo', 'Modo')}${caixa('tempo', 'Voando há')}</div>
  <div class="so-teclas">${quadro(16, 592, 1248, 112)}</div></div>
<div class="rec"><i></i><span data-tempo></span><small></small><b data-marcas hidden></b></div><button class="copiloto" data-acao="copiloto" hidden><span></span><kbd>O</kbd></button><div class="simulado"><span>Drone </span>simulado</div>
<div class="teclas">${tecla('Gravar', 'G', 'data-acao="gravar"', 'cheia larga')}${tecla('Marcar', 'M', 'data-acao="marcar" hidden')}${tecla('Foco', 'F', 'data-seguinte="foco"')}${tecla('Cor', 'C', 'data-seguinte="cor"')}${tecla('Câmera', 'T', 'data-seguinte="filma"')}${tecla('Pilotar', '', 'data-ajustes')}${tecla('Falar', 'V', 'data-acao="falar"')}${tecla('Ajustes', 'J', 'data-ajustes')}${tecla('', 'Tab', 'data-vista')}${tecla('Diário', 'D', 'data-acao="diario" hidden')}
  <div class="placa">NETRUNNER<i class="listras"></i></div><div class="volume" data-ajuste="vol"><svg class="anel" width="86" height="86" viewBox="0 0 100 100" aria-hidden="true"><circle class="trilho" cx="50" cy="50" r="44"/><circle class="arco" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/></svg><button data-volume="-10" aria-label="Baixar o volume">−</button><p><b data-vol></b>Volume</p><button data-volume="10" aria-label="Aumentar o volume">+</button></div></div>
<div class="ajustes"><h2><span></span><i class="listras"></i></h2><div class="conferir">${[['drone', 'Bateria'], ['controle', 'Controle'], ['gps', 'GPS'], ['bussola', 'Bússola'], ['sinal', 'Vídeo'], ['celular', 'Celular'], ['espaco', 'Espaço']].map(confere).join('')}</div>
  <h3>Filmagem (não muda esta imagem)<span data-nota></span></h3>${AJUSTES.map(ajuste).join('')}<div class="piloto"><h3>Imagem de pilotar</h3>${PILOTO.map(ajuste).join('')}<div class="pes"><button data-acao="video"></button><button data-acao="reiniciar"></button></div></div></div>
<div class="aviso" role="alert" hidden></div>`;

let some, atual = null, abas = null;
const ABAS = 36; // px, a altura da faixa (abas.css)

/** A janela única (janela.mjs): a faixa do alto, com as outras partes, o endereço para o celular e o que se liga daqui. */
function mostrarAbas(j) {
  if (!j) return;
  if (!abas) {
    document.title = 'Spectre'; abas = montarAbas('/'); abas.querySelector('div').innerHTML = '<span class="endereco"></span><button data-ouvir>Copiloto</button><button data-simular>Drone simulado</button>';
    abas.addEventListener('click', (ev) => {
      const b = ev.target.closest('button, a:not([href="/"])'); if (!b) return; if (b.tagName === 'A') { ev.preventDefault(); if (b.pathname === '/diario/') irAoDiario(); else if (atual.janela.livre) location.href = b.pathname; return; }
      if (ev.detail > 0) b.blur(); mandar({ acao: 'ouvir' in b.dataset ? 'ouvir' : 'simular', ligar: b.getAttribute('aria-pressed') !== 'true' });
    });
    if (!atual.voo?.armado) abrir(true); // no chão, começa no painel, com tudo à vista
  }
  const [ouvir, simular] = abas.querySelectorAll('button'), onde = abas.querySelector('.endereco');
  ouvir.hidden = j.copiloto === null; ouvir.setAttribute('aria-pressed', !!j.copiloto); simular.setAttribute('aria-pressed', j.simulado); for (const a of abas.querySelectorAll('a:not([href="/"])')) { a.setAttribute('aria-disabled', !j.livre); a.title = j.livre ? '' : 'Só com os motores desligados'; }
  const texto = atual.contato || !j.enderecos.length ? '' : j.enderecos.join(' ou '); if (onde.dataset.texto !== texto) { onde.dataset.texto = texto; onde.innerHTML = texto ? 'No celular, digite <b></b>' : ''; if (texto) onde.querySelector('b').textContent = texto; }
}
/** Na janela única, o Diário toma o lugar desta página; o receptor continua guardando tudo. Senão, abre outra janela. */
function irAoDiario() { if (!atual?.janela) mandar({ acao: 'diario' }); else if (atual.janela.livre) location.href = '/diario/' + (atual.janela.simulado ? '?simulados=1' : ''); }
const estaAberta = () => corpo.classList.contains('aberta'), comAjustes = () => ui.classList.contains('com-ajustes');

/** Parar o vídeo ou reiniciar o app pode cegar quem pilota: só no segundo clique, e um clique duplo sem querer não conta. */
const CONFIRMA = 3000, DUPLO = 400;
let confirmando = null, tClique = 0, desiste;
function confirmar(acao) {
  if (confirmando === acao) { if (Date.now() - tClique < DUPLO) return false; clearTimeout(desiste); confirmando = null; return true; }
  confirmando = acao; tClique = Date.now();
  clearTimeout(desiste); desiste = setTimeout(() => { confirmando = null; mostrarTela(atual); }, CONFIRMA);
  mostrarTela(atual);
  return false;
}
const relogio = (s) => { const d = (n) => String(n).padStart(2, '0'); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + d(Math.floor(s / 60) % 60) + ':' + d(s % 60); };

/** O desenho é 1280 x 720 e acompanha a janela. No painel, o vídeo fica à direita, menor. */
function caber() {
  const topo = abas && estaAberta() && !ui.hidden ? ABAS : 0, alto = innerHeight - topo, z = Math.min(innerWidth / 1280, alto / 720), x = (innerWidth - 1280 * z) / 2, y = topo + (alto - 720 * z) / 2, s = quadroVideo.style;
  ui.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
  if (estaAberta() && !ui.hidden) { s.inset = 'auto'; s.left = x + 288 * z + 'px'; s.top = y + 16 * z + 'px'; s.width = 976 * z + 'px'; s.height = 549 * z + 'px'; } else s.cssText = '';
}
function mexeu() {
  corpo.classList.remove('quieta'); ui.classList.add('faixa');
  clearTimeout(some); some = setTimeout(() => { ui.classList.remove('faixa'); if (!estaAberta() && !comAjustes()) corpo.classList.add('quieta'); }, QUIETA);
}
function abrir(sim = !estaAberta()) { corpo.classList.toggle('aberta', sim); ui.classList.toggle('aberta', sim); if (sim) corpo.classList.remove('quieta'); else mexeu(); if (atual) mostrarTela(atual); caber(); }
function ajustar(sim = !comAjustes()) { ui.classList.toggle('com-ajustes', sim); mexeu(); if (atual) mostrarTela(atual); }

/** Armou: vídeo inteiro na hora. Desarmou: painel, mas só depois de um tempo, porque bater e rearmar é comum. Quem troca na mão manda até a próxima vez. */
let armado = null, pousou;
function trocarSozinha(v) {
  if (!v) { armado = null; clearTimeout(pousou); return; }
  if (!v.contato || v.armado === armado) return; // sem sinal não se sabe: pode estar no ar
  const antes = armado; armado = v.armado; clearTimeout(pousou);
  if (armado) { ui.classList.remove('com-ajustes'); abrir(false); } else if (antes === null) { ui.classList.add('com-ajustes'); abrir(true); } else pousou = setTimeout(() => abrir(true), POUSOU);
}

const historia = [];
let tHistoria = 0;
function mostrarVoo(v) {
  const t = performance.now();
  if (t - tHistoria >= PASSO - 50) { // 50: a página atualiza a cada 250 ms, nunca certinho
    tHistoria = t; historia.push(v?.contato ? v.lq : 0); if (historia.length > HISTORIA) historia.shift();
    todos('.historia i').forEach((e, i) => { const lq = historia[i - HISTORIA + historia.length] ?? 0; e.style.height = lq ? Math.max(6, lq) + '%' : '0'; });
  }
  const cheio = { drone: v?.carga, controle: v?.lq == null ? null : v.lq / 100, velocidade: v?.kmh == null ? null : v.kmh / 120 };
  for (const e of todos('[data-arco]')) e.setAttribute('stroke-dasharray', `${(100 * Math.min(1, cheio[e.dataset.arco] ?? 0)).toFixed(1)} 100`);
  const achou = v?.direcao != null && v.distancia != null, alcance = achou ? ALCANCES.find((a) => v.distancia <= a) ?? Math.ceil(v.distancia / 5000) * 5000 : 0;
  const r = achou ? (v.distancia / alcance) * 43.5 : 0, a = ((v?.direcao ?? 0) * Math.PI) / 180, x = 50 + r * Math.sin(a), y = 50 - r * Math.cos(a);
  for (const e of todos('.radar')) {
    por(e.querySelector('[data-alcance]'), achou ? (alcance < 1000 ? alcance + ' m' : alcance / 1000 + ' km') : '');
    e.querySelector('[data-fio]').setAttribute('d', achou ? `M50 50L${x.toFixed(1)} ${y.toFixed(1)}` : '');
    const alvo = e.querySelector('[data-alvo]'), lado = v?.bussola ?? v?.proa ?? null, sabe = achou && lado !== null; // para onde o nariz aponta; sem isso, para onde ele anda
    alvo.style.display = achou ? '' : 'none'; alvo.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(lado ?? 0).toFixed(0)})`);
    alvo.querySelector('[data-seta]').style.display = sabe ? '' : 'none'; alvo.querySelector('[data-ponto]').style.display = sabe ? 'none' : '';
  }
}

/** m: o que Avisos.montar devolve; null = só o vídeo, sem comandos. */
export function mostrarTela(m) {
  const era = ui.hidden;
  ui.hidden = !m; atual = m;
  if (era !== ui.hidden) caber();
  if (!m) return;
  mostrarAbas(m.janela);
  trocarSozinha(m.voo);
  ui.classList.toggle('com-drone', !!m.voo); ui.classList.toggle('de-mentira', !!m.voo?.simulado);
  mostrarVoo(m.voo);

  const tempo = !m.contato ? '--:--' : m.gravando ? relogio(m.seg) : m.pedindo === 'gravar' ? 'Abrindo…' : 'Sem gravar';
  um('.rec').classList.toggle('grava', m.gravando); por(um('.rec [data-tempo]'), tempo); por(um('.rec small'), m.gravando ? m.video + (m.ajustes.filma === 'chao' ? ' chão' : '') : ''); por(um('.rec [data-marcas]'), String(m.marcas ?? 0)); um('.rec [data-marcas]').hidden = !m.marcas;

  const s = { ...m.status, celula: { ...NADA, texto: /^[\d,]+ V/.exec(m.status.drone?.nota ?? '')?.[0] ?? '—' } };
  for (const e of todos('[data-status]')) {
    const id = e.dataset.status, x = s[id] ?? NADA, u = e.querySelector('[data-u]'), partes = u && /^(−?[\d,:]+|\S+) ?(.*)$/.exec(x.texto);
    e.classList.toggle('ruim', x.nivel === 'ruim'); e.classList.toggle('pior', x.nivel === 'pior');
    if (u) { const n = partes[1].endsWith('%') ? [partes[1].slice(0, -1), '%'] : [partes[1], partes[2]]; por(e.querySelector('[data-v]'), id === 'modo' ? x.texto : n[0]); por(u, id === 'modo' ? '' : n[1]); } else por(e.querySelector('[data-v]'), id === 'sinal' && x.nota ? `${x.texto}, ${x.nota}` : x.texto);
    if (id === 'modo') por(e.querySelector('span'), x.nota ? `Modo, ${x.nota}` : 'Modo');
  }
  const graus = parseFloat(s.celular.texto), atraso = parseFloat(s.sinal.nota);
  for (const e of todos('[data-barra]')) e.style.width = Math.round(100 * Math.min(1, (e.dataset.barra === 'celular' ? graus / 50 : atraso / 200) || 0)) + '%';

  const nomeDe = (lista, id, v) => (v === null || v === undefined ? '—' : lista.find(([i]) => i === id)[2].find(([o]) => o === v)?.[1] ?? v.replace('.', ',') + (id === 'foco' ? ' m' : ''));
  const metros = (v) => v.replace('.', ',') + ' m';
  for (const lista of [AJUSTES, PILOTO]) for (const [id, nome] of lista) {
    const e = um(`.ajuste[data-ajuste=${id}]`), nao = m.naoAceita.includes(id), indo = m.mudando[id];
    e.classList.toggle('nao-aceita', nao);
    por(e.querySelector('span'), id === 'borrao' && nao ? 'Borrão: não aceita' : id === 'filma' && nao ? 'Só a da frente' : id === 'quali' && m.gravando ? 'Próxima gravação' : nome);
    for (const b of e.querySelectorAll('button')) { b.classList.toggle('on', !nao && b.dataset.valor === m.ajustes[id]); b.classList.toggle('indo', !nao && b.dataset.valor === indo); }
    const t = um(`[data-seguinte=${id}]`);
    if (t) { por(t.querySelector('small'), nomeDe(lista, id, indo ?? m.ajustes[id])); t.classList.toggle('indo', indo !== undefined); t.disabled = nao; }
  }
  por(um('[data-nota]'), m.lente === 'inf' ? 'lente no infinito' : m.lente ? 'lente em ' + metros(m.lente) : m.ajustes.foco && !FOCO[2].some(([v]) => v === m.ajustes.foco) ? 'foco em ' + metros(m.ajustes.foco) : '');

  const [gravar, marcar, , , , pilotar, falar, ajustes, vista, diario] = todos('.tecla'), rotulo = (e, a, b) => { por(e.querySelector('span'), a); por(e.querySelector('small'), b); };
  rotulo(gravar, m.pedindo === 'parar' ? 'Parando…' : m.pedindo === 'gravar' ? 'Abrindo…' : m.parar ? 'Parar' : 'Gravar', m.gravando ? tempo : '');
  marcar.hidden = m.marcas === null; rotulo(marcar, 'Marcar', m.marcas ? (m.marcas === 1 ? '1 marca' : m.marcas + ' marcas') : 'momento');
  rotulo(pilotar, 'Pilotar', !m.contato ? '—' : !m.piloto.ligado ? 'parado' : m.piloto.trocando ? 'trocando' : m.ajustes.fps ? m.ajustes.fps + ' q/s' : '—');
  rotulo(falar, 'Falar', { falando: 'no ar', abrindo: 'abrindo', falha: 'falhou' }[m.voz] ?? 'mudo'); falar.classList.toggle('cheia', m.voz === 'falando');
  rotulo(ajustes, 'Ajustes', comAjustes() ? 'fechar' : 'abrir'); ajustes.classList.toggle('cheia', comAjustes());
  rotulo(vista, estaAberta() ? 'Vídeo' : 'Painel', estaAberta() ? 'inteiro' : 'abrir');
  const d = m.janela ?? m.diario; diario.hidden = !d; diario.disabled = !d?.livre; rotulo(diario, 'Diário', d?.livre ? 'abrir' : 'após o voo');
  por(um('[data-vol]'), m.ajustes.vol === null ? '—' : `${m.mudando.vol ?? m.ajustes.vol}%`); um('.volume .arco').setAttribute('stroke-dasharray', `${m.mudando.vol ?? m.ajustes.vol ?? 0} 100`);

  por(um('.ajustes h2 span'), m.pronto.texto); um('.ajustes h2').classList.toggle('falta', !m.pronto.ok);
  for (const e of todos('[data-confere]')) { const id = e.dataset.confere, x = s[id] ?? NADA; e.classList.toggle('falta', m.pronto.faltam.includes(id)); por(e.querySelector('b'), id === 'gps' && x.texto !== '—' ? x.texto + ' satélites' : id === 'sinal' && x.nota ? `${x.texto}, ${x.nota}` : x.texto); }
  for (const b of todos('.piloto [data-acao]')) { b.disabled = m.naoAceita.includes('piloto') || !m.contato; por(b, confirmando === b.dataset.acao ? 'Confirma?' : b.dataset.acao === 'reiniciar' ? 'Reiniciar app' : m.piloto.ligado ? 'Parar vídeo' : 'Ligar vídeo'); }

  const p = um('.copiloto'); p.hidden = !m.copiloto; if (m.copiloto) { por(p.querySelector('span'), m.copiloto.texto); p.classList.toggle('ruim', m.copiloto.ruim); }

  const a = um('.aviso');
  a.hidden = !m.aviso; a.classList.toggle('grave', !!m.aviso?.grave); if (m.aviso) por(a, m.aviso.texto);
}

async function mandar(c) {
  try { const r = await fetch('/comando', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) }); if (r.ok) mostrarTela(await r.json()); } catch { /* o receptor terminou: a página já avisa */ }
}

ui.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (ev.detail > 0) b.blur(); // com o mouse, a barra de espaço não repete o último botão
  const d = b.dataset, campo = b.closest('[data-ajuste]')?.dataset.ajuste;
  if (d.acao === 'video') { if (!atual?.piloto.ligado) mandar({ acao: 'video', ligar: true }); else if (confirmar('video')) mandar({ acao: 'video', ligar: false }); }
  else if (d.acao === 'reiniciar') { if (confirmar('reiniciar')) mandar({ acao: 'reiniciar' }); }
  else if (d.acao === 'diario') irAoDiario();
  else if (d.acao) mandar({ acao: d.acao });
  else if ('vista' in d) abrir();
  else if ('ajustes' in d) ajustar();
  else if (d.seguinte) mandar({ acao: 'seguinte', campo: d.seguinte });
  else if (d.volume) mandar({ acao: 'volume', d: Number(d.volume) });
  else if (campo === 'pontos') mandar({ acao: 'pontos', ligar: d.valor === '1' });
  else if (d.valor && !atual?.naoAceita.includes(campo)) mandar({ acao: 'ajuste', campo, valor: d.valor });
});
const TECLAS = { g: { acao: 'gravar' }, v: { acao: 'falar' }, d: { acao: 'diario' }, m: { acao: 'marcar' }, p: { acao: 'pontos' }, o: { acao: 'copiloto' }, f: { acao: 'seguinte', campo: 'foco' }, k: { acao: 'seguinte', campo: 'quali' }, b: { acao: 'seguinte', campo: 'borrao' }, t: { acao: 'seguinte', campo: 'filma' }, c: { acao: 'ajuste', campo: 'cor', valor: 'travada' }, a: { acao: 'ajuste', campo: 'cor', valor: 'auto' }, '+': { acao: 'volume', d: 10 }, '=': { acao: 'volume', d: 10 }, '-': { acao: 'volume', d: -10 } };
addEventListener('keydown', (ev) => {
  if (!atual || ev.ctrlKey || ev.altKey || ev.metaKey) return; // atalhos do navegador não são comandos
  const k = ev.key.toLowerCase(), c = Object.hasOwn(TECLAS, k) ? TECLAS[k] : null;
  if (k === 'tab') { ev.preventDefault(); if (!ev.repeat) abrir(); } else if (k === 'j') { if (!ev.repeat) ajustar(); } else if (k === 'escape') { if (comAjustes()) ajustar(false); else if (estaAberta()) abrir(false); ui.classList.remove('faixa'); } else if (c && (!ev.repeat || c.acao === 'volume') && !atual.naoAceita.includes(c.campo)) {
    if (k !== 'g' && k !== 'v' && k !== 'm' && k !== 'o' && k !== 'p') mexeu(); // gravar, falar, marcar e copiloto já aparecem no alto e no aviso
    if (c.acao === 'diario') irAoDiario(); else mandar(c);
  }
});
let ultimoMouse = '';
addEventListener('mousemove', (ev) => { const p = ev.screenX + ',' + ev.screenY; if (p !== ultimoMouse && ultimoMouse) mexeu(); ultimoMouse = p; }); // o navegador inventa um movimento parado quando a página muda
addEventListener('resize', caber);
caber();
