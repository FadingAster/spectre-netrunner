#!/usr/bin/env bash
# Compila o app de teste das câmeras sem Gradle (rodar no WSL): bash build.sh
# PACOTE=org.codeaurora.snapcam bash build.sh faz uma cópia com outro nome de pacote, para um celular que só mostra as
# câmeras extras a alguns nomes (a lista é do próprio aparelho). Instala ao lado do app normal, com arquivos separados.
# Precisa do Android SDK em ~/android-sdk (platforms;android-34 e build-tools;37.0.0).
set -euo pipefail
PACOTE="${PACOTE:-}"
SAIDA="build/spectre-camera-teste${PACOTE:+-$PACOTE}.apk"
cd "$(dirname "$0")"
SDK="${ANDROID_SDK:-$HOME/android-sdk}"
BT="$SDK/build-tools/${BUILD_TOOLS:-37.0.0}"
JAR="$SDK/platforms/android-34/android.jar"
rm -rf build && mkdir -p build/classes build/dex
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml build/res.zip \
  ${PACOTE:+--rename-manifest-package "$PACOTE"} --min-sdk-version 30 --target-sdk-version 34 --version-code 1 --version-name 0.1
javac -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -classpath "$JAR" -encoding UTF-8 -Xlint:-options \
  -d build/classes $(find src -name '*.java')
"$BT/d8" --min-api 30 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/sem-assinatura.apk
python3 -I - <<'PY'
import zipfile
import glob, os
with zipfile.ZipFile("build/sem-assinatura.apk", "a", zipfile.ZIP_DEFLATED) as z:
    z.write("build/dex/classes.dex", "classes.dex")
    # Rádio WFB-ng (opcional): bibliotecas de radio/build-radio.sh. O manifesto pede extractNativeLibs,
    # então podem ir comprimidas. Sem elas, o app funciona e só o modo "radio" avisa que faltam.
    libs = sorted(glob.glob("build-radio/lib/arm64-v8a/*.so"))
    for f in libs:
        z.write(f, "lib/arm64-v8a/" + os.path.basename(f))
    print("bibliotecas nativas:", ", ".join(os.path.basename(f) for f in libs) or "nenhuma (sem o rádio)")
PY
"$BT/zipalign" -f -p 4 build/sem-assinatura.apk build/alinhado.apk
KS="$HOME/.android/debug.keystore"
if [ ! -f "$KS" ]; then
  mkdir -p "$HOME/.android"
  keytool -genkeypair -keystore "$KS" -storepass android -alias androiddebugkey -keypass android \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$SAIDA" build/alinhado.apk
"$BT/apksigner" verify "$SAIDA" && ls -la "$SAIDA"
