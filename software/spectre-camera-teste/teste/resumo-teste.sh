#!/usr/bin/env bash
# Testa no PC (WSL), sem celular, os textos e avisos da tela do app (Resumo.java) e o que ela lê do canal (Comandos.java).
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Resumo.java" "$SRC/Comandos.java" "$AQUI/ResumoTeste.java" "$AQUI/ComandosTelaTeste.java"
J="java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp $T/cls"
$J spectre.camerateste.ResumoTeste
$J spectre.camerateste.ComandosTelaTeste
