# Spectre — app de teste das câmeras (Xiaomi 12 Pro)

App Android mínimo, sem bibliotecas, que mede o que o celular aceita **sem mexer no sistema**:

| Teste | O que pede |
|---|---|
| 0 | Inventário: todas as câmeras (listadas, físicas e ocultas), ângulo pela focal e pelo sensor, fps por resolução, alta velocidade, estabilizador, combinações que abrem juntas |
| 1 | Câmera de pilotar sozinha: 1280 × 720 a 120 fps (alta velocidade) e a 60 fps; também pela câmera lógica |
| 2 | Câmera de filmar sozinha: 3840 × 2160 a 60 fps, estabilizador mecânico ligado e desligado |
| 3 | As duas juntas pela câmera lógica: 4K + 720p a 60 e a 30 fps |
| 4 | As duas como câmeras separadas: 4K a 60 + 720p a 120 (ou 60) |

**Modo Wi-Fi (atraso):** na linha de baixo do botão, digite o IP do PC, o fps (60 ou 120), a exposição em µs (vazio = automática) e toque em "Wi-Fi: começar". O app manda a câmera de pilotar em 720p, H.264 ou H.265, por RTP/UDP para a porta 5600, e mostra a cada segundo fps, Mbps e o tempo da câmera até o codificador (média e 95%). O CSV por quadro fica em `wifi-atraso-por-quadro.csv`. "pela lógica (zoom 0,6)" tenta chegar na grande-angular pela câmera principal, caso a Xiaomi a esconda.

- **No PC:** `powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\pc\receber.ps1 -Relogio` (com `-Hevc` se marcou H.265). Ele mostra os IPs do PC e abre o vídeo no ffplay (em `%USERPROFILE%\ferramentas\ffmpeg-master-latest-win64-gpl`) e o relógio. Aponte o celular para o relógio, ponha a janela do vídeo ao lado e tire uns 10 prints: atraso total = número do relógio − número dentro do vídeo.
- **Atraso por etapa:** o receptor do PC (`pc/receber.mjs`, chamado pelo `receber.ps1`) mostra a cada segundo, em ms: exposição, leitura do sensor, processamento, compressor, saída no celular, Wi-Fi e o total até o PC. Mostra também os quadros pulados pela câmera, os perdidos no compressor e a perda de pacotes e quadros no Wi-Fi. Ctrl+C mostra o resumo e salva `etapas-por-quadro.csv` e `resumo.json` em `local\logs\wifi-pc-<data>`. A parte de decodificar e mostrar sai do relógio: atraso total − "até o PC". Firewall: liberar UDP 5600 e 5601 (o script mostra o comando).
- **Teste no PC (WSL, sem celular):** `bash software/spectre-camera-teste/teste/rtp-teste.sh`. Confere o empacotamento (H.264 e H.265) e a divisão do atraso, com um "celular falso" que usa o mesmo código de envio do app.

Cada gravação salva o vídeo, o horário de cada quadro (`*-quadros.csv`) e o giroscópio e o acelerômetro (`*-movimento.csv`) no mesmo relógio, para estabilizar depois (Gyroflow) e medir o tremor. O resumo fica em `resultado.txt`.

- **Compilar** (WSL, Android SDK em `~/android-sdk`, plataforma 34 e build-tools 37): `bash software/spectre-camera-teste/build.sh`. Sem Gradle.
- **Instalar e abrir** (Windows, adb pelo cabo): `software\spectre-camera-teste\celular.ps1 instalar`.
- **Copiar os resultados** para `local\logs\`: `software\spectre-camera-teste\celular.ps1 puxar`.

Estado (21/12/2026): compila e passa na verificação de assinatura; o empacotamento RTP passou no teste do PC (H.264 e H.265, 240/240 quadros, imagem idêntica), e a divisão do atraso achou as etapas inventadas e a perda de 2% no teste do PC. **Ainda não rodou em nenhum aparelho.**
