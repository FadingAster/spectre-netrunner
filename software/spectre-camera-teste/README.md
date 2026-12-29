# Spectre — app de teste das câmeras (Xiaomi 12 Pro)

App Android mínimo, sem bibliotecas, que mede o que o celular aceita **sem mexer no sistema**:

| Teste | O que pede |
|---|---|
| 0 | Inventário: todas as câmeras (listadas, físicas e ocultas), ângulo pela focal e pelo sensor, fps por resolução, alta velocidade, estabilizador, combinações que abrem juntas |
| 1 | Câmera de pilotar sozinha: 1280 × 720 a 120 fps (alta velocidade) e a 60 fps; também pela câmera lógica |
| 2 | Câmera de filmar sozinha: 3840 × 2160 a 60 fps, estabilizador mecânico ligado e desligado |
| 3 | As duas juntas pela câmera lógica: 4K + 720p a 60 e a 30 fps |
| 4 | As duas como câmeras separadas: 4K a 60 + 720p a 120 (ou 60) |

**Tela do app (26/12/2026; provada num Android 14 virtual, falta num celular):** o mesmo visual da tela da estação.

- **Pilotar:** à esquerda, os ajustes e a tecla de começar, que diz por onde o vídeo vai sair e avisa quando o rádio **transmite**. À direita, o que está acontecendo (vídeo, notebook, filmagem, calor, espaço) e o registro. Âmbar cheio é atenção; vermelho cheio é grave.
- Com o vídeo no ar, os ajustes ficam travados. Se saírem bem menos quadros do que o pedido, aparece "19 de 30 fps".
- **Testes:** rodar tudo, filmar anotando o movimento e verificar o rádio USB.
- As peças estão em `Visual.java`; os textos e avisos, em `Resumo.java`. Teste no PC (WSL): `bash software/spectre-camera-teste/teste/resumo-teste.sh`.

**Modo Wi-Fi (atraso):** na aba Pilotar, digite o endereço do notebook, escolha os quadros por segundo, a exposição em µs (vazio = automática) e toque em "Começar o vídeo". O app manda a câmera de pilotar em 720p, H.264 ou H.265, por RTP/UDP para a porta 5600, e mostra a cada segundo fps, Mbps e o tempo da câmera até o codificador (média e 95%). O CSV por quadro fica em `wifi-atraso-por-quadro.csv`. "Lógica 0,6x" tenta chegar na grande-angular pela câmera principal, caso a Xiaomi a esconda.

- **No PC:** `powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\pc\receber.ps1 -Relogio` (com `-Hevc` se escolheu H.265). Ele mostra os IPs do PC e abre o vídeo numa página do Edge e o relógio (`-ComFFplay` usa o ffplay, em `C:\Tools\ffmpeg-master-latest-win64-gpl`, que atrasa mais de 100 ms a mais). Aponte o celular para o relógio, ponha a janela do vídeo ao lado e tire uns 10 prints: atraso total = número do relógio − número dentro do vídeo.
- **Atraso por etapa:** o receptor do PC (`pc/receber.mjs`, chamado pelo `receber.ps1`) mostra a cada segundo, em ms: exposição, leitura do sensor, processamento, compressor, saída no celular, Wi-Fi e o total até o PC. Mostra também os quadros pulados pela câmera, os perdidos no compressor e a perda de pacotes e quadros no Wi-Fi. Ctrl+C mostra o resumo e salva `etapas-por-quadro.csv` e `resumo.json` em `local\logs\wifi-pc-<data>`. A parte de decodificar e mostrar sai do relógio: atraso total − "até o PC". Firewall: liberar UDP 5600 e 5601 (o script mostra o comando).
- **Teste no PC (WSL, sem celular):** `bash software/spectre-camera-teste/teste/rtp-teste.sh`. Confere o empacotamento (H.264 e H.265) e a divisão do atraso, com um "celular falso" que usa o mesmo código de envio do app.

**Tela do receptor (23/12/2026, usada ao vivo com o Motorola):**

- **Padrão:** uma página no Edge (`pc/visor.html`), sem nada para compilar. Só abre no próprio PC. Fecha sozinha quando o receptor termina.
- **Programa próprio, opcional (`-Visor`):** compilar uma vez no WSL: `bash software/spectre-camera-teste/pc/visor/compilar.sh`. O começo do script diz o que instalar e quais bibliotecas pôr em `local/visor-libs/`. Sem isso, o `-Visor` avisa e usa o ffplay. É o caminho previsto para o Linux da maleta.
- **Se o Windows bloquear o `visor.exe`:** é o Controle de Aplicativo Inteligente, que recusa programas sem assinatura. Use a página do Edge. A versão para Linux não passa por isso.
- **Teclas:** na página, F11 é a tela cheia (o F virou foco, ver abaixo).
- **Moldura vermelha:** faz mais de 0,25 s que não chega imagem nova. A que está na tela é velha.
- **Com `-Ltr`:** só quadros bons vão à tela. A imagem congela até a recuperação, em vez de aparecer estragada.
- **Testes:** `teste/visor-teste.sh` (WSL, sem janela, imagem idêntica à original) e `node teste/tela-atraso.mjs` (Windows, abre janelas de vídeo por ~12 s cada e compara com o ffplay; `pagina tela tela:aberta` compara com e sem a tela da estação). Resultados em [docs/09](../../docs/09-spectre-sistema-embarcado.md).

**Tela da estação (23/12/2026, usada ao vivo com o Motorola):**

- A página do Edge também comanda o celular: gravar, foco, cor, qualidade, borrão, volume e voz, com sinal, temperatura, espaço e quadros perdidos sempre à vista. Abre com o mesmo `receber.ps1`; `-SoVideo` abre sem os comandos e `-Microfone "nome"` escolhe o microfone.
- **A imagem é da câmera de pilotar.** Foco, cor, qualidade e borrão mudam só a de **filmar**, que não aparece ali. O foco mostra onde a lente está durante a gravação.
- **Vídeo de pilotar (24/12/2026, provado num Motorola pelo Wi-Fi):** nos ajustes (J), a parte "Imagem de pilotar" para e começa o vídeo, muda os quadros por segundo e o formato, e reinicia o app. Parar e reiniciar pedem um segundo clique. Se o celular não conseguir a troca, volta ao que funcionava e a tela avisa. Com um app antigo no celular, os botões ficam apagados.
- **Teclas:** G grava e para, V fala e cala, M marca o momento, O cala ou liga o copiloto por voz, F foco, C trava a cor, A cor automática, K qualidade, B borrão, T troca a câmera que filma (a da frente ou a do chão), + e − volume, J abre os ajustes, Tab troca entre vídeo inteiro e painel, P mostra ou esconde os pontos na imagem, D abre o Diário, Esc fecha, F11 tela cheia.
- **Janela única (26/12/2026, testada com vídeo gerado no computador e voo simulado):** `software\spectre.ps1` abre esta tela com o Diário ao lado (`pc/janela.mjs`). O Diário roda em outro programa, para não travar a imagem. O endereço a digitar no celular aparece no alto. O `receber.ps1` continua servindo para os testes de bancada. Testes: `node --test teste/janela.test.mjs` e `teste/janela-pagina.test.mjs`.
- **Drone simulado:** `receber.ps1 -Elrs simulado` mostra bateria, sinal do controle, altura, distância e modo de um voo inventado de ~2,5 min, marcado como "Drone simulado". Os dados de verdade dependem da placa da NETRUNNER. Versões do Betaflight e ArduPilot: [docs/09](../../docs/09-spectre-sistema-embarcado.md). Testes: `node --test teste/crsf.test.mjs teste/voo.test.mjs`.
- **Vídeo inteiro e painel (24/12/2026, testado só com dados simulados):** com os dados do ELRS, a tela troca sozinha: armou, vídeo inteiro; desarmou por 5 s, painel com tudo à vista. Sem sinal do drone ela não troca. Antes de decolar, os ajustes dizem se está pronto ou marcam o que falta (bateria a partir de 4,0 V por célula, 8 satélites, sinal, vídeo, calor e espaço: valores de partida). O radar mostra o drone em relação ao ponto onde armou, com o norte para cima. Desde 29/12/2026, a seta dele aponta para onde o nariz do drone está virado; sem esse dado, para onde ele anda.
- **Bússola antes de decolar (29/12/2026, testada só com dados simulados):** a conferência mostra para onde o drone diz que aponta, como "223° sudoeste". É para comparar com a realidade: a controladora manda um número mesmo sem bússola ou com ela descalibrada, e a tela não tem como saber.
- **Diário de voo (26/12/2026, testado só com dados simulados):** a estação guarda cada voo sozinha, de ligar a desligar os motores, em `local/voos`. Depois do pouso, um aviso pede para completar a ficha. A tecla D não abre nada com os motores ligados. Se a gravação falhar, a tela avisa. Ver [spectre-diario](../spectre-diario/README.md).
- **Marcar o momento (26/12/2026, testado com celular falso):** a tecla M guarda o instante em `local/voos/marcas.jsonl`, na hora do notebook e no relógio da câmera do celular. O [pós-voo](../spectre-pos/README.md) acha o segundo no vídeo, e o [Diário](../spectre-diario/README.md) mostra o lugar no mapa. Para o vídeo, precisa do vídeo de pilotar ligado, porque é ele que acerta os relógios; sem ele, a tela avisa. Teste de ponta a ponta: `node --test teste/marcas-ponta.test.mjs`.
- **Pontos na imagem (29/12/2026, testado com voo simulado, no Android virtual e com um Motorola na mão):** o lugar de onde o drone saiu e os momentos marcados (M) aparecem presos na paisagem, com a distância. A casa fora da imagem vira uma seta na borda; a mais de 1 km, a distância sai em km. A menos de 10 m o ponto some, porque o erro do GPS seria maior que ele. A tecla P esconde e mostra.
  - **Como funciona:** o app manda, no cabeçalho de cada quadro, para onde a câmera apontava no meio da exposição (`Rumo.java`, sensor de rotação sem a bússola, 200 leituras por segundo). A estação junta isso com o GPS, a altura e a direção do drone, que chegam pelo ELRS, e desenha no próprio quadro (`pc/mundo.mjs`, `pc/pontos.js`). O norte do celular é um qualquer: ela o acerta aos poucos pela direção que a controladora manda.
  - **Medido no computador:** num vídeo de um mundo inventado, com a câmera girando a até 88 graus por segundo e os dados do drone atrasados, o ponto ficou a 0,9 grau do lugar no quadro do meio, e a 2,7 no pior. No mesmo teste, mandar o rumo 100 ms fora do quadro dá 7 graus, e o teste reprova.
  - **Conferido no Android virtual (29/12/2026):** a câmera do emulador gira junto com os sensores numa sala em 3D. Em 8 posições, levar uma imagem até a outra só pela direção que o app mandou deu semelhança de 0,62 (1 é igual); com os eixos trocados, no máximo 0,13. Num giro contínuo, o melhor instante foi o do próprio quadro. O emulador declara uma lente que não é a que desenha, então o ângulo da lente não foi conferido nele.
  - **Medido com um Motorola Edge 70 Fusion na mão (29/12/2026, ao ar livre):** com o ponto calculado em cima da copa de uma árvore distante, em 486 imagens, ele ficou a 0,3 grau dela no meio, até 0,9 em 90% das imagens e 2,2 no pior, girando para os lados, para cima e para baixo, tombando o celular e em giros rápidos. O instante está certo (diferença de até 7 ms). A lente declarada pelo sistema está uns 3% aberta demais, e ficou assim: a 30 graus do centro custa uns 0,7 grau, menos que o erro do GPS.
  - **Não medir a lente dentro de casa:** num cômodo, girar o celular na mão também o tira do lugar, e as coisas perto andam mais que o giro. Um primeiro teste, dentro de casa, pareceu mostrar uma lente 8% errada, mesmo com uma conta que tentava descontar isso; ao ar livre, essa "correção" piorou o ponto e foi desfeita. Pelo mesmo motivo, na sala o ponto escorrega em relação aos móveis mesmo com tudo certo.
  - **Para testar com o celular na mão:** `receber.ps1 -Elrs parado` finge um drone parado, com a casa 60 m à frente de onde o celular apontava no começo. Girando, ela tem de ficar no mesmo lugar da paisagem, comparada com algo longe. Ela aparece sempre na altura do horizonte; a tecla P duas vezes só a traz de volta para o lado em que a câmera aponta.
  - **Falta:** provar no 12 Pro, medindo a lente dele, e no drone. No Spectre a placa fica atravessada, longe da câmera, então será preciso medir o giro fixo entre as duas (o `spectre-pos/lib/compara.mjs` já mede) e pôr na conta. A curva da lente nas bordas não entrou; no Motorola, ela não apareceu na medida.
  - **No Betaflight:** a bússola aponta para o norte magnético, e a correção (`mag_declination`, em décimos de grau) vem em zero de fábrica. Sem acertá-la para o lugar do voo, os pontos ficam girados pela declinação dali. O erro da bússola passa quase inteiro para os pontos: numa simulação, 5 graus nela deram 5,3 neles, contra 0,2 com ela certa.
  - **Procurado antes (29/12/2026):** o iNav desenha casa e pontos assim, [dentro da controladora](https://github.com/iNavFlight/inav/wiki/OSD-Hud-and-ESP32-radars). A ideia veio dele; o código é GPL e não foi copiado. Nada parecido foi achado no Betaflight nem nas estações abertas olhadas (OpenHD, RubyFPV e QGroundControl).
  - Testes: `node --test teste/mundo.test.mjs` (a conta) e `teste/pontos-ponta.test.mjs` (a página, Windows); `bash teste/rumo-teste.sh` (o código do app, WSL).
- **Copiloto por voz (26/12/2026, testado com voz sintética e celular falso):** `receber.ps1 -Copiloto` ouve "copiloto, marca" pelo microfone do notebook e responde em voz alta. A tecla O cala ou volta a ouvir. Frases, instalação e medidas em [spectre-copiloto](../spectre-copiloto/README.md).
- As teclas da tela somem depois de 3 s sem mexer o mouse, no vídeo inteiro. Fechar a janela não para a gravação.
- A tela mostra o que o celular confirmou. Sem notícia dele por 1,5 s, avisa em vermelho e apaga os números.
- Não abra junto com o `comandos.mjs`: os dois usam a mesma porta. Se ele já estiver aberto, a página mostra só o vídeo e avisa.
- **Testes (Windows, sem celular e sem abrir janela):** em `software/spectre-camera-teste`, `node --test teste/canal.test.mjs teste/avisos.test.mjs teste/estacao.test.mjs`, `node --test teste/tela.test.mjs` e `node --test teste/estacao-ponta.test.mjs`.

Cada gravação salva o vídeo, o horário de cada quadro (`*-quadros.csv`) e o giroscópio e o acelerômetro (`*-movimento.csv`) no mesmo relógio, para estabilizar depois (Gyroflow) e medir o tremor. O resumo fica em `resultado.txt`.

- **Compilar** (WSL, Android SDK em `~/android-sdk`, plataforma 34 e build-tools 37): `bash software/spectre-camera-teste/build.sh`. Sem Gradle. Com `PACOTE=org.codeaurora.snapcam` na frente, gera uma cópia com outro nome, para testar se o celular mostra mais câmeras a ela.
- **Instalar e abrir** (Windows, adb pelo cabo): `software\spectre-camera-teste\celular.ps1 instalar`.
- **Copiar os resultados** para `local\logs\`: `software\spectre-camera-teste\celular.ps1 puxar`.

**Gargalos e rádio (22/12/2026):**

- O passo 0 grava também, por câmera, a profundidade do pipeline e as chaves de fornecedor (`chaves-fornecedor-camera-<id>.txt`).
- O passo 0b lista os recursos e os parâmetros de fornecedor de cada codificador de hardware (`parametros-<codificador>.txt`). É de lá que saem os nomes completos para a opção `v:`.
- No modo Wi-Fi, a cada segundo, aparecem as etapas do pipeline, se a câmera entrega em lotes e quantos quadros saíram fora de ordem (quadros B). O CSV ganhou a coluna `prof_pipeline`.
- O campo Opções aceita estas, entre outras, separadas por espaço:
  - `ir=30`: intra-refresh em 30 quadros, sem quadro-chave grande;
  - `preview`: modelo de pedido de pré-visualização;
  - `semlote`: sessão normal acima de 60 fps;
  - `v:<nome completo>=<inteiro>`: parâmetro de fornecedor do codificador.
- O botão **"Verificar o rádio USB"**, na aba Testes, só lista e lê os descritores do EU2 (`0bda:a81a`). Não toma a interface nem transmite. Ligue o EU2 sempre com as antenas e pelo regulador de 5 V.

**Gravação comandada pela estação (22/12/2026):**

- No modo Wi-Fi, o app também escuta comandos na porta 5604 (protocolo SPC1, em `Comandos.java`; ver [docs/09](../../docs/09-spectre-sistema-embarcado.md#gravação-e-canal-de-comandos-com-a-netrunner)). `gravar=1` abre a câmera de filmar no melhor vídeo que ela sustenta (até 4K a 60 fps) e grava em pedaços de ~10 s, com o giroscópio, enquanto a de pilotar transmite; `gravar=0` fecha o último. Teste no PC (WSL): `bash software/spectre-camera-teste/teste/pedacos-teste.sh`. A cada 500 ms o app manda o estado: gravando, segundos, MB, espaço livre, estado e folga térmica, temperatura e tensão da bateria.
- **No PC:** `node software\spectre-camera-teste\pc\comandos.mjs --celular <IP do celular>`. Tecla g grava e para; "● GRAVANDO" só aparece quando o celular confirma. Firewall: liberar UDP 5604.
- **Quadros perdidos:** se a câmera deixar de entregar algum, a estação mostra `perdidos` e o app anota em `<nome>-perdas.csv` o segundo e o que acontecia. `pedidos_pulados` = 0 quer dizer que o pedido não chegou à câmera a tempo; `no_compressor` é a fila à espera do compressor (`Perdas.java`, testado em `teste/pedacos-teste.sh`).
- **Teste no PC (WSL, sem celular):** `bash software/spectre-camera-teste/teste/comandos-teste.sh` (30% de perda nos dois sentidos, estação em Java e em Node).

**Ajustes pela estação (23/12/2026; provado num Motorola pelo Wi-Fi):**

- **Teclas em `comandos.mjs`:** `f` muda o foco (auto, longe, 3, 5 e 10 m), `k` muda a qualidade (4K, 4K a 30 fps, 1080p), `c` trava a cor (de novo: mede outra vez), `a` volta à cor automática, `b` limita o borrão, `t` troca a câmera que filma, `+` e `-` mudam o volume do alto-falante.
- **Um ajuste só:** `node software\spectre-camera-teste\pc\comandos.mjs --celular <IP> --ajustar "foco=3 vol=80"`. Espera o celular confirmar e sai; se ele recusar, diz qual ajuste está errado e nada muda.
- Nomes: `foco=auto|longe|<metros>`, `quali=4k|4k30|1080`, `cor=auto|travada`, `borrao=auto|60|120|250` (tempo máximo de 1/N s), `filma=frente|chao`, `vol=0..100` (`Ajustes.java`); `piloto=0|1`, `fps=30|60|120`, `formato=h264|h265` (`Piloto.java`).
- **Câmera do chão (29/12/2026, provada só num Android virtual):** a de zoom, montada embaixo do drone. O app a acha pelo ângulo (`Lentes.java`); se errar, a opção `chao=<número>` manda. Gravando, a troca fecha um arquivo e abre outro, sem mexer no vídeo de pilotar; se a câmera não abrir, volta à que estava. Num celular sem zoom, o botão fica apagado. O teste 5 da aba Testes mostra se ela abre.
- **Cor:** de fábrica, automática. Travada, o app espera o branco assentar e segura; o brilho continua automático. Medir de novo ao mudar de ambiente.
- **Borrão:** usa um ajuste da Qualcomm que nem todo celular libera. Se a câmera ignorar, a estação mostra "a câmera não aceita limite". O Motorola do teste não aceita; no 12 Pro falta ver. Decisões em `Luz.java`.
- **Calor:** se o celular esquentar, o app diminui por etapas, e a estação mostra o que ele fez: filmagem até 1080p, depois a qualidade do vídeo de pilotar, e só então para de filmar. Os quadros por segundo do vídeo de pilotar não mudam (`Calor.java`, testado em `teste/sozinho-teste.sh`). Para simular: `adb shell cmd thermalservice override-status 3` (de 0 a 6) e, no fim, **sempre** `adb shell cmd thermalservice reset`.
- **Endereço do celular:** `--celular` virou opcional. A estação acha o celular pelo estado que ele manda e acompanha se o endereço mudar no Wi-Fi.
- Foco e volume mudam na hora, mesmo gravando. A qualidade vale na próxima gravação. "Lente em X m" é o que a câmera informou no último quadro, não o que foi pedido.
- O app guarda os ajustes. Quem aperta "Começar o vídeo" com `foco=` digitado manda no foco; no modo drone, voltando sozinho, vale o que a estação mandou.
- Teste no PC (WSL): `bash software/spectre-camera-teste/teste/ajustes-teste.sh`.

**Som da filmagem e voz no alto-falante (23/12/2026; provado num Motorola pelo Wi-Fi):**

- **Som:** toda gravação em pedaços também grava o microfone em `<nome>-som.wav` (48 kHz, ~6 MB por minuto) e, em `<nome>-som.csv`, a hora de captação no relógio da câmera. Falha do som não derruba o vídeo; o motivo aparece em `som=`. O PC junta com `--som` ([spectre-pos](../spectre-pos/README.md)).
- **Falar ao vivo:** em `comandos.mjs`, tecla **v** fala e v de novo cala. "NO ALTO-FALANTE" só aparece quando o celular confirma. `--microfone "nome"` escolhe outro; `node pc\voz.mjs --listar` mostra quais há.
- **Frase gravada:** `node software\spectre-camera-teste\pc\voz.mjs --celular <IP> --arquivo frase.wav`.
- **Microfonia:** com o celular perto do notebook, a voz volta pelo microfone. Use fone ou afaste os dois.
- A voz vai em Opus (24 kbps) no mesmo canal dos comandos, sem porta nova; cada pacote leva uma cópia do anterior. Do PC ao som captado no celular: ~0,16 s.
- Teste no PC (WSL): `bash software/spectre-camera-teste/teste/som-teste.sh`.

**Modo drone, religar sozinho e foco travado (23/12/2026; testado só no PC):**

- **"Modo drone"** (desligado de fábrica) faz do app a tela inicial: abre ao ligar o celular e começa o vídeo em 5 s com os últimos ajustes. Se o ajuste for `radio`, **transmite sozinho**. Só para o celular do drone, sem senha de bloqueio. Para sair, toque no botão de novo.
- Se a câmera, o compressor ou o rádio cair, o app religa sozinho. Fora do modo drone, desiste depois de 6 tentativas.
- `foco=longe`, `foco=auto` ou `foco=<metros>` no campo Opções: foco da câmera de filmar. Sem a opção, fica o último ajuste da estação; de fábrica, trava longe.
- Teste no PC (WSL): `bash software/spectre-camera-teste/teste/sozinho-teste.sh`.

**Recuperação de perdas (LTR) e fatias (23/12/2026; LTR provado num Motorola, fatias só no PC):**

- Opções novas na segunda linha da tela:
  - `ltr` ou `ltr=N`: guarda um quadro a cada N (padrão 15) e, depois de uma perda, recomeça do último que o receptor confirmou. Em H.264 ou H.265, com o receptor em `-Ltr` (e `-Hevc`);
  - `cam=0`: usa essa câmera em vez da traseira mais aberta. No Motorola Edge 70 Fusion, a grande-angular só faz 30 fps, e a principal (0) faz 120;
  - `fatias=4`: divide cada quadro em ~4 faixas. No 12 Pro, o driver ignora acima de 60 fps;
  - `decl=60`: declara 60 fps ao compressor e alimenta o fps escolhido, sem mexer na taxa de bits. No Motorola deu 4 fatias a 120 fps (OBSERVADO); no 12 Pro é **HIPÓTESE**. Conferir no receptor a taxa que saiu de fato;
  - `mbps=N`: taxa de bits do vídeo (padrão: 8; no Wi-Fi direto, 12 acima de 60 fps);
  - `v:operating-rate=240`: pede ao compressor velocidade acima do fps, para comparar o atraso (**HIPÓTESE**; ver [docs/03](../../docs/03-video.md)).
- O app escreve quais chaves o codificador anuncia, quantas fatias saíram de fato e quantas vezes recuperou por LTR ou por quadro-chave. Se o codificador ignorar o LTR duas vezes, o app passa a usar só quadro-chave.
- **No PC:** `pc\receber.ps1 -Ltr`. Para provocar perda de propósito: `-Ltr -Perda 0.02`. Para comparar com o original: `receber.mjs --salvar-bons A --salvar-tudo B`.
- **Teste no PC (WSL):** `bash software/spectre-camera-teste/teste/ltr-teste.sh`.

**Protótipo das faixas independentes (23/12/2026, desligado por padrão; no Motorola piorou o atraso, ver [docs/09](../../docs/09-spectre-sistema-embarcado.md)):**

- Opção `faixas=2` (até 4) na segunda linha da tela. A placa de vídeo corta cada quadro em faixas horizontais e cada uma vira um vídeo próprio, com compressor, pacotes e LTR próprios. É diferente de `fatias=`, que divide o quadro dentro de um compressor só.
- **No PC:** `pc\receber.ps1 -Ltr -Faixas 2` (sem `-Ltr` se o app também estiver sem `ltr`). Abre uma janela por faixa, encostadas; juntar numa imagem só fica para o receptor de verdade.
- **O que comparar:** a coluna "1ª faixa" do receptor com o atraso total de uma rodada sem `faixas`, na mesma câmera, fps e taxa. No app, a linha "faixas:" mostra o tempo do corte visto pelo processador principal e quantos quadros saíram sem alguma faixa.
- **Teste no PC (WSL):** `bash software/spectre-camera-teste/teste/faixas-teste.sh`. Não testa o corte na placa de vídeo nem dois compressores reais ao mesmo tempo.

**Ensaio sem cabo, em outro celular (Android 11 ou mais novo):**

1. No celular, ativar as Opções do desenvolvedor e a **Depuração por Wi-Fi**, na mesma rede do PC.
2. Em "Parear dispositivo com código": `celular.ps1 parear -Endereco <IP:porta> -Codigo <6 dígitos>` (só uma vez).
3. Com o endereço da tela principal: `celular.ps1 conectar -Endereco <IP:porta>`.
4. `celular.ps1 instalar` e, no fim, `celular.ps1 puxar`.

Bluetooth não serve: é lento demais para o vídeo e o adb do Android não passa por ele. O app usa a câmera traseira mais aberta; se ela não aceitar 60 fps, usar 30. Os atrasos medidos em outro celular não valem para o 12 Pro.

**WFB-ng com ar simulado, sem a placa de rádio (23/12/2026, rodou no Motorola):**

O vídeo passa pelo mesmo WFB-ng do rádio (correção de erros, cifra e canais), mas viaja pelo Wi-Fi comum até o PC. Lá, uma estação no WSL finge o ar: distância, obstáculos, movimento e o tempo que cada pacote ocuparia. É conta, não medição de alcance; os números e os limites estão em [docs/09](../../docs/09-spectre-sistema-embarcado.md#wfb-ng-com-ar-simulado-sem-a-placa-de-rádio-23-12-2026).

- **Preparar, uma vez:** `bash radio/baixar.sh` e `bash radio/estacao/compilar.sh` no WSL. O segundo cria uma chave **só de teste** em `local/radio/teste-ar/`. Mandar a do drone com `adb push drone.key /sdcard/Android/data/spectre.camerateste/files/drone-teste.key`. A chave de voo não é usada nem trocada.
- **No PC:** `pc\receber.ps1 -Ltr -Ar "50m; 300m; 100m arvore; 100m parede 10m/s 20s"`. Cada cena dura 10 s, ou o tempo escrito; a última fica até o fim. Obstáculos: `arvore`, `parede`, `concreto`, um valor como `18dB`, ou somados com `+`. A tela mostra a cena e o sinal por cima do vídeo.
- **No app:** `wfb:<IP do PC>` no campo do IP, ou `wfb:<IP do PC>:5` para escolher o MCS. Opção `ltr`. Firewall: liberar UDP 5601 e 5610.
- **Outros ajustes do ar** (`receber.mjs --ar-opcoes`): `potencia=20 antenas=4 perdas=3 fila=50 semente=1 subida=1`.
- **Teste no PC (WSL, ~17 s):** `bash radio/teste/ar-teste.sh`.

**Rádio WFB-ng pelo EU2 (23/12/2026, testado só no PC):**

O rádio roda dentro do app, sem root, pela biblioteca nativa de `radio/`. Ela usa o devourer, driver Realtek em espaço de usuário, e o WFB-ng do PixelPilot. O código de terceiros é baixado em commits fixados e fica fora do Git. Detalhes e resultados em [docs/09](../../docs/09-spectre-sistema-embarcado.md#rádio-wfb-ng-no-celular-código-pronto-em-23-12-2026-sem-aparelho).

- **Compilar (WSL):**
  1. `bash radio/baixar.sh`, uma vez, numa pasta nova;
  2. `bash radio/build-radio.sh`, que gera `build-radio/lib/arm64-v8a/`;
  3. `bash build.sh`, que põe as bibliotecas no APK.

  Sem o passo 2, o APK sai sem o rádio e o resto funciona.
- **Chaves:** `bash radio/chaves.sh` gera `drone.key` e `gs.key` em `local/radio/chaves-<data>/`. São segredos: não copiar para fora de `local/`. Mandar a do drone com `C:\Tools\platform-tools\adb.exe push drone.key /sdcard/Android/data/spectre.camerateste/files/`; o app a move para a pasta interna na primeira vez.
- **Usar:** no campo do IP, digitar `radio`, `radio:<canal>` ou `radio:<canal>:<mcs>` e tocar no botão. O padrão é o canal 149, 20 MHz, MCS 3, com o maior desconto de potência do chip. O vídeo e os comandos passam pelo EU2:
  - vídeo na porta de rádio 0x00;
  - estado SPC1 na 0x30;
  - comandos na 0xB0.
- **TRANSMITE RF.** Só com as duas antenas de 5,8 GHz ou cargas de 50 ohms no EU2, alimentado pelo regulador de 5 V, e dentro das regras da faixa.
- **Na estação (WFB-ng, PROPOSTA):** todos com `gs.key` e `-i 7669206`:
  - `wfb_rx -p 0 -u 5600` para o vídeo;
  - `wfb_rx -p 48 -u 5604` para o estado;
  - `wfb_tx -p 176 -k 1 -n 2 -u <porta>` para os comandos, com `pc/comandos.mjs --celular 127.0.0.1 --porta-celular <porta> --porta-local 5604`.
- **Testes no PC (WSL):**
  - `bash radio/teste/wfb-teste.sh`: vídeo real pelo FEC e pela cifra, com e sem perda;
  - `bash radio/teste/enlace-teste.sh`: o código do celular com um rádio falso, vídeo e SPC1 nos dois sentidos.

Estado (21/12/2026): compila e passa na verificação de assinatura; o empacotamento RTP passou no teste do PC (H.264 e H.265, 240/240 quadros, imagem idêntica), e a divisão do atraso achou as etapas inventadas e a perda de 2% no teste do PC. **Ainda não rodou em nenhum aparelho.** Em 22/12/2026, com as medições acima, o app continua compilando e passando na verificação de assinatura. O teste do PC continua aprovado, e o leitor das opções foi testado no Java do PC. Também não rodou em aparelho.
