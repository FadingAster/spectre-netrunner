#!/usr/bin/env bash
# Testa a recuperação de perdas por LTR no PC (WSL), sem celular: H264, Ltr, Rtp e Comandos do app contra
# pc/receber.mjs, com perda nos dois sentidos e 15 ms de atraso no retorno. O ffmpeg decodifica só os quadros que
# o receptor chamou de bons, e cada imagem tem de ser idêntica à original. O compressor é falso: o teste NÃO prova
# que o codificador de um celular obedece ao LTR. Os casos rodam ao mesmo tempo, em portas
# diferentes, em dois lotes (H.264 e depois H.265) para um não atrasar o outro (~27 s).
set -uo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Rtp.java" "$SRC/Telemetria.java" "$SRC/H264.java" "$SRC/H265.java" "$SRC/Ltr.java" "$SRC/Comandos.java" "$AQUI/LtrTeste.java" "$AQUI/FalsoHevc.java" || exit 1

caso() { # nome modo porta perda condição(js) [num4|poc4|hevc|hevcmsb]
  local N=$1 MODO=$2 P=$3 PERDA=$4 COND=$5 POC=${6:-} R OK=1 F=h264 X=()
  case "$POC" in hevc*) F=hevc; X=(--hevc);; esac
  node "$AQUI/../pc/receber.mjs" --sem-video --segundos 11 --porta "$P" --ltr --retorno 127.0.0.1:$((P + 4)) \
    --perda "$PERDA" --perda-depois 1 --atraso-retorno 15 --salvar-bons "$T/$N.h264" "${X[@]}" > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  java -cp "$T/cls" spectre.camerateste.LtrTeste "$MODO" "$P" $((P + 4)) 1080 120 "$T/$N.orig" $POC > "$T/$N.tx" 2>&1 || OK=0
  wait $RX
  R=$(grep '^RESUMO ' "$T/$N.rx" | sed 's/^RESUMO //')
  ffmpeg -v error -f $F -i "$T/$N.h264" -fps_mode passthrough -f framemd5 - 2>"$T/$N.err" | grep -v '^#' | awk -F, '{gsub(/ /,"",$6); print $6}' > "$T/$N.md5"
  awk 'NR==FNR{m[$1]=$2;next}{print m[$1]}' "$T/$N.orig" "$T/$N.h264.txt" > "$T/$N.esp"
  local BONS IGUAIS
  BONS=$(wc -l < "$T/$N.esp")
  if cmp -s "$T/$N.md5" "$T/$N.esp"; then IGUAIS=sim; else IGUAIS="NÃO ($(wc -l < "$T/$N.md5") decodificados)"; OK=0; fi
  echo "$R" | COND="$COND" node -e 'const c=JSON.parse(require("fs").readFileSync(0,"utf8")).cadeia;process.exit(eval(process.env.COND)?0:1)' || OK=0
  { echo "== $N"; cat "$T/$N.tx"; echo "  receptor: $(echo "$R" | grep -o '"cadeia":{.*}}' || echo "$R")"
    echo "  $BONS quadros bons, imagem idêntica à original: $IGUAIS"
    [ $OK = 1 ] && echo "$N: APROVADO" || echo "$N: REPROVADO"; } > "$T/$N.fim"
}
# A estação liga (ou reinicia) com o vídeo já andando: ela não tem nenhum quadro guardado, e a imagem tem de voltar logo
# por quadro-chave.
reinicia() {
  local N=reinicia P=5790 R OK=1
  java -cp "$T/cls" spectre.camerateste.LtrTeste obedece $P $((P + 4)) 1080 120 "$T/$N.orig" num4 > "$T/$N.tx" 2>&1 &
  local TX=$! RX
  # um primeiro receptor confirma quadros guardados e some; aos ~3 s liga outro, vazio
  node "$AQUI/../pc/receber.mjs" --sem-video --segundos 2 --porta $P --ltr --retorno 127.0.0.1:$((P + 4)) > "$T/$N.rx1" 2>&1
  sleep 0.5
  node "$AQUI/../pc/receber.mjs" --sem-video --segundos 4 --porta $P --ltr --retorno 127.0.0.1:$((P + 4)) > "$T/$N.rx" 2>&1
  wait $TX
  R=$(grep '^RESUMO ' "$T/$N.rx" | sed 's/^RESUMO //')
  echo "$R" | node -e 'const c=JSON.parse(require("fs").readFileSync(0,"utf8")).cadeia;process.exit(c.recuperou_chave===1&&c.recuperou_ltr===0&&c.estragados<60&&c.quadros>300?0:1)' || OK=0
  { echo "== $N"; echo "  segundo receptor: $(echo "$R" | grep -o '"cadeia":{.*}' | cut -c1-200)"; [ $OK = 1 ] && echo "$N: APROVADO" || echo "$N: REPROVADO"; } > "$T/$N.fim"
}
reinicia &
# A perda começa 1 s depois: logo na largada, sem nada guardado, cada perda exige quadro-chave, e com 10% isso às vezes
# se arrasta por segundos (limite conhecido, docs/09).
# sem perda: nada quebra. 2%: quase tudo volta por LTR. Compressor que ignora o LTR: volta por quadro-chave.
# Sem LTR no app (controle): depois da primeira perda a imagem não volta mais.
caso sem-perda obedece 5700 0 'c.quebras===0&&c.estragados===0&&c.quadros===1080' &
caso perda-2 obedece 5710 0.02 'c.quebras>10&&c.recuperou_ltr>=0.9*(c.quebras-1)&&c.recuperacao_ms.p95<150' &
# num4 é igual ao Motorola: número do quadro com só 4 bits. Todo quadro bom tem de aparecer mesmo depois de um buraco.
caso perda-2-num4 obedece 5770 0.02 'c.quebras>10&&c.recuperou_ltr>=0.9*(c.quebras-1)' num4 &
caso perda-10-num4 obedece 5780 0.10 'c.quebras>20' num4 &
caso perda-2-poc4 obedece 5750 0.02 'c.quebras>10&&c.recuperou_ltr>=0.9*(c.quebras-1)' poc4 &
caso perda-10-poc4 obedece 5760 0.10 'c.quebras>20' poc4 &
caso perda-10 obedece 5720 0.10 'c.quebras>20&&c.recuperou_ltr>c.recuperou_chave' &
caso desobedece desobedece 5730 0.02 'c.quebras>3&&c.recuperou_chave>=c.quebras-1&&c.recuperou_ltr===0' &
caso controle semltr 5740 0.02 'c.quebras>=1&&c.recuperou_ltr+c.recuperou_chave<c.quebras&&c.estragados>800' &
# O leitor de cabeçalhos contra um compressor de verdade (perfil alto, CABAC, previsão com pesos), 1 e 4 fatias.
for F in 1 4; do
  for PERFIL in baseline high; do
    ffmpeg -v error -f lavfi -i testsrc2=size=640x352:rate=60 -t 3 -c:v libx264 -profile:v $PERFIL -bf 0 -refs 1 -g 60 \
      -x264-params "slices=$F:aud=1:weightp=$([ $PERFIL = high ] && echo 2 || echo 0)" -f h264 "$T/x$F$PERFIL.h264"
    java -cp "$T/cls" spectre.camerateste.LtrTeste arquivo "$T/x$F$PERFIL.h264" $F && echo "leitor $PERFIL $F: APROVADO" || echo "leitor $PERFIL $F: REPROVADO"
  done
done > "$T/leitor.txt" 2>&1
mv "$T/leitor.txt" "$T/leitor.fim"
wait
# O mesmo em H.265, com as referências escritas como o compressor do Motorola escreve (FalsoHevc.java).
caso h265-sem-perda obedece 5700 0 'c.quebras===0&&c.estragados===0&&c.quadros===1080' hevc &
caso h265-perda-2 obedece 5710 0.02 'c.quebras>10&&c.recuperou_ltr>=0.9*(c.quebras-1)&&c.recuperacao_ms.p95<150' hevc &
caso h265-perda-2-msb obedece 5720 0.02 'c.quebras>10&&c.recuperou_ltr>=0.9*(c.quebras-1)' hevcmsb &
caso h265-perda-10 obedece 5730 0.10 'c.quebras>20&&c.recuperou_ltr>c.recuperou_chave' hevc &
caso h265-desobedece desobedece 5740 0.02 'c.quebras>3&&c.recuperou_chave>=c.quebras-1&&c.recuperou_ltr===0' hevc &
for F in 1 4; do
  for REFS in 1 3; do
    ffmpeg -v error -f lavfi -i testsrc2=size=640x352:rate=60 -t 3 -c:v libx265 -g 60 \
      -x265-params "bframes=0:slices=$F:aud=1:ref=$REFS:scaling-list=default:log-level=error" -f hevc "$T/x$F$REFS.h265"
    java -cp "$T/cls" spectre.camerateste.LtrTeste arquivo "$T/x$F$REFS.h265" $F hevc && echo "leitor H.265 $REFS refs $F: APROVADO" || echo "leitor H.265 $REFS refs $F: REPROVADO"
  done
done > "$T/leitor265.txt" 2>&1
mv "$T/leitor265.txt" "$T/leitor265.fim"
wait
cat "$T"/*.fim
! grep -q REPROVADO "$T"/*.fim && [ "$(grep -l APROVADO "$T"/*.fim | wc -l)" = 17 ]
