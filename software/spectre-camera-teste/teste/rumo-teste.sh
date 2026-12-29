#!/usr/bin/env bash
# Testa no PC (WSL), sem celular, para onde a câmera aponta: a conta entre as leituras do sensor (Rumo.java) e o caminho do
# rumo no cabeçalho do vídeo, do código do app (Rtp.java) ao da estação (pc/ltr.mjs).
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Rumo.java" "$SRC/Rtp.java" "$AQUI/RumoTeste.java"
java -Dfile.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.RumoTeste > "$T/pacotes.txt"
cat > "$T/ler.mjs" <<'JS'
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const { inicioDaCarga, lerRumo, lerExtensao, nalsH264 } = await import(pathToFileURL(process.argv[2]));
const l = fs.readFileSync(process.argv[3], 'utf8').trim().split('\n').map((x) => { const [m, h] = x.split(' '); return [Number(m), Buffer.from(h, 'hex')]; });
for (const modo of [0, 1, 2, 3]) {
  const p = l.filter(([m]) => m === modo).map(([, b]) => b), r = p.map(lerRumo); assert.equal(p.length, 3); assert.ok(p.every((b) => b.length <= 1240));
  assert.equal(!!r[0], modo >= 2); assert.equal(r[1], null); assert.equal(r[2], null);
  if (r[0]) { [0.5, -0.5, 0.1, -0.7].forEach((x, i) => assert.ok(Math.abs(r[0].q[i] - x) < 1e-3)); assert.equal(r[0].focal, 0.3906); assert.equal(r[0].quartos, 3); }
  const e = lerExtensao(p[0]); if (modo & 1) assert.equal(e.n, 77); else assert.ok(!e);
  const nals = nalsH264(p.map((b) => b.subarray(inicioDaCarga(b)))), nal = nals.at(-1); assert.equal(nal.length, 3000); for (let i = 1; i < 3000; i++) assert.equal(nal[i], 1 + (i + 4) % 200);
}
console.log('rumo da câmera, do app à estação: APROVADO');
JS
node "$T/ler.mjs" "$AQUI/../pc/ltr.mjs" "$T/pacotes.txt"
