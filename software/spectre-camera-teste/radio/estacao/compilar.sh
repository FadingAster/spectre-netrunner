#!/usr/bin/env bash
# Compila no WSL a estação com o ar simulado e o drone de teste. Só refaz o que mudou. Precisa de radio/baixar.sh,
# libsodium-dev e libpcap-dev. Saída em ~/spectre-build-estacao, com um par de chaves SÓ DE TESTE em local/radio/teste-ar.
set -euo pipefail
RADIO="$(cd "$(dirname "$0")/.." && pwd)"
PP="${PIXELPILOT_CPP:-/root/spectre-terceiros-2026-12-22/PixelPilot/app/wfbngrtl8812/src/main/cpp}"
O="${OBJ:-$HOME/spectre-build-estacao}"
CHAVES="$RADIO/../../../local/radio/teste-ar"
[ -d "$PP/wfb-ng/src" ] || { echo "código de terceiros ausente em $PP (rode radio/baixar.sh)"; exit 1; }
mkdir -p "$O"
exec 9> "$O/trava"; flock 9   # dois testes ao mesmo tempo não compilam um por cima do outro
W="$PP/wfb-ng/src"
DEF=(-D__WFB_RX_SHARED_LIBRARY__ "-DPREINCLUDE_FILE=<$RADIO/host/wfb_log.h>" -DZFEX_UNROLL_ADDMUL_SIMD=8 -DZFEX_USE_INTEL_SSSE3 -DZFEX_INLINE_ADDMUL -DZFEX_INLINE_ADDMUL_SIMD)
INC=("-I$RADIO/host" "-I$RADIO" "-I$PP" "-I$PP/include" "-I$PP/devourer" "-I$PP/devourer/src" "-I$PP/wfb-ng")
P=()
for F in "$W/zfex.c" "$W/radiotap.c" "$W/rx.cpp" "$W/wifibroadcast.cpp" "$PP/TxFrame.cpp" "$RADIO"/{fonte_video,enlace,radio_udp}.cpp "$RADIO/estacao/estacao.cpp" "$RADIO/teste/drone_udp.cpp"; do
  S="$O/$(basename "$F").o"
  [ -f "$S" ] && [ -z "$(find "$F" "$RADIO"/*.h "$RADIO/estacao/ar.h" "$0" -newer "$S")" ] && continue
  case "$F" in *.c) gcc -O2 -mssse3 "${DEF[@]}" -c "$F" -o "$S" & ;; *) g++ -std=c++20 -O2 -mssse3 "${DEF[@]}" "${INC[@]}" -w -c "$F" -o "$S" & ;; esac
  P+=($!)
done
for x in "${P[@]}"; do wait "$x"; done
if [ ${#P[@]} -gt 0 ] || [ ! -x "$O/estacao" ] || [ ! -x "$O/drone_udp" ]; then
  B=("$O"/{zfex.c,radiotap.c,rx.cpp,wifibroadcast.cpp,TxFrame.cpp,fonte_video.cpp,enlace.cpp,radio_udp.cpp}.o)
  g++ -o "$O/estacao" "$O/estacao.cpp.o" "${B[@]}" -lsodium -lpcap -lpthread
  g++ -o "$O/drone_udp" "$O/drone_udp.cpp.o" "${B[@]}" -lsodium -lpcap -lpthread
fi
if [ ! -f "$CHAVES/gs.key" ]; then
  mkdir -p "$CHAVES"
  gcc -O2 "$W/keygen.c" -o "$O/keygen" -lsodium
  (cd "$CHAVES" && "$O/keygen" > /dev/null)
fi
