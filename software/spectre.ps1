# Spectre: abre a janela única, com a tela do voo, o Diário e as Gravações. Não deixa terminal aberto e fecha tudo quando a janela fecha.
#   .\spectre.ps1           abre (se já estiver aberto, só mostra)
#   .\spectre.ps1 -Icone    põe o ícone do Spectre na área de trabalho
# Os voos ficam em local\voos. O que o programa disse da última vez fica em local\logs\spectre.txt. Para testar com opções
# de bancada (perda de propósito, ar simulado, faixas), use spectre-camera-teste\pc\receber.ps1.
param([switch]$Icone)
$raiz = Split-Path $PSScriptRoot

if ($Icone) {
    $a = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Spectre.lnk'))
    $a.TargetPath = Join-Path $PSHOME 'powershell.exe'
    $a.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`""
    $a.IconLocation = Join-Path $PSScriptRoot 'spectre.ico'
    $a.WorkingDirectory = $raiz
    $a.WindowStyle = 7
    $a.Description = 'Spectre: tela do voo, Diário e Gravações'
    $a.Save()
    Write-Host 'O ícone do Spectre está na área de trabalho.'
    return
}

function Show-Erro($texto) { Add-Type -AssemblyName System.Windows.Forms; [void][Windows.Forms.MessageBox]::Show($texto, 'O Spectre não abriu', 'OK', 'Error') }

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Show-Erro 'Não achei o Node.js neste computador.'; exit 1 }
$logs = Join-Path $raiz 'local\logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$programa = "`"$(Join-Path $PSScriptRoot 'spectre-camera-teste\pc\receber.mjs')`" --janela --voos `"$(Join-Path $raiz 'local\voos')`""

# Com o Spectre já aberto, o segundo só mostra a janela: anota à parte, para não apagar o que o primeiro disse.
$nome = 'spectre'; $c = New-Object Net.Sockets.TcpClient
try { if ($c.ConnectAsync('127.0.0.1', 5603).Wait(300)) { $nome = 'spectre-outro' } } catch { } finally { $c.Close() }
$erro = Join-Path $logs "$nome-erro.txt"
$p = Start-Process $node -ArgumentList $programa -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logs "$nome.txt") -RedirectStandardError $erro
if (-not $p) { Show-Erro 'Não consegui iniciar o programa.'; exit 1 }
$null = $p.Handle # sem isto o Windows esquece o código de saída
if ($p.WaitForExit(4000) -and $p.ExitCode) { Show-Erro ((Get-Content $erro -Raw -Encoding UTF8) + "`n`nDetalhes em $erro"); exit 1 }
