// Spectre: o registro do voo em uma folha A4 e o PDF dela. Os campos seguem o que a ANAC lista para o registro de voo:
// aeronave, piloto e observador, data, hora de decolagem e pouso, tipo de operação, manutenção, ocorrências e assinatura.
// https://www.gov.br/anac/pt-br/assuntos/regulados/aviacao-geral/drones/pilotos
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { distancia, mapa, num, relogio } from './desenho.mjs';
import { TIPOS } from './voos.mjs';

const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hora = (t) => new Date(t).toLocaleTimeString('pt-BR'), dia = (t) => new Date(t).toLocaleDateString('pt-BR');
export const MOTIVOS = { sumiu: 'O rádio perdeu o drone e ele não voltou a dar sinal', fechou: 'A estação foi fechada com o drone ligado', cortou: 'A gravação parou de repente (falta de energia?)' };

export function papel(v) {
  const f = v.ficha ?? {}, d = mapa(v, { largura: 640, altura: 300 }), campo = (n, x) => `<div><dt>${n}</dt><dd>${e(x || '—')}</dd></div>`, u = v.ultimaPosicao;
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Registro de voo ${e(v.id)}</title><style>
@page { size: A4; margin: 14mm; } * { box-sizing: border-box; } body { margin: 0; font: 400 10.5pt/1.35 "Segoe UI", sans-serif; color: #111; } h1 { font-size: 17pt; margin: 0; } h2 { font-size: 11pt; margin: 14pt 0 4pt; border-bottom: 1px solid #111; }
header { display: flex; justify-content: space-between; align-items: baseline; } dl { margin: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 5pt 12pt; } dl.dois { grid-template-columns: 1fr; } dt { font-size: 8.5pt; color: #555; } dd { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.falso { background: #111; color: #fff; padding: 4pt 8pt; margin: 8pt 0 0; } .grave { border: 2px solid #111; padding: 5pt 8pt; margin: 8pt 0 0; } .mapa { width: 100%; border: 1px solid #999; display: block; margin-top: 6pt; font-size: 11px; }
.grade { stroke: #ddd; fill: none; } .halo { stroke: #fff; stroke-width: 5; fill: none; } .caminho { stroke: #111; stroke-width: 2; fill: none; } .incerto { stroke: #111; stroke-dasharray: 2 5; stroke-width: 1.5; fill: none; } .saida { fill: #fff; stroke: #111; stroke-width: 2; } .chegada { fill: #111; } .escala path { stroke: #111; fill: none; } .cursor { display: none; }
.assina { margin-top: 26pt; display: flex; gap: 24pt; } .assina div { flex: 1; border-top: 1px solid #111; padding-top: 3pt; font-size: 9pt; } footer { margin-top: 12pt; font-size: 8pt; color: #555; } section, .assina { break-inside: avoid; }</style>
<header><h1>Registro de voo</h1><span>${e(v.id)}</span></header>${v.simulado ? '<p class="falso">VOO SIMULADO: os dados são inventados. Não vale como registro.</p>' : ''}${v.pousou ? '' : `<p class="grave">Pouso não confirmado. ${MOTIVOS[v.motivo]}.${u ? ` Última posição, às ${hora(u.t)}: ${u.p.join(', ')}.` : ''}</p>`}
<h2>Voo</h2><dl>${campo('Data', dia(v.inicio))}${campo(v.noAr ? 'Primeiro sinal (já estava ligado)' : 'Decolagem (motores ligados)', hora(v.inicio))}${campo(v.pousou ? 'Pouso (motores desligados)' : 'Último dado', hora(v.fim))}${campo('Duração', relogio(v.segundos))}${campo('Tipo de voo', TIPOS[f.tipo])}${campo('Local', f.lugar)}
${campo('Aeronave', f.aeronave)}${campo('Cadastro da aeronave', f.cadastro)}${campo('Altura máxima', v.altura === null ? '' : num(v.altura) + ' m')}${campo('Distância máxima', distancia(v.longe))}${campo('Velocidade máxima', v.kmh === null ? '' : num(v.kmh) + ' km/h')}${campo('Bateria', v.vInicio === null ? '' : `${num(v.vInicio, 1)} V a ${num(v.vFim, 1)} V, ${num(v.mah)} mAh`)}</dl>
<h2>Pessoas</h2><dl>${campo('Piloto', f.piloto)}${campo('Observador', f.observador)}${campo('Jornada', f.jornada)}</dl>
<h2>Ocorrências e manutenção</h2><dl class="dois">${campo('Problema no voo', f.teveProblema ? f.problema || 'Sim, sem descrição' : v.ficha ? 'Nenhum' : '')}${campo('Conserto ou manutenção', f.conserto)}${campo('Observações', f.notas)}</dl>
<section><h2>Caminho</h2>${d ? d.svg : '<p>O drone não mandou a posição neste voo.</p>'}${v.casa ? `<p>Decolagem em ${v.casa.join(', ')}.</p>` : ''}</section>
<div class="assina"><div>${f.assinado ? `Confirmado no computador por ${e(f.assinado.nome)} em ${dia(f.assinado.quando)}, ${hora(f.assinado.quando)}` : 'Assinatura do piloto'}</div><div>Data</div></div>
<footer>Horas do relógio do computador da estação. Altura contada do ponto de decolagem. Gerado pelo Diário de voo do Spectre.</footer></html>`;
}

const NAVEGADORES = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/microsoft-edge', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
/** Imprime a folha num navegador escondido. Só troca o PDF antigo quando o novo ficou pronto. */
export async function fazerPdf(url, destino) {
  const exe = NAVEGADORES.find((f) => fs.existsSync(f)); if (!exe) throw new Error('não achei o Edge nem o Chromium');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-pdf-')), novo = path.join(temp, 'r.pdf');
  try {
    await new Promise((ok, ruim) => { const p = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(temp, 'perfil'), '--no-pdf-header-footer', '--print-to-pdf=' + novo, url], { stdio: 'ignore' }), t = setTimeout(() => { p.kill(); ruim(new Error('o navegador demorou demais')); }, 40_000); p.on('error', (x) => { clearTimeout(t); ruim(x); }); p.on('exit', () => { clearTimeout(t); ok(); }); });
    if (!fs.existsSync(novo) || fs.statSync(novo).size < 1000) throw new Error('o navegador não gerou o PDF');
    fs.copyFileSync(novo, destino + '.parcial'); fs.renameSync(destino + '.parcial', destino);
  } finally { try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* o navegador ainda segura um arquivo; fica na pasta temporária */ } }
}
