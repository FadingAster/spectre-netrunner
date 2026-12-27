// Spectre: rever o voo. O vídeo, o mapa e a altura no mesmo instante. Onde há vídeo, é ele que conta o tempo; onde não há, o relógio.
import { distancia, linhaDoTempo, mapa, num, relogio } from './desenho.mjs';
import { instante, videoEm } from './rever.mjs';

const ANTES = 8000; // ms: quem marca aperta depois que a cena aconteceu
const RAPIDEZ = [0.5, 1, 2, 4], EVENTO = 4000; // ms que um acontecimento fica escrito
const NUMEROS = [['Altura', (o) => num(o.alt), 'm'], ['Velocidade', (o) => num(o.kmh), 'km/h'], ['Distância', (o) => distancia(o.longe), ''], ['Bateria', (o) => num(o.v, 1), 'V'], ['Sinal do controle', (o) => num(o.lq), '%']];

export class Revisao {
  #raiz; #voo = null; #videos = []; #opcoes; #t = 0; #tocando = false; #rapidez = 1; #atual = null; #busca = null; #quadro = 0; #antes = 0; #mapa; #linha; #texto = '';
  constructor(raiz) {
    this.#raiz = raiz;
    raiz.addEventListener('click', (ev) => this.#clicou(ev));
    raiz.addEventListener('pointerdown', (ev) => { const s = ev.target.closest('[data-tempo]'); if (!s || ev.button) return; s.setPointerCapture(ev.pointerId); this.#arrasta(ev, s); s.onpointermove = (e) => this.#arrasta(e, s); s.onpointerup = s.onpointercancel = () => { s.onpointermove = null; }; });
    document.addEventListener('keydown', (ev) => this.#tecla(ev));
    addEventListener('resize', () => { if (this.#voo) this.#desenhos(); });
  }

  get aberto() { return this.#voo !== null; }
  /** Para os testes: o instante do voo (ms) e o segundo do vídeo. */
  get agora() { const v = this.#filme; return { t: this.#t, tocando: this.#tocando, video: this.#atual?.id ?? null, segundo: this.#atual ? v.currentTime : null, pronto: !this.#busca && (!this.#atual || (v.readyState >= 2 && !v.seeking)) }; }
  get #filme() { return this.#raiz.querySelector('video'); }
  #um(s) { return this.#raiz.querySelector(s); }

  /** opcoes: { url(video), evento(o), ruas, titulo, aoSair() } */
  abrir(voo, videos, opcoes) {
    this.#voo = voo; this.#videos = videos.filter((v) => v.comeco !== null && v.toca && v.comeco + v.ms > voo.inicio && v.comeco < voo.fim).map((v) => ({ ...v })); this.#opcoes = opcoes; this.#tocando = false; this.#rapidez = 1; this.#atual = null; this.#busca = null; this.#texto = '';
    const copiar = videos.some((v) => v.comeco !== null && !v.toca), incerto = this.#videos.some((v) => !v.certo);
    this.#raiz.innerHTML = `<div class="topo"><button type="button" class="botao" data-r="sair">Voltar</button><h2>${opcoes.titulo}</h2>${voo.simulado ? '<span class="marca">Voo simulado</span>' : ''}<span class="fraco">${copiar ? 'Falta a cópia leve de um vídeo: copie do celular de novo.' : incerto ? 'Vídeo encaixado pela duração: pode estar alguns segundos fora.' : ''}</span></div>
<div class="telas${this.#videos.length ? '' : ' sem-filme'}"><div class="filme"><video playsinline preload="auto"></video><p>Sem vídeo neste momento</p></div><div class="trajeto"></div></div>
<dl class="numeros">${NUMEROS.map(([n]) => `<div><dt>${n}</dt><dd></dd></div>`).join('')}</dl>
<div data-tempo></div>
<div class="comandos"><button type="button" class="botao cheio" data-r="tocar"></button><span class="hora"></span><span class="rapidez" role="group" aria-label="Velocidade da reprodução">${RAPIDEZ.map((k) => `<button type="button" class="botao" data-rapidez="${k}">${num(k, k % 1 ? 1 : 0)}×</button>`).join('')}</span>${voo.marcas.length ? `<span class="momentos"><span>Momentos marcados</span>${voo.marcas.map((t) => `<button type="button" class="botao" data-momento="${t}" title="Começa 8 s antes de você ter marcado">${relogio((t - voo.inicio) / 1000)}</button>`).join('')}</span>` : ''}<span class="acontece" role="status"></span></div>`;
    const v = this.#filme; v.muted = true;
    v.addEventListener('loadedmetadata', () => { const a = this.#atual; if (a && Number.isFinite(v.duration) && Math.abs(a.ms - v.duration * 1000) > 1) { a.ms = v.duration * 1000; this.#desenhos(); } if (this.#busca !== null) this.#pular(); });
    v.addEventListener('seeked', () => { if (this.#busca !== null) this.#pular(); });
    v.addEventListener('ended', () => { const a = this.#atual; if (a) this.ir(a.comeco + a.ms); });
    v.addEventListener('error', () => { const a = this.#atual; if (!a) return; this.#videos = this.#videos.filter((x) => x !== a); this.#atual = null; this.#busca = null; this.#um('.filme p').textContent = 'Este vídeo não abriu'; this.#desenhos(); });
    this.#raiz.hidden = false; this.#desenhos(); this.ir(voo.inicio); this.#mostrar(); this.#um('[data-r=tocar]').focus(); this.#antes = performance.now(); this.#quadro = requestAnimationFrame((x) => this.#passo(x));
  }

  fechar() { if (!this.#voo) return; cancelAnimationFrame(this.#quadro); const v = this.#filme; v.pause(); v.removeAttribute('src'); this.#atual = null; v.load(); this.#voo = null; this.#raiz.hidden = true; this.#raiz.innerHTML = ''; this.#opcoes.aoSair?.(); }

  tocar(sim = !this.#tocando) {
    if (sim && this.#t >= this.#voo.fim) this.ir(this.#voo.inicio); // no fim, recomeça
    this.#tocando = sim; const v = this.#filme; v.playbackRate = this.#rapidez; if (sim && this.#atual) v.play().catch(() => {}); else v.pause();
  }

  /** Vai para o instante t do voo. */
  ir(t) {
    this.#t = Math.min(this.#voo.fim, Math.max(this.#voo.inicio, t)); const novo = videoEm(this.#videos, this.#t), v = this.#filme;
    if (this.#t >= this.#voo.fim) this.#tocando = false;
    if (novo !== this.#atual) { this.#atual = novo; this.#busca = null; v.pause(); if (novo) { this.#busca = this.#t; v.src = this.#opcoes.url(novo.id); return; } }
    if (novo) { this.#busca = this.#t; if (!v.seeking && v.readyState >= 1) this.#pular(); }
  }

  /** Arrastando, chegam pedidos mais depressa do que o vídeo consegue pular: vale sempre o último. */
  #pular() {
    const v = this.#filme, s = Math.min((this.#busca - this.#atual.comeco) / 1000, Math.max(0, v.duration - 0.01));
    if (Math.abs(v.currentTime - s) > 0.0005) { v.currentTime = s; return; }
    this.#busca = null; v.playbackRate = this.#rapidez; if (this.#tocando) v.play().catch(() => {}); else v.pause();
  }

  #passo(agora) {
    const dt = Math.min(200, agora - this.#antes); this.#antes = agora;
    if (this.#tocando) {
      if (!this.#atual) { const t = this.#t + dt * this.#rapidez; if (videoEm(this.#videos, t) || t >= this.#voo.fim) this.ir(t); else this.#t = t; }
      else if (this.#busca === null) { const t = this.#atual.comeco + this.#filme.currentTime * 1000; if (t >= this.#voo.fim) this.ir(t); else this.#t = t; }
    }
    this.#mostrar(); this.#quadro = requestAnimationFrame((x) => this.#passo(x));
  }

  #desenhos() {
    const m = this.#um('.trajeto'), l = this.#um('[data-tempo]');
    // A linha do tempo primeiro: o que ela ocupa muda a altura que sobra para o mapa.
    this.#linha = linhaDoTempo(this.#voo, this.#videos, { largura: Math.max(400, Math.round(l.getBoundingClientRect().width)) }); l.innerHTML = this.#linha.svg; m.innerHTML = '';
    const r = m.getBoundingClientRect(), largura = Math.max(240, Math.round(r.width)), altura = Math.max(180, Math.round(r.height));
    this.#mapa = mapa(this.#voo, { largura, altura, ruas: this.#opcoes.ruas, marcas: true }); m.innerHTML = this.#mapa?.svg ?? '<p>O drone não mandou a posição neste voo.</p>'; this.#texto = '';
  }

  #mostrar() {
    const o = instante(this.#voo, this.#t), c = this.#um('.trajeto .cursor'), k = this.#um('[data-tempo] .cursor');
    if (c) { c.toggleAttribute('hidden', !o.p); if (o.p) { const [x, y] = this.#mapa.onde(o); c.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); } }
    k.removeAttribute('hidden'); k.setAttribute('transform', `translate(${this.#linha.x(this.#t).toFixed(1)} 0)`); const bola = k.querySelector('circle'); bola.toggleAttribute('hidden', o.alt === undefined); if (o.alt !== undefined) bola.setAttribute('cy', this.#linha.y(o.alt).toFixed(1));
    this.#um('.filme').classList.toggle('sem-video', !this.#atual);
    const e = this.#voo.eventos.findLast((x) => x.t <= this.#t && this.#t - x.t < EVENTO), hora = `${relogio(Math.floor((this.#t - this.#voo.inicio) / 1000))} de ${relogio(this.#voo.segundos)}`, valores = NUMEROS.map(([, f, un]) => { const n = f(o); return n === '—' || !un ? n : `${n} ${un}`; });
    // Só mexe na página quando o que está escrito muda.
    const texto = JSON.stringify([hora, valores, e?.t, this.#tocando, this.#rapidez]); if (texto === this.#texto) return; this.#texto = texto;
    this.#um('.hora').textContent = hora; this.#raiz.querySelectorAll('.numeros dd').forEach((d, i) => { d.textContent = valores[i]; }); this.#um('.acontece').textContent = e ? this.#opcoes.evento(e) : '';
    this.#um('[data-r=tocar]').textContent = this.#tocando ? 'Parar' : 'Tocar'; for (const b of this.#raiz.querySelectorAll('[data-rapidez]')) b.setAttribute('aria-pressed', Number(b.dataset.rapidez) === this.#rapidez);
  }

  #arrasta(ev, s) { const r = s.firstElementChild.getBoundingClientRect(), [, , L] = s.firstElementChild.getAttribute('viewBox').split(' ').map(Number); this.ir(this.#linha.t(((ev.clientX - r.left) / r.width) * L)); }

  #clicou(ev) {
    const b = ev.target.closest('button'), m = ev.target.closest('.trajeto .mapa');
    if (b?.dataset.r === 'sair') this.fechar(); else if (b?.dataset.r === 'tocar') this.tocar();
    else if (b?.dataset.rapidez) { this.#rapidez = Number(b.dataset.rapidez); this.#filme.playbackRate = this.#rapidez; }
    else if (b?.dataset.momento) this.ir(Number(b.dataset.momento) - ANTES);
    else if (m) { // o ponto do caminho mais perto do clique
      const r = m.getBoundingClientRect(), [, , L, A] = m.getAttribute('viewBox').split(' ').map(Number), x = ((ev.clientX - r.left) / r.width) * L, y = ((ev.clientY - r.top) / r.height) * A;
      const perto = this.#voo.pontos.filter((o) => o.p).map((o) => { const [a, c] = this.#mapa.onde(o); return { t: o.t, d: Math.hypot(a - x, c - y) }; }).reduce((n, o) => (o.d < n.d ? o : n)); if (perto.d < 40) this.ir(perto.t);
    }
  }

  #tecla(ev) {
    if (!this.#voo || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key === ' ' || ev.key === 'k') { ev.preventDefault(); if (!ev.repeat) this.tocar(); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); this.ir((this.#busca ?? this.#t) + (ev.key === 'ArrowLeft' ? -5000 : 5000)); }
    else if (ev.key === 'Escape') this.fechar();
  }
}
