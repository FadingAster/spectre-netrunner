#!/usr/bin/env bash
# Testa a gravação em pedaços (Pedacos.java e Seguro.java) no PC (WSL), sem celular.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Pedacos.java" "$SRC/Perdas.java" "$AQUI/PerdasTeste.java" "$SRC/Seguro.java" "$AQUI/PedacosTeste.java"
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.PedacosTeste
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.PerdasTeste
