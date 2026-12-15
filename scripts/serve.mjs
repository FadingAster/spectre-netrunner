#!/usr/bin/env node
// Servidor estático mínimo para pré-visualizar o site localmente, sem
// dependências. Serve a raiz do repositório, como o GitHub Pages.
// Uso: node scripts/serve.mjs [porta]   (padrão 8000, somente 127.0.0.1)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8000);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};
// Nunca servir diretórios privados/locais, mesmo na pré-visualização.
const BLOCKED = /^(\.git|local|private|backups|captures|logs|node_modules)(\/|$)/;

const server = http.createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "");
  } catch {
    res.writeHead(400).end("Requisição inválida");
    return;
  }
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  const file = path.resolve(ROOT, rel);
  const relNorm = path.relative(ROOT, file).split(path.sep).join("/");
  if (relNorm.startsWith("..") || path.isAbsolute(relNorm) || BLOCKED.test(relNorm)) {
    res.writeHead(403).end("Proibido");
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("404 — não encontrado: " + relNorm);
      console.log("404", relNorm);
      return;
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Site em http://localhost:${PORT}/  (Ctrl+C para encerrar)`);
});
