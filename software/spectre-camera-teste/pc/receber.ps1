# Spectre: recebe no PC o vídeo de pilotar que o app de teste manda pelo Wi-Fi (RTP/UDP, porta 5600).
# Uso:  .\receber.ps1            (H.264)
#       .\receber.ps1 -Hevc      (H.265)
#       .\receber.ps1 -Relogio   (abre também o relógio para medir o atraso total)
# Só recebe; não manda nada para o celular. O IP mostrado fica só na sua tela: não copie para o repositório.
param(
    [switch]$Hevc,
    [switch]$Relogio,
    [int]$Porta = 5600,
    [string]$FFplay = "$env:USERPROFILE\ferramentas\ffmpeg-master-latest-win64-gpl\bin\ffplay.exe"
)

if (-not (Test-Path $FFplay)) { Write-Host "Não achei o ffplay em $FFplay (use -FFplay <caminho>)."; exit 1 }

Write-Host "Digite no app, no campo 'IP do PC', um destes endereços (o da mesma rede Wi-Fi do celular):"
Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    ForEach-Object { Write-Host ("   {0}   ({1})" -f $_.IPAddress, $_.InterfaceAlias) }
Write-Host ""
Write-Host "Se a imagem não chegar, o Firewall do Windows pode estar bloqueando. Liberar (PowerShell como administrador):"
Write-Host "   New-NetFirewallRule -DisplayName 'Spectre UDP $Porta' -Direction Inbound -Protocol UDP -LocalPort $Porta -Action Allow"
Write-Host ""

$codec = if ($Hevc) { 'H265' } else { 'H264' }
$fmtp = if ($Hevc) { '' } else { "a=fmtp:96 packetization-mode=1`r`n" }
$sdp = "v=0`r`no=- 0 0 IN IP4 127.0.0.1`r`ns=Spectre`r`nc=IN IP4 0.0.0.0`r`nt=0 0`r`nm=video $Porta RTP/AVP 96`r`na=rtpmap:96 $codec/90000`r`n$fmtp"
$arq = Join-Path $env:TEMP "spectre-$Porta.sdp"
[IO.File]::WriteAllText($arq, $sdp)

if ($Relogio) { Start-Process (Join-Path $PSScriptRoot 'relogio.html') }

Write-Host "Esperando o vídeo na porta UDP $Porta ($codec). Feche a janela do vídeo para sair."
# Sem buffer: mostra cada quadro assim que chega e descarta os atrasados.
& $FFplay -hide_banner -loglevel warning -protocol_whitelist file,udp,rtp `
    -fflags nobuffer -flags low_delay -framedrop -probesize 32 -analyzeduration 0 -sync ext `
    -reorder_queue_size 0 -max_delay 0 -window_title "Spectre - video de pilotar" -i $arq
