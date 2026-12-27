#!/bin/bash
# Spectre: abre uma peça do copiloto no Python só dele.  bash rodar.sh ouvido | boca | instalado
P="${SPECTRE_COPILOTO:-$HOME/spectre-copiloto}"; AQUI="$(cd "$(dirname "$0")" && pwd)"
if [ "$1" = instalado ]; then [ -x "$P/venv/bin/python" ] && [ -d "$P/modelos/vosk-model-small-pt-0.3" ] && [ -s "$P/baixado/pt_BR-faber-medium.onnx" ]; exit; fi
case "$1" in ouvido|boca) exec "$P/venv/bin/python" -I "$AQUI/$1.py" ;; *) echo "use: rodar.sh ouvido | boca | instalado" >&2; exit 2 ;; esac
