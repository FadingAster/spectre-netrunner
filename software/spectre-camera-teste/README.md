# Spectre — app de teste das câmeras (Xiaomi 12 Pro)

App Android mínimo, sem bibliotecas, que mede o que o celular aceita **sem mexer no sistema**:

| Teste | O que pede |
|---|---|
| 0 | Inventário: todas as câmeras (listadas, físicas e ocultas), ângulo pela focal e pelo sensor, fps por resolução, alta velocidade, estabilizador, combinações que abrem juntas |
| 1 | Câmera de pilotar sozinha: 1280 × 720 a 120 fps (alta velocidade) e a 60 fps; também pela câmera lógica |
| 2 | Câmera de filmar sozinha: 3840 × 2160 a 60 fps, estabilizador mecânico ligado e desligado |
| 3 | As duas juntas pela câmera lógica: 4K + 720p a 60 e a 30 fps |
| 4 | As duas como câmeras separadas: 4K a 60 + 720p a 120 (ou 60) |

Cada gravação salva o vídeo, o horário de cada quadro (`*-quadros.csv`) e o giroscópio e o acelerômetro (`*-movimento.csv`) no mesmo relógio, para estabilizar depois (Gyroflow) e medir o tremor. O resumo fica em `resultado.txt`.

- **Compilar** (WSL, Android SDK em `~/android-sdk`, plataforma 34 e build-tools 37): `bash software/spectre-camera-teste/build.sh`. Sem Gradle.
- **Instalar e abrir** (Windows, adb pelo cabo): `software\spectre-camera-teste\celular.ps1 instalar`.
- **Copiar os resultados** para `local\logs\`: `software\spectre-camera-teste\celular.ps1 puxar`.

Estado (21/12/2026): compila e passa na verificação de assinatura; **ainda não rodou em nenhum aparelho**.
