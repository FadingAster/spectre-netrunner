#!/usr/bin/env bash
# Spectre: compila libspectreradio.so (arm64) com o NDK. Rodar no WSL: bash build-radio.sh
# Precisa do PixelPilot baixado por baixar.sh (variável PP) e do NDK em ~/android-sdk/ndk.
# Saída: build-radio/lib/arm64-v8a/ com a nossa biblioteca e as duas que ela usa (libusb e
# libsodium, binários prontos que vêm no PixelPilot, como a libpcap.a ligada dentro; ver README).
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
PP="${PP:-$HOME/spectre-terceiros-2026-12-22/PixelPilot/app/wfbngrtl8812/src/main/cpp}"
NDK="${NDK:-$(ls -d "$HOME"/android-sdk/ndk/* | sort -V | tail -1)}"
OBJ="${OBJ:-$HOME/spectre-build-radio}"
SAIDA="$AQUI/../build-radio/lib/arm64-v8a"
test -f "$PP/TxFrame.cpp" || { echo "PixelPilot não encontrado em $PP (rodar baixar.sh)"; exit 1; }
mkdir -p "$OBJ" "$SAIDA"
cmake -S "$AQUI" -B "$OBJ" -G "Unix Makefiles" -DPP="$PP" \
  -DCMAKE_TOOLCHAIN_FILE="$NDK/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-30 -DCMAKE_BUILD_TYPE=Release >"$OBJ/cmake.log"
make -C "$OBJ" -j"$(nproc)" spectreradio >"$OBJ/make.log" 2>&1 || { tail -40 "$OBJ/make.log"; exit 1; }
STRIP="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip"
"$STRIP" --strip-unneeded -o "$SAIDA/libspectreradio.so" "$OBJ/libspectreradio.so"
cp "$PP/libs/arm64-v8a/libusb1.0.so" "$PP/libs/arm64-v8a/libsodium.so" "$SAIDA/"
READELF="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-readelf"
echo "dependências:"; "$READELF" -d "$SAIDA/libspectreradio.so" | grep NEEDED
ls -la "$SAIDA"
