// Spectre: o que o copiloto faz com cada ordem de frases.json, e a frase curta que responde. Não sabe de voz.
// Só promete o que foi confirmado: "gravando" vem depois que o celular diz que grava. Pergunta recebe o número, sem opinião.
// Nada aqui mexe no voo, para o vídeo de pilotar nem reinicia o app.
const ABRIR = 8000, RESPOSTA = 3000; // ms: a câmera demora para abrir; o resto é rápido
const SEM_CELULAR = 'sem contato com o celular';

const ate = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, 30)); } return !!f(); };
const virgula = (n) => String(n).replace('.', ','), conta = (n, um, varios) => `${virgula(n)} ${Math.abs(n) === 1 ? um : varios}`;

async function gravar(est, sim) {
  const t = est.tela(); if (!t.contato) return SEM_CELULAR;
  if (sim ? t.gravando : !t.gravando && !t.parar) return sim ? 'já está gravando' : 'não está gravando';
  est.canal.gravar(sim); const ok = await ate(() => { const m = est.tela(); return m.contato && m.gravando === sim && m.pedindo === null; }, ABRIR);
  return ok ? (sim ? 'gravando' : 'parei de gravar') : sim ? 'não começou a gravar' : 'ainda está gravando';
}

async function ajustar(est, campos, nome) {
  if (!est.tela().contato) return SEM_CELULAR;
  const r = await Promise.race([est.canal.pedir(campos), new Promise((ok) => setTimeout(ok, RESPOSTA, null))]);
  return !r ? 'o celular não respondeu' : r.erro ? 'o celular não aceitou' : nome;
}

async function marcar(est) {
  const m = est.marcas; if (!m) return 'não dá para marcar';
  const antes = m.lista.length, erro = m.erro, agora = Date.now(), repetida = m.lista.at(-1)?.t > agora - 1000;
  est.marcar(agora); if (!repetida && !(await ate(() => m.lista.length > antes || m.erro !== erro, RESPOSTA) && m.lista.length > antes)) return 'não consegui guardar a marca';
  const u = m.lista.at(-1); return !u.filmando ? 'marcado, sem gravar' : u.cel === null ? 'marcado só no diário' : 'marcado';
}

function doDrone(est, campo, dizer) {
  const v = est.voo?.medir(Date.now()); if (!v) return 'sem dados do drone';
  return v[campo] !== null ? dizer(v[campo]) : v.contato ? 'sem esse dado' : 'sem sinal do drone';
}
function doCelular(est, campo, dizer) {
  const t = est.tela(); if (!t.contato) return SEM_CELULAR;
  const n = parseFloat(t.status[campo].texto.replace(',', '.')); return Number.isNaN(n) ? 'sem esse dado' : dizer(n);
}
const metros = (n) => conta(Math.round(n), 'metro', 'metros');
const duracao = (s) => { const m = Math.floor(s / 60), r = s % 60; return [m && conta(m, 'minuto', 'minutos'), (r || !m) && conta(r, 'segundo', 'segundos')].filter(Boolean).join(' e '); };

const ORDENS = {
  marcar, gravar: (e) => gravar(e, true), parar: (e) => gravar(e, false),
  'foco longe': (e) => ajustar(e, { foco: 'longe' }, 'foco longe'), 'foco perto': (e) => ajustar(e, { foco: '3' }, 'foco perto'), 'foco automático': (e) => ajustar(e, { foco: 'auto' }, 'foco automático'),
  'cor travada': (e) => ajustar(e, { cor: 'travada' }, 'cor travada'), 'cor automática': (e) => ajustar(e, { cor: 'auto' }, 'cor automática'),
  bateria: (e) => doDrone(e, 'v', (n) => conta(+n.toFixed(1), 'volt', 'volts')), distância: (e) => doDrone(e, 'distancia', metros), altura: (e) => doDrone(e, 'altura', metros),
  velocidade: (e) => doDrone(e, 'velocidade', (n) => conta(Math.round(n), 'quilômetro por hora', 'quilômetros por hora')), sinal: (e) => doDrone(e, 'lq', (n) => `${n} por cento`),
  tempo: (e) => doDrone(e, 'voando', duracao), satélites: (e) => doDrone(e, 'sats', (n) => conta(n, 'satélite', 'satélites')),
  temperatura: (e) => doCelular(e, 'celular', (n) => conta(n, 'grau', 'graus')), espaço: (e) => doCelular(e, 'espaco', (n) => conta(n, 'giga', 'gigas')),
};

/** Faz e devolve o que falar, ou null se a ordem não existe. */
export async function obedecer(ordem, estacao) { return Object.hasOwn(ORDENS, ordem) ? ORDENS[ordem](estacao) : null; }
