#!/bin/bash
# Spectre: instala o que acha pessoas, bichos e veículos nas gravações, numa pasta só dele. Roda no Ubuntu do WSL ou num Linux comum.
#   bash instalar.sh          Para desinstalar: apagar ~/spectre-achar
# Só aqui usa a internet (~142 MB). Precisa de Python 3.12 de 64 bits com numpy (sudo apt install python3-numpy) e curl.
#   RF-DETR small, da Roboflow, convertido pela onnx-community: licença Apache 2.0.   ONNX Runtime, da Microsoft: licença MIT.
set -euo pipefail
P="${SPECTRE_ACHAR:-$HOME/spectre-achar}"; mkdir -p "$P/baixado"
python3 -I -c 'import sys, numpy; assert sys.version_info[:2] == (3, 12)' || { echo "ERRO: precisa do Python 3.12 com numpy" >&2; exit 1; }

baixar() { # endereço, nome, sha256 do arquivo conferido em 29/12/2026
  local f="$P/baixado/$2"
  [ -s "$f" ] || { curl -fL --retry 3 -sS -o "$f.parcial" "$1"; mv "$f.parcial" "$f"; }
  local s; s=$(sha256sum "$f" | cut -d' ' -f1)
  if [ "$s" != "$3" ]; then echo "ERRO: $2 veio diferente do esperado ($s)" >&2; rm -f "$f"; exit 1; fi
  echo "$2  $s"
}
ORT=onnxruntime-1.32.0-cp312-cp312-manylinux_2_28_x86_64.whl
baixar https://files.pythonhosted.org/packages/a3/81/55845186c20cba59f614991f4065dea148e48eeb9749893768c85ce64327/$ORT $ORT 99e1074c4b2197accd5073052a465361be17b89c093b8ffb6e6bd8f986c52df8
baixar https://huggingface.co/onnx-community/rfdetr_small-ONNX/resolve/63463b68b200177d1fea7015f11f3cebb0ba4eeb/onnx/model.onnx rfdetr-small.onnx 121cc1476a7b69d865ca4bdc2bca59a3239020d227e4c3f35a811bef81aeb7f1
rm -rf "$P/ort.parcial"; python3 -I -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$P/baixado/$ORT" "$P/ort.parcial"; rm -rf "$P/ort"; mv "$P/ort.parcial" "$P/ort"
python3 -I -c 'import sys; sys.path.insert(0, sys.argv[1]); import onnxruntime; print("ONNX Runtime", onnxruntime.__version__)' "$P/ort"; du -sh "$P" | cut -f1
