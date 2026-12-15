#!/usr/bin/env node
// Servidor TFTP mínimo de RECEPÇÃO (apenas WRQ/escrita), para o backup do
// firmware: a câmera envia cada partição por `tftp -p`, e este servidor grava
// em local/backups/. Não envia arquivos (RRQ é recusado), então não há como a
// câmera baixar nada daqui. Calcula MD5/SHA1 do recebido para conferir com os
// hashes lidos na câmera.
//
// Uso: node software/fh8810/tftp-recv.mjs [porta] [segundos_ocioso]
//   porta           UDP (padrão 6969)
//   segundos_ocioso encerra após esse tempo sem pacotes (padrão 60)
import dgram from "node:dgram";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "local", "backups");
fs.mkdirSync(OUT, { recursive: true });
const PORT = Number(process.argv[2]) || 6969;
const IDLE = (Number(process.argv[3]) || 60) * 1000;

const OP = { RRQ: 1, WRQ: 2, DATA: 3, ACK: 4, ERROR: 5, OACK: 6 };
const sock = dgram.createSocket("udp4");
const xfers = new Map(); // key addr:port -> estado
let idleTimer;
const bump = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { console.log(`(ocioso ${IDLE / 1000}s — encerrando)`); sock.close(); process.exit(0); }, IDLE); };

function sendErr(rinfo, code, msg) {
  const b = Buffer.concat([Buffer.from([0, OP.ERROR, 0, code]), Buffer.from(msg, "ascii"), Buffer.from([0])]);
  sock.send(b, rinfo.port, rinfo.address);
}
function ack(rinfo, block) {
  const b = Buffer.from([0, OP.ACK, (block >> 8) & 0xff, block & 0xff]);
  sock.send(b, rinfo.port, rinfo.address);
}
function oack(rinfo, opts) {
  const parts = [Buffer.from([0, OP.OACK])];
  for (const [k, v] of Object.entries(opts)) parts.push(Buffer.from(k + "\0" + v + "\0", "ascii"));
  sock.send(Buffer.concat(parts), rinfo.port, rinfo.address);
}

sock.on("message", (msg, rinfo) => {
  bump();
  const op = msg.readUInt16BE(0);
  const key = `${rinfo.address}:${rinfo.port}`;
  if (op === OP.RRQ) { sendErr(rinfo, 2, "leitura nao permitida"); return; }
  if (op === OP.WRQ) {
    const parts = msg.slice(2).toString("latin1").split("\0");
    const filename = path.basename(parts[0]).replace(/[^\w.\-]/g, "_") || "dump.bin";
    const opts = {};
    for (let i = 2; i + 1 < parts.length; i += 2) { if (parts[i]) opts[parts[i].toLowerCase()] = parts[i + 1]; }
    const dest = path.join(OUT, filename);
    const st = { fd: fs.openSync(dest, "w"), bytes: 0, block: 0, blksize: 512, dest, filename, hashMd5: crypto.createHash("md5"), hashSha1: crypto.createHash("sha1"), done: false };
    const reply = {};
    if (opts.blksize) { st.blksize = Math.min(Math.max(parseInt(opts.blksize, 10) || 512, 8), 8192); reply.blksize = String(st.blksize); }
    if ("tsize" in opts) reply.tsize = opts.tsize || "0";
    if (opts.timeout) reply.timeout = opts.timeout;
    xfers.set(key, st);
    console.log(`WRQ ${filename}  blksize=${st.blksize}${opts.tsize ? " tsize=" + opts.tsize : ""}`);
    if (Object.keys(reply).length) oack(rinfo, reply); else ack(rinfo, 0);
    return;
  }
  if (op === OP.DATA) {
    const st = xfers.get(key);
    if (!st) { sendErr(rinfo, 5, "transferencia desconhecida"); return; }
    const block = msg.readUInt16BE(2);
    const data = msg.slice(4);
    const expected = (st.block + 1) & 0xffff;
    if (block === expected) {
      fs.writeSync(st.fd, data);
      st.hashMd5.update(data); st.hashSha1.update(data);
      st.bytes += data.length; st.block = block;
      if (data.length < st.blksize) {
        fs.closeSync(st.fd); st.done = true;
        ack(rinfo, block);
        console.log(`OK  ${st.filename}  ${st.bytes} bytes  md5=${st.hashMd5.digest("hex")}  sha1=${st.hashSha1.digest("hex")}`);
        xfers.delete(key);
        return;
      }
    }
    ack(rinfo, st.block); // re-ACK em duplicata
    return;
  }
  if (op === OP.ERROR) { console.log(`ERRO do cliente: ${msg.slice(4).toString("latin1")}`); }
});

sock.on("error", (e) => { console.error("socket:", e.message); process.exit(1); });
sock.bind(PORT, () => { console.log(`TFTP (recepção) em 0.0.0.0:${PORT} → ${path.relative(ROOT, OUT)}  (ocioso ${IDLE / 1000}s)`); bump(); });
