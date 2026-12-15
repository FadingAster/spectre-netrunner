#!/usr/bin/env node
// FH8810-Lab — ferramenta de investigação SOMENTE LEITURA da câmera IP.
//
// Garantias deste código:
//   - HTTP: apenas GET. Não há PUT/POST/DELETE em lugar nenhum.
//   - Telnet: só lê o banner. Responde à negociação de opções do protocolo
//     (recusando tudo, exceto ECHO/SGA do servidor) e NÃO envia usuário,
//     senha nem comandos.
//   - O endereço vem de CAMERA_IP (variável de ambiente ou local/camera.env,
//     ignorado pelo Git). Nunca fixe IP real no código.
//   - Saídas completas vão para local/logs/ (privado). Não publique esses logs.
//
// Uso: node software/fh8810/fh8810.mjs <comando>
//   info    página inicial e cabeçalhos HTTP
//   video   configuração e capacidades dos canais 0 e 1 (API PSIA/YG)
//   telnet  banner e negociação da porta 23, sem login
//   webui   baixa os arquivos estáticos da interface web e lista os caminhos
//           de API citados neles (mapa da API sem adivinhar endpoints)
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const LOCAL = path.join(ROOT, "local");
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const today = stamp.slice(0, 10);

function cameraIp() {
  if (process.env.CAMERA_IP) return process.env.CAMERA_IP.trim();
  const f = path.join(LOCAL, "camera.env");
  if (fs.existsSync(f)) {
    const m = fs.readFileSync(f, "utf8").match(/^\s*CAMERA_IP\s*=\s*(\S+)/m);
    if (m) return m[1];
  }
  console.error("Defina CAMERA_IP (variável de ambiente ou local/camera.env).");
  process.exit(2);
}
const IP = cameraIp();
if (!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(IP)) {
  console.error(`Recusado: ${IP} não é endereço de rede privada. Esta ferramenta é só para a LAN local.`);
  process.exit(2);
}

const logDir = path.join(LOCAL, "logs");
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, `fh8810-${today}.log`);
function log(...parts) {
  const line = parts.join(" ");
  console.log(line);
  fs.appendFileSync(logFile, line + "\n");
}
// Na tela, o IP real é mascarado; no log local ele fica registrado.
const show = (s) => String(s).split(IP).join("CAMERA_IP");

async function get(p, { binary = false, timeout = 6000 } = {}) {
  const url = `http://${IP}${p.startsWith("/") ? p : "/" + p}`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { method: "GET", signal: ctl.signal, redirect: "manual" });
    const buf = Buffer.from(await r.arrayBuffer());
    return { url, status: r.status, headers: Object.fromEntries(r.headers), body: binary ? buf : buf.toString("utf8"), size: buf.length };
  } catch (e) {
    return { url, status: 0, error: e.name === "AbortError" ? "timeout" : e.message, headers: {}, body: "", size: 0 };
  } finally {
    clearTimeout(t);
  }
}

// ---------------------------------------------------------------- info
async function cmdInfo() {
  const r = await get("/");
  log(`\n## info ${stamp}`);
  log(`GET / → ${r.status || r.error} (${r.size} bytes)`);
  for (const [k, v] of Object.entries(r.headers)) log(`  ${k}: ${v}`);
  const title = (r.body.match(/<title>([^<]*)<\/title>/i) || [])[1];
  if (title !== undefined) log(`  <title>: ${title}`);
}

// ---------------------------------------------------------------- video
function parseXml(xml) {
  const out = {};
  for (const m of xml.matchAll(/<(\w+)([^>]*)>([^<]*)<\/\1>/g)) {
    const attrs = Object.fromEntries([...m[2].matchAll(/(\w+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
    out[m[1]] = { value: m[3], ...attrs };
  }
  return out;
}
async function cmdVideo() {
  log(`\n## video ${stamp}`);
  for (const ch of [0, 1]) {
    const cur = await get(`/PSIA/YG/videoSetting/${ch}`);
    const cap = await get(`/PSIA/YG/videoSetting/${ch}/capabilities`);
    log(`canal ${ch}: config HTTP ${cur.status || cur.error} · capacidades HTTP ${cap.status || cap.error}`);
    const a = parseXml(cur.body), b = parseXml(cap.body);
    for (const k of Object.keys({ ...a, ...b })) {
      const lim = b[k] ? [b[k].opt && `opt=${b[k].opt}`, b[k].min && `min=${b[k].min}`, b[k].max && `max=${b[k].max}`].filter(Boolean).join(" ") : "";
      log(`  ${k.padEnd(26)} ${String(a[k]?.value ?? "—").padEnd(8)} ${lim}`);
    }
  }
}

// ---------------------------------------------------------------- telnet
const IAC = 255, DONT = 254, DO = 253, WONT = 252, WILL = 251, SB = 250, SE = 240;
const OPT = { 0: "BINARY", 1: "ECHO", 3: "SGA", 5: "STATUS", 24: "TTYPE", 31: "NAWS", 32: "TSPEED", 33: "LFLOW", 34: "LINEMODE", 35: "XDISPLOC", 36: "OLD-ENVIRON", 39: "NEW-ENVIRON" };
const VERB = { [DO]: "DO", [DONT]: "DONT", [WILL]: "WILL", [WONT]: "WONT" };
function cmdTelnet() {
  return new Promise((resolve) => {
    log(`\n## telnet ${stamp} — somente leitura, nenhuma credencial enviada`);
    const sock = net.connect({ host: IP, port: 23 });
    const neg = [];
    let text = "";
    let raw = Buffer.alloc(0);
    let done = false;
    const finish = (why) => {
      if (done) return;
      done = true;
      sock.destroy();
      log(`conexão: ${why}`);
      log(`negociação recebida: ${neg.length ? neg.join(", ") : "nenhuma"}`);
      log(`texto recebido (${text.length} caracteres):`);
      log(text.length ? text.replace(/\r/g, "").split("\n").map((l) => "  | " + l).join("\n") : "  (vazio)");
      log(`bytes brutos (hex, até 256): ${raw.subarray(0, 256).toString("hex")}`);
      resolve();
    };
    const timer = setTimeout(() => finish("encerrada pelo cliente após 8 s"), 8000);
    sock.setTimeout(8000);
    sock.on("connect", () => log("TCP 23 conectado"));
    sock.on("error", (e) => { clearTimeout(timer); finish("erro " + e.code); });
    sock.on("close", () => { clearTimeout(timer); finish("fechada pelo servidor"); });
    sock.on("data", (d) => {
      raw = Buffer.concat([raw, d]);
      for (let i = 0; i < d.length; i++) {
        if (d[i] === IAC && i + 1 < d.length) {
          const v = d[i + 1];
          if (v === SB) { // subnegociação: pular até IAC SE
            const end = d.indexOf(Buffer.from([IAC, SE]), i + 2);
            neg.push(`SB ${OPT[d[i + 2]] || d[i + 2]}`);
            i = end < 0 ? d.length : end + 1;
            continue;
          }
          if (v in VERB && i + 2 < d.length) {
            const o = d[i + 2];
            neg.push(`${VERB[v]} ${OPT[o] || o}`);
            // resposta mínima: aceita ECHO/SGA do servidor, recusa o resto
            let reply = null;
            if (v === DO) reply = [IAC, WONT, o];
            if (v === WILL) reply = [IAC, (o === 1 || o === 3) ? DO : DONT, o];
            if (reply) sock.write(Buffer.from(reply));
            i += 2;
            continue;
          }
          if (v === IAC) { text += "\xff"; i += 1; continue; }
          i += 1;
          continue;
        }
        text += String.fromCharCode(d[i]);
      }
      // ao ver um prompt, espera 1,5 s por mais texto e encerra sem responder
      if (/(login|user ?name|password|senha)\s*:\s*$|[#$>]\s*$/i.test(text)) {
        clearTimeout(timer);
        setTimeout(() => finish("prompt detectado; encerrada sem enviar nada"), 1500);
      }
    });
  });
}

// ---------------------------------------------------------------- webui
async function cmdWebui() {
  const outDir = path.join(LOCAL, "capturas", `webui-${today}`);
  fs.mkdirSync(outDir, { recursive: true });
  log(`\n## webui ${stamp} → ${path.relative(ROOT, outDir)}`);
  const queue = ["/"], seen = new Set(), apis = new Map();
  // referências: atributos src/href, strings com nome de arquivo e $LAB.script("...")
  const REF = /(?:src|href)\s*=\s*["']([^"'#?]+\.(?:js|css|html?|xml|json))["'?]|["'`](\/?[\w./-]+\.(?:js|html?|xml))["'`?]|\.script\(\s*["']([^"'?]+\.js)/gi;
  const API = /["'`]((?:\/)?(?:PSIA|ISAPI|cgi-bin|onvif|web|api|cgi)\/[\w./{}%-]*|[\w/-]*\.cgi(?:\?[\w=&%-]*)?)["'`]/g;
  while (queue.length && seen.size < 60) {
    const p = queue.shift();
    if (seen.has(p)) continue;
    seen.add(p);
    const r = await get(p);
    const name = (p === "/" ? "index.html" : p.replace(/^\/+/, "")).replace(/[\\:*?"<>|]/g, "_");
    if (r.status === 200) {
      const dest = path.join(outDir, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, r.body);
    }
    log(`GET ${p} → ${r.status || r.error} (${r.size} bytes)`);
    if ([301, 302, 303, 307, 308].includes(r.status) && r.headers.location) {
      // segue redirecionamento apenas dentro da própria câmera
      const loc = new URL(r.headers.location, `http://${IP}${p}`);
      if (loc.hostname === IP && !seen.has(loc.pathname)) queue.push(loc.pathname);
      continue;
    }
    if (r.status !== 200) continue;
    const base = p.endsWith("/") ? p : p.slice(0, p.lastIndexOf("/") + 1);
    for (const m of r.body.matchAll(REF)) {
      const ref = m[1] || m[2] || m[3];
      if (/^(https?:)?\/\//.test(ref)) continue;
      const abs = ref.startsWith("/") ? ref : path.posix.normalize(base + ref);
      if (!seen.has(abs)) queue.push(abs);
    }
    for (const m of r.body.matchAll(API)) {
      const a = m[1];
      if (!apis.has(a)) apis.set(a, new Set());
      apis.get(a).add(name);
    }
  }
  log(`\narquivos lidos: ${seen.size}`);
  log(`caminhos de API citados nos arquivos (${apis.size}) — NÃO testados, apenas encontrados no código:`);
  for (const [a, files] of [...apis].sort()) log(`  ${a}    ← ${[...files].join(", ")}`);
}

// ---------------------------------------------------------------- query
// GETs sem parâmetros que a própria interface chama (alguns antes do login).
// Nenhum envia usuário/senha. Lista fixa: a ferramenta não adivinha endpoints.
const SAFE_GETS = [
  "/PSIA/YG/system/time",
  "/PSIA/YG/getSupported",
  "/PSIA/YG/netWork/getAllPort",
  "/PSIA/YG/netWork/getNetSupported",
];
async function cmdQuery() {
  log(`\n## query ${stamp} — GETs sem parâmetros, nenhuma credencial`);
  for (const p of SAFE_GETS) {
    const r = await get(p);
    log(`\nGET ${p} → ${r.status || r.error} (${r.size} bytes)`);
    if (r.status === 200 && /xml|text/.test(r.headers["content-type"] || "") || (r.body && r.body.trim().startsWith("<"))) {
      log(r.body.replace(/>\s*</g, ">\n<").split("\n").map((l) => "  " + l.trim()).join("\n"));
    } else if (r.body) {
      log("  " + r.body.slice(0, 400).replace(/\n/g, "\n  "));
    }
  }
}

const cmds = { info: cmdInfo, video: cmdVideo, telnet: cmdTelnet, webui: cmdWebui, query: cmdQuery };
const which = process.argv[2];
if (!cmds[which]) {
  console.log("Uso: node software/fh8810/fh8810.mjs <info|video|telnet|webui>");
  process.exit(1);
}
await cmds[which]();
console.error(show(`\n(log completo em ${path.relative(ROOT, logFile)}; IP real mascarado nesta tela como CAMERA_IP)`));
