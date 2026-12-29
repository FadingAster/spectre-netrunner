// Spectre: a página das Gravações. Assistir, escolher o trecho e pedir o vídeo pronto. Nada aqui corta nem apaga a gravação.
const um = (s, de = document) => de.querySelector(s), todos = (s, de = document) => [...de.querySelectorAll(s)];
const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tempo = (s) => { const d = Math.floor(s * 10 + 0.001); return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')},${d % 10}`; };
const quando = (t) => new Date(t).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace('.', ''), plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const ANTES = 8, DEPOIS = 4, SUAVE = [[0.2, 'Pouco'], [0.5, 'Normal'], [1, 'Muito']]; // s em volta do momento marcado, como em lib/marcas.mjs

// O que a pessoa escolheu continua aqui se ela for para outra parte da janela, ou se os motores ligarem no meio.
const estado = { evento: null, id: null, de: 0, ate: null, centro: 0.5, suave: 0.5, som: true, tipo: null, ...JSON.parse(sessionStorage.getItem('gravacoes') ?? '{}') };
const guardar = () => sessionStorage.setItem('gravacoes', JSON.stringify(estado));
let eventos = [], gravacoes = [], g = null, filme = null, buscando = null, alvo = null, fimDoTrecho = null, moldura = null, fila = [], olhando = null, copiando = null;

async function pedir(rota, corpo) {
  if (corpo) um('#recado').hidden = true; // o aviso do pedido anterior já não vale, e pode estar em cima de um botão
  const r = await fetch(rota, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : undefined).catch(() => null); if (!r) throw new Error('As Gravações foram fechadas. Abra de novo.');
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.erro ?? 'Não deu certo.'); return o;
}
let some; function recado(t, erro = false) { const r = um('#recado'); r.textContent = t; r.classList.toggle('erro', erro); r.hidden = false; clearTimeout(some); some = setTimeout(() => { r.hidden = true; }, erro ? 8000 : 4000); }
const tentar = (f) => async (...a) => { try { await f(...a); } catch (x) { recado(x.message, true); } };

async function listarEventos() {
  eventos = await pedir('eventos'); um('#evento').innerHTML = eventos.map((x) => `<option>${e(x.nome)}</option>`).join(''); um('.evento').hidden = !eventos.length;
  if (!eventos.some((x) => x.nome === estado.evento)) estado.evento = eventos[0]?.nome ?? null; um('#evento').value = estado.evento ?? ''; await listar();
}
async function listar() {
  const este = estado.evento, l = este ? await pedir('gravacoes?' + new URLSearchParams({ evento: este })) : []; if (este !== estado.evento) return; gravacoes = l; // trocou de evento enquanto esperava
  um('#resumo').textContent = este ? `${plural(l.length, 'gravação', 'gravações')}, ${tempo(l.reduce((s, x) => s + (x.segundos ?? 0), 0)).slice(0, -2)}` : 'Nenhuma ainda';
  um('#lista').innerHTML = l.map((x) => { const n = x.prontos.length; return `<button type="button" class="item" data-id="${e(x.id)}"><span>${x.abriu ? quando(x.abriu) : e(x.id)}</span><small>${[x.abriu && e(x.nome), x.segundos && tempo(x.segundos), x.marcas.length && plural(x.marcas.length, 'marca', 'marcas'), n && plural(n, 'pronto', 'prontos')].filter(Boolean).join(', ')}</small>${x.erro ? '<span class="marca grave">Não abre</span>' : x.preparada ? '' : '<span class="marca">Preparar</span>'}</button>`; }).join('');
  const mesma = l.find((x) => x.id === estado.id); if (mesma && g?.id === mesma.id && g.evento === este && g.preparada === mesma.preparada) { g = { ...mesma, evento: este }; atuais(); mostrarProntos(); mostrarAchados(); return; }
  if (!mesma) escolher(l.find((x) => x.preparada && !x.erro)?.id ?? l[0]?.id ?? null); else mostrar();
}
function escolher(id) { Object.assign(estado, { id, de: 0, ate: null }); guardar(); mostrar(); }
const atuais = () => { for (const b of todos('.item')) b.setAttribute('aria-current', b.dataset.id === estado.id); };

function mostrar() {
  const x = gravacoes.find((y) => y.id === estado.id); g = x ? { ...x, evento: estado.evento } : null; filme = null; buscando = alvo = fimDoTrecho = moldura = null; atuais(); const m = um('#gravacao');
  if (!g) { m.innerHTML = '<div class="vazio"><h2>Nenhuma gravação neste computador</h2><p>Ligue o celular pelo cabo, dê um nome ao evento e copie.</p></div>'; return; }
  const topo = `<div class="topo"><h2>${g.abriu ? quando(g.abriu) : e(g.id)}</h2><span class="fraco">${[g.abriu && e(g.nome), g.segundos && `${tempo(g.segundos)}, ${g.largura} × ${g.altura} a ${Math.round(g.fps)}`, g.giroscopio ? 'com giroscópio' : 'sem giroscópio', g.som ? 'com som' : 'sem som'].filter(Boolean).join(', ')}</span></div>`;
  if (!g.preparada || g.erro) { m.innerHTML = topo + (g.erro ? `<p class="faixa grave">Este vídeo não abre: ${e(g.erro)}</p>` : '<div class="vazio"><p>Falta criar a cópia leve para assistir.</p><p><button type="button" class="botao cheio" data-faz="preparar">Preparar</button></p></div>'); return; }
  const n = g.faltas.reduce((s, y) => s + y.quantos, 0), avisos = [g.incompleta && 'Não terminou direito: perdeu os últimos segundos.', n && `${n === 1 ? 'Faltou 1 quadro' : `Faltaram ${n} quadros`}, nos riscos vermelhos.`].filter(Boolean).join(' '), p = (s) => `${((100 * s) / g.segundos).toFixed(3)}%`;
  m.innerHTML = `${topo}${avisos ? `<p class="avisos">${avisos}</p>` : ''}
<div class="tela" style="--r:${(g.largura / g.altura).toFixed(4)}"><video playsinline muted preload="auto"></video><div class="corte" title="O que entra no vídeo em pé"></div><div class="molduras"></div></div>
<div class="regua"><div data-faixas></div>${g.faltas.map((y) => `<i class="faltou" style="left:${p(y.em)}"></i>`).join('')}<i class="escolhido"></i>${g.marcas.map((s) => `<i class="marcado" style="left:${p(s)}"></i>`).join('')}<i class="agora"></i></div>
<div class="comandos"><button type="button" class="botao" data-faz="tocar">Tocar</button><span class="hora"></span><button type="button" class="botao" data-faz="comeco" title="Tecla I">Começa aqui</button><button type="button" class="botao" data-faz="fim" title="Tecla O">Termina aqui</button><span class="trecho"></span><button type="button" class="botao" data-faz="ver">Ver o trecho</button><button type="button" class="botao" data-faz="tudo">Usar tudo</button>${g.marcas.length ? `<span class="momentos"><span>Momentos marcados</span>${g.marcas.map((s) => `<button type="button" class="botao" data-momento="${s}">${tempo(s)}</button>`).join('')}</span>` : ''}</div>
<section class="onde"></section>
<form class="gerar"><fieldset><legend>Tirar o tremor</legend><div class="escolha">${SUAVE.map(([v, t]) => `<label><input type="radio" name="suave" value="${v}"${v === estado.suave ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>
<label class="campo"><span>Corte do vídeo em pé</span><input type="range" name="centro" min="0" max="1" step="0.01" value="${estado.centro}"></label>
<label class="assinar"><input type="checkbox" name="som"${g.som ? (estado.som ? ' checked' : '') : ' disabled'}><span>${g.som ? 'Com o som' : 'Sem som gravado'}</span></label><button class="botao cheio">Gerar deitado e em pé</button></form><p class="avisos" data-ja></p>
<section class="sob"><h3>Vídeos prontos</h3><div data-prontos></div></section>`;
  filme = um('video', m); filme.addEventListener('seeked', () => { if (buscando !== null) pular(); }); filme.addEventListener('loadedmetadata', () => { if (buscando !== null) pular(); });
  filme.addEventListener('error', () => recado('Este vídeo não abriu.', true)); filme.src = 'video?' + new URLSearchParams({ evento: g.evento, id: g.id });
  mostrarCorte(); mostrarTrecho(); mostrarProntos(); mostrarAchados(); ir(estado.de); m.scrollTop = 0;
}

const fim = () => estado.ate ?? g.segundos, todo = () => estado.de === 0 && estado.ate === null;
function mostrarCorte() { const l = Math.min(1, (g.altura * 9) / 16 / g.largura), c = um('.corte').style; c.width = 100 * l + '%'; c.left = 100 * (1 - l) * estado.centro + '%'; }
function mostrarTrecho() {
  const s = um('.escolhido').style; s.left = (100 * estado.de) / g.segundos + '%'; s.right = 100 - (100 * fim()) / g.segundos + '%';
  um('.trecho').textContent = todo() ? 'O vídeo todo' : `${tempo(estado.de)} a ${tempo(fim())}`; for (const f of ['ver', 'tudo']) um(`[data-faz=${f}]`).disabled = todo();
  um('[data-ja]').textContent = g.prontos.some((p) => (todo() ? p.de === null : p.de === estado.de && Math.abs(p.ate - fim()) < 0.006)) ? 'Este trecho já tem vídeo pronto. Gerar de novo troca os dois.' : ''; guardar();
}
function mostrarProntos() {
  const d = um('[data-prontos]'); if (!d) return;
  d.innerHTML = g.prontos.length ? `<ul class="arquivos">${g.prontos.map((p, i) => `<li data-pronto="${i}"><span>${p.de === null ? 'O vídeo todo' : `${tempo(p.de)} a ${tempo(p.ate)}`}</span>${p.deitado ? '<button type="button" class="botao" data-qual="deitado">Deitado</button>' : ''}${p.emPe ? '<button type="button" class="botao" data-qual="emPe">Em pé</button>' : ''}<button type="button" class="botao" data-qual="pasta">Mostrar na pasta</button></li>`).join('')}</ul>` : '<p class="fraco">Nenhum ainda.</p>'; mostrarTrecho();
}

// Onde aparecem pessoas, bichos e veículos (lib/achados.mjs).
const TIPOS = { pessoa: 'Pessoas', bicho: 'Bichos', carro: 'Carros', moto: 'Motos', bicicleta: 'Bicicletas', barco: 'Barcos' };
function mostrarAchados() {
  const d = um('.onde'); if (!d) return; const a = g.achados, tem = a ? Object.keys(a) : [], tipo = tem.includes(estado.tipo) ? estado.tipo : null, l = tipo ? a[tipo] : [];
  const andando = fila.some((x) => x.tipo === 'procurar' && x.gravacao === g.id && x.evento === g.evento && FALTA[x.estado]);
  const html = !a ? `<button type="button" class="botao" data-faz="procurar"${andando ? ' disabled' : ''}>${andando ? 'Procurando' : 'Procurar pessoas, bichos e veículos'}</button><span class="fraco">${andando ? 'O andamento está na lista ao lado.' : `Leva uns ${Math.ceil(g.demora / 60)} min.`}</span>`
    : !tem.length ? '<span class="fraco">Procurei e não achei pessoa, bicho nem veículo.</span>'
    : `<span class="momentos"><span>Onde aparece</span>${tem.map((t) => `<button type="button" class="botao" data-tipo="${t}" aria-pressed="${t === tipo}">${TIPOS[t]} (${a[t].length})</button>`).join('')}</span>${tipo ? `<div class="recortes">${l.map((m, i) => `<button type="button" data-achado="${i}"><img alt="" loading="lazy" src="recorte?${e(new URLSearchParams({ evento: g.evento, id: g.id, qual: `${tipo}-${i}` }))}"><span>${m.ate > m.de ? `${tempo(m.de).slice(0, -2)} a ${tempo(m.ate).slice(0, -2)}` : tempo(m.de).slice(0, -2)}</span><small>${e(m.nome)}${m.quantos > 1 ? `, até ${m.quantos} de uma vez` : ''}</small></button>`).join('')}</div>` : ''}`;
  if (d.dataset.html !== html) { d.innerHTML = html; d.dataset.html = html; } // sem piscar os recortes a cada olhada na fila
  um('[data-faixas]').innerHTML = l.map((m) => `<i class="achado" style="left:${(100 * m.de) / g.segundos}%;right:${100 - (100 * Math.min(g.segundos, m.ate + 1)) / g.segundos}%"></i>`).join('');
}
/** Pula para a melhor imagem do momento, com a moldura em volta, e escolhe até 6 s para cada lado dela. */
function irAoAchado(m) {
  const ate = cem(Math.min(m.ate + 1, m.em + 6)); estado.de = cem(Math.max(0, m.de - 1, m.em - 6)); estado.ate = ate >= g.segundos - 0.05 ? null : ate; mostrarTrecho(); filme.pause(); moldura = Math.min(m.em + 0.5 / g.fps, g.segundos); ir(moldura);
  um('.molduras').innerHTML = m.caixas.map(([x, y, w, h]) => `<i style="left:${100 * x}%;top:${100 * y}%;width:${100 * w}%;height:${100 * h}%"></i>`).join('');
}

// O player. Arrastando, chegam pedidos mais depressa do que o vídeo consegue pular: vale sempre o último.
const agora = () => buscando ?? filme.currentTime;
function ir(s) { fimDoTrecho = null; buscando = Math.min(g.segundos, Math.max(0, s)); if (!filme.seeking && filme.readyState >= 1) pular(); }
/** Tocando, o vídeo já andou quando o pulo termina: o que conta é se ainda é este o instante pedido. */
function pular() { if (alvo === buscando) { buscando = alvo = null; return; } alvo = buscando; filme.currentTime = Math.min(buscando, Math.max(0, filme.duration - 0.01)); }
function tocar() { if (!filme.paused) { filme.pause(); return; } if (agora() >= g.segundos - 0.05) ir(0); fimDoTrecho = null; filme.play().catch(() => {}); }
/** Um quadro para a frente ou para trás; mira no meio do quadro, longe da borda. */
function quadro(d) { filme.pause(); ir((Math.floor(agora() * g.fps + 0.01) + d + 0.5) / g.fps); }
const cem = (s) => Math.round(s * 100) / 100;
function comeca() { estado.de = cem(Math.min(agora(), g.segundos - 0.5)); if (fim() - estado.de < 0.5) estado.ate = null; mostrarTrecho(); }
function termina() { const s = cem(Math.max(agora(), 0.5)); estado.ate = s >= g.segundos - 0.05 ? null : s; if (fim() - estado.de < 0.5) estado.de = 0; mostrarTrecho(); }
function verTrecho() { ir(estado.de); fimDoTrecho = fim(); filme.play().catch(() => {}); }
let escrito = '';
(function passo() {
  if (filme?.isConnected) {
    if (fimDoTrecho !== null && buscando === null && filme.currentTime >= fimDoTrecho) { filme.pause(); fimDoTrecho = null; }
    if (moldura !== null && Math.abs(agora() - moldura) > 0.02) { moldura = null; um('.molduras').innerHTML = ''; }
    um('.agora').style.left = (100 * agora()) / g.segundos + '%'; const t = `${tempo(agora())} de ${tempo(g.segundos)}|${filme.paused ? 'Tocar' : 'Parar'}`;
    if (t !== escrito || !um('.hora').textContent) { escrito = t; [um('.hora').textContent, um('[data-faz=tocar]').textContent] = t.split('|'); }
  }
  requestAnimationFrame(passo);
})();

// Os trabalhos: enquanto houver algum andando, olha a cada segundo.
const FALTA = { espera: 'Na fila', fazendo: 'Começando' }, levou = (s) => (s < 120 ? `${s} s` : `${Math.round(s / 60)} min`);
async function olhar() {
  clearTimeout(olhando); const antes = new Map(fila.map((x) => [x.id, x.estado])); fila = await pedir('fila');
  um('#fila').innerHTML = fila.map((x) => `<div class="trabalho ${x.estado}" data-trabalho="${x.id}"><p>${e(x.titulo)}</p><small>${e(x.texto || FALTA[x.estado])}${x.estado === 'erro' || x.estado === 'espera' ? '' : ` (${levou(x.seg)})`}</small><button type="button">${x.estado === 'espera' || x.estado === 'fazendo' ? 'Cancelar' : 'Tirar'}</button></div>`).join(''); if (g) mostrarAchados();
  if (fila.some((x) => x.estado === 'espera' || x.estado === 'fazendo')) olhando = setTimeout(tentar(olhar), 1000);
  const acabou = fila.filter((x) => ['pronto', 'erro'].includes(x.estado) && ['espera', 'fazendo'].includes(antes.get(x.id))); if (!acabou.length) return;
  // O que acabou de chegar abre sozinho, se a pessoa não foi olhar outra coisa enquanto copiava.
  const chegou = acabou.find((x) => x.tipo === 'copiar' && x.estado === 'pronto'); if (chegou && copiando === estado.evento + '|' + estado.id && chegou.evento !== estado.evento) Object.assign(estado, { evento: chegou.evento, id: null }); await listarEventos();
}
const trabalho = async (x) => { await pedir('trabalho', x); await olhar(); };

um('#evento').addEventListener('change', tentar(async (ev) => { Object.assign(estado, { evento: ev.target.value, id: null }); guardar(); await listar(); }));
um('#lista').addEventListener('click', (ev) => { const b = ev.target.closest('.item'); if (b && b.dataset.id !== g?.id) escolher(b.dataset.id); });
um('#fila').addEventListener('click', tentar(async (ev) => { const t = ev.target.closest('button')?.closest('[data-trabalho]'); if (t) { await pedir('tirar', { id: Number(t.dataset.trabalho) }); await olhar(); } }));
um('#copiar').addEventListener('submit', tentar(async (ev) => { ev.preventDefault(); const evento = ev.target.elements.evento.value.trim(); copiando = estado.evento + '|' + estado.id; await trabalho({ tipo: 'copiar', evento }); }));
um('#copiar').elements.evento.value = new Date().toLocaleDateString('sv');

const area = um('#gravacao');
area.addEventListener('click', tentar(async (ev) => {
  if (ev.target.closest('.tela')) { tocar(); return; } const b = ev.target.closest('button[type=button]'); if (!b) return; const { faz, momento, qual, tipo, achado } = b.dataset;
  if (faz === 'tocar') tocar(); else if (faz === 'comeco') comeca(); else if (faz === 'fim') termina(); else if (faz === 'ver') verTrecho(); else if (faz === 'tudo') { Object.assign(estado, { de: 0, ate: null }); mostrarTrecho(); }
  else if (faz === 'preparar' || faz === 'procurar') await trabalho({ tipo: faz, evento: g.evento, id: g.id });
  else if (tipo) { estado.tipo = estado.tipo === tipo ? null : tipo; guardar(); mostrarAchados(); }
  else if (achado) { irAoAchado(g.achados[estado.tipo][achado]); um('#gravacao').scrollTop = 0; }
  else if (momento) { const s = Number(momento), ate = cem(s + DEPOIS); estado.de = cem(Math.max(0, s - ANTES)); estado.ate = ate >= g.segundos ? null : ate; mostrarTrecho(); ir(estado.de); }
  else if (qual) { const { de, ate } = g.prontos[b.closest('li').dataset.pronto]; await pedir('abrir', { evento: g.evento, id: g.id, de, ate, qual }); }
}));
area.addEventListener('submit', tentar(async (ev) => { ev.preventDefault(); await trabalho({ tipo: 'gerar', evento: g.evento, id: g.id, trecho: todo() ? null : { de: estado.de, ate: cem(fim()) }, centro: estado.centro, suave: estado.suave, som: g.som && estado.som }); }));
area.addEventListener('input', (ev) => { const c = ev.target; if (c.name === 'centro') { estado.centro = Number(c.value); mostrarCorte(); um('.tela').classList.add('mexendo'); } else if (c.name === 'suave') estado.suave = Number(c.value); else if (c.name === 'som') estado.som = c.checked; guardar(); });
area.addEventListener('change', () => um('.tela')?.classList.remove('mexendo'));
area.addEventListener('pointerdown', (ev) => {
  const r = ev.target.closest('.regua'); if (!r || ev.button) return; r.setPointerCapture(ev.pointerId); const vai = (x) => { const c = r.getBoundingClientRect(); ir(((x.clientX - c.left) / c.width) * g.segundos); };
  vai(ev); r.onpointermove = vai; r.onpointerup = r.onpointercancel = () => { r.onpointermove = null; };
});
addEventListener('keydown', (ev) => {
  if (!filme || ev.ctrlKey || ev.altKey || ev.metaKey || ev.target.matches('input[type=text], input[type=range], input[type=radio], select')) return;
  const f = { ' ': () => !ev.repeat && tocar(), i: comeca, o: termina, ArrowLeft: () => ir(agora() - 5), ArrowRight: () => ir(agora() + 5), ',': () => quadro(-1), '.': () => quadro(1) }[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
  if (f && !(ev.key === ' ' && ev.target.matches('button, input'))) { ev.preventDefault(); f(); }
});

// Na janela única (spectre-camera-teste/pc/janela.mjs). Se os motores ligarem, volta para o vídeo.
if (location.pathname.startsWith('/gravacoes/')) {
  import('/abas.js').then(({ montarAbas }) => montarAbas('/gravacoes/'));
  new EventSource('/presenca').onmessage = (ev) => { if (JSON.parse(ev.data).noAr) location.href = '/'; };
}
tentar(async () => { await listarEventos(); await olhar(); })();
