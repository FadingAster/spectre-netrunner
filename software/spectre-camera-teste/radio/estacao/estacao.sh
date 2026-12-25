#!/usr/bin/env bash
# Compila se preciso e roda a estação com o ar simulado: estacao.sh <porta> [nome=valor...]. Chamado pelo pc/ar.mjs.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
bash "$AQUI/compilar.sh" >&2
echo "ip $(hostname -I)"
exec "${OBJ:-$HOME/spectre-build-estacao}/estacao" "$AQUI/../../../../local/radio/teste-ar" "$@"
