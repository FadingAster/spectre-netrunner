#!/usr/bin/env bash
# Testa as faixas no PC (WSL), sem celular: divisão da imagem, junção, duas faixas pela mesma porta, recuperação
# separada por LTR e a medida "até a 1ª faixa". O corte na placa de vídeo do celular (Cortador.java) NÃO é testado
# aqui, e o compressor do teste de LTR é falso. Os casos rodam ao mesmo tempo, em portas diferentes (~13 s).
set -uo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T/cls" "$SRC/Rtp.java" "$SRC/Telemetria.java" "$SRC/H264.java" "$SRC/H265.java" "$AQUI/FalsoHevc.java" "$SRC/Ltr.java" "$SRC/Comandos.java" \
  "$SRC/Faixas.java" "$AQUI/LtrTeste.java" "$AQUI/FaixasTeste.java" || { echo "faixas: REPROVADO (não compila)"; exit 1; }
J() { java -cp "$T/cls" spectre.camerateste.FaixasTeste "$@"; }
fim() { [ "$2" = 1 ] && echo "$1: APROVADO" || echo "$1: REPROVADO"; }

contas() {
  local OK=1
  J contas || OK=0
  for X in "720 2" "720 4" "1080 2" "1080 3" "720 1"; do
    local A B
    A=$(J alturas $X | tr -d ' []')
    B=$(node -e 'import(process.argv[1]).then((m)=>console.log(m.dividir(+process.argv[2],+process.argv[3]).join(",")))' "$AQUI/../pc/faixas.mjs" $X)
    [ -n "$A" ] && [ "$A" = "$B" ] || { echo "  app e receptor dividem $X diferente: '$A' x '$B'"; OK=0; }
  done
  fim contas $OK
}

md5() { ffmpeg -v error -i "$1" -fps_mode passthrough -f framemd5 - 2>/dev/null | grep -v '^#' | awk -F, '{gsub(/ /,"",$6); print $6}'; }

ltr() { # nome porta opções-de-perda condição(js), com f = lista de faixas
  local N=$1 P=$2 PERDA=$3 COND=$4 OK=1 R
  node "$AQUI/../pc/receber.mjs" --sem-video --segundos 11 --porta "$P" --faixas 2 --ltr --retorno 127.0.0.1:$((P + 4)) \
    $PERDA --atraso-retorno 15 --salvar-bons "$T/$N.h264" > "$T/$N.rx" 2>&1 &
  local RX=$!
  sleep 0.7
  J ltr "$P" $((P + 4)) 1080 120 "$T/$N.orig" || OK=0
  wait $RX
  R=$(grep '^RESUMO ' "$T/$N.rx" | sed 's/^RESUMO //')
  echo "  receptor: $(echo "$R" | grep -o '"faixas":.*' || tail -3 "$T/$N.rx")"
  echo "$R" | COND="$COND" node -e 'const f=JSON.parse(require("fs").readFileSync(0,"utf8")).faixas;process.exit(eval(process.env.COND)?0:1)' 2>/dev/null || OK=0
  for S in "" .f1; do
    md5 "$T/$N.h264$S" > "$T/$N.md5$S"
    awk 'NR==FNR{m[$1]=$2;next}{print m[$1]}' "$T/$N.orig$S" "$T/$N.h264$S.txt" > "$T/$N.esp$S" 2>/dev/null
    if [ -s "$T/$N.esp$S" ] && cmp -s "$T/$N.md5$S" "$T/$N.esp$S"; then echo "  faixa ${S:-.f0}: $(wc -l < "$T/$N.esp$S") quadros bons, idênticos ao original"
    else echo "  faixa ${S:-.f0}: imagem diferente do original"; OK=0; fi
  done
  fim "ltr $N" $OK
}

video() { # vídeo de verdade em duas metades, a segunda 4 ms depois: imagem remontada igual e ganho da 1ª faixa medido
  local OK=1 P=5880 H0 H1 R
  IFS=, read -r H0 H1 <<< "$(J alturas 720 2 | tr -d ' []')"
  for X in "0 $H0 0" "1 $H1 $H0"; do set -- $X
    ffmpeg -v error -f lavfi -i testsrc2=size=1280x720:rate=60 -t 5 -vf "crop=1280:$2:0:$3" -c:v libx264 -profile:v baseline -bf 0 -refs 1 -g 60 \
      -x264-params slices=1:aud=1 -b:v 4M -f h264 "$T/v$1.h264" &
  done; wait $(jobs -p) 2>/dev/null
  node "$AQUI/../pc/receber.mjs" --sem-video --segundos 7 --porta $P --faixas 2 --salvar-bons "$T/r.h264" > "$T/v.rx" 2>&1 &
  local RX=$!
  sleep 0.5
  J enviar "$T/v0.h264" "$T/v1.h264" $P 60 4 || OK=0
  wait $RX
  R=$(grep '^RESUMO ' "$T/v.rx" | sed 's/^RESUMO //')
  echo "$R" | node -e '
    const r = JSON.parse(require("fs").readFileSync(0, "utf8")), e = r.etapas_ms, a = e["até a 1ª faixa"], b = e["até o PC"];
    console.log("  até a 1ª faixa", a && a.media, "ms; até o quadro inteiro", b && b.media, "ms; quadros", r.quadros_inteiros);
    process.exit(a && Math.abs(a.media - 40.3) < 2 && b.media - a.media > 3.5 && b.media - a.media < 7 && r.quadros_inteiros > 250 && r.perdidos.wifi_pacotes === 0 ? 0 : 1)' || OK=0
  junta() { ffmpeg -v error -i "$1" -i "$2" -filter_complex vstack -fps_mode passthrough -f md5 - 2>&1; }
  local A B; A=$(junta "$T/v0.h264" "$T/v1.h264"); B=$(junta "$T/r.h264" "$T/r.h264.f1")
  if [ -n "$A" ] && [ "$A" = "$B" ]; then echo "  imagem remontada idêntica ($A)"; else echo "  imagem remontada diferente: $A x $B"; OK=0; fi
  fim "vídeo em 2 faixas" $OK
}

contas > "$T/1.fim" 2>&1 &
video > "$T/2.fim" 2>&1 &
ltr sem-perda 5800 "" 'f.length===2&&f.every(c=>c.quebras===0&&c.quadros===1080)' > "$T/3.fim" 2>&1 &
# Depois da partida sempre há um quadro confirmado, então nenhuma perda pode custar um quadro-chave. No primeiro segundo
# pode: sem nada confirmado, só ele resolve (coberto pelo caso seguinte, que perde desde o primeiro pacote).
ltr perda-2 5820 "--perda 0.02 --perda-depois 1" 'f.every(c=>c.quebras>10&&c.recuperou_chave===0&&c.recuperou_ltr>=c.quebras-1)' > "$T/4.fim" 2>&1 &
# O ponto das faixas: perder só pacotes da faixa 1 não pode estragar nenhum quadro da faixa 0.
ltr so-faixa-1 5840 "--perda 0.05 --perda-faixa 1" 'f[0].estragados===0&&f[0].quadros===1080&&f[1].quebras>10&&f[1].recuperou_ltr>f[1].recuperou_chave' > "$T/5.fim" 2>&1 &
wait
cat "$T"/*.fim
! grep -q REPROVADO "$T"/*.fim && [ "$(grep -l APROVADO "$T"/*.fim | wc -l)" = 5 ]
