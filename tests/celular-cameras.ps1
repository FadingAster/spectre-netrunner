# Lê, sem alterar nada, o que o sistema de câmera do celular oferece (Xiaomi 12 Pro do Spectre).
# Uso: ligar o celular por USB com a depuração USB ativada e rodar:
#   powershell -ExecutionPolicy Bypass -File tests\celular-cameras.ps1
# Só comandos de leitura (getprop, dumpsys). As saídas brutas vão para local\logs\ (fora do Git).
# Não grava número de série, IMEI nem contas.

# Medição de calor: -Calor 10 registra a temperatura da bateria e o estado térmico a cada 30 s por 10 min
# (deixe o celular filmando durante a medição). Só leitura.

param([string]$Adb = 'C:\Tools\platform-tools\adb.exe', [int]$Calor = 0)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path $Adb)) { throw "adb não encontrado em $Adb" }
$raiz = Split-Path -Parent $PSScriptRoot
$pasta = Join-Path $raiz ("local\logs\celular-" + (Get-Date -Format 'yyyy-MM-dd-HHmm'))
New-Item -ItemType Directory -Force $pasta | Out-Null

& $Adb start-server | Out-Null
$lista = & $Adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' }
if (-not $lista) { throw 'Nenhum aparelho. Confira o cabo, a depuração USB e o aviso "Permitir depuração" na tela.' }
if (@($lista).Count -gt 1) { throw 'Mais de um aparelho ligado. Deixe só o celular do drone.' }
if ($lista -match 'unauthorized') { throw 'Aparelho não autorizado: aceite o aviso de depuração USB na tela do celular.' }

function Get-Prop([string]$n) { (& $Adb shell getprop $n).Trim() }

if ($Calor -gt 0) {
  $arq = Join-Path $pasta 'calor.csv'
  'hora,bateria_C,estado_termico' | Out-File -Encoding utf8 $arq
  $fim = (Get-Date).AddMinutes($Calor)
  while ((Get-Date) -lt $fim) {
    $bat = (& $Adb shell dumpsys battery) -match 'temperature:' | Select-Object -First 1
    $t = if ($bat -match '(\d+)') { [double]$Matches[1] / 10 } else { '' }
    $st = (& $Adb shell dumpsys thermalservice) -match 'Thermal Status:' | Select-Object -First 1
    $s = if ($st -match '(\d+)') { $Matches[1] } else { '' }
    $linha = "{0},{1},{2}" -f (Get-Date -Format 'HH:mm:ss'), $t, $s
    $linha; $linha | Out-File -Append -Encoding utf8 $arq
    Start-Sleep -Seconds 30
  }
  "Calor salvo em $arq (estado térmico: 0 normal ... 3 grave, 4+ crítico)"
  exit
}
'== Aparelho'
foreach ($p in 'ro.product.model','ro.product.device','ro.build.version.release','ro.build.display.id',
               'ro.mi.os.version.name','ro.miui.ui.version.name','ro.boot.verifiedbootstate','ro.boot.flash.locked',
               'ro.product.mod_device') {
    "{0,-28} {1}" -f $p, (Get-Prop $p)
}

# Boot e proteções (comparar com a ROM OS3.0.4.0.VLBMIXM: anti-rollback OEM 1, patch do system 2026-05-01).
"`n== Boot e proteções"
foreach ($p in 'ro.build.version.incremental','ro.build.version.security_patch','ro.vendor.build.security_patch',
               'ro.boot.slot_suffix','ro.boot.vbmeta.device_state','ro.boot.veritymode','ro.boot.dynamic_partitions',
               'ro.virtual_ab.enabled','vendor.media.target_variant') {
    "{0,-34} {1}" -f $p, (Get-Prop $p)
}

# Desempenho e temperatura (só leitura; o que o shell do ADB consegue ver).
"`n== Desempenho e temperatura"
"{0,-34} {1}" -f 'núcleos ligados', ((& $Adb shell cat /sys/devices/system/cpu/online) -join ' ')
foreach ($c in 0, 4, 7) {
    $b = "/sys/devices/system/cpu/cpu$c/cpufreq"
    $v = & $Adb shell "cat $b/cpuinfo_max_freq $b/scaling_max_freq $b/scaling_governor 2>&1"
    "{0,-34} {1}" -f "cpu$c (máx, limite, governador)", ($v -join ' ')
}
"{0,-34} {1}" -f 'perfil térmico Xiaomi (sconfig)', ((& $Adb shell 'cat /sys/class/thermal/thermal_message/sconfig 2>&1') -join ' ')
$term = Join-Path $pasta 'dumpsys-thermalservice.txt'
& $Adb shell dumpsys thermalservice | Out-File -Encoding utf8 $term
"Temperaturas e limites salvos em $term"

# Despejo completo do serviço de câmera (pode ter calibração do aparelho: fica só em local\).
$bruto = Join-Path $pasta 'dumpsys-media-camera.txt'
& $Adb shell dumpsys media.camera | Out-File -Encoding utf8 $bruto
"`nDespejo salvo em $bruto ($((Get-Item $bruto).Length) bytes)"

# Resumo por câmera: as chaves que decidem o projeto.
$chaves = @(
  'android.lens.facing', 'android.lens.info.availableFocalLengths', 'android.sensor.info.physicalSize',
  'android.sensor.info.pixelArraySize', 'android.sensor.info.activeArraySize',
  'android.lens.info.availableOpticalStabilization', 'android.control.availableVideoStabilizationModes',
  'android.control.aeAvailableTargetFpsRanges', 'android.control.availableHighSpeedVideoConfigurations',
  'android.control.zoomRatioRange', 'android.logicalMultiCamera.physicalIds',
  'android.request.availableCapabilities', 'android.lens.info.minimumFocusDistance')
$linhas = Get-Content $bruto
$resumo = New-Object System.Collections.ArrayList
$atual = $null; $pegando = $null
foreach ($l in $linhas) {
  if ($l -match 'Camera ID:\s*(\S+)' -or $l -match 'device@[\d.]+/\w+/(\S+?)\b.*static information') {
    $atual = $Matches[1]; [void]$resumo.Add("`n== Câmera $atual"); $pegando = $null; continue }
  if ($l -match '^\s*(android\.[\w.]+)\s*\(') {
    $pegando = if ($chaves -contains $Matches[1]) { $Matches[1] } else { $null }
    if ($pegando) { [void]$resumo.Add("  $pegando") }
    continue }
  if ($pegando -and $l -match '^\s*\[') { [void]$resumo.Add("    $($l.Trim())") }
}
$arqResumo = Join-Path $pasta 'resumo-cameras.txt'
$resumo | Out-File -Encoding utf8 $arqResumo
$resumo
"`nResumo salvo em $arqResumo"
"Ângulo de visão: 2 x atan(diagonal do physicalSize / (2 x focal)). Estabilizador: availableOpticalStabilization com 0 = pode desligar."
