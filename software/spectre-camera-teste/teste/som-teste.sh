#!/usr/bin/env bash
# Testa no PC (WSL), sem celular: a voz da estação até a fila do alto-falante, o tratamento dela e o arquivo de som.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
FALHOU=0
javac -encoding UTF-8 -d "$T/cls" "$SRC/FilaVoz.java" "$SRC/Wav.java" "$SRC/Voz.java" "$SRC/Comandos.java" "$AQUI/SomTeste.java" "$AQUI/VozTeste.java"
J="java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp $T/cls"
$J spectre.camerateste.VozTeste || FALHOU=1
$J spectre.camerateste.SomTeste "$T" || FALHOU=1
for f in cortado inteiro; do
  N=$(ffmpeg -loglevel error -i "$T/$f.wav" -f s16le - | wc -c)
  if [ "$N" = 96000 ]; then echo "ok      $f.wav abre no FFmpeg com 1 s de som"; else echo "FALHOU  $f.wav: $N bytes de som"; FALHOU=1; fi
done
# Estação de verdade (pc/voz.mjs + Opus) contra o celular falso, com 15% de perda: 4 s de som = 200 quadros.
ffmpeg -loglevel error -f lavfi -i "sine=f=300:d=4" "$T/frase.wav"
$J spectre.camerateste.SomTeste receber 5634 7 > "$T/rx.txt" &
CEL=$!
sleep 0.7
node "$AQUI/../pc/voz.mjs" --celular 127.0.0.1 --porta-celular 5634 --arquivo "$T/frase.wav" --perda 0.15 || FALHOU=1
wait $CEL
cat "$T/rx.txt"
read -r B P Q < <(sed -E 's/.*bons=([0-9]+) perdidos=([0-9]+) bytes_por_quadro=([0-9]+).*/\1 \2 \3/' "$T/rx.txt")
# 15% ao quadrado = ~2% sem recuperação; mais os até 6 do fim da frase.
if [ "$B" -ge 185 ] && [ "$P" -le 18 ] && [ "$Q" -ge 40 ] && [ "$Q" -le 90 ]; then echo "voz (estação em Node, 15% de perda): APROVADO"; else echo "voz (estação em Node): REPROVADO"; FALHOU=1; fi
exit $FALHOU
