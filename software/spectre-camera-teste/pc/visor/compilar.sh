#!/usr/bin/env bash
# Compila o visor no WSL, para Linux (o da estação) e para Windows. Saída em saida/ (fora do Git).
#   bash compilar.sh [linux] [windows]      sem nada: os dois
# Linux:   apt install gcc pkg-config libavcodec-dev libsdl2-dev
# Windows: apt install gcc-mingw-w64-x86-64-win32, e em LIBS (padrão: local/visor-libs do repositório) as pastas
#          ffmpeg/ (FFmpeg 8.1 "win64-lgpl-shared" do FFmpeg-Builds) e sdl/ (SDL2-devel-2.32.10-mingw), extraídas.
set -euo pipefail
cd "$(dirname "$0")"
LIBS="${LIBS:-$PWD/../../../../local/visor-libs}"
S="$PWD/saida"
ALVOS="${*:-linux windows}"
mkdir -p "$S"
AVISOS="-O2 -Wall -Wextra"
if [[ $ALVOS == *linux* ]]; then
  gcc $AVISOS visor.c -o "$S/visor" $(pkg-config --cflags --libs libavcodec libavutil sdl2)
fi
if [[ $ALVOS == *windows* ]]; then
  FF=$(echo "$LIBS"/ffmpeg/*/); SDL=$(echo "$LIBS"/sdl/*/x86_64-w64-mingw32/)
  CC=x86_64-w64-mingw32-gcc
  $CC $AVISOS visor.c -o "$S/visor.exe" -I"$FF/include" -I"$SDL/include/SDL2" -L"$FF/lib" -L"$SDL/lib" -lavcodec -lavutil -lSDL2
  $CC $AVISOS medidor.c -o "$S/medidor.exe" -ld3d11 -ldxgi -ldxguid -luuid -lgdi32
  cp -u "$FF"/bin/avcodec-*.dll "$FF"/bin/avutil-*.dll "$FF"/bin/swresample-*.dll "$SDL"/bin/SDL2.dll "$S/"
fi
ls -la "$S"
