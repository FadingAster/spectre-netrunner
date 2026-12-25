#!/usr/bin/env bash
# Testa o receptor com o visor no PC (WSL), sem celular e sem abrir janela: todo quadro bom tem de sair do
# decodificador na hora (nenhum segurado, nenhum sumido) e idêntico ao original. H.264 com LTR e perda, H.264 e H.265
# comuns, e perda sem LTR. Os vídeos são gerados antes: codificar junto atrasava a recuperação e reprovava casos bons.
# Depois os casos rodam ao mesmo tempo, em portas diferentes (~15 s).
set -uo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
VISOR="$AQUI/../pc/visor/saida/visor"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
[ "$AQUI/../pc/visor/visor.c" -nt "$VISOR" ] && { bash "$AQUI/../pc/visor/compilar.sh" linux > "$T/comp" 2>&1 || { cat "$T/comp"; exit 1; }; }
javac -encoding UTF-8 -d "$T/cls" "$SRC"/{Rtp,Telemetria,H264,H265,Ltr,Comandos}.java "$AQUI/LtrTeste.java" "$AQUI/FalsoHevc.java" "$AQUI/RtpTeste.java" || exit 1

# Confere: $T/N.esp (md5 esperado de cada quadro entregue, na ordem) contra o que o visor escreveu.
fim() { # nome mínimo-de-quadros
  local N=$1 MIN=$2 OK=1 TOT SEG IG
  TOT=$(wc -l < "$T/$N.visto"); SEG=$(awk '$4==0' "$T/$N.visto" | wc -l)
  awk '{print $6}' "$T/$N.visto" > "$T/$N.md5"
  if cmp -s "$T/$N.md5" "$T/$N.esp"; then IG=sim; else IG="NÃO ($(wc -l < "$T/$N.esp") esperados)"; OK=0; fi
  [ "$TOT" -ge "$MIN" ] && [ "$SEG" = 0 ] || OK=0
  { echo "$N: $TOT quadros no visor, segurados ou recusados $SEG, idênticos ao original: $IG"
    grep -o '"visor":{.*}' "$T/$N.rx" | cut -c1-330
    [ $OK = 1 ] && echo "$N: APROVADO" || { tail -3 "$T/$N.rx"; echo "$N: REPROVADO"; }; } > "$T/$N.fim"
}
ltr() { # nome porta perda mínimo
  local N=$1 P=$2
  node "$AQUI/../pc/receber.mjs" --visor "$VISOR" --sem-video --salvar-visor "$T/$N.visto" --segundos 11 --porta "$P" --ltr \
    --retorno 127.0.0.1:$((P + 4)) --perda "$3" --perda-depois 1 --atraso-retorno 15 --salvar-bons "$T/$N.h264" > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  java -cp "$T/cls" spectre.camerateste.LtrTeste obedece "$P" $((P + 4)) 1080 120 "$T/$N.orig" num4 > /dev/null 2>&1
  wait $RX
  awk 'NR==FNR{m[$1]=$2;next}{print m[$1]}' "$T/$N.orig" "$T/$N.h264.txt" > "$T/$N.esp"
  fim "$N" "$4"
}
gerar() { # nome formato opções-do-codificador
  ffmpeg -v error -f lavfi -i testsrc2=size=1280x720:rate=60 -t 4 $3 -b:v 8M -pix_fmt yuv420p -f "$2" "$T/$1.in"
}
comum() { # nome porta h264|h265
  local N=$1 P=$2 C=$3 X=()
  [ "$C" = h265 ] && X=(--hevc)
  node "$AQUI/../pc/receber.mjs" --visor "$VISOR" --sem-video --salvar-visor "$T/$N.visto" --segundos 8 --porta "$P" "${X[@]}" > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  java -cp "$T/cls" spectre.camerateste.RtpTeste "$T/$N.in" "$C" "$P" 60 > /dev/null
  wait $RX
  ffmpeg -v error -i "$T/$N.in" -fps_mode passthrough -f framemd5 - | grep -v '^#' | awk -F, '{gsub(/ /,"",$6); print $6}' > "$T/$N.esp"
  fim "$N" 240
}
perdaSemLtr() { # o vídeo sem LTR não pode travar o visor depois de uma perda: os quadros seguintes continuam saindo
  local N=perda-sem-ltr P=5840 TOT ULT
  node "$AQUI/../pc/receber.mjs" --visor "$VISOR" --sem-video --salvar-visor "$T/$N.visto" --segundos 8 --porta $P > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  java -cp "$T/cls" spectre.camerateste.RtpTeste "$T/$N.in" h264 $P 60 100 > /dev/null
  wait $RX
  TOT=$(awk '$4>0' "$T/$N.visto" | wc -l); ULT=$(tail -1 "$T/$N.visto" | awk '{print $1}')
  { echo "$N: $TOT quadros mostrados, último número $ULT"
    [ "$TOT" -ge 200 ] && [ "$ULT" -ge 230 ] && echo "$N: APROVADO" || { tail -3 "$T/$N.rx"; echo "$N: REPROVADO"; }; } > "$T/$N.fim"
}
# Tela no navegador: o que a página recebe tem de ser idêntico ao original. Ligada desde o começo, tem de receber todos os
# quadros bons (mínimo "todos"). Ligando só aos 4 s (página recarregada), tem de vir um quadro-chave logo e, dali em diante, tudo.
navegador() { # nome porta espera-ms mínimo|todos chave-em-até-ms
  local N=$1 P=$2 MIN=$4 OK=1 K TOT CH
  node "$AQUI/../pc/receber.mjs" --visor navegador --sem-video --segundos 11 --porta "$P" --ltr --retorno 127.0.0.1:$((P + 4)) \
    --perda 0.02 --perda-depois 1 --atraso-retorno 15 --salvar-bons "$T/$N.h264" > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  node "$AQUI/navegador-cliente.mjs" $((P + 3)) "$T/$N.pag" "$3" > "$T/$N.cli" 2>&1 &
  local CL=$! I
  # ligada desde o começo: o vídeo só sai depois que a página ligou, senão ela perde os primeiros quadros
  if [ "$3" = 0 ]; then for I in {1..100}; do grep -q '^ligada' "$T/$N.cli" && break; sleep 0.05; done; else sleep 0.4; fi
  java -cp "$T/cls" spectre.camerateste.LtrTeste obedece "$P" $((P + 4)) 1080 120 "$T/$N.orig" num4 > /dev/null 2>&1
  wait $RX $CL
  awk 'NR==FNR{m[$1]=$2;next}{print m[$1]}' "$T/$N.orig" "$T/$N.h264.txt" > "$T/$N.esp"
  ffmpeg -v error -i "$T/$N.pag" -fps_mode passthrough -f framemd5 - 2>/dev/null | grep -v '^#' | awk -F, '{gsub(/ /,"",$6); print $6}' > "$T/$N.md5"
  TOT=$(wc -l < "$T/$N.md5"); K=$(grep -o '^quadros [0-9]*' "$T/$N.cli" | cut -d' ' -f2); CH=$(grep -o 'chave em [0-9]*' "$T/$N.cli" | cut -d' ' -f3)
  [ "$MIN" = todos ] && MIN=$(wc -l < "$T/$N.esp")
  [ "$TOT" -gt 0 ] && [ "$TOT" -ge "$MIN" ] && [ "$TOT" = "$K" ] && [ "${CH:-99999}" -le "$5" ] && tail -n "$TOT" "$T/$N.esp" | cmp -s - "$T/$N.md5" || OK=0
  grep -q '^outro site: 403' "$T/$N.cli" && grep -q '^página: ok' "$T/$N.cli" || OK=0
  { echo "$N: $TOT quadros na página de $(wc -l < "$T/$N.esp") bons, $(tr '\n' ';' < "$T/$N.cli")"; [ $OK = 1 ] && echo "$N: APROVADO" || { tail -2 "$T/$N.rx" | cut -c1-400; echo "$N: REPROVADO"; }; } > "$T/$N.fim"
}
gerar h264 h264 "-c:v libx264 -bf 0 -g 60 -x264-params slices=1" &
gerar h265 hevc "-c:v libx265 -bf 0 -g 60 -x265-params bframes=0:log-level=error" &
wait
cp "$T/h264.in" "$T/perda-sem-ltr.in"
navegador navegador 5850 0 todos 2000 &
navegador navegador-recarrega 5860 4000 350 400 &
ltr sem-perda 5800 0 1080 &
ltr ltr-perda-2 5810 0.02 700 &
comum h264 5820 h264 &
comum h265 5830 h265 &
perdaSemLtr &
wait
cat "$T"/*.fim
! grep -q REPROVADO "$T"/*.fim && [ "$(grep -l APROVADO "$T"/*.fim | wc -l)" = 7 ]
