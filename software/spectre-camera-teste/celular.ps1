# Instala o app de teste no celular e depois copia os resultados para local\logs\ (fora do Git).
# Uso:  powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 instalar
#       powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 puxar
#       powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 logcat
# Sem cabo (Android 11 ou mais novo, celular e PC na mesma rede Wi-Fi):
#   No celular: Opções do desenvolvedor > Depuração por Wi-Fi. Os endereços e o código aparecem lá.
#       ...\celular.ps1 parear   -Endereco <IP:porta de "Parear com código"> -Codigo <6 dígitos>   (uma vez)
#       ...\celular.ps1 conectar -Endereco <IP:porta da tela principal>                            (a porta muda)
#   Depois, instalar, puxar e logcat funcionam iguais. Com mais de um aparelho ligado, use -Serie (ver adb devices).
# "logcat" (só leitura, sem root): grava o log do sistema enquanto o app roda e separa as linhas da câmera
# (caso de uso, modo do sensor, lote, HALOutputBufferCombined) e do codificador (baixo atraso, VBV, desfoque, CAC).
# Ctrl+C para parar. O log bruto pode ter dados do aparelho: fica só em local\logs\.
param([ValidateSet('instalar','puxar','logcat','parear','conectar')][string]$Acao = 'instalar',
      [string]$Endereco, [string]$Codigo, [string]$Serie,
      [string]$Adb = 'C:\Tools\platform-tools\adb.exe')
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if ($Serie) { $env:ANDROID_SERIAL = $Serie }
if ($Acao -in 'parear','conectar') {
  if (-not $Endereco) { throw 'Informe -Endereco IP:porta, como aparece em "Depuração por Wi-Fi" no celular.' }
  if ($Acao -eq 'parear') {
    if (-not $Codigo) { throw 'Informe -Codigo com os 6 dígitos que aparecem no celular.' }
    & $Adb pair $Endereco $Codigo
  } else {
    & $Adb connect $Endereco
    & $Adb devices
  }
} elseif ($Acao -eq 'instalar') {
  $apk = Join-Path $PSScriptRoot 'build\spectre-camera-teste.apk'
  if (-not (Test-Path $apk)) { throw "Compile antes no WSL: bash software/spectre-camera-teste/build.sh" }
  & $Adb install -r $apk
  & $Adb shell pm grant spectre.camerateste android.permission.CAMERA
  & $Adb shell pm grant spectre.camerateste android.permission.RECORD_AUDIO
  & $Adb shell am start -n spectre.camerateste/.MainActivity
  'App aberto no celular: na aba Testes, toque em "Rodar todos os testes" e deixe o celular parado ~2 min.'
} elseif ($Acao -eq 'logcat') {
  $dest = Join-Path $raiz ('local\logs\logcat-' + (Get-Date -Format 'yyyy-MM-dd-HHmm'))
  New-Item -ItemType Directory -Force $dest | Out-Null
  $bruto = Join-Path $dest 'logcat-bruto.txt'
  $filtro = 'Session_parameters|session_parameters is NULL|AE_TARGET_FPS_RANGE|minFps|m_usecaseMaxFPS|Selected: modeIndex|HALOutputBufferCombined|HFR entry|HFR Feature2|operation mode|numBatchedFrames|batch size|LowLatencyMode|VBV Delay|Blur|Content adaptive|bitrate savings|CVP Metadata|output\.delay|B-frame|HierB|SingleNonRefB|SliceSize'
  & $Adb logcat -c
  "Gravando o log em $bruto. Use o app agora (Começar o vídeo) e pare com Ctrl+C."
  try {
    & $Adb logcat -v threadtime | Tee-Object -FilePath $bruto | Select-String -Pattern $filtro
  } finally {
    Select-String -Path $bruto -Pattern $filtro | ForEach-Object { $_.Line } | Set-Content -Encoding utf8 (Join-Path $dest 'camera-codificador.txt')
    "Linhas da câmera e do codificador em $(Join-Path $dest 'camera-codificador.txt')"
  }
} else {
  $dest = Join-Path $raiz ('local\logs\camera-app-' + (Get-Date -Format 'yyyy-MM-dd-HHmm'))
  New-Item -ItemType Directory -Force $dest | Out-Null
  & $Adb pull /sdcard/Android/data/spectre.camerateste/files/. $dest
  "Resultados em $dest (resultado.txt, vídeos, quadros e movimento em CSV)"
}
