#!/usr/bin/env bash
# Testa o empacotador RTP do app no PC (WSL): gera vídeo, manda pela rede local, recebe e confere.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -d "$T/cls" "$SRC/Rtp.java" "$AQUI/RtpTeste.java"
FALHOU=0
for C in h264 h265; do
  if [ "$C" = h264 ]; then ENC="-c:v libx264 -bf 0 -g 60 -x264-params slices=1"; RTPMAP="H264/90000"; FMTP="a=fmtp:96 packetization-mode=1"; F=h264; else ENC="-c:v libx265 -bf 0 -g 60 -x265-params bframes=0:log-level=error"; RTPMAP="H265/90000"; FMTP=""; F=hevc; fi
  # 4 s de 720p60 com bastante detalhe (quadros grandes, para forçar a divisão em pedaços)
  ffmpeg -v error -f lavfi -i testsrc2=size=1280x720:rate=60 -t 4 $ENC -b:v 8M -f $F "$T/in.$C"
  N_IN=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$T/in.$C")
  printf 'v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=t\r\nc=IN IP4 127.0.0.1\r\nt=0 0\r\nm=video 5600 RTP/AVP 96\r\na=rtpmap:96 %s\r\n%s\r\n' "$RTPMAP" "$FMTP" > "$T/r.sdp"
  timeout 15 ffmpeg -v fatal -protocol_whitelist file,udp,rtp -buffer_size 4000000 -i "$T/r.sdp" -c copy -frames:v "$N_IN" -f $F -y "$T/out.$C" &
  REC=$!
  sleep 1.5
  java -cp "$T/cls" spectre.camerateste.RtpTeste "$T/in.$C" $C 5600 60
  # o receptor fecha sozinho quando para de chegar vídeo
  wait $REC 2>/dev/null || true
  N_OUT=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$T/out.$C")
  ERROS=$(ffmpeg -v error -i "$T/out.$C" -f null - 2>&1 | wc -l)
  echo "$C: quadros gerados $N_IN, recebidos $N_OUT, linhas de erro ao decodificar $ERROS"
  # a imagem decodificada tem que ser idêntica (o RTP troca os códigos de início, então o arquivo em si muda)
  A=$(ffmpeg -v error -i "$T/in.$C" -f md5 -); B=$(ffmpeg -v error -i "$T/out.$C" -f md5 -)
  if [ "$N_IN" = "$N_OUT" ] && [ "$ERROS" = 0 ] && [ "$A" = "$B" ]; then echo "$C: APROVADO (imagem idêntica, $A)"; else echo "$C: REPROVADO"; FALHOU=1; fi
done
exit $FALHOU
