// Abre uma página num Edge escondido (ou visível, para medir atraso) e conversa com ele (DevTools). Só no Windows.
// O visível entra como convidado: num perfil novo, o Edge põe por cima da página um aviso para entrar na conta.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export async function abrirEdge(url, porta, { visivel = false } = {}) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'spectre-edge-'));
  const p = spawn(EDGE, [...(visivel ? ['--guest', '--disable-sync'] : ['--headless=new', '--hide-scrollbars']), `--remote-debugging-port=${porta}`, '--window-size=1280,720', '--no-first-run', '--user-data-dir=' + pasta, visivel ? '--app=' + url : url], { stdio: 'ignore' });
  let alvo;
  for (let i = 0; i < 60 && !alvo; i++) { await new Promise((r) => setTimeout(r, 200)); alvo = await fetch(`http://127.0.0.1:${porta}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page' && x.url.startsWith(url))).catch(() => null); }
  if (!alvo) { p.kill(); throw new Error('o Edge não abriu'); }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl), espera = new Map(), erros = []; let id = 0;
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') erros.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); espera.get(d.id)?.(d.result ?? { erro: d.error }); espera.delete(d.id); };
  const c = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await c('Runtime.enable'); await c('Page.enable');
  // Aberto por outro programa, o Edge pode nascer minimizado.
  if (visivel) await c('Browser.setWindowBounds', { windowId: (await c('Browser.getWindowForTarget')).windowId, bounds: { windowState: 'normal' } });
  else await c('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const v = async (x) => (await c('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
  return {
    erros, comando: c, v,
    texto: (s) => v(`document.querySelector(${JSON.stringify(s)})?.textContent ?? null`),
    ve: (s) => v(`!!document.querySelector(${JSON.stringify(s)})?.checkVisibility({ opacityProperty: true, visibilityProperty: true })`),
    async tecla(key, mais = {}) { for (const type of ['keyDown', 'keyUp']) await c('Input.dispatchKeyEvent', { type, key, ...(key.length === 1 && !mais.modifiers ? { text: key } : {}), ...mais }); },
    async clicar(s) { const r = await v(`(()=>{const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); for (const type of ['mousePressed', 'mouseReleased']) await c('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1 }); },
    async mouse(x, y) { await c('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); },
    async foto(arquivo) { fs.writeFileSync(arquivo, Buffer.from((await c('Page.captureScreenshot', { format: 'png' })).data, 'base64')); },
    async fechar() { if (ws.readyState !== WebSocket.OPEN) return; await c('Browser.close').catch(() => {}); ws.close(); await new Promise((r) => { p.once('exit', r); setTimeout(() => { p.kill(); r(); }, 3000); }); try { fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* o Edge ainda segura um arquivo; a pasta é temporária */ } },
  };
}
