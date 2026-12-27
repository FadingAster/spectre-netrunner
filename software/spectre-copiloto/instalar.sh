#!/bin/bash
# Spectre: instala o ouvido (Vosk) e a boca (Piper) do copiloto, numa pasta só deles. Roda no Ubuntu do WSL ou num Linux comum.
#   bash instalar.sh          Para desinstalar: apagar ~/spectre-copiloto
# Só aqui usa a internet. Precisa de python3 com venv, curl e unzip (ou o próprio python para abrir o zip).
set -euo pipefail
P="${SPECTRE_COPILOTO:-$HOME/spectre-copiloto}"; mkdir -p "$P/baixado" "$P/modelos"

baixar() { # endereço, nome, sha256 do arquivo conferido em 26/12/2026
  local f="$P/baixado/$2"
  [ -s "$f" ] || { curl -fL --retry 3 -sS -o "$f.parcial" "$1"; mv "$f.parcial" "$f"; }
  local s; s=$(sha256sum "$f" | cut -d' ' -f1)
  if [ "$s" != "$3" ]; then echo "ERRO: $2 veio diferente do esperado ($s)" >&2; rm -f "$f"; exit 1; fi
  echo "$2  $s"
}
[ -x "$P/venv/bin/python" ] || python3 -m venv "$P/venv"
"$P/venv/bin/pip" install -q --disable-pip-version-check --only-binary=:all: --no-binary=srt vosk==0.3.45 piper-tts==1.9.2 # srt só existe em código-fonte

VOZ=https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium
baixar https://alphacephei.com/vosk/models/vosk-model-small-pt-0.3.zip vosk-model-small-pt-0.3.zip 6e1ce909032e1afa7a88e68a3d628ecafff302bdf195befab308826c395e93b7 &
baixar $VOZ/pt_BR-faber-medium.onnx pt_BR-faber-medium.onnx 75e913eb463db0b6ac7ddf68d3e4c9ac19ace36dc3b710a81039b448352b8ffc &
baixar $VOZ/pt_BR-faber-medium.onnx.json pt_BR-faber-medium.onnx.json 6b6801319e5a70aa4d75c63343515f55d1cd671ecd1ac511586bc16216812261 &
baixar $VOZ/MODEL_CARD faber-MODEL_CARD a99caaa7e04fea58294ba4dea46a7ba07fa1f7902c6dff65b6ea2be0e98c5132 &
for j in $(jobs -p); do wait "$j"; done

[ -d "$P/modelos/vosk-model-small-pt-0.3" ] || "$P/venv/bin/python" -I -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$P/baixado/vosk-model-small-pt-0.3.zip" "$P/modelos"
"$P/venv/bin/pip" list --format=freeze --disable-pip-version-check; du -sh "$P" | cut -f1
