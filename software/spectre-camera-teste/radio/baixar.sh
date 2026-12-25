#!/usr/bin/env bash
# Spectre: baixa o PixelPilot (com devourer e wfb-ng) no commit fixado, numa pasta nova e vazia.
# Rodar no WSL: bash baixar.sh [pasta]   (padrão: ~/spectre-terceiros-<data>)
# Código de terceiros, GPL (PixelPilot e wfb-ng GPL-3.0, devourer GPL-2.0). Não entra no nosso Git.
set -euo pipefail
PP_COMMIT=8141548e83e72d3c773a71696cfa97eb41559880        # PixelPilot, 31/10/2026
DEVOURER_COMMIT=bb03774c9968c1fbe3430d3d830b5091f7a47022  # submódulo do PixelPilot, 02/08/2026
WFB_COMMIT=3504a3870189fdc4bb1f7e2a2f141a740973a185       # submódulo do PixelPilot, 27/08/2026
DEST="${1:-$HOME/spectre-terceiros-$(date +%Y-%m-%d)}"
if [ -e "$DEST/PixelPilot" ]; then echo "Já existe: $DEST/PixelPilot (apagar ou escolher outra pasta)"; exit 1; fi
mkdir -p "$DEST"
git clone --quiet https://github.com/OpenIPC/PixelPilot.git "$DEST/PixelPilot"
cd "$DEST/PixelPilot"
git -c advice.detachedHead=false checkout --quiet "$PP_COMMIT"
git submodule update --init --quiet app/wfbngrtl8812/src/main/cpp/devourer app/wfbngrtl8812/src/main/cpp/wfb-ng
CPP=app/wfbngrtl8812/src/main/cpp
test "$(git -C $CPP/devourer rev-parse HEAD)" = "$DEVOURER_COMMIT" || { echo "devourer fora do commit esperado"; exit 1; }
test "$(git -C $CPP/wfb-ng rev-parse HEAD)" = "$WFB_COMMIT" || { echo "wfb-ng fora do commit esperado"; exit 1; }
echo "PP=$DEST/PixelPilot/$CPP"
