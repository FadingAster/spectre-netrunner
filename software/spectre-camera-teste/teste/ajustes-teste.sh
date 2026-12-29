#!/usr/bin/env bash
# Testa no PC (WSL), sem celular, os ajustes mandados pela estação (Ajustes.java, Comandos.java e pc/comandos.mjs).
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SRC="$AQUI/../src/spectre/camerateste"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
FALHOU=0
javac -encoding UTF-8 -d "$T/cls" "$SRC/Ajustes.java" "$SRC/Foco.java" "$SRC/Luz.java" "$AQUI/LuzTeste.java" "$SRC/Lentes.java" "$AQUI/LentesTeste.java" "$SRC/Comandos.java" "$AQUI/AjustesTeste.java"
J="java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp $T/cls"
$J spectre.camerateste.AjustesTeste || FALHOU=1
$J spectre.camerateste.LuzTeste || FALHOU=1
$J spectre.camerateste.LentesTeste || FALHOU=1
# Estação de verdade, com 30% de perda nos dois sentidos.
$J spectre.camerateste.AjustesTeste celular 5654 5655 12 > "$T/cel.txt" &
CEL=$!
sleep 0.7
node "$AQUI/../pc/comandos.mjs" --celular 127.0.0.1 --porta-celular 5654 --porta-local 5655 --perda 0.3 --ajustar "foco=3 vol=80" | tee "$T/1.txt" || FALHOU=1
grep -q "foco=3 quali=4k cor=auto borrao=auto filma=frente vol=80" "$T/1.txt" || { echo "FALHOU  confirmação"; FALHOU=1; }
if node "$AQUI/../pc/comandos.mjs" --celular 127.0.0.1 --porta-celular 5654 --porta-local 5655 --perda 0.3 --ajustar "vol=999" > "$T/2.txt" 2>&1; then echo "FALHOU  valor errado passou"; FALHOU=1; fi
grep -q "vol" "$T/2.txt" || { echo "FALHOU  não disse o que está errado"; FALHOU=1; }
# Teclas: f quatro vezes, depressa (3 -> 5 -> 10 -> auto -> longe), menos baixa o volume e k muda a qualidade.
(sleep 1.5; for i in 1 2 3 4; do printf f; sleep 0.18; done; sleep 0.8; printf -- -; sleep 1; printf k; sleep 1; printf q) | node "$AQUI/../pc/comandos.mjs" --celular 127.0.0.1 --porta-celular 5654 --porta-local 5655 --perda 0.3 > "$T/3.txt" || FALHOU=1
wait $CEL
cat "$T/cel.txt"
if grep -Eq "APLICADOS [4-7] \| foco=longe quali=4k30 cor=auto borrao=auto filma=frente vol=70" "$T/cel.txt"; then echo "ajustes (estação em Node, 30% de perda): APROVADO"; else echo "ajustes (estação em Node): REPROVADO"; tr '\r' '\n' < "$T/3.txt" | tail -3; FALHOU=1; fi
# O endereço do celular mudou no Wi-Fi (celular.invalid não existe) ou ninguém disse qual é: a estação acha pelo estado que ele manda.
$J spectre.camerateste.AjustesTeste celular 5656 5657 9 > "$T/cel2.txt" &
CEL=$!
sleep 0.7
node "$AQUI/../pc/comandos.mjs" --celular celular.invalid --porta-celular 5656 --porta-local 5657 --ajustar "foco=5" > "$T/4.txt" 2>&1 || true
node "$AQUI/../pc/comandos.mjs" --porta-celular 5656 --porta-local 5657 --ajustar "vol=30" > "$T/5.txt" 2>&1 || true
(sleep 1.2; printf c; sleep 0.8; printf b; sleep 0.8; printf t; sleep 0.8; printf q) | timeout 6 node "$AQUI/../pc/comandos.mjs" --porta-celular 5656 --porta-local 5657 > "$T/6.txt" 2>&1 || true
wait $CEL
cat "$T/cel2.txt"
if grep -q "foco=5 quali=4k cor=travada borrao=60 filma=chao vol=30" "$T/cel2.txt"; then echo "estação acha o celular sozinha: APROVADO"; else echo "estação acha o celular sozinha: REPROVADO"; tail -n 2 "$T/4.txt" "$T/5.txt" | cut -c1-200; FALHOU=1; fi
exit $FALHOU
