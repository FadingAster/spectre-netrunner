# Spectre: abre o Diário de voo. Os voos ficam em local\voos, só neste computador.
#   .\diario.ps1               os voos de verdade
#   .\diario.ps1 -Simulados    os que a estação inventou (receber.ps1 -Elrs simulado)
param([switch]$Simulados)
$extra = @(); if ($Simulados) { $extra += "--simulados" }
& node (Join-Path $PSScriptRoot "diario.mjs") @extra
