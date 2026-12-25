#!/usr/bin/env bash
# Testa as decisões de religar sozinho e de travar o foco (Vigia.java, Foco.java e o pedido próprio em Comandos.java) e de trocar o vídeo de pilotar (Piloto.java) no PC (WSL), sem celular.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Vigia.java" "$SRC/Foco.java" "$SRC/Comandos.java" "$SRC/Calor.java" "$AQUI/CalorTeste.java" "$AQUI/SozinhoTeste.java" "$SRC/Piloto.java" "$AQUI/PilotoTeste.java"
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.SozinhoTeste
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.CalorTeste
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T/cls" spectre.camerateste.PilotoTeste
node "$AQUI/calor-aviso.mjs"
