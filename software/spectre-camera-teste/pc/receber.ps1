# Spectre: recebe no PC o vídeo de pilotar que o app de teste manda pelo Wi-Fi (RTP/UDP, porta 5600).
# Uso:  .\receber.ps1            (H.264)
#       .\receber.ps1 -Hevc      (H.265)
#       .\receber.ps1 -Relogio   (abre também o relógio para medir o atraso total)
# Mostra o vídeo e divide o atraso por etapa (exposição, leitura, processamento, compressor, saída, Wi-Fi).
# Só recebe e responde ao acerto de relógio; não manda comandos ao celular. O IP mostrado fica só na sua tela: não copie para o repositório.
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
Write-Host "   New-NetFirewallRule -DisplayName 'Spectre UDP $Porta' -Direction Inbound -Protocol UDP -LocalPort $Porta,$($Porta+1) -Action Allow"
Write-Host ""

if ($Relogio) { Start-Process (Join-Path $PSScriptRoot "relogio.html") }

# Resultados (CSV por quadro e resumo) ficam em local\logs, fora do Git.
$pasta = Join-Path $PSScriptRoot ("..\..\..\local\logs\wifi-pc-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
$extra = @()
if ($Hevc) { $extra += "--hevc" }
& node (Join-Path $PSScriptRoot "receber.mjs") --porta $Porta --pasta $pasta --ffplay $FFplay @extra
