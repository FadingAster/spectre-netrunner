#!/usr/bin/env bash
# Testa no PC (WSL) o caminho inteiro com o WFB-ng de verdade e o ar simulado, sem rádio e sem celular:
#   LtrTeste (compressor falso, Rtp/Ltr/Comandos do app) -> drone_udp (enlace.cpp e radio_udp.cpp do celular)
#   -> pc/ar.mjs -> estacao.cpp (ar.h + WFB-ng) -> pc/receber.mjs, e o retorno do LTR pelo mesmo ar, na subida.
# Toda imagem que o receptor chamar de boa tem de ser idêntica à original. Prova o programa, não o alcance.
#   bash software/spectre-camera-teste/radio/teste/ar-teste.sh        (~20 s; os casos rodam juntos, em portas diferentes)
set -uo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
APP="$AQUI/../.."
SRC="$APP/src/spectre/camerateste"
O="${OBJ:-$HOME/spectre-build-estacao}"
CHAVE="$APP/../../local/radio/teste-ar/drone.key"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
bash "$AQUI/../estacao/compilar.sh" || exit 1
g++ -std=c++20 -O2 -Wall -I"$AQUI/.." "$AQUI/ar_teste.cpp" -o "$T/ar_teste" && "$T/ar_teste" > "$T/contas.fim" || { cat "$T/contas.fim"; exit 1; }
javac -encoding UTF-8 -d "$T/cls" "$SRC"/{Rtp,Telemetria,H264,H265,Ltr,Comandos}.java "$APP"/teste/{LtrTeste,FalsoHevc}.java || exit 1

caso() { # nome porta mcs quadros cenas condição(js: c = cadeia, s = cenas) [texto que a tela tem de mostrar aos 7 s]
  local N=$1 P=$2 MCS=$3 Q=$4 CENAS=$5 COND=$6 TEXTO=${7:-} OK=1 R RX DR X=()
  [ -n "$TEXTO" ] && X=(--visor navegador)
  node "$APP/pc/receber.mjs" --sem-video --segundos $((Q / 120 + 2)) --porta "$P" --ltr --ar "$CENAS" --salvar-bons "$T/$N.h264" "${X[@]}" > "$T/$N.rx" 2>&1 &
  RX=$!
  for _ in $(seq 100); do grep -q "ar simulado: pronto" "$T/$N.rx" && break; kill -0 $RX 2>/dev/null || break; sleep 0.1; done
  grep -q "ar simulado: pronto" "$T/$N.rx" || { kill $RX 2>/dev/null; tail -5 "$T/$N.rx"; echo "$N: REPROVADO"; } > "$T/$N.fim"
  [ -s "$T/$N.fim" ] && return
  "$O/drone_udp" "$CHAVE" 127.0.0.1 $((P + 10)) $((P + 20)) $((Q / 120 + 1)) "$MCS" > "$T/$N.dr" 2>&1 &
  DR=$!
  [ -n "$TEXTO" ] && { sleep 7; curl -s -m 2 -X POST -d "[]" "http://127.0.0.1:$((P + 3))/medidas" > "$T/$N.tela"; } &
  sleep 0.3
  java -cp "$T/cls" spectre.camerateste.LtrTeste obedece $((P + 20)) $((P + 24)) "$Q" 120 "$T/$N.orig" num4 > "$T/$N.tx" 2>&1 || OK=0
  wait $DR || OK=0
  wait $RX || OK=0
  [ -z "$TEXTO" ] || grep -q "$TEXTO" "$T/$N.tela" || { OK=0; echo "a tela mostrou: $(cat "$T/$N.tela")" >> "$T/$N.rx"; }
  R=$(grep '^RESUMO ' "$T/$N.rx" | sed 's/^RESUMO //')
  ffmpeg -v error -f h264 -i "$T/$N.h264" -fps_mode passthrough -f framemd5 - 2>"$T/$N.err" | grep -v '^#' | awk -F, '{gsub(/ /,"",$6); print $6}' > "$T/$N.md5"
  awk 'NR==FNR{m[$1]=$2;next}{print m[$1]}' "$T/$N.orig" "$T/$N.h264.txt" > "$T/$N.esp"
  cmp -s "$T/$N.md5" "$T/$N.esp" && [ -s "$T/$N.esp" ] || OK=0
  echo "$R" | COND="$COND" node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")),c=r.cadeia,s=r.cenas;process.exit(eval(process.env.COND)?0:1)' || OK=0
  { echo "== $N"; tail -1 "$T/$N.tx"; grep '^  cena' "$T/$N.rx"; [ $OK = 1 ] || { tail -n 5 "$T/$N.rx"; cat "$T/$N.dr"; echo "$R"; }
    echo "  $(wc -l < "$T/$N.esp") quadros bons, $(wc -l < "$T/$N.md5") decodificados"
    [ $OK = 1 ] && echo "$N: APROVADO" || echo "$N: REPROVADO"; } > "$T/$N.fim"
}
# Perto: nada se perde. Longe: o ar perde pacotes, a correção de erros conserta a maior parte e o LTR cobre o resto.
# Bloqueado: nenhuma imagem; ao voltar, a imagem retorna sozinha e rápido.
caso perto 5700 3 1080 '50m 60s' 's.length===1&&c.quebras===0&&c.quadros===1080&&s[0].bons===1080&&s[0].maior_buraco_ms<150&&s[0].desce.perdidos===0&&s[0].segundos<9.7' &
# Lento demais (MCS 0): o ar enche, a fila descarta, e o atraso para na fila máxima em vez de crescer sem fim.
caso cheio 5860 0 1080 '50m 60s' 's[0].ar_ocupado>0.95&&s[0].ar_ocupado<1.05&&s[0].desce.cheias>0&&s[0].desce.fila_pior_ms<=50.1' &
caso longe 5740 3 1080 '450m 60s' 's[0].desce.perdidos>50&&s[0].consertados>20&&s[0].bons>700&&s[0].estragados<s[0].desce.perdidos&&c.recuperou_ltr>c.recuperou_chave' &
caso bloqueio 5780 3 1080 '50m 3s; 50m 200dB 2s; 50m 60s' 's.length===3&&s[0].estragados===0&&s[1].bons<=5&&s[2].bons>350&&s[2].maior_buraco_ms<400' &
caso arvore 5820 3 1080 '100m 4s; 100m arvore 60s' 's.length===2&&s[0].sinal-s[1].sinal>14&&s[0].sinal-s[1].sinal<26&&s[1].desce.perdidos>s[0].desce.perdidos' '^100m arvore 60s · sinal -[789][0-9] dBm · ar simulado$' &
# Comando que não existe tem de ser recusado, não ignorado.
node "$APP/pc/receber.mjs" --sem-video --segundos 1 --porta 5900 --ar '100m arvre' > "$T/x" 2>&1; [ $? = 2 ] && grep -q arvre "$T/x" && echo "cena errada: APROVADO" > "$T/errada.fim" || echo "cena errada: REPROVADO" > "$T/errada.fim"
wait
cat "$T"/*.fim
! grep -q REPROVADO "$T"/*.fim && [ "$(grep -l APROVADO "$T"/*.fim | wc -l)" = 7 ]
