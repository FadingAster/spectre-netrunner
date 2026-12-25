#!/usr/bin/env bash
# Spectre: gera o par de chaves do WFB-ng (drone.key e gs.key) em local/radio/, fora do Git.
# Rodar no WSL: bash chaves.sh   (precisa do PixelPilot de baixar.sh e da libsodium: apt install libsodium-dev)
#   drone.key = secreta do drone + pública da estação -> vai para o celular (adb push, ver RadioWfb.java)
#   gs.key    = secreta da estação + pública do drone -> fica na NETRUNNER
# São SEGREDOS: não copiar para docs/, site, commits nem conversas. Gerar de novo invalida o par antigo.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
PP="${PP:-$HOME/spectre-terceiros-2026-12-22/PixelPilot/app/wfbngrtl8812/src/main/cpp}"
DEST="$RAIZ/local/radio/chaves-$(date +%Y-%m-%d)"
if [ -e "$DEST/drone.key" ]; then echo "Já existe um par em $DEST; não sobrescrevo."; exit 1; fi
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
gcc -O2 "$PP/wfb-ng/src/keygen.c" -o "$T/keygen" -lsodium
(cd "$T" && ./keygen >/dev/null)
test "$(stat -c %s "$T/drone.key")" = 64 && test "$(stat -c %s "$T/gs.key")" = 64
mkdir -p "$DEST"
mv "$T/drone.key" "$T/gs.key" "$DEST/"
chmod 600 "$DEST"/*.key
echo "Par gerado em local/radio/$(basename "$DEST")/ (drone.key e gs.key, 64 bytes cada)."
echo "No Windows: adb push drone.key /sdcard/Android/data/spectre.camerateste/files/"
