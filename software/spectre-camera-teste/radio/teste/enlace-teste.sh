#!/usr/bin/env bash
# Testa no PC (WSL) o Enlace do drone (radio/enlace.cpp, o mesmo do celular) com um rádio falso no lugar do EU2:
# vídeo RTP sintético na descida e o canal SPC1 nos dois sentidos, pelo WFB-ng (FEC e cifra), com perda.
# O SPC1 usa o Comandos.java de verdade (celular falso) e a estação em Node (pc/comandos.mjs).
#   bash software/spectre-camera-teste/radio/teste/enlace-teste.sh
# Precisa do código de terceiros de radio/baixar.sh e de libsodium-dev, libpcap-dev, java e node no WSL.
# Sem rádio e sem celular: nada é transmitido.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
RADIO="$AQUI/.."
APP="$RADIO/.."
PP="${PIXELPILOT_CPP:-/root/spectre-terceiros-2026-12-22/PixelPilot/app/wfbngrtl8812/src/main/cpp}"
[ -d "$PP/wfb-ng/src" ] || { echo "código de terceiros ausente em $PP (rode radio/baixar.sh)"; exit 1; }
command -v node >/dev/null || { echo "falta node no WSL"; exit 1; }
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT

W="$PP/wfb-ng/src"
DEF=(-D__WFB_RX_SHARED_LIBRARY__ "-DPREINCLUDE_FILE=<$RADIO/host/wfb_log.h>" -DZFEX_UNROLL_ADDMUL_SIMD=8 -DZFEX_USE_INTEL_SSSE3 -DZFEX_INLINE_ADDMUL -DZFEX_INLINE_ADDMUL_SIMD)
INC=("-I$RADIO/host" "-I$RADIO" "-I$PP" "-I$PP/include" "-I$PP/devourer" "-I$PP/devourer/src" "-I$PP/wfb-ng")
gcc -O2 -mssse3 "${DEF[@]}" -c "$W/zfex.c" -o "$T/zfex.o"
gcc -O2 "${DEF[@]}" -c "$W/radiotap.c" -o "$T/radiotap.o"
for F in "$W/rx.cpp" "$W/wifibroadcast.cpp" "$PP/TxFrame.cpp" "$RADIO/fonte_video.cpp" "$RADIO/enlace.cpp" "$AQUI/enlace_teste.cpp"; do
  g++ -std=c++20 -O2 -mssse3 "${DEF[@]}" "${INC[@]}" -w -c "$F" -o "$T/$(basename "$F").o"
done
g++ -o "$T/enlace_teste" "$T"/*.o -lsodium -lpcap -lpthread
gcc -O2 "$W/keygen.c" -o "$T/keygen" -lsodium
(cd "$T" && ./keygen >/dev/null)   # chaves de teste, apagadas no fim
javac -encoding UTF-8 -d "$T/cls" "$APP/src/spectre/camerateste/Comandos.java" "$APP/teste/ComandosTeste.java"

FALHOU=0
for PERDA in 0 5; do
  B=5700
  "$T/enlace_teste" "$T" $B $PERDA 10 > "$T/r.txt" 2>"$T/err.txt" &
  EN=$!
  sleep 0.3
  java -cp "$T/cls" spectre.camerateste.ComandosTeste droneradio $((B+4)) $((B+5)) 8 > "$T/cel.txt" &
  CEL=$!
  sleep 0.5
  OKN=0; node "$APP/pc/comandos.mjs" --teste --celular 127.0.0.1 --porta-celular $((B+12)) --porta-local $((B+11)) > "$T/est.txt" || OKN=1
  OKC=0; wait $CEL || OKC=1
  wait $EN
  R=$(grep RESUMO "$T/r.txt" | sed 's/^RESUMO //')
  echo "perda $PERDA%: $R"
  grep RESULTADO "$T/est.txt" | sed 's/^/  estação: /'
  sed 's/^/  /' "$T/cel.txt"
  [ -s "$T/err.txt" ] && sed 's/^/  stderr: /' "$T/err.txt" | head -5
  node -e '
    const r = JSON.parse(process.argv[1]), perda = Number(process.argv[2]);
    const minimo = perda === 0 ? r.rtp_enviados : Math.ceil(r.rtp_enviados * 0.99);
    const ok = r.rtp_recebidos >= minimo && r.corrompidos === 0 && r.fora_de_ordem === 0 && !r.erro
      && r.fechados_no_quadro > 0 && r.rx_comandos > 0 && r.ar_estado > 0;
    console.log(`  vídeo: ${r.rtp_recebidos}/${r.rtp_enviados} pacotes, ${r.corrompidos} corrompidos; ` +
      `subida: ${r.rx_comandos} quadros de comando; estado: ${r.ar_estado} quadros no ar`);
    process.exit(ok ? 0 : 1);' "$R" "$PERDA" || { echo "  vídeo pelo enlace: REPROVADO"; FALHOU=1; }
  if [ $OKN -ne 0 ] || [ $OKC -ne 0 ]; then echo "  SPC1 pelo enlace: REPROVADO"; FALHOU=1; fi
done
[ $FALHOU -eq 0 ] && echo "enlace do drone (rádio falso): APROVADO" || echo "enlace do drone (rádio falso): REPROVADO"
exit $FALHOU
