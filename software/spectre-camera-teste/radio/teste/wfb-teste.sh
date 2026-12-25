#!/usr/bin/env bash
# Testa no PC (WSL) o caminho de rádio do drone: FonteVideo + transmissor WFB-ng (FEC, cifra) + agregador,
# com o "ar" trocado por UDP e perda sorteada. Sem rádio, sem celular, nada transmitido.
#   bash software/spectre-camera-teste/radio/teste/wfb-teste.sh
# Precisa do código de terceiros baixado por radio/baixar.sh (PixelPilot com devourer e wfb-ng) e de
# libsodium-dev e libpcap-dev no WSL. Chaves de teste geradas na hora numa pasta temporária.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
RADIO="$AQUI/.."
APP="$RADIO/.."
PP="${PIXELPILOT_CPP:-/root/spectre-terceiros-2026-12-22/PixelPilot/app/wfbngrtl8812/src/main/cpp}"
[ -d "$PP/wfb-ng/src" ] || { echo "código de terceiros ausente em $PP (rode radio/baixar.sh)"; exit 1; }
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT

# 1) Compilar no PC: zfex e radiotap em C, o resto em C++20.
W="$PP/wfb-ng/src"
DEF=(-D__WFB_RX_SHARED_LIBRARY__ "-DPREINCLUDE_FILE=<$RADIO/host/wfb_log.h>" -DZFEX_UNROLL_ADDMUL_SIMD=8 -DZFEX_USE_INTEL_SSSE3 -DZFEX_INLINE_ADDMUL -DZFEX_INLINE_ADDMUL_SIMD)
INC=("-I$RADIO/host" "-I$RADIO" "-I$PP" "-I$PP/include" "-I$PP/devourer" "-I$PP/devourer/src" "-I$PP/wfb-ng")
gcc -O2 -mssse3 "${DEF[@]}" -c "$W/zfex.c" -o "$T/zfex.o"
gcc -O2 "${DEF[@]}" -c "$W/radiotap.c" -o "$T/radiotap.o"
for F in "$W/rx.cpp" "$W/wifibroadcast.cpp" "$PP/TxFrame.cpp" "$RADIO/fonte_video.cpp" "$AQUI/wfb_teste.cpp"; do
  g++ -std=c++20 -O2 -mssse3 "${DEF[@]}" "${INC[@]}" -w -c "$F" -o "$T/$(basename "$F").o"
done
g++ -o "$T/wfb_teste" "$T"/*.o -lsodium -lpcap -lpthread
gcc -O2 "$W/keygen.c" -o "$T/keygen" -lsodium
(cd "$T" && ./keygen >/dev/null)   # drone.key e gs.key de teste, apagadas no fim

# 2) Vídeo de teste e o celular falso (mesmo empacotador RTP do app).
javac -encoding UTF-8 -d "$T/cls" "$APP/src/spectre/camerateste/Rtp.java" "$APP/src/spectre/camerateste/Telemetria.java" "$APP/teste/RtpTeste.java"
ffmpeg -v error -f lavfi -i testsrc2=size=1280x720:rate=60 -t 6 -c:v libx264 -bf 0 -g 60 -x264-params slices=1 -b:v 12M -f h264 "$T/in.h264"
N_IN=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$T/in.h264")
MD5_IN=$(ffmpeg -v error -i "$T/in.h264" -f md5 -)

FALHOU=0
rodar() { # perda% fechar porta -> RESUMO em $T/r.json; vídeo em $T/out.h264
  local PERDA=$1 FECHAR=$2 P=$3
  printf 'v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=t\r\nc=IN IP4 127.0.0.1\r\nt=0 0\r\nm=video %d RTP/AVP 96\r\na=rtpmap:96 H264/90000\r\na=fmtp:96 packetization-mode=1\r\n' $((P+4)) > "$T/r.sdp"
  rm -f "$T/out.h264"
  timeout 20 ffmpeg -v fatal -protocol_whitelist file,udp,rtp -buffer_size 8000000 -i "$T/r.sdp" -c copy -f h264 -y "$T/out.h264" &
  local FF=$!
  "$T/wfb_teste" "$T" $P $PERDA $FECHAR 10 > "$T/r.txt" &
  local WT=$!
  sleep 1.5
  java -cp "$T/cls" spectre.camerateste.RtpTeste "$T/in.h264" h264 $P 60
  wait $WT
  sleep 0.5; kill $FF 2>/dev/null || true; wait $FF 2>/dev/null || true
  grep '^RESUMO ' "$T/r.txt" | sed 's/^RESUMO //' > "$T/r.json"
  echo "perda $PERDA%, fechar no quadro $FECHAR: $(cat "$T/r.json")"
}

# A) Sem perda: o vídeo tem de sair idêntico.
rodar 0 1 5630
N_OUT=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$T/out.h264" 2>/dev/null || echo 0)
MD5_OUT=$(ffmpeg -v error -i "$T/out.h264" -f md5 - 2>/dev/null || echo x)
if [ "$N_IN" = "$N_OUT" ] && [ "$MD5_IN" = "$MD5_OUT" ]; then echo "sem perda: APROVADO ($N_OUT/$N_IN quadros, imagem idêntica)"; else echo "sem perda: REPROVADO ($N_OUT/$N_IN, $MD5_OUT)"; FALHOU=1; fi

# B) 5% de perda, com e sem fechar o bloco no fim do quadro. O FEC 8/12 deve recuperar quase tudo;
#    fechando no quadro, o atraso dos quadros recuperados deve cair (a paridade sai junto com o quadro).
rodar 5 0 5640; cp "$T/r.json" "$T/sem.json"
rodar 5 1 5650; cp "$T/r.json" "$T/com.json"
node -e '
  const fs = require("fs"), s = JSON.parse(fs.readFileSync(process.argv[1])), c = JSON.parse(fs.readFileSync(process.argv[2]));
  const f = (r) => `${r.quadros_inteiros}/${r.quadros} quadros inteiros, atraso médio ${r.atraso_ms.media} ms, 95% ${r.atraso_ms.p95} ms, máx ${r.atraso_ms.max} ms, ${(r.bytes_no_ar / 1e6).toFixed(2)} MB no ar`;
  console.log("5% de perda, sem fechar no quadro:", f(s));
  console.log("5% de perda, fechando no quadro:  ", f(c));
  const ok = c.quadros_inteiros >= 0.97 * c.quadros && c.atraso_ms.p95 <= s.atraso_ms.p95 && c.fonte.fechados_no_quadro > 0;
  console.log(`custo de fechar no quadro: ${((c.bytes_no_ar / s.bytes_no_ar - 1) * 100).toFixed(1)}% a mais de bytes no ar`);
  console.log(ok ? "com perda: APROVADO" : "com perda: REPROVADO");
  process.exit(ok ? 0 : 1);' "$T/sem.json" "$T/com.json" || FALHOU=1
exit $FALHOU
