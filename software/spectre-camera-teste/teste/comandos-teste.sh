#!/usr/bin/env bash
# Testa o canal de comandos (Comandos.java e pc/comandos.mjs) no PC (WSL), sem celular.
# 1) estação em Java com 30% de perda; 2) estação em Node (a da NETRUNNER) contra o celular falso em Java.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Comandos.java" "$AQUI/ComandosTeste.java"
FALHOU=0
java -cp "$T/cls" spectre.camerateste.ComandosTeste interno || FALHOU=1
if ! command -v node >/dev/null; then echo "sem node no WSL: estação em Node não testada"; exit 1; fi
java -cp "$T/cls" spectre.camerateste.ComandosTeste drone 5614 5615 6 &
CEL=$!
sleep 0.5
node "$AQUI/../pc/comandos.mjs" --teste --celular 127.0.0.1 --porta-celular 5614 --porta-local 5615 --perda 0.3 || FALHOU=1
wait $CEL || FALHOU=1
exit $FALHOU
