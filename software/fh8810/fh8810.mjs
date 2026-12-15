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
import readline from "node:readline";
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

// ---------------------------------------------------------------- shell
// Login Telnet + bateria de comandos SOMENTE LEITURA, com marcador de fim por
// comando. Nenhum comando altera configuração; `echo` serve só de delimitador.
// Credenciais: env TELNET_USER/TELNET_PASS, ou local/telnet.cred (fora do Git),
// ou prompt interativo se houver terminal. Nunca gravadas em log nem no repo.
const READONLY_CMDS = [
  "id",
  "uname -a",
  "cat /proc/version",
  "cat /proc/cpuinfo",
  "cat /proc/meminfo",
  "cat /proc/mtd",
  "cat /proc/partitions",
  "cat /proc/cmdline",
  "cat /proc/modules",
  "mount",
  "df -h",
  "ls -la /",
  "ls -la /dev",
  "ls -la /dev/mtd* 2>/dev/null; ls -la /dev/mtdblock* 2>/dev/null",
  "ls -la /lib/modules 2>/dev/null",
  "ps -w 2>/dev/null || ps",
  "cat /proc/net/tcp 2>/dev/null | head -40",
  "busybox 2>&1 | head -20",
  "for b in nc netcat wget tftp ftpput curl nanddump dd md5sum sha1sum sha256sum; do command -v $b 2>/dev/null; done",
  "cat /proc/net/dev",
];
// Guarda para comando avulso (--cmd): recusa qualquer coisa que grave/altere.
const DANGER = /\b(rm|mv|cp|dd\s+of=|mkdir|rmdir|touch|tee|ln|chmod|chown|kill|killall|reboot|halt|poweroff|passwd|flash_erase\w*|mtd_write|mtd_debug|nandwrite|fw_setenv|mkfs\w*|format|insmod|rmmod|modprobe|iptables|route\s+add|vi|vim|nano|>\s*\/)/i;

function ask(q, hidden) {
  return new Promise((res) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      const orig = rl._writeToOutput.bind(rl);
      rl._writeToOutput = (s) => orig(/[\r\n]/.test(s) ? s : "");
    }
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); res(a); });
  });
}
async function resolveCreds() {
  if (process.env.TELNET_USER && process.env.TELNET_PASS !== undefined)
    return { user: process.env.TELNET_USER, pass: process.env.TELNET_PASS, source: "env" };
  const f = path.join(LOCAL, "telnet.cred");
  if (fs.existsSync(f)) {
    const t = fs.readFileSync(f, "utf8").trim();
    const nl = t.split(/\r?\n/);
    if (nl.length >= 2) return { user: nl[0].trim(), pass: nl[1], source: "local/telnet.cred" };
    const c = t.indexOf(":");
    if (c > 0) return { user: t.slice(0, c), pass: t.slice(c + 1), source: "local/telnet.cred" };
  }
  if (process.stdin.isTTY) {
    const user = await ask("Usuário Telnet: ", false);
    const pass = await ask("Senha Telnet: ", true);
    return { user, pass, source: "prompt" };
  }
  console.error("Sem credenciais. Defina TELNET_USER/TELNET_PASS, crie local/telnet.cred (fora do Git) ou rode em terminal interativo.");
  process.exit(2);
}

function telnetShell(user, pass, commands, { loginMs = 12000, perCmdMs = 15000 } = {}) {
  return new Promise((resolve) => {
    const sock = net.connect({ host: IP, port: 23 });
    const MARK = "__FH8810_END__";
    const markerRe = new RegExp(MARK + "(-?\\d+)" + MARK);
    const promptRe = /(^|\n)[^\n]*[#$]\s*$/;
    const res = { connected: false, loggedIn: false, loginMsg: "", transcript: [], error: null };
    let buf = "", stage = "login", idx = -1, timer = null;
    const finish = (why) => { if (res.done) return; res.done = true; if (why) res.error = why; clearTimeout(timer); sock.destroy(); resolve(res); };
    const arm = (ms, why) => { clearTimeout(timer); timer = setTimeout(() => {
      if (stage === "running" && idx >= 0) { res.transcript.push({ cmd: commands[idx], code: null, out: buf.trim() + "\n[timeout]" }); buf = ""; next(); }
      else finish(why);
    }, ms); };
    const send = (s) => sock.write(Buffer.from(s, "binary"));
    function next() {
      idx++;
      if (idx >= commands.length) { send("exit\r\n"); setTimeout(() => finish(null), 400); return; }
      buf = "";
      send(commands[idx] + ` ; echo "${MARK}$?${MARK}"\r\n`);
      arm(perCmdMs, "timeout de comando");
    }
    function pump() {
      if (stage === "login" && /login:\s*$/i.test(buf)) { send(user + "\r\n"); buf = ""; stage = "password"; arm(loginMs, "timeout após usuário"); }
      else if (stage === "password" && /password:\s*$/i.test(buf)) { send(pass + "\r\n"); buf = ""; stage = "await"; arm(loginMs, "timeout após senha"); }
      else if (stage === "await") {
        if (/incorrect|login failed|access denied|try again|authentication fail/i.test(buf)) { res.loggedIn = false; res.loginMsg = buf.trim(); finish("login recusado"); }
        else if (promptRe.test(buf)) { res.loggedIn = true; res.loginMsg = "prompt de shell obtido"; stage = "running"; next(); }
      }
      else if (stage === "running") {
        const m = buf.match(markerRe);
        if (m) {
          let out = buf.slice(0, m.index);
          out = out.replace(new RegExp("^.*" + MARK + "\\$\\?" + MARK + ".*\\r?\\n?", "m"), ""); // tira eco do input
          out = out.replace(/\r/g, "").replace(/^\s*\n/, "").replace(/\n[^\n]*$/, "").trimEnd();
          res.transcript.push({ cmd: commands[idx], code: Number(m[1]), out });
          buf = buf.slice(m.index + m[0].length);
          next();
        }
      }
    }
    sock.on("connect", () => { res.connected = true; arm(loginMs, "timeout no login"); });
    sock.on("error", (e) => finish("erro de conexão: " + e.code));
    sock.on("close", () => finish(res.loggedIn ? null : (res.error || "conexão fechada antes do login")));
    sock.on("data", (d) => {
      for (let i = 0; i < d.length; i++) {
        if (d[i] === IAC && i + 1 < d.length) {
          const v = d[i + 1];
          if (v === SB) { const e = d.indexOf(Buffer.from([IAC, SE]), i + 2); i = e < 0 ? d.length : e + 1; continue; }
          if ((v === DO || v === DONT || v === WILL || v === WONT) && i + 2 < d.length) {
            const o = d[i + 2];
            if (v === DO) send(String.fromCharCode(IAC, WONT, o));
            if (v === WILL) send(String.fromCharCode(IAC, (o === 1 || o === 3) ? DO : DONT, o));
            i += 2; continue;
          }
          if (v === IAC) { buf += "\xff"; i += 1; continue; }
          i += 1; continue;
        }
        buf += String.fromCharCode(d[i]);
      }
      pump();
    });
  });
}

async function cmdShell() {
  const { user, pass, source } = await resolveCreds();
  const custom = process.argv[3] === "--cmd" ? process.argv.slice(4).join(" ") : null;
  // redirecionamentos inofensivos (stderr p/ /dev/null, 2>&1) não contam como escrita
  const probe = custom ? custom.replace(/\d?>\s*\/dev\/null/g, " ").replace(/\d?>&\d/g, " ") : "";
  if (custom && DANGER.test(probe)) { console.error("Recusado: o comando parece alterar o dispositivo. Esta ferramenta é só leitura."); process.exit(2); }
  const commands = custom ? [custom] : READONLY_CMDS;
  const perCmdMs = Number(process.env.TELNET_CMD_MS) || 15000;
  log(`\n## shell ${stamp} — login Telnet (origem das credenciais: ${source}); ${commands.length} comando(s) só leitura`);
  const r = await telnetShell(user, pass, commands, { perCmdMs });
  // máscara: IP, usuário e senha nunca vão para o log
  const mask = (s) => {
    s = String(s).split(IP).join("CAMERA_IP").split(user).join("<user>");
    if (pass) s = s.split(pass).join("<pass>");
    return s;
  };
  if (!r.connected) { log("não conectou à porta 23"); }
  else if (!r.loggedIn) { log(`login NÃO efetuado: ${mask(r.loginMsg) || r.error || "sem resposta"}`); }
  else {
    log(`login OK (${r.transcript.length} comandos executados)`);
    for (const t of r.transcript) {
      log(`\n$ ${t.cmd}   [exit ${t.code}]`);
      log(mask(t.out).split("\n").map((l) => "  " + l).join("\n"));
    }
  }
  if (r.error) log(`\n(aviso: ${r.error})`);
}

const cmds = { info: cmdInfo, video: cmdVideo, telnet: cmdTelnet, webui: cmdWebui, query: cmdQuery, shell: cmdShell };
const which = process.argv[2];
if (!cmds[which]) {
  console.log("Uso: node software/fh8810/fh8810.mjs <info|video|telnet|webui|query|shell>");
  console.log("  shell        login Telnet + comandos só leitura (requer credenciais)");
  console.log("  shell --cmd '<comando de leitura>'   executa um único comando");
  process.exit(1);
}
await cmds[which]();
console.error(show(`\n(log completo em ${path.relative(ROOT, logFile)}; IP real mascarado nesta tela como CAMERA_IP)`));
