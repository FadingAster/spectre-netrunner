#!/usr/bin/env node
// Verificação do site e revisão automática de privacidade, sem dependências.
// Uso: node scripts/check-site.mjs
//  1. Links internos de index.html e doc.html (arquivos, âncoras, chaves de doc.html?f=).
//  2. IDs duplicados nas páginas HTML.
//  3. Manifesto do visualizador x arquivos Markdown existentes.
//  4. Renderiza cada Markdown com site/js/md.js e verifica os links relativos.
//  5. Varredura de privacidade: IPs privados reais, credenciais, e-mails, MACs,
//     arquivos binários de firmware/dumps fora dos diretórios ignorados.
// Sai com código 1 se houver erro. A revisão humana continua obrigatória.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ---------- carregar manifest.js e md.js num sandbox ----------
const sandbox = { window: {} };
sandbox.globalThis = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(read("site/js/manifest.js"), sandbox);
vm.runInContext(read("site/js/md.js"), sandbox);
const DOCS = sandbox.window.NR_DOCS;
const MD = sandbox.window.NRMarkdown;
if (!Array.isArray(DOCS) || !MD) { console.error("Falha ao carregar manifest.js/md.js"); process.exit(1); }
const byKey = Object.fromEntries(DOCS.map((d) => [d.key, d]));
const byPath = Object.fromEntries(DOCS.map((d) => [d.path, d]));

// ---------- 3. manifesto ----------
for (const d of DOCS) if (!exists(d.path)) err(`manifest.js: arquivo inexistente ${d.path}`);
for (const f of fs.readdirSync(path.join(ROOT, "docs"))) {
  if (f.endsWith(".md") && !byPath["docs/" + f]) err(`docs/${f} não está em site/js/manifest.js`);
}

// ---------- 4. renderização dos Markdown ----------
function resolveFrom(baseDir, href) {
  const out = [];
  for (const p of (baseDir ? baseDir + "/" + href : href).split("/")) {
    if (p === "" || p === ".") continue;
    if (p === "..") out.pop(); else out.push(p);
  }
  return out.join("/");
}
const docIds = {};
for (const d of DOCS) {
  if (!exists(d.path)) continue;
  const baseDir = d.path.includes("/") ? d.path.slice(0, d.path.lastIndexOf("/")) : "";
  const targets = [];
  let res;
  try {
    res = MD.render(read(d.path), {
      linkFix: (href) => { targets.push(href); return href; },
    });
  } catch (e) {
    err(`${d.path}: falha ao renderizar (${e.message})`);
    continue;
  }
  docIds[d.key] = new Set(res.headings.map((h) => h.id));
  for (const t of targets) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith("#")) continue;
    const file = resolveFrom(baseDir, t.split("#")[0]);
    if (!exists(file)) err(`${d.path}: link quebrado → ${t}`);
  }
}

// ---------- 1 e 2. páginas HTML ----------
for (const page of ["index.html", "doc.html"]) {
  const html = read(page);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const idSet = new Set(ids);
  const seen = new Set();
  for (const id of ids) { if (seen.has(id)) err(`${page}: id duplicado "${id}"`); seen.add(id); }
  for (const m of html.matchAll(/\s(?:href|src|xlink:href)="([^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, "&");
    if (/^(https?:|mailto:)/i.test(url)) continue;
    if (url.startsWith("url(")) continue;
    if (url.startsWith("#")) {
      if (!idSet.has(url.slice(1))) err(`${page}: âncora inexistente ${url}`);
      continue;
    }
    const [pathPart, hash = ""] = url.split("#");
    const [file, query = ""] = pathPart.split("?");
    if (!exists(file)) { err(`${page}: arquivo inexistente ${url}`); continue; }
    if (file === "doc.html") {
      const key = new URLSearchParams(query).get("f");
      if (key && !byKey[key]) err(`${page}: doc.html?f=${key} não está no manifesto`);
      if (key && hash && docIds[key] && !docIds[key].has(hash)) err(`${page}: âncora #${hash} não existe em ${byKey[key].path}`);
    }
  }
  for (const m of html.matchAll(/url\(#([\w-]+)\)/g)) {
    if (!idSet.has(m[1])) err(`${page}: marcador SVG inexistente #${m[1]}`);
  }
}

// ---------- 5. privacidade ----------
const SKIP_DIRS = new Set([".git", "node_modules", "local", "private", "backups", "captures", "logs"]);
const TEXT_EXT = new Set([".md", ".html", ".js", ".mjs", ".css", ".json", ".yml", ".yaml", ".txt", ".svg", ".xml", ".sh", ".py"]);
const BINARY_RISK = /\.(bin|img|dump|mtd|pcap|pcapng|bak)$/i;
const SELF = "scripts/check-site.mjs";
const ALLOWED_IPS = new Set(["192.168.1.100", "127.0.0.1", "0.0.0.0"]); // 192.168.1.100 = exemplo fictício documentado
const PRIVATE_IP = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/;

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory()) { if (!SKIP_DIRS.has(ent.name)) walk(path.join(dir, ent.name)); continue; }
    const full = path.join(dir, ent.name);
    const r = rel(full);
    if (BINARY_RISK.test(ent.name)) err(`privacidade: arquivo binário/captura fora de local/: ${r}`);
    if (!TEXT_EXT.has(path.extname(ent.name).toLowerCase()) || r === SELF) continue;
    const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      const at = `${r}:${i + 1}`;
      for (const m of line.matchAll(/(?<![\d.])(\d{1,3}(?:\.\d{1,3}){3})(?![\d.])/g)) {
        const ip = m[1];
        if (ALLOWED_IPS.has(ip)) continue;
        if (ip.split(".").some((o) => Number(o) > 255)) continue;
        // versão de 4 números (ex.: 3.0.5.24, uClibc 0.9.32.1) não é IP: nenhum octeto > 255 e vem
        // após "version"/"v" ou um nome de biblioteca/ferramenta, ou é seguida por "-" (ex.: 0.9.32.1-git)
        const before = line.slice(0, m.index);
        const after = line.slice(m.index + ip.length);
        if (/\bv(er(s(ion|ão|ao))?)?[\s.:=]*$/i.test(before) || /version/i.test(line)) continue;
        if (/\b(uclibc|glibc|musl|libc|busybox|upx|kernel|sdk)[\s-]*$/i.test(before) || /^-\w/.test(after)) continue;
        if (PRIVATE_IP.test(ip)) err(`privacidade: IP privado ${ip} em ${at} (use CAMERA_IP ou o exemplo 192.168.1.100)`);
        else warn(`possível endereço IP ${ip} em ${at}`);
      }
      // credencial real: chave seguida de um valor concreto. Placeholders de documentação
      // (…, <u>, ***, fim de linha, crase, outro campo) não contam.
      if (/\b(senha|password|passwd|pwd)\s*[:=]\s*(?![\s<`"'.…*%$)&\\/]|\.\.\.)[^\s<`"'&]{3,}/i.test(line)) err(`privacidade: possível credencial em ${at}`);
      if (/\b(api[_-]?key|token|secret)\s*[:=]\s*['"]?[\w-]{8,}/i.test(line)) err(`privacidade: possível segredo em ${at}`);
      if (/\badmin\s*[:/]\s*\S+/i.test(line) && !/https?:\/\//.test(line)) warn(`verificar se não é credencial em ${at}`);
      if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(line)) err(`privacidade: e-mail em ${at}`);
      if (/\b([0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/i.test(line)) err(`privacidade: possível endereço MAC em ${at}`);
    });
  }
}
walk(ROOT);

// ---------- relatório ----------
for (const w of warnings) console.log("AVISO  " + w);
for (const e of errors) console.log("ERRO   " + e);
console.log(`\n${DOCS.length} documentos no manifesto · ${errors.length} erro(s) · ${warnings.length} aviso(s)`);
if (errors.length) process.exit(1);
console.log("OK — links, âncoras, manifesto e varredura de privacidade sem erros.");
console.log("Lembrete: a varredura automática não substitui a revisão humana antes do commit.");
