# Instala o app de teste no celular e depois copia os resultados para local\logs\ (fora do Git).
# Uso:  powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 instalar
#       powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 puxar
param([ValidateSet('instalar','puxar')][string]$Acao = 'instalar',
      [string]$Adb = "$env:USERPROFILE\ferramentas\platform-tools\adb.exe")
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if ($Acao -eq 'instalar') {
  $apk = Join-Path $PSScriptRoot 'build\spectre-camera-teste.apk'
  if (-not (Test-Path $apk)) { throw "Compile antes no WSL: bash software/spectre-camera-teste/build.sh" }
  & $Adb install -r $apk
  & $Adb shell pm grant spectre.camerateste android.permission.CAMERA
  & $Adb shell am start -n spectre.camerateste/.MainActivity
  'App aberto no celular: toque em "Rodar todos os testes" e deixe o celular parado ~2 min.'
} else {
  $dest = Join-Path $raiz ('local\logs\camera-app-' + (Get-Date -Format 'yyyy-MM-dd-HHmm'))
  New-Item -ItemType Directory -Force $dest | Out-Null
  & $Adb pull /sdcard/Android/data/spectre.camerateste/files/. $dest
  "Resultados em $dest (resultado.txt, vídeos, quadros e movimento em CSV)"
}
