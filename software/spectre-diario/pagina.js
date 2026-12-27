// Spectre: a página do Diário de voo. O que o drone mandou não dá para mudar aqui; a pessoa só preenche a ficha.
import { GRAFICOS, distancia, grafico, mapa, num, relogio } from './desenho.mjs';
import { Revisao } from './rever.js';

const um = (s, de = document) => de.querySelector(s), todos = (s, de = document) => [...de.querySelectorAll(s)];
const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), dia = (t) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }).replace('.', '');
const curta = (t) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', ...(new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: '2-digit' }) }).replace('.', '');
const MOTIVOS = { sumiu: 'O rádio perdeu o drone e ele não deu mais sinal.', fechou: 'A estação foi fechada com o drone ainda ligado.', cortou: 'A gravação parou de repente. Pode ter faltado energia.' };
const EVENTOS = { armou: 'Ligou os motores', desarmou: 'Desligou os motores', sem_sinal: 'Perdeu o sinal', voltou_sinal: 'O sinal voltou', filmou: 'Começou a filmar', parou_de_filmar: 'Parou de filmar', marcou: 'Momento marcado' };
const evento = (o) => (o.e === 'modo' ? (o.x === '!FS!' ? 'Modo de emergência: sem o controle' : 'Modo ' + o.x) : o.e === 'bateria' ? (o.x === 'pior' ? 'Bateria no fim' : 'Bateria baixa') : EVENTOS[o.e] ?? o.e);

let tipos = {}, voos = [], v = null, videos = [], procurando = null, mudou = false, preso = null, ruas = localStorage.getItem('ruas') === '1';
const simulados = um('#simulados'); simulados.checked = new URLSearchParams(location.search).get('simulados') === '1';
const url = (rota, mais = {}) => rota.slice(1) + '?' + new URLSearchParams({ ...(v ? { id: v.id } : {}), simulado: simulados.checked ? '1' : '0', ...mais });
async function pedir(rota, opcoes, mais) { const r = await fetch(url(rota, mais), opcoes).catch(() => null); if (!r) throw new Error('O Diário foi fechado. Abra de novo.'); const o = await r.json(); if (!r.ok) throw Object.assign(new Error(o.erro ?? o.duvida ?? 'Não deu certo.'), o); return o; }
const mandar = (rota, o) => pedir(rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
let some; function recado(t, erro = false) { const r = um('#recado'); r.textContent = t; r.classList.toggle('erro', erro); r.hidden = false; clearTimeout(some); some = setTimeout(() => { r.hidden = true; }, erro ? 8000 : 4000); }
const tentar = (f) => async (...a) => { try { await f(...a); } catch (x) { recado(x.message, true); } };
const podeSair = () => !mudou || confirm('A ficha tem mudanças que não foram salvas. Sair assim mesmo?');

async function listar() {
  const r = await pedir('/voos', undefined, {}); tipos = r.tipos; voos = r.voos;
  const faltam = voos.filter((x) => x.falta).length, noAr = voos.filter((x) => !x.noChao), total = noAr.reduce((s, x) => s + x.segundos, 0);
  um('#resumo').textContent = !noAr.length ? 'Nenhum voo ainda' : `${noAr.length} ${noAr.length === 1 ? 'voo' : 'voos'}, ${relogio(total)} no ar${faltam ? `. ${faltam} para completar` : ''}`;
  um('#lista').innerHTML = voos.map((x) => `<button class="item${x.noChao ? ' chao' : ''}" data-id="${x.id}" aria-current="${x.id === v?.id}"><span>${curta(x.inicio)}, ${hora(x.inicio)}</span><small>${x.noChao ? 'Só ligou os motores' : relogio(x.segundos) + (x.piloto ? ', ' + e(x.piloto) : '')}</small>${!x.pousou ? '<span class="marca grave">Sem pouso</span>' : x.falta ? '<span class="marca">Completar</span>' : ''}</button>`).join('');
}

async function abrir(id) {
  v = id ? await pedir('/voo', undefined, { id }) : null; mudou = false; videos = []; preso = null;
  for (const b of todos('.item')) b.setAttribute('aria-current', b.dataset.id === id);
  if (!v) { um('#voo').innerHTML = `<div class="vazio"><h2>Nenhum voo guardado</h2><p>A estação começa a guardar sozinha quando os motores ligam.</p></div>`; return; }
  mostrar(); um('#voo').scrollTop = 0;
  procurando = pedir('/videos'); videos = await procurando; mostrarVideos();
}

const campo = (id, nome, valor, { area = false, obrigatorio = false, max = 80, dica = '' } = {}) => `<label class="campo"><span>${nome}${obrigatorio ? ' <b>(obrigatório)</b>' : ''}</span>${area ? `<textarea name="${id}" maxlength="${max}" placeholder="${dica}">${e(valor)}</textarea>` : `<input type="text" name="${id}" maxlength="${max}" value="${e(valor)}" placeholder="${dica}" autocomplete="off"${obrigatorio ? ' required' : ''}>`}</label>`;

function mostrar() {
  const f = v.ficha ?? {}, s = v.ficha ? {} : v.sugestao, de = (c) => f[c] ?? s[c] ?? '', u = v.ultimaPosicao, cel = v.vFim === null ? null : v.vFim / 6;
  um('#voo').innerHTML = `
<div class="topo"><h2>${dia(v.inicio)}</h2><span class="fraco">${hora(v.inicio)} às ${hora(v.fim)}</span>${v.pontos.length > 1 ? '<button type="button" class="botao cheio" data-faz="rever">Rever o voo</button>' : ''}</div>
${v.simulado ? '<p class="faixa">Voo simulado: os dados são inventados.</p>' : ''}
${v.noAr ? '<p class="faixa">A estação abriu com o drone já ligado. A hora da decolagem e a distância não são conhecidas.</p>' : ''}
${v.pousou ? '' : `<div class="faixa grave"><p>Pouso não confirmado. ${MOTIVOS[v.motivo]}</p>${u ? `<p>Última posição, às ${new Date(u.t).toLocaleTimeString('pt-BR')}: ${u.p.join(', ')}</p><div class="acoes"><button type="button" class="botao" data-faz="copiar">Copiar a posição</button><button type="button" class="botao" data-faz="procurar">Abrir no Google Maps</button></div>` : '<p>O drone não tinha posição do GPS.</p>'}</div>`}
<dl class="numeros">${[['Duração', relogio(v.segundos)], ['Foi até', distancia(v.longe)], ['Percorreu', distancia(v.percorrido)], ['Altura máxima', v.altura === null ? '—' : num(v.altura) + ' m'], ['Velocidade máxima', v.kmh === null ? '—' : num(v.kmh) + ' km/h'], ['Bateria usada', v.mah === null ? '—' : num(v.mah) + ' mAh']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
<div class="dois">
<form novalidate><h3>${v.ficha ? 'Ficha do voo' : 'Completar o voo'}</h3>
${campo('piloto', 'Quem pilotou', de('piloto'), { obrigatorio: true })}${campo('observador', 'Quem observou o drone', f.observador, { dica: 'opcional' })}
<div class="par"><label class="campo"><span>Tipo de voo</span><select name="tipo">${Object.entries(tipos).map(([k, n]) => `<option value="${k}"${k === (de('tipo') || 'lazer') ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${campo('lugar', 'Lugar', de('lugar'), { max: 120, dica: 'opcional' })}</div>
<fieldset><legend>Teve algum problema?</legend><div class="escolha"><label><input type="radio" name="teveProblema" value="0"${f.teveProblema ? '' : ' checked'}>Não</label><label><input type="radio" name="teveProblema" value="1"${f.teveProblema ? ' checked' : ''}>Sim</label></div></fieldset>
<div data-problema>${campo('problema', 'O que aconteceu', f.problema, { area: true, max: 1000 })}</div>
${campo('conserto', 'Conserto ou peça trocada', f.conserto, { area: true, max: 1000, dica: 'opcional' })}
<details${f.notas || f.jornada ? ' open' : ''}><summary>Mais campos</summary><div class="dentro">${campo('notas', 'Observações', f.notas, { area: true, max: 2000 })}${campo('aeronave', 'Aeronave', de('aeronave'), { max: 60 })}${campo('cadastro', 'Cadastro na ANAC, se tiver', de('cadastro'), { max: 40 })}${campo('jornada', 'Horário de trabalho, se for trabalho', f.jornada, { max: 60 })}</div></details>
<label class="assinar"><input type="checkbox" name="assinar"${f.assinado ? ' checked' : ''}><span>Confirmo que o que escrevi está certo${f.assinado ? ` (${e(f.assinado.nome)}, ${new Date(f.assinado.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })})` : ''}</span></label>
<div class="acoes"><button class="botao cheio">Salvar</button><button type="button" class="botao" data-faz="pdf"${v.ficha ? '' : ' disabled title="Salve a ficha antes"'}>Gerar PDF</button></div></form>
<div><div data-mapa></div><p class="instante" data-instante></p>${v.marcas.length ? `<div class="momentos"><span>Momentos marcados</span>${v.marcas.map((t) => `<button type="button" class="botao" data-momento="${t}">${relogio((t - v.inicio) / 1000)}</button>`).join('')}</div>` : ''}<label class="chave" style="padding:4px 0;border:0"><input type="checkbox" data-ruas${ruas ? ' checked' : ''}> Mostrar as ruas (usa a internet e revela ao OpenStreetMap a região do voo)</label></div>
</div>
<section class="sob"><h3>Durante o voo</h3><div class="graficos">${GRAFICOS.map((g) => `<div><p>${g.nome} (${g.un})</p>${grafico(v, g)?.svg ?? '<p class="sem">O drone não mandou este dado.</p>'}</div>`).join('')}</div>
<details style="margin-top:14px"><summary>Ver o que aconteceu e os números</summary><div class="dois" style="grid-template-columns:1fr 1fr"><div class="rola"><table><tr><th>Tempo<th style="text-align:left">Aconteceu${v.eventos.filter((o) => o.t <= v.fim).map((o) => `<tr><td>${relogio((o.t - v.inicio) / 1000)}<td style="text-align:left">${e(evento(o))}`).join('')}</table></div>
<div class="rola"><table><tr><th>Tempo${GRAFICOS.map((g) => `<th>${g.nome.split(' ')[0]} (${g.un})`).join('')}${v.pontos.filter((_, i, l) => i % Math.max(1, Math.round(l.length / 40)) === 0).map((o) => `<tr><td>${relogio((o.t - v.inicio) / 1000)}${GRAFICOS.map((g) => `<td>${num(o[g.id], g.casas)}`).join('')}`).join('')}</table></div></div></details></section>
<section class="sob"><h3>Vídeos do celular</h3><div data-videos><p class="fraco">Procurando…</p></div></section>
<section class="sob"><h3>Caixa-preta da controladora</h3><div data-caixas></div></section>`;
  mostrarProblema(); mostrarMapa(); mostrarCaixas();
}

const mostrarProblema = () => { um('[data-problema]').hidden = um('[name=teveProblema]:checked').value === '0'; };
let desenho = null;
function mostrarMapa() { desenho = mapa(v, { ruas, marcas: true }); um('[data-mapa]').innerHTML = desenho?.svg ?? '<p class="sem">O drone não mandou a posição neste voo.</p>'; apontar(preso); }

/** O mesmo instante no mapa e nos quatro gráficos. */
function apontar(t) {
  const o = t === null || !v.pontos.length ? null : v.pontos.reduce((m, x) => (Math.abs(x.t - t) < Math.abs(m.t - t) ? x : m)), c = um('.mapa .cursor');
  if (c) { c.toggleAttribute('hidden', !o?.p); if (o?.p) { const [x, y] = desenho.onde(o); c.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); } }
  for (const g of GRAFICOS) { const k = um(`[data-grafico=${g.id}] .cursor`); if (!k) continue; const tem = o?.[g.id] !== undefined && o !== null; k.toggleAttribute('hidden', !tem); if (tem) { const { x, y } = grafico(v, g); k.setAttribute('transform', `translate(${x(o.t).toFixed(1)} 0)`); um('circle', k).setAttribute('cy', y(o[g.id]).toFixed(1)); } }
  um('[data-instante]').innerHTML = !o ? 'Passe o mouse no mapa ou nos gráficos para ver cada momento.' : `<b>${relogio((o.t - v.inicio) / 1000)}</b> &nbsp; ${GRAFICOS.map((g) => `${g.nome} <b>${num(o[g.id], g.casas)} ${g.un}</b>`).join(' &nbsp; ')}`;
}
function noMouse(ev) {
  if (!v?.pontos.length) return; const s = ev.target.closest?.('.grafico, .mapa'); if (!s) { apontar(preso); return; }
  const r = s.getBoundingClientRect(), [, , L, A] = s.getAttribute('viewBox').split(' ').map(Number), x = ((ev.clientX - r.left) / r.width) * L, y = ((ev.clientY - r.top) / r.height) * A;
  if (s.classList.contains('mapa')) { const perto = v.pontos.filter((o) => o.p).map((o) => { const [a, b] = desenho.onde(o); return { t: o.t, d: Math.hypot(a - x, b - y) }; }).reduce((m, o) => (o.d < m.d ? o : m)); apontar(perto.d < 40 ? perto.t : preso); return; }
  const g = grafico(v, GRAFICOS.find((k) => k.id === s.dataset.grafico)); apontar(v.inicio + Math.min(1, Math.max(0, (x - g.de) / (g.ate - g.de))) * (v.fim - v.inicio));
}

function mostrarVideos() {
  const c = um('[data-videos]'), marcados = v.ficha?.videos;
  c.innerHTML = videos.length ? `<ul class="arquivos">${videos.map((x) => `<li><label><input type="checkbox" name="video" value="${e(x.id)}"${(marcados ? marcados.includes(x.id) : x.sugerido) ? ' checked' : ''}> ${e(x.id)}</label><span class="fraco">${x.ms === null ? '' : relogio(x.ms / 1000)}${x.certo ? ', gravado durante este voo' : x.sugerido ? ', mesma duração da filmagem deste voo' : ''}</span>${x.abre ? `<button type="button" class="botao" data-video="${e(x.id)}">Assistir</button>` : ''}</li>`).join('')}</ul><p class="fraco">Marque os que são deste voo e salve a ficha.</p>`
    : '<p class="fraco">Nenhum vídeo deste horário neste computador. Eles aparecem aqui depois de copiados do celular pelo cabo.</p>';
}
function mostrarCaixas() { um('[data-caixas]').innerHTML = `${v.caixas.length ? `<ul class="arquivos">${v.caixas.map((n) => `<li>${e(n)}</li>`).join('')}</ul>` : ''}<div class="acoes"><button type="button" class="botao" data-faz="caixa">Escolher o arquivo do cartão</button><span class="fraco">Termina em .BFL ou .BBL. Serve para investigar uma queda ou regular o drone.</span></div><input type="file" accept=".bbl,.bfl,.txt" hidden>`; }

const revisao = new Revisao(um('#rever')); window.revisao = revisao; // os testes olham por aqui
/** A ficha fica como está por baixo, com o que a pessoa já escreveu. */
async function rever() {
  const este = v, l = await procurando; if (v !== este) return; document.body.classList.add('revendo');
  revisao.abrir(v, l, { url: (video) => url('/video', { video }), evento, ruas, titulo: `${dia(v.inicio)}, ${hora(v.inicio)}`, aoSair: () => { document.body.classList.remove('revendo'); um('[data-faz=rever]')?.focus(); } });
}

const salvar = tentar(async () => {
  const f = um('form'), x = Object.fromEntries(new FormData(f)); x.teveProblema = x.teveProblema === '1'; x.assinar = f.elements.assinar.checked;
  x.videos = videos.length ? todos('[name=video]:checked').map((c) => c.value) : v.ficha?.videos ?? [];
  if (!x.piloto.trim()) { f.elements.piloto.focus(); throw new Error('Falta dizer quem pilotou.'); }
  await mandar('/ficha', x); mudou = false; await listar(); v = await pedir('/voo'); mostrar(); mostrarVideos(); recado('Voo salvo.');
});
const pdf = tentar(async () => { if (mudou) throw new Error('Salve a ficha antes de gerar o PDF.'); const b = um('[data-faz=pdf]'); b.disabled = true; b.textContent = 'Gerando…'; try { const { arquivo } = await mandar('/pdf', {}); recado('PDF pronto: ' + arquivo); } finally { b.disabled = false; b.textContent = 'Gerar PDF'; } });
const caixa = tentar(async (arquivo) => {
  const manda = (mais) => pedir('/caixa', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: arquivo }, { nome: arquivo.name, ...mais }); let r;
  try { r = await manda({}); } catch (x) { if (!x.duvida) throw x; if (!confirm(x.duvida + ' Guardar neste voo mesmo assim?')) return; r = await manda({ mesmo_assim: '1' }); }
  v.caixas = r.caixas; mostrarCaixas(); recado('Caixa-preta guardada neste voo.');
});

um('#lista').addEventListener('click', tentar(async (ev) => { const b = ev.target.closest('.item'); if (b && b.dataset.id !== v?.id && podeSair()) await abrir(b.dataset.id); }));
simulados.addEventListener('change', tentar(async () => { if (!podeSair()) { simulados.checked = !simulados.checked; return; } v = null; await listar(); await abrir(voos[0]?.id); }));
const area = um('#voo');
area.addEventListener('submit', (ev) => { ev.preventDefault(); salvar(); });
area.addEventListener('input', (ev) => { if (ev.target.closest('form') || ev.target.name === 'video') mudou = true; if (ev.target.name === 'teveProblema') mostrarProblema(); });
area.addEventListener('change', (ev) => { if ('ruas' in ev.target.dataset) { ruas = ev.target.checked; localStorage.setItem('ruas', ruas ? '1' : '0'); mostrarMapa(); } else if (ev.target.type === 'file' && ev.target.files[0]) caixa(ev.target.files[0]); });
area.addEventListener('mousemove', noMouse); area.addEventListener('mouseleave', () => { if (v?.pontos.length) apontar(preso); });
area.addEventListener('click', tentar(async (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  // Um momento escolhido fica à mostra; o mouse no mapa passa por cima dele, e outro clique solta.
  if (b.dataset.momento) { const t = Number(b.dataset.momento); preso = preso === t ? null : t; for (const x of todos('[data-momento]')) x.setAttribute('aria-pressed', x === b && preso !== null); apontar(preso); }
  else if (b.dataset.video) await mandar('/abrir', { video: b.dataset.video });
  else if (b.dataset.faz === 'rever') await rever();
  else if (b.dataset.faz === 'pdf') await pdf(); else if (b.dataset.faz === 'caixa') um('[type=file]').click();
  else if (b.dataset.faz === 'copiar') { await navigator.clipboard.writeText(v.ultimaPosicao.p.join(', ')); recado('Posição copiada.'); }
  else if (b.dataset.faz === 'procurar') open('https://www.google.com/maps/search/?api=1&query=' + v.ultimaPosicao.p.join(','), '_blank', 'noopener,noreferrer');
}));
addEventListener('beforeunload', (ev) => { if (mudou) ev.preventDefault(); });

// O que estava sendo escrito não se perde quando a janela única muda de parte. A confirmação, a pessoa marca de novo.
function guardarRascunho() {
  if (!mudou) return; const campos = Object.fromEntries(new FormData(um('form'))); delete campos.assinar; mudou = false;
  sessionStorage.setItem('rascunho', JSON.stringify({ id: v.id, simulado: simulados.checked, campos, videos: videos.length ? todos('[name=video]:checked').map((c) => c.value) : null }));
}
function lerRascunho() { const r = JSON.parse(sessionStorage.getItem('rascunho') ?? 'null'); sessionStorage.removeItem('rascunho'); return r; }
function porRascunho(r) {
  const f = um('form').elements; for (const [k, x] of Object.entries(r.campos)) if (f[k]) f[k].value = x;
  if (r.campos.notas) um('form details').open = true; if (r.videos) for (const c of todos('[name=video]')) c.checked = r.videos.includes(c.value);
  mostrarProblema(); mudou = true; recado('O que você estava escrevendo continua aqui. Falta salvar.');
}

// Na janela única (spectre-camera-teste/pc/janela.mjs), o Diário é uma das partes. Se os motores ligarem, volta para o vídeo.
if (location.pathname.startsWith('/diario/')) {
  const voar = () => { guardarRascunho(); location.href = '/'; };
  import('/abas.js').then(({ montarAbas }) => montarAbas('/diario/').querySelector('a').addEventListener('click', (ev) => { ev.preventDefault(); voar(); }));
  new EventSource('/presenca').onmessage = (ev) => { if (JSON.parse(ev.data).noAr) voar(); };
}

tentar(async () => {
  const r = lerRascunho(); if (r) simulados.checked = r.simulado;
  await listar(); const ficou = r && voos.some((x) => x.id === r.id); await abrir(ficou ? r.id : (voos.find((x) => x.falta) ?? voos[0])?.id); if (ficou) porRascunho(r);
})();
