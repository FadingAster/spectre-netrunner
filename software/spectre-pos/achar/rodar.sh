#!/bin/bash
# Spectre: abre o programa que acha pessoas, bichos e veículos.  bash rodar.sh <pedaços por imagem>
P="${SPECTRE_ACHAR:-$HOME/spectre-achar}"; AQUI="$(cd "$(dirname "$0")" && pwd)"
if [ ! -d "$P/ort/onnxruntime" ] || [ ! -s "$P/baixado/rfdetr-small.onnx" ]; then echo "Falta instalar. No Ubuntu: bash software/spectre-pos/achar/instalar.sh" >&2; exit 3; fi
N=$(( $(nproc) / 2 )); exec nice -n 10 python3 -I "$AQUI/achar.py" "$P" "$1" "$(( N < 1 ? 1 : N > 6 ? 6 : N ))"
