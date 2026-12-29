# Spectre: recebe no PC o vídeo de pilotar que o app de teste manda pelo Wi-Fi (RTP/UDP, porta 5600).
# Uso:  .\receber.ps1            (H.264)
#       .\receber.ps1 -Hevc      (H.265)
#       .\receber.ps1 -Relogio   (abre também o relógio para medir o atraso total)
#       .\receber.ps1 -Ltr       (recuperação de perdas; o app precisa da opção "ltr")
#       .\receber.ps1 -Ltr -Perda 0.02   (joga fora 2% dos pacotes, de propósito, para ver a recuperação)
#       .\receber.ps1 -Faixas 2 (o app corta a imagem em 2 faixas, opção "faixas=2"; uma janela para cada, encostadas)
#       .\receber.ps1 -ComFFplay (mostra com o ffplay em vez da nossa tela; bem mais lento)
#       .\receber.ps1 -Visor     (mostra com o programa próprio, visor\visor.c, compilado por visor\compilar.sh no WSL)
#       .\receber.ps1 -Ltr -Ar "50m; 300m; 100m arvore; 100m parede 10m/s 20s"   (o vídeo passa pelo WFB-ng e por um
#                                 ar simulado, sem a placa de rádio; no app, digite wfb:<IP> no lugar do IP. Ver ar.mjs)
#       .\receber.ps1 -Elrs simulado   (mostra também a bateria, o sinal e o voo de um drone inventado; com parado, ele fica no ar no mesmo lugar)
#       .\receber.ps1 -Copiloto  (ouve o microfone deste PC: "copiloto, marca"; ver software\spectre-copiloto)
#       .\receber.ps1 -SoVideo   (sem os botões da estação, por exemplo com o comandos.mjs aberto ao lado)
# Sem escolha, abre a tela da estação numa página do Edge: vídeo, gravação, ajustes, voz, números e avisos.
# Com o drone ligado, cada voo fica guardado em local\voos, para o Diário de voo (tecla D, ou software\spectre-diario\diario.ps1).
# Teclas: G grava/para, V fala/cala, F foco, C trava a cor, A cor automática, K qualidade, B borrão, + e - volume,
# O cala ou liga o copiloto, J ajustes, Tab troca entre vídeo inteiro e painel, F11 tela cheia. Moldura vermelha: a imagem parou há mais de 0,25 s. Com faixas, usa o ffplay.
# Mostra o vídeo e divide o atraso por etapa (exposição, leitura, processamento, compressor, saída, Wi-Fi).
# Sem -Ltr, só recebe e responde ao acerto de relógio. Com -Ltr, diz ao celular quais quadros chegaram bons. O IP mostrado fica só na sua tela: não copie para o repositório.
param(
    [switch]$Hevc,
    [switch]$Relogio,
    [switch]$Ltr,
    [double]$Perda = 0,
    [string]$Ar,
    [ValidateRange(1,4)][int]$Faixas = 1,
    [switch]$ComFFplay,
    [switch]$Visor,
    [switch]$SoVideo,
    [string]$Microfone,
    [switch]$Copiloto,
    [ValidateSet('simulado', 'parado')][string]$Elrs,
    [int]$Porta = 5600,
    [string]$FFplay = 'C:\Tools\ffmpeg-master-latest-win64-gpl\bin\ffplay.exe'
)

$exeVisor = Join-Path $PSScriptRoot "visor\saida\visor.exe"
$usarVisor = -not $ComFFplay -and $Faixas -eq 1
if (-not $usarVisor -and -not (Test-Path $FFplay)) { Write-Host "Não achei o ffplay em $FFplay (use -FFplay <caminho>)."; exit 1 }

$antes = if ($Ar) { "wfb:" } else { "" }
$portas = if ($Ar) { "$($Porta+1),$($Porta+10)" } else { "$Porta,$($Porta+1),$($Porta+4)" }
Write-Host "Digite no app, no campo 'IP do PC', um destes endereços (o da mesma rede Wi-Fi do celular):"
Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    ForEach-Object { Write-Host ("   {0}{1}   ({2})" -f $antes, $_.IPAddress, $_.InterfaceAlias) }
Write-Host ""
Write-Host "Se a imagem não chegar, o Firewall do Windows pode estar bloqueando. Liberar (PowerShell como administrador):"
Write-Host "   New-NetFirewallRule -DisplayName 'Spectre UDP $Porta' -Direction Inbound -Protocol UDP -LocalPort $portas -Action Allow"
Write-Host ""

if ($Relogio) { Start-Process (Join-Path $PSScriptRoot "relogio.html") }

# Resultados (CSV por quadro e resumo) ficam em local\logs, fora do Git.
$pasta = Join-Path $PSScriptRoot ("..\..\..\local\logs\wifi-pc-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
$extra = @()
if ($usarVisor) { $extra += @("--visor", $(if ($Visor) { $exeVisor } else { "navegador" })) }
if ($usarVisor -and -not $Visor -and -not $SoVideo) { $extra += "--comandos"; if ($Microfone) { $extra += @("--microfone", $Microfone) }; if ($Copiloto) { $extra += "--copiloto" }; if ($Elrs) { $extra += @("--elrs", $Elrs) }; $extra += @("--voos", (Join-Path $PSScriptRoot "..\..\..\local\voos")) }
if ($Hevc) { $extra += "--hevc" }
if ($Ltr) { $extra += "--ltr" }
if ($Faixas -gt 1) { $extra += @("--faixas", $Faixas) }
if ($Perda -gt 0) { $extra += @("--perda", $Perda.ToString([Globalization.CultureInfo]::InvariantCulture)) }
if ($Ar) { $extra += @("--ar", $Ar) }
& node (Join-Path $PSScriptRoot "receber.mjs") --porta $Porta --pasta $pasta --ffplay $FFplay @extra
