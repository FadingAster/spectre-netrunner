# Changelog

## 2026-12-29 — Spectre: pontos flutuando na imagem

- A casa e os momentos marcados aparecem presos na paisagem do vídeo de pilotar, com a distância; fora da imagem, a casa vira uma seta. Tecla P ou os ajustes escondem.
- O app manda, em cada quadro, para onde a câmera apontava. A estação junta com o GPS, a altura e a direção do drone e desenha no próprio quadro.
- Num mundo inventado, com a câmera girando, o ponto ficou a 0,9 grau do lugar no quadro do meio e a 2,7 no pior.
- Com um Motorola na mão, ao ar livre, o ponto ficou a 0,3 grau de uma árvore distante no meio das imagens e a 2,2 no pior. Falta o 12 Pro e o drone.
- `receber.ps1 -Elrs parado`: um drone inventado parado no ar, para testar com o celular na mão.
- As marcas (tecla M) passam a guardar também o lugar e a altura do drone.
- A conferência antes de decolar mostra a bússola ("223° sudoeste"), e a seta do radar aponta para onde o nariz está virado. Testado só com dados simulados.

## 2026-12-29 — Spectre: onde aparece

- A tela das Gravações procura pessoas, bichos e veículos no vídeo gravado e mostra os momentos, com um recorte de cada. Clicando, o vídeo pula para lá e o trecho fica escolhido. Roda neste computador, sem internet, com o RF-DETR small (Apache-2.0).
- Para quando os motores ligam e depois continua de onde estava. No teste com o programa de verdade, parou em 31 ms.
- Num vídeo aéreo de 4K, 40 de 41 marcas de pessoa e 72 de 72 de carro estavam certas, conferidas a olho. Bicho de longe confunde mais, e imagem tremida engana: numa gravação do Motorola dentro de casa, as três marcas estavam erradas. Falta um vídeo do Spectre.
- Corrigido: se a placa de vídeo falhasse por um instante, um vídeo bom aparecia como estragado; agora tenta de novo sem ela. E um aviso antigo não cobre mais o botão de gerar.

## 2026-12-29 — Spectre: três câmeras, nariz firme, antenas e calor

- **App e estação:** trocar em voo a câmera que filma, da frente para a do chão (tecla T). Gravando, fecha um arquivo e abre outro, sem mexer no vídeo de pilotar; se a câmera não abrir, volta à que estava. Provado só num Android virtual.
- **CAD do Apex 5":** nariz e berço da câmera principal em PETG, com para-choque de TPU; teleobjetiva embaixo e pés de pouso, opcionais (`--tele`); antena do controle, que faltava no desenho. Sem batidas entre as peças. Nada impresso.
- **Contas novas, todas estimativas, com as fontes nos documentos:** tremor das câmeras (`geometry/tremor.py`), calor da placa do celular (`geometry/calor.py`), posição das antenas (`scripts/spectre-antenas.mjs`) e força/peso.
- **Documentos:** passo do conector das câmeras medido em 0,35 mm, medidas da grande-angular, alternativa à lente Kenko, consumo do 12 Pro gravando em 4K. Folha de grafite descartada; celular velho como controladora adiado.
- **A corrigir antes de imprimir:** o bolso da grande-angular no nariz está maior que a câmera.

## 2026-12-29 — Spectre: a tela das Gravações

- A janela única ganhou a terceira parte, **Gravações**: copiar do celular, assistir, escolher o trecho e gerar os vídeos deitado e em pé, sem linha de comando. Os momentos marcados no voo aparecem na régua do vídeo.
- O trabalho pesado roda à parte e para quando os motores ligam; recomeça depois do pouso. No teste, parou em 36 ms.
- Copiar para um evento novo não traz de novo o que já está em outro.
- Testado com vídeo gerado no computador, num Edge escondido, e com uma gravação do Motorola em 4K (49% menos tremor no trecho de 9 a 12 s, igual ao medido por comando em 23/12). Falta copiar pela tela com um celular de verdade.

## 2026-12-29 — Compra da bancada, óculos e flats

- `docs/05-inventario-orcamento.md` e página inicial: peças de bancada da NETRUNNER compradas em 28/12 (R$ 114,76). O desembolso em peças vai a ~R$ 1.493,42.
- Óculos: o autor ficou com a caixa quadrada do estudo; as cascas facetadas foram descartadas.
- `docs/03-video.md`: cabo pronto para as câmeras não encontrado. O autor achou o conector das câmeras (LCN, série 0508); ficha, teste de medida e opções de fabricação registrados. Conector conferido por foto contra os desenhos da LCN: marca e proporções batem nas duas câmeras.

## 2026-12-27 — Publicação do que foi feito em 26/12

- Enviados ao GitHub: Diário de voo, copiloto por voz, janela única da estação, visual novo do app, marcas de momento, leitura do Betaflight novo, berço da câmera principal e pesquisas de antena, GPS e regras da ANAC.
- `docs/05-inventario-orcamento.md`: compra da bancada feita e cancelada pelo autor; nova proposta de até R$ 100.

## 2026-12-26 — Spectre: a câmera principal com inclinação própria

- CAD do Apex 5": a câmera que filma saiu do nariz fixo e ganhou um berço próprio, preso por dois parafusos. Riscos marcam 25° (voo rápido) e 10° (voo devagar). A câmera que pilota não mudou.
- O gerador confere o giro inteiro: batidas, imagem de pilotar e imagem da principal. Só modelo, nada impresso nem medido.

## 2026-12-26 — Spectre: o app do celular com o visual da estação

- App: tela nova em duas abas, Pilotar e Testes, com as cores e os cantos cortados da estação, ícone próprio e avisos no mesmo padrão. Mostra o que está acontecendo sem precisar ler o registro. Nenhuma função saiu.
- **Defeito antigo corrigido:** o app podia cair ao parar o vídeo ou trocar quadros e formato, se o compressor entregasse um quadro naquele instante. Com a janela do defeito alargada de propósito, o app caiu na 8ª de 12 ordens; corrigido, passou pelas 16 de 16.
- Testado num Android 14 virtual (câmeras e compressor simulados), com a estação de verdade mandando os comandos. Falta num celular.

## 2026-12-26 — Spectre: uma janela só

- Novo `software/spectre.ps1`: abre a tela do voo e o Diário na mesma janela, sem terminal. Com `-Icone`, põe o ícone na área de trabalho. O copiloto e o drone simulado viraram botões, e tudo fecha junto com a janela.
- Com os motores ligados, só a tela do voo abre. Sem sinal do drone há 30 s, o Diário destrava, porque a última posição está nele.
- Testado com vídeo gerado no computador e voo simulado, sem celular nem drone.

## 2026-12-26 — Spectre: a estação entende o Betaflight novo

- Estação: dois defeitos corrigidos, achados ao comparar o leitor com o código publicado do Betaflight. Com as versões de 2025.12 em diante, a tela acharia que os motores estavam ligados com o drone parado. Com as de 2026.6 em diante, mostraria a altura do mar em vez da altura do chão. A altura agora vem do barômetro, quando o drone a manda. Testado com voo simulado.

## 2026-12-26 — Spectre: rever o voo

- `software/spectre-diario/`: botão "Rever o voo", com vídeo, mapa e altura no mesmo instante. A estação passou a anotar o relógio da câmera durante o voo, para o vídeo cair na hora certa. Testado com voo simulado, celular falso e uma gravação de bancada do Motorola.

## 2026-12-26 — Spectre: antena do rádio de vídeo

- O autor escolheu antenas circulares ("cogumelo"): duas iFlight Albatross LHCP de 90 mm no drone. A Flywoo linear, escolhida antes no mesmo dia, saiu. `docs/01-drone.md`, `docs/02-netrunner.md`, orçamento e decisões. Nada comprado.

## 2026-12-26 — Spectre: GPS com bússola

- O autor trocou o GPS por um com bússola. Proposta: HGLRC M100-5883, no lugar do Flywoo GM10 Nano V3.1. Atualizados `docs/01-drone.md`, orçamento, decisões, página inicial e o estudo de CAD do Apex 5" (coube; ~5 g a mais). Nada comprado.

## 2026-12-26 — Spectre: copiloto por voz

- Novo `software/spectre-copiloto/`: "copiloto, marca", "copiloto, bateria". Ouve com o Vosk e responde com o Piper, em Linux e sem internet. Testado só com voz sintética e celular falso.
- Estação: `receber.ps1 -Copiloto` liga, a tecla O cala ou volta a ouvir, e uma linha no alto mostra o que ele entendeu.

## 2026-12-26 — Spectre: marcar o momento

- Estação: tecla M (Marcar). O instante fica guardado no relógio da câmera, sem mudar o app do celular.
- `software/spectre-pos/`: mostra os segundos marcados e corta todos com `gerar --marcas`. `software/spectre-diario/`: mostra os momentos no mapa. Testado com celular falso.

## 2026-12-26 — Spectre: Diário de voo

- Novo `software/spectre-diario/`: lista dos voos, mapa, gráficos, ficha depois do pouso, vídeo e caixa-preta no mesmo lugar e registro em PDF com os campos da ANAC. Testado só com voo simulado.
- Estação (`software/spectre-camera-teste/pc/`): guarda cada voo sozinha e ganhou a tecla Diário, que só abre com os motores desligados.
- `docs/06-roadmap-testes.md`: o que o RBAC 100 diz sobre lazer, prova, observador e registro. Decisões em `docs/07-decisoes.md`.

## 2026-12-25 — Spectre: conta de queda do Apex 5"

- `scripts/spectre-queda.mjs`: seção do Apex 5" com a placa do celular, com controle contra o resultado da rev. K. Inclui a placa de cima levantada e a emenda das colunas. Resultados e duas propostas em `docs/01-drone.md`.
- `hardware/drone/cad/spectre-apex5-estudo/`: chapa de alumínio presa nas colunas do meio, para a pancada não passar pela placa do celular, e almofada térmica de 1 mm como peça do modelo (ideias do autor). Placa de cima 2 mm mais alta.

## 2026-12-25 — Spectre: a placa do celular no frame Apex 5"

- Estudo de CAD em `hardware/drone/cad/spectre-apex5-estudo/`: frame medido por fotos, placa do Xiaomi 12 Pro atravessada entre as colunas e placa de cima mais alta, com lugar para o dissipador. Não é desenho de corte. Resultados em `docs/01-drone.md`, decisões em `docs/07-decisoes.md` e página inicial atualizada.
- `docs/03-video.md`: a câmara de vapor do celular é uma peça separada, mas não cabe nesse encaixe.
- Página inicial: corrigida a linha da placa SSC30KQ + IMX335, que repetia trechos.
- Leitor de documentos do site: mostra as imagens dos Markdown; antes apareciam só como link.

## 2026-12-25 — NETRUNNER: estudo de óculos FPV próprio

- Estudo de CAD em `hardware/netrunner/cad/oculos-fpv-estudo/`: uma tela HDMI de 5,5", lentes com foco ajustável e rosto no contorno da espuma do DJI Goggles 2. Não é desenho de fabricação.
- Custo com uma e com duas telas em `docs/05-inventario-orcamento.md`. O autor descartou o celular como tela. Nada comprado.

## 2026-12-25 — NETRUNNER: estudo de preço de óculos FPV

- Comparação entre fazer e comprar um óculos ligado ao computador da estação, em `docs/05-inventario-orcamento.md`. Inclui a regra da ICA 100-40 sobre observador. Nada escolhido nem comprado.

## 2026-12-25 — Spectre: de 4" para 5" com frame pronto

- O autor voltou o Spectre para 5" de 6S, com frame pronto Apex 5" como proposta. Peças e estimativas em `docs/01-drone.md`, orçamento em `docs/05-inventario-orcamento.md`, decisão em `docs/07-decisoes.md` e página inicial atualizada. O 4" fica como histórico. Nada comprado.
- Página inicial: desembolso em peças atualizado com a compra de 24/12/2026.

## 2026-12-24 — Rádio de vídeo: EU2 nas duas pontas

- Registrada a compra de 24/12/2026: dois EU2, antenas, dissipadores e analógicos do controle (`docs/05-inventario-orcamento.md`).
- O autor confirmou o BL-M8812EU2 no Spectre e na NETRUNNER. Comparação com o RTL8812AU em `docs/03-video.md`, decisão em `docs/07-decisoes.md` e página inicial atualizada.

## 2026-12-24 — Spectre: de 5" para 4"

- O autor escolheu 4" com bateria 6S de 850 mAh no lugar do 5". Decisão em `docs/07-decisoes.md`, peças e estimativas em `docs/01-drone.md`, orçamento em `docs/05-inventario-orcamento.md` e página inicial atualizada. O 5" (rev. M) fica como histórico.
- Estudo de CAD em `hardware/drone/cad/spectre-4pol-estudo/`: JeNo 3/3,5" com braços mais longos e a placa do Xiaomi 12 Pro na bandeja. 198 verificações aprovadas. Não é desenho de corte.
- Mesmo estudo, a pedido do autor: bateria deitada, três velcros e cauda pequena em gota no lugar da caixa de trás.

## 2026-12-24 — FH8810: mapa do controle pan/tilt

- Identificados no JavaScript da interface do próprio firmware os comandos PTZ de movimento, parada, velocidade e consulta de suporte. Documentados em `docs/04-fh8810-lab.md` e resumidos no site. Análise offline, sem requisições à câmera ou testes dos motores.

## 2026-12-23 — Spectre: gravação em pedaços e pós-edição com dois giroscópios

- App: a gravação comandada pela estação passou a ser em pedaços de ~10 s, para uma queda de energia só levar o último. Ela também passou a salvar os horários dos quadros e os dados da câmera, a usar o melhor vídeo que a câmera sustenta e a avisar quando para sozinha (`falha=`). Testado no PC (`teste/pedacos-teste.sh`) e no Motorola.
- App: religa sozinho o vídeo e a gravação que caírem, trava o foco da câmera de filmar e ganhou o "modo drone" (abre ao ligar o celular), desligado de fábrica. Decisões testadas no PC (`teste/sozinho-teste.sh`); falta rodar num celular.
- App: botão "Filmar anotando o movimento", com `*-camera.txt`. Provado no Motorola antes da mudança para pedaços.
- PC: `software/spectre-pos/`, programa de edição. `pos.mjs copiar` traz as gravações com conferência e cria cópias leves; `pos.mjs gerar` tira o tremor só do trecho pedido e entrega deitado e em pé. Compara os giroscópios do celular e da controladora usando a imagem como juiz, escolhe o melhor em cada segundo, tira o tremor pelo Gyroflow 1.7.1 e junta os pedaços da gravação. No vídeo do Motorola, com defeitos inventados nos dois giroscópios, a escolha por segundo tirou 26% do tremor e a média, 12%. Os dados da controladora são simulados.
- Achado: quando a câmera passa rente a algo, a correção pelo giroscópio pode piorar o vídeo. O programa mede o resultado e, nesse caso, entrega o trecho como foi gravado.
- App: grava o som do microfone em arquivo separado e toca no alto-falante a voz da estação (`comandos.mjs`, tecla v; frases gravadas com `pc/voz.mjs`). PC: `pos.mjs gerar --som` junta. Provado no Motorola pelo Wi-Fi: ~0,16 s de atraso na voz, e palmas com som e imagem no mesmo quadro (`docs/09`).
- App e estação: foco, qualidade e volume mudam pela estação (`comandos.mjs`, teclas f, k, + e -, ou `--ajustar`), com confirmação do celular. Provado no Motorola pelo Wi-Fi; teste em `teste/ajustes-teste.sh`.
- Estação: acha o celular sozinha quando o endereço dele muda no Wi-Fi. App: cor da câmera de filmar automática ou travada pela estação, e limite de borrão, que o Motorola não aceita e falta ver no 12 Pro.
- Estação: a página do vídeo virou a tela da estação, com gravação, ajustes, voz, números e avisos na mesma janela (`receber.ps1`; `-SoVideo` abre sem ela). Usada com o Motorola; não atrasa a imagem (`docs/09`). A tecla F passou a ser foco e a tela cheia, F11.
- App e estação: começar e parar o vídeo de pilotar, quadros por segundo, formato e reiniciar o app pela estação, para o celular poder ficar sem tela. Uma troca que não dá imagem volta sozinha ao que funcionava. Provado no Motorola em 24/12/2026; testes em `teste/sozinho-teste.sh` e `teste/estacao-ponta.test.mjs`.
- App: corrigida a volta da gravação depois de o app cair ou reiniciar; antes ele desistia calado (`docs/09`).
- Estação: lê os dados do drone no formato do ELRS (bateria, sinal, posição e modo) e avisa bateria baixa e controle sem sinal. Só com um voo simulado por enquanto (`receber.ps1 -Elrs simulado`).
- Receptor: corrigida a imagem congelada quando o app recomeçava o vídeo com LTR. O formato passou a ser descoberto pelo próprio vídeo.
- `teste/tela-atraso.mjs`: compara a página com e sem a tela da estação; o medidor acha a janela pelo começo do título.
- App: proteção contra calor. Diminui a filmagem e depois a qualidade do vídeo de pilotar antes de parar qualquer coisa; provada no Motorola com calor simulado.
- App, estação e `pos.mjs listar` mostram os quadros que a câmera deixou de entregar, e o app anota o que acontecia em cada perda. A troca de arquivo foi descartada como causa (`docs/09`).
- Achados no Motorola: o foco travado não procura, mas "longe" perde detalhe a ~3 m; apito forte no alto-falante borra a imagem e a fala, não (`docs/09`).
- Provado no Motorola: cópia pelo cabo, gravação em pedaços junto com o vídeo de pilotar e app morto à força no meio da gravação.
- Falta: voz pelo rádio e contra o barulho das hélices, e leitura do `.bbl`.

## 2026-12-23 — Spectre: WFB-ng com ar simulado, sem a placa de rádio

- App: `wfb:<IP do PC>` no campo do IP passa o vídeo pelo WFB-ng e pelo Wi-Fi comum, com chave só de teste. Opção `mbps=N`. O campo do IP só aceitava números, e por isso não dava para digitar `radio`; corrigido.
- PC: `receber.ps1 -Ltr -Ar "50m; 300m; 100m arvore"` recebe pela estação do WSL com o ar simulado (`radio/estacao`, `pc/ar.mjs`), mostra a cena na tela e resume cada uma.
- Achado: 120 fps a 12 Mbps não cabem em MCS 3. Pelo WFB-ng, o padrão passou a 8 Mbps.
- Teste: `radio/teste/ar-teste.sh`. Resultados do Motorola e limites da simulação em `docs/09`.

## 2026-12-23 — Spectre: alternativas de plataforma de vídeo

- Pesquisa documentada em `docs/03`: Sony Xperia 1 IV/5 IV e 5 V, RK3588S (Radxa CM5 e Khadas Edge2) e Waybeam para SoCs de câmera. Candidatos de estudo com fontes externas, sem validação física.
- Tabela de alternativas de câmera e SoC no site atualizada.
- Localizado o driver S5KJN1 no kernel da Rockchip para o estudo de reaproveitamento das câmeras do Xiaomi; integração física, IMX707 e modos de alta velocidade pendentes.

## 2026-12-23 — Spectre: LTR em H.265, tela no Edge e estação reiniciada

- App: `H265.java` lê as referências do H.265; a opção `ltr` vale para os dois formatos. `receber.mjs --hevc --ltr` deixou de ser recusado.
- PC: `pc/visor.html`, página no Edge com WebCodecs, é a tela padrão do `receber.ps1` (~13 ms, como o visor, com engasgos ocasionais da placa de vídeo). `-Visor` usa o programa próprio e `-ComFFplay`, o ffplay; `-TelaCheia` saiu (tecla F).
- SPC1 V: `chave=1` avisa que a estação não tem nenhum quadro. Antes, uma estação reiniciada em voo não recuperava mais a imagem.
- Testes: casos de H.265 no `ltr-teste.sh` (`FalsoHevc.java`), estação reiniciada e página no `visor-teste.sh`; os vídeos de teste são gerados antes, porque a carga reprovava casos bons.
- Provado no Motorola: 2% de perda em H.265 recuperada sem quadro-chave, 1.327 de 1.327 quadros bons idênticos (`docs/09`).

## 2026-12-23 — Spectre: receptor próprio (visor) no lugar do ffplay

- PC: `pc/visor/visor.c` decodifica e mostra cada quadro na hora, em H.264 e H.265, com moldura vermelha quando a imagem para; `pc/visor.mjs` e `receber.mjs --visor` entregam os quadros e medem decodificar e desenhar. O `receber.ps1` usa o visor quando ele está compilado; `-ComFFplay` volta ao anterior.
- `pc/ordem.mjs`: renumera os quadros entregues, para os bons não sumirem depois de uma perda. Conferido com vídeo real do Motorola.
- App: horário do quadro sempre no relógio do sensor; antes, o atraso saía errado depois de o celular dormir. Aviso quando o atraso é impossível.
- Medidos H.264 e H.265 no Motorola: empate no atraso (`docs/09`).
- Testes: `teste/visor-teste.sh`; `teste/tela-atraso.mjs` com `pc/visor/medidor.c`, que mede até a troca da imagem no Windows; `ltr-teste.sh` com os contadores de 4 bits, inclusive o do Motorola.
- Resultado no notebook: ~12 ms com o visor e ~130 ms com o ffplay (`docs/09`).
- Tela cheia do visor refeita, porque travava em OpenGL; a correção ainda não rodou, pois o Controle de Aplicativo Inteligente do Windows bloqueou essa compilação. Quando o visor não abre, o receptor avisa e usa o ffplay.
- `docs/03`: Raspberry Pi 5 e Rockchip como alternativas de processador de vídeo.

## 2026-12-23 — Spectre: primeiras medidas num celular (Motorola Edge 70 Fusion)

- LTR provado no codificador da Qualcomm: perdas de 2% recuperadas sem quadro-chave, com quadros idênticos ao original.
- Faixas independentes medidas com e sem: pioraram o atraso e perderam metade dos quadros a 120 fps. Proposta de não adotar.
- Outros ajustes medidos (`docs/09`): nenhum reduziu o atraso, e o driver recusa a entrega por fatias.
- App: opção `cam=` e campo de opções sem correção automática do teclado. PC: `receber.mjs --salvar-tudo`. `docs/09` e `docs/07` com os resultados.

## 2026-12-23 — Spectre: protótipo de faixas independentes (testado no PC)

- App: opção `faixas=2` (até 4, desligada por padrão). `Cortador.java` corta a imagem na placa de vídeo; `Faixas.java` tem as contas, a junção e o despacho do retorno; `Transmissor.java` passa a ter um compressor, um RTP e um LTR por faixa.
- PC: `receber.mjs --faixas` (`receber.ps1 -Faixas`), com o atraso "até a 1ª faixa" e uma janela por faixa; `pc/faixas.mjs`; opções de teste `--perda-faixa` e `--perda-depois`.
- Teste novo `teste/faixas-teste.sh`. O corte e os compressores reais foram testados depois, no Motorola (acima).
- `docs/09` e `docs/07`: seção e decisão das faixas.

## 2026-12-23 — Spectre: recuperação de perdas por LTR e fatias (testado no PC, sem aparelho)

- App: `H264.java` (lê referências e LTR no cabeçalho), `Ltr.java` (decide o que guardar e de onde recomeçar), mensagem `SPC1 V` em `Comandos.java`, número de quadro na extensão do RTP, opções `ltr`, `fatias=` e `decl=`.
- PC: `pc/ltr.mjs` e `receber.mjs --ltr` (`receber.ps1 -Ltr -Perda`); `celular.ps1 parear` e `conectar` para instalar sem cabo.
- Teste novo `teste/ltr-teste.sh`: compressor falso, perda nos dois sentidos, imagem conferida no ffmpeg.
- `docs/03`: nomes das chaves da Qualcomm (QtiVideoExt) e limites de LTR e fatias lidos na ROM do 12 Pro. `docs/09`: seção do LTR.
- Segunda verificação no driver e no firmware da ROM, com correções em `docs/03`: baixo atraso já ligado em CBR, ROI só em VBR, entrega por fatias sem comando conhecido. `decl=` deixou de reduzir a taxa de bits.

## 2026-12-23 — Spectre: rádio WFB-ng do celular (testado no PC, sem aparelho)

- `software/spectre-camera-teste/radio/`: biblioteca nativa `libspectreradio.so` (devourer + WFB-ng do PixelPilot, baixados em commits fixados por `baixar.sh`, fora do Git). Contém:
  - o vídeo RTP com o bloco de FEC fechado no fim de cada quadro (`fonte_video.cpp`);
  - o SPC1 em portas de rádio próprias (`enlace.cpp`);
  - a ponte JNI (`spectre_radio.cpp`);
  - a compilação com o NDK (`CMakeLists.txt`, `build-radio.sh`);
  - a geração das chaves em `local/` (`chaves.sh`).
- App: `RadioWfb.java` (modo "radio" no campo do IP), `Comandos` com resposta para endereço fixo, bibliotecas no APK (`build.sh`, `extractNativeLibs`).
- Testes no PC:
  - `radio/teste/wfb-teste.sh`: vídeo real; com 5% de perda, o atraso de 95% dos quadros cai de ~18 para ~0,9 ms ao fechar o bloco no quadro;
  - `radio/teste/enlace-teste.sh`: o código do celular com um rádio falso; vídeo e SPC1 nos dois sentidos, com perda;
  - `comandos-teste.sh`: aprovado de novo.
- `docs/09`: seção do rádio. Correção do orçamento: fechar o bloco só custa quando há perda. Também atualizados `docs/03`, `06` e `07`.
- `.gitignore`: saída das bibliotecas nativas e `*.so`.

## 2026-12-22 — Spectre: sistema embarcado, orçamento de atraso e canal de comandos

- Novo `docs/09-spectre-sistema-embarcado.md` (registrado no manifesto e na página inicial): reaproveitamento do Android (proposta), configuração do kernel lida da ROM (PREEMPT, HZ=250, sem assinatura de módulos, sem driver Realtek nem USB-serial), caminho do vídeo, orçamento de 30 e 15 ms, telemetria, USB e alimentação do EU2, energia e temperatura, operação sem tela, falhas, roteiro S0–S6 e dados pedidos ao Crabby.
- Novo `scripts/spectre-atraso.mjs`: modelo do atraso ponta a ponta por etapa, em quatro cenários (ESTIMATIVA).
- `software/spectre-camera-teste/`: canal de comandos SPC1 (`Comandos.java`, `pc/comandos.mjs`), gravação da câmera de filmar por comando no modo Wi-Fi e estado a cada 500 ms; teste `teste/comandos-teste.sh` (30% de perda, estação em Java e em Node). Compila; não rodou em aparelho.
- `index.html`: meta e estimativa de atraso no §04, cartão do documento 09 e correção de uma linha corrompida na tabela de alternativas (SSC30KQ).
- `docs/03-video.md`, `docs/06-roadmap-testes.md`, `docs/07-decisoes.md`: ponteiros, estado e decisões.
- `docs/09`: respostas do Crabby sobre o bootloader (leitura do ABL, não conferida no aparelho): partida automática possível com o bootloader travado, limite de tensão da bateria, tela sem painel, `fastboot boot` destravado e verificação do vendor; três perguntas seguintes, também respondidas: `fastboot boot` usa a linha de comando da imagem (correção da tela sem gravar partição, com o aparelho desmontado), `off-mode-charge 0` liga direto, `uefilog` sem `save` só lê. NDK r29 conferido no WSL. `tests/celular-12pro-chegada.md`: leituras do estado do bootloader e comandos `oem` que não devem ser rodados.

## 2026-12-22 — Bancada de energia: multímetro emprestado e roteiro do cabo

- Novo `tests/bancada-energia-cabo-fh8810.md`: roteiro da fase 1 (conhecer o multímetro, continuidade, isolamento das emendas, tensão sem carga, polaridade esperada pela placa e, só depois, medida sob carga e níveis da UART, sem conectar nada).
- `docs/04-fh8810-lab.md`, `docs/05-inventario-orcamento.md`, `docs/01-drone.md`, `docs/02-netrunner.md`, `docs/06-roadmap-testes.md`: multímetro emprestado e sugador de solda disponíveis (informado pelo autor); pedido de orçamento do frame rev. M enviado, aguardando resposta.

## 2026-12-22 — Vídeo: boot, proteções e desempenho do 12 Pro pela ROM oficial

- `docs/03-video.md`: nova seção com o que a ROM oficial OS3.0.4.0.VLBMIXM mostra, lida offline e não no aparelho:
  - A/B e AVB;
  - índice de anti-rollback dos firmwares (HIPÓTESE forte: 1);
  - ajustes de CPU, perf HAL, travas de desempenho da câmera, power HAL v1 e térmico criptografado da Xiaomi.
- `software/spectre-camera-teste/`: passo 0c, só leitura (modo sustentado, dicas de desempenho, folga térmica, frequências e perfil térmico).
- `tests/celular-cameras.ps1`: seção de boot e desempenho pelo ADB.
- `tests/celular-12pro-chegada.md`: leitura do anti-rollback pelo fastboot, sem `getvar all`.

## 2026-12-22 — Ferramentas compartilhadas

- Centralização das ferramentas portáteis do Spectre, da NETRUNNER e de outro projeto em `C:\Tools`; caminhos de ADB e FFplay atualizados nos scripts de teste e recepção de vídeo. Os caminhos anteriores mantêm compatibilidade por links locais.

## 2026-12-22 — Vídeo: mapa de gargalos do 12 Pro e primeiro passo do EU2

- `docs/03-video.md`:
  - serviços e parâmetros de câmera e codificador ligados a fila e atraso, tirados dos arquivos públicos de fornecedor (não do aparelho);
  - estimativa do atraso por etapa;
  - caminho proposto para ligar o EU2 pelo devourer e pelo transmissor WFB-ng do PixelPilot;
  - comparação de 20 com 40 MHz (EU2 contra RTL8812AU), sem decisão.
- `software/spectre-camera-teste/`:
  - inventário de fila e chaves de fornecedor por câmera;
  - passo 0b, com os parâmetros de fornecedor dos codificadores;
  - no modo Wi-Fi: profundidade do pipeline, detector de lotes, contador de quadros B e opções de comparação (`ir=`, `preview`, `semlote`, `v:`);
  - botão de verificação do EU2 no USB, só leitura.

## 2026-12-21 — Spectre rev. M: pacote de orçamento

- Novo `hardware/drone/fabricacao/spectre-rev-m/`: 8 peças de carbono (DXF por peça e prancha, STEP, PDF 1:1) e 6 STL das peças impressas, com LEIA-ME para os fornecedores. Somente para orçamento. Os pacotes das rev. J e K ficam superados.
- Novo `hardware/drone/cad/fabricacao_jeno51.py`: gera o pacote a partir da entrega do plugin e do STEP do JeNo 5.1; lê escareados e rebaixos do modelo e confere os DXF.
- `docs/01-drone.md`, `handoff.md` da rev. M e `index.html`: link para o pacote.

## 2026-12-21 — Spectre rev. M: casca adiada e velcro de lado atrás

- `hardware/drone/cad/spectre-rev-m/`: casca fora da montagem principal (guardada no `build.py`, `COM_CASCO`); GPS de volta em cima da placa de cima; segundo velcro de lado atrás dos espaçadores do meio, com orelhas novas e parede da bandeja rebaixada. Imagens atualizadas.
- `docs/01-drone.md`, `docs/07-decisoes.md`: casca adiada; três velcros na bateria.
- `index.html`: página inicial atualizada para o 5″ de 6S (rev. M): estado, requisitos, componentes, figura, diagrama, energia, massa estimada, orçamento de 21/12 e linha do tempo; revisões A a L recolhidas como histórico. Âncora da rev. M corrigida.

## 2026-12-21 — Spectre rev. M: velcros em cruz e bandeja de PETG

- `hardware/drone/cad/spectre-rev-m/`: dois velcros da bateria presos na placa de cima (no comprido entre fendas na frente e atrás; de lado em orelhas novas), desenhados como passam; casca com recortes para os velcros e furos da chave nos parafusos do meio; borrachinha em 4 tiras; bandeja e apoios em PETG. Imagens atualizadas.
- `docs/01-drone.md`, `docs/07-decisoes.md`: velcros em cruz, onde a casca é parafusada e bandeja de PETG.

## 2026-12-21 — Spectre rev. M: casca feita depois

- `docs/01-drone.md`, `docs/07-decisoes.md`: a casca vira peça separada, feita depois de o drone estar montado; peças de TPU vão junto com o frame; fixação da bateria sem a casca fica pendente.

## 2026-12-21 — Spectre rev. M: borrachinha no encaixe da bateria

- `hardware/drone/cad/spectre-rev-m/`: volta a casca em gota baixa com a bateria por fora (a casca estilo Swift com a bateria dentro foi desfeita a pedido do autor); encaixe da bateria com 1,8 mm de folga e borrachinha colada na borda. 130 verificações do plugin aprovadas. Imagens atualizadas.
- `docs/01-drone.md`, `docs/07-decisoes.md`: borrachinha do encaixe; estilo Swift descartado.

## 2026-12-21 — Spectre rev. M: casca em gota

- `hardware/drone/cad/spectre-rev-m/`: a capa alta sobre a bateria vira uma casca de fibra em gota lisa e baixa, com encaixe da bateria (que fica em cima, fora da casca), guelras na saia e faixa magenta; grade de TPU no nariz fecha a frente do corpo; velcro no comprido preso na frente e atrás da bateria. 125 verificações do plugin aprovadas. Imagens atualizadas.
- `docs/01-drone.md`, `docs/07-decisoes.md`: casca em gota (substitui a capa alta do mesmo dia).

## 2026-12-21 — Spectre rev. M: casco de fibra de vidro (estudo)

- `hardware/drone/cad/spectre-rev-m/`: casco numa peça só (capa curva da bateria com vinco, frente com fendas de entrada de ar, saia curva com guelras diagonais, faixa magenta do lado esquerdo), GPS em cima do casco e bateria presa pelo casco. 125 verificações do plugin aprovadas. Imagens atualizadas.
- `docs/01-drone.md`, `docs/07-decisoes.md`: casco de fibra de vidro sobre molde de papelão, fabricação só depois do teste de calor na bancada.

## 2026-12-21 — Spectre rev. M: nariz arredondado e cauda das antenas

- `hardware/drone/cad/spectre-rev-m/`: nariz de TPU mais fino e arredondado (~17,5 g em vez de ~22), borda em pétalas na Kenko conferida para não entrar na imagem, cauda de TPU para as antenas no lugar da presilha e estimativa da passagem de ar em volta da placa do celular. 106 verificações do plugin aprovadas. Imagens atualizadas.
- Cores do CAD: TPU azul-escuro e carbono preto, escolhidas pelo autor. Guelras diagonais e casco por cima ficam para a próxima iteração.
- `docs/01-drone.md`, `docs/07-decisoes.md`: estilo das peças de TPU (separadas e abertas, sem capa fechada) e resultados novos.

## 2026-12-21 — Spectre rev. M (base JeNo 5.1)

- `hardware/drone/cad/spectre-rev-m/`: estudo de CAD do 5" de 6S sobre o JeNo 5.1 (CC BY 4.0, arquivos originais em `inputs/`): espaçadores laterais, corpo de 35 mm, placa de cima de 3 mm, bandeja de TPU da placa do celular, nariz de TPU com as duas câmeras e a Kenko, berço do EU2 e presilha das antenas. Imagens em `hardware/drone/spectre-rev-m*.png`.
- Hélice de 5" escolhida (o padrão do JeNo 5.1 é 5,1"): CAD da rev. M refeito, folga entre hélices de 6 mm; `docs/01-drone.md`, `docs/07-decisoes.md` e `index.html`.
- `docs/01-drone.md`, `docs/03-video.md`, `docs/07-decisoes.md` e `tests/celular-12pro-chegada.md`: rev. M, bandeja (TPU agora, FR4 depois), câmara de vapor provavelmente presa à moldura e dissipador adiado.

## 2026-12-21 — Spectre: classe 5" de 6S

- `docs/01-drone.md`, `docs/07-decisoes.md`, `docs/05-inventario-orcamento.md`, `index.html` e `AGENTS.md`: o Spectre passa a 5" de 6S com base no JeNo 5.1; motores Emax ECO II 2207 1700KV, SpeedyBee F405 V4 + ESC BLS 55A, LiPo 6S 1.100 mAh e receptor ELRS à parte. Orçamento novo, comprando um item por pedido. As peças do 3,5" (não compradas) ficam como histórico.

## 2026-12-21 — Spectre: valor do celular e classe do drone

- `docs/05-inventario-orcamento.md`, `docs/03-video.md`, `docs/07-decisoes.md`: valor final do celular confirmado (R$ 650 + R$ 43 de garantia).
- `tests/celular-12pro-chegada.md`: não abrir nem desbloquear antes de decidir ficar com o celular.
- `docs/07-decisoes.md`: proposta de passar de 250 g para ganhar velocidade e manobra.

## 2026-12-21 — Spectre: LineageOS selecionado

- `docs/07-decisoes.md` e `tests/celular-12pro-chegada.md`: LineageOS no celular do drone, instalado depois das medidas de atraso no sistema de fábrica.

## 2026-12-21 — Spectre: atraso dividido por etapa

- `software/spectre-camera-teste/`: o app manda os horários de cada quadro e acerta o relógio com o PC; o novo receptor `pc/receber.mjs` divide o atraso (exposição, leitura, processamento, compressor, saída, Wi-Fi) e conta quadros e pacotes perdidos em cada parte. Testado no PC com um celular falso (`teste/rtp-teste.sh`).
- `docs/07-decisoes.md`: devourer no celular para controlar o EU2 (selecionado); LineageOS com o processamento da Xiaomi proposto e descartado no mesmo dia (os algoritmos extras são de foto).
- `docs/03-video.md`: perda de 2% dos pacotes estragou ~27% dos quadros no teste, o que mostra a necessidade de correção de erro no rádio.

## 2026-12-21 — Spectre: teste de atraso pelo Wi-Fi no app de câmera

- `software/spectre-camera-teste/`: modo Wi-Fi (câmera de pilotar → codificador do chip → RTP/UDP para o PC), com medida por quadro do tempo câmera→codificador, ajustes de baixo atraso e exposição fixa opcional. `pc/receber.ps1` e `pc/relogio.html` para ver e medir no PC; `teste/rtp-teste.sh` testa o empacotamento sem celular (aprovado em H.264 e H.265).
- `docs/03-video.md`: projetos abertos olhados (devourer com o EU2, PixelPilot, DualPhoneFPV), portes do app oficial da Xiaomi para o LineageOS e pendência de licença (GPL) para usar o devourer no app.
- `tests/celular-12pro-chegada.md`: passo do teste de atraso.

## 2026-12-21 — Spectre: preparação para a chegada do celular

- `docs/02-netrunner.md` e `docs/07-decisoes.md`: gravação no celular comandada pela NETRUNNER pelo link de vídeo; proposta dos dois apps.
- Novo `software/spectre-camera-teste/`: app Android de teste das câmeras (fps, 4K60, 720p120, estabilizador, duas câmeras juntas, giroscópio). Compila sem Gradle no WSL; ainda não rodou em aparelho.
- `tests/celular-12pro-chegada.md`: ficha do dia da chegada (conferência, desbloqueio, câmeras, calor, desmontagem e medidas).
- `tests/celular-cameras.ps1`: lê pelo adb, só leitura, os modos, o ângulo e o estabilizador de cada câmera; `-Calor N` registra a temperatura.
- `docs/03-video.md`: modos de fábrica da grande-angular decodificados.
- `AGENTS.md`: onde rodar cada ferramenta (WSL ou Windows).

## 2026-12-21 — Spectre: câmeras no nariz e lente extra

- `docs/03-video.md`: leitura offline dos arquivos de câmera do 12 Pro (sensores, estabilizador, opções de desligá-lo, modos parciais da grande-angular).
- `docs/03-video.md`: modo de 120 fps com o sensor inteiro (binning) como rota, e teste do estabilizador mecânico desligado como prioridade.
- `docs/03-video.md` e `docs/07-decisoes.md`: câmera de filmar em cima e de pilotar embaixo; lente extra Kenko Real Pro 0,4x selecionada; placas de energia e do USB protegidas dentro do corpo (proposta para a próxima revisão).

## 2026-12-21 — Spectre: celular comprado

- Xiaomi 12 Pro registrado como comprado, aguardando entrega, em `docs/03-video.md`, `docs/05-inventario-orcamento.md`, `docs/07-decisoes.md`, `docs/01-drone.md` e no site.

## 2026-12-20 — Spectre: frame adaptado à placa do celular (rev. L)

- Novo `hardware/drone/cad/spectre-rev-l/`: estudo com a placa do Xiaomi 12 Pro deitada entre a Cube e a placa de cima, ventilada por baixo. Espaçadores do meio em orelhas laterais arredondadas, frente nova na placa de cima, corpo de 25 mm, braços +1 mm, nariz de TPU com as duas câmeras em pé e suporte traseiro para a placa de energia. 134 verificações aprovadas. Medidas do celular tiradas de fotos; não serve para cortar.
- `scripts/spectre-visao.mjs`: lente da grande-angular do 12 Pro e posição lateral da lente (`--x`).
- `hardware/drone/cad/planta_png.py` e `vista_png.py`: desenham as peças da rev. L.

## 2026-12-20 — NETRUNNER: ligações do controle

- `docs/02-netrunner.md`: proposta de como as peças se ligam, com tabela de fios e ordem de montagem. Novo desenho `hardware/netrunner/ligacoes-controle.svg`.
- `firmware/netrunner/teste-xbox/`: programa que lê o Xbox One por fio no ESP32-S3. Compila e passa no teste de PC; falta rodar na placa.
- Controle Xbox One medido no PC: analógico direito com defeito na vertical. Novo `tests/medir-xbox.ps1`, que mede analógicos, gatilhos, botões e quedas no Windows.

## 2026-12-20 — Spectre: estudo da placa do Xiaomi 12 Pro

- `docs/03-video.md`: o que fica, o que sai, massa estimada e posição proposta. Novo `scripts/spectre-placa-celular.mjs`, que confere a placa contra as hélices.

## 2026-12-20 — Estudo do Xiaomi 12 como câmera do Spectre

- `docs/03-video.md`: proposta do autor de pilotar e filmar com a placa e as câmeras de um Xiaomi 12, com os limites dos sensores e o que falta validar. No fim do dia, o autor selecionou o Xiaomi 12 Pro e a MC800S passou a plano B. Página inicial, orçamento e `AGENTS.md` atualizados.

## 2026-12-19 — Inventário corrigido e orçamento do Spectre

- `docs/05-inventario-orcamento.md`: só a primeira compra da NETRUNNER foi feita (R$ 314,17). Novo orçamento estimado do Spectre, em duas partes. Página inicial atualizada.

## 2026-12-19 — NETRUNNER: uso em campo e etapas da maleta

- `docs/02-netrunner.md`: uso no porta-malas, radar na tela de 3,5″, vídeo por etapas e antena móvel como etapa 3.

## 2026-12-19 — Spectre: bloco da câmera no nariz e corpo baixo (rev. K)

- Novo `hardware/drone/cad/spectre-rev-k/`: MC800S em bloco num nariz de TPU, braços 2,5 mm mais longos, corpo de 20 mm e suporte traseiro no lugar da mochila. 111 verificações aprovadas.
- Massa do bloco da câmera corrigida de 19 para 32 g (soma das partes): total de ~271 g e bateria recuada para y = −1,3.
- Novo `hardware/drone/fabricacao/spectre-rev-k/`: pacote de orçamento com 8 peças de carbono. O da rev. J fica marcado como superado.
- Novo `hardware/drone/cad/vista_png.py`: vistas 3D com as cores pretendidas. `spectre-queda.mjs` ganhou o braço da rev. K.

## 2026-12-19 — Spectre: pacote de orçamento do frame (rev. J)

- Novo `hardware/drone/fabricacao/spectre-rev-j/`: DXF por peça, prancha com o jogo completo, STEP, STL e PDF em escala 1:1 para pedir preço. Somente para orçamento.
- Novo `hardware/drone/cad/fabricacao.py`: gera o pacote e confere tamanho, furos e contornos fechados de cada DXF.
- Rev. J: reforço dos espaçadores do meio de Ø8,2 para Ø8,1 mm (invadia dois furos vizinhos), lista de peças corrigida e planta com o contorno da mochila. 107 verificações aprovadas.
- Cache do Python (`__pycache__/`) fora do Git.

## 2026-12-19 — Spectre: sem cauda, com mochila de TPU (rev. J)

- Novo `hardware/drone/cad/spectre-rev-j/`: placa de baixo com o contorno do JeNo e mochila de TPU nos espaçadores traseiros, com os reguladores de 12 V e de 5 V em pé e luvas para as antenas. GPS 4,5 mm à frente. 107 verificações aprovadas.

## 2026-12-19 — Spectre: base JeNo 3,5" (rev. I) e estudo da rev. H

- Novo `hardware/drone/cad/spectre-rev-i/`: placas, braços, chave e placas laterais da câmera lidos do DXF do JeNo 3/3,5" v1.2.1 (WE are FPV, CC BY 4.0; original e crédito em `inputs/`), com seis mudanças para as nossas peças. 91 verificações aprovadas.
- Novo `hardware/drone/cad/perfil_braco_jeno.py`: perfil do braço tirado do DXF. `spectre-queda.mjs` ganhou as seções da rev. H e da rev. I.
- `spectre-visao.mjs` aceita `--R` e `--ang` para outras geometrias.
- Novo `hardware/drone/cad/spectre-rev-h/`: estudo parado (frame arredondado com alívios e capa de TPU em 2 metades). `planta_png.py` desenha a capa da rev. H.

## 2026-12-19 — Spectre: capa modular com visual cyberpunk (rev. G)

- Novo `hardware/drone/cad/spectre-rev-g/`: capa de TPU removível (paredes facetadas, bochechas, fendas inclinadas, presilhas em C nos espaçadores) e capota da cauda sobre os reguladores. 119 verificações aprovadas; ~8,4 g estimados fora do total da estrutura.
- `planta_png.py` desenha a capa e a capota.

## 2026-12-18 — Spectre: "X" recuado para centralizar o CG (rev. F)

- Novo `hardware/drone/cad/spectre-rev-f/`: braços, motores, hélices e batente recuam 9 mm em relação ao corpo; um espaçador traseiro central no lugar dos dois laterais; buchas M2 nos furos dianteiros da Cube. 93 verificações aprovadas.
- O build calcula o CG estimado em `reviews/massa_estimada.json` (massas de catálogo e hipóteses no `build.py`). Rev. E: ~5,7 mm atrás; rev. F: ~0,3 mm à frente do centro dos motores.
- `planta_png.py` aceita qualquer número de espaçadores.

## 2026-12-18 — Spectre: cauda com reguladores e antenas (rev. E)

- Novo `hardware/drone/cad/spectre-rev-e/`: cauda de 44 × 33 mm na placa inferior com os envelopes do regulador de 5 V e do buck-boost de 12 V e as antenas do EU2 em "V". 89 verificações aprovadas; estrutura com ~81,8 g estimados. Uma bandeja impressa separada foi testada e trocada pela cauda a pedido do autor.
- `hardware/drone/cad/planta_png.py` desenha reguladores e antenas e ganhou altura para a traseira.
- Critérios para comprar reguladores equivalentes em `docs/01-drone.md`; estimativa de centro de gravidade com a cauda.

## 2026-12-18 — Spectre: controladora mantida e alimentação do vídeo

- Comparação Cube G4 × SpeedyBee F405 AIO V2 registrada em `docs/05-inventario-orcamento.md`; Cube mantida (`docs/07-decisoes.md`).
- Proposta de alimentação do vídeo (reguladores separados do BEC da Cube) e das antenas do EU2 em `docs/01-drone.md`, resumida no `index.html`.
- Candidatos pesquisados: Matek BEC12S-PRO (5 V do EU2), Pololu S13V25F12 (12 V buck-boost da câmera) e dipolos lineares de 5,8 GHz u.FL, com alternativas.

## 2026-12-18 — Spectre: nariz no padrão FPV e fios (rev. D)

- Novo `hardware/drone/cad/spectre-rev-d/`: suporte de câmera "micro" de 19 mm com pivô e rasgo para 0–50°, base presa nos espaçadores dianteiros, lente de 2,1 mm de referência e rasgos de abraçadeira nos braços. 74 verificações aprovadas.
- Novo `scripts/spectre-visao.mjs`: porcentagem da imagem coberta por hélices e motores por lente, posição e inclinação (2,8 mm, 2,1 mm e 1,8 mm hipotética).

## 2026-12-18 — Spectre: junta reforçada rev. C

- Novo `hardware/drone/cad/spectre-rev-c/`: placa de fixação de 2,5 mm, batente central de carbono com entalhes para linguetas de 8 × 5 mm nos braços, parafuso externo da junta a 43 mm. 70 verificações aprovadas; estrutura com ~78,7 g estimados.
- `scripts/spectre-queda.mjs` ganhou a seção da rev. C; `hardware/drone/cad/planta_png.py` desenha o batente e aceita título.

## 2026-12-18 — Spectre: estimativa de queda dos braços

- Novo `scripts/spectre-queda.mjs`: energia de ruptura dos braços de 12 e 14 mm em queda e batida lateral, e esforço na junta. Achado: com placas de 2 mm e parafusos a 12 mm, a junta rompe antes do braço. Propostas para a rev. C em `docs/01-drone.md`.

## 2026-12-18 — Spectre: esqueleto estrutural rev. B

- Novo `hardware/drone/cad/spectre-rev-b/`: junta dos braços com 2 parafusos M3 entre placas, furação M2 9 × 9 mm dos motores e M2 26 × 26 mm da Cube, espaçadores M3 de 25 mm, calços, rasgos de cinta e recortes de alívio. 60 verificações aprovadas.
- Ajustes do autor: folga de 6 mm entre hélices (raio de 83,3 mm) e mais 2 calços; EU2 3 mm acima da placa. 65 verificações aprovadas; estrutura com ~67,1 g estimados.
- Massa estimada antes dos ajustes: 65,5 g, contra 77,6 g na primeira versão da rev. B. Imagens `hardware/drone/spectre-rev-b.png` e `spectre-rev-b-planta.png`; script da planta em `hardware/drone/cad/planta_png.py`.

## 2026-12-18 — Spectre: primeiro modelo 3D de envelopes (rev. A)

- Novo `hardware/drone/cad/spectre-rev-a/`: receita do plugin Physical Engineering (gerador build123d, BOM, verificações de folga e campo de visão). As saídas geradas ficam em `local/cad/`, fora do Git. Imagem em `hardware/drone/spectre-rev-a.png`.
- Registradas as decisões do autor: sensor da MC800S separado por flat, braço preso entre placas, aros retirados pela massa (~44 g estimados). Com isso, o Wide X passa a 80,7 mm do centro a cada motor.
- Resultado: 39 verificações aprovadas depois de estreitar a placa superior. Folgas, diagnóstico da lente de 2,1 mm e massa estimada em `docs/01-drone.md`. Site, decisões e README de hardware atualizados.
- Corrigida no `index.html` a linha "Vídeo FPV", que tinha um trecho antigo da SSC30KQ colado no meio do preço.

## 2026-12-18 — Spectre: iPhone adiado, componentes antes da geometria e modularidade

- Câmera do iPhone, gravador e host retirados do Spectre por decisão do autor, pois o desenvolvimento vai demorar mais que o resto. O objetivo continua como pesquisa paralela em `docs/03-video.md`. Frame, diagrama funcional, ligações, encaixes e balanço de massa passam a considerar só o FPV com IMX335.
- Registrada a ordem de trabalho: fechar os componentes que definem volumes antes de escolher a geometria.
- Registrada a modularidade como critério principal da geometria: braços substituíveis, aros removíveis e nariz como módulo. Nova seção "Modularidade" em `docs/01-drone.md`. Site, README, roadmap e decisões atualizados.
- Componentes de volume: GPS GM10 Nano V3.1, rádio BL-M8812EU2 e placa SSC30KQ + IMX335 selecionados pelo autor. Riscos da rota SSC30KQ registrados: firmware do EU2, regulador de 5 V dedicado, dissipação e desempenho de um núcleo. Comparação LiPo × Li-ion 4S estimada com dados de catálogo das células e proposta de baia de bateria para os dois formatos.
- Placa de vídeo trocada pelo autor para a Anjoy MC800S (SSC338Q + IMX415, 12 V, lente de 2,8 mm, R$ 392 antes de impostos); SSC30KQ + IMX335 vira alternativa econômica. Walksnail Ascent Lite avaliado e descartado. Loja oficial da Thinker fora do ar (404).
- Novo `scripts/spectre-geometria.mjs`: estudo paramétrico das seis geometrias com aros e volumes centrais, autoteste que reproduz os números publicados e geração opcional de prancha SVG. Volumes sem cota medida entram como HIPÓTESE.
- Prancha `hardware/drone/geometrias-dimensionadas.svg` e tabela preliminar em `docs/01-drone.md`. Geometria **Wide X** escolhida pelo autor. Decidido comprar a MC800S com a lente de 2,8 mm, porque o suporte rosqueado só vem nessa versão.
- Confirmados pelo autor a baia de bateria para LiPo e Li-ion e o BL-M8812EU2 no carrinho. Proposta de lente M12 grande-angular de 2,1 mm com fichas de fabricante para a IMX415.

## 2026-12-18 — FPV e filmagem a bordo simultâneos

- Registrado o objetivo de usar a IMX335 para FPV e o módulo de iPhone para gravação local durante o voo. Atualizados o plano de vídeo, o posicionamento no frame, o diagrama funcional, o levantamento de massa, o roadmap e o site. A eletrônica e as dimensões do gravador experimental seguem em pesquisa.
- Definido pelo autor um host dedicado à câmera do iPhone, com gravação em armazenamento a bordo.
- Registrada a intenção de usar um host Rockchip com interface MIPI para o gravador, aguardando confirmação do modelo e da compatibilidade com o sensor.

## 2026-12-18 — Geometria, resistência e revisão dos encaixes

- Registradas as preferências do autor por hélices de 3,5″, aros laterais abertos e suporte de câmera que libera a visão abaixo da lente. Comparadas variantes de hélices, folgas em planta e formatos de frame. Adicionada `hardware/drone/geometrias-frame.svg` para discutir o arranjo e a resistência antes de selecionar uma geometria.

## 2026-12-18 — Primeiro estudo de posicionamento do Spectre

- Criado `hardware/drone/layout-preliminar.svg` com a projeção das peças, organização em níveis e as escolhas pendentes para o primeiro CAD. O X simétrico de 156 mm é hipótese de estudo.

## 2026-12-18 — Revisão das referências de encaixe do Spectre

- Identificadas no plano e no site as referências dimensionais de 16/12. Thinker Base e Flywoo GM10 são exemplos para o CAD. Mantida a rota de vídeo DIY com placa específica e GPS ainda a selecionar.

## 2026-12-16 — Plano de integração do Spectre

- Consolidado em `docs/01-drone.md` o plano de frame próprio, placas, ligações, disposição física, massa e sequência de montagem. README, orçamento histórico, roadmap e site refletem a transição do frame comercial Crux35 para o desenho próprio.
- Registrada a meta flexível de 250 g e a condição de preservar a manobrabilidade ao avaliar uma configuração mais pesada.
- Acrescentadas referências de catálogo para comparar os volumes e as massas de duas baterias candidatas no esboço do frame.
- Conferidas as fichas da Cube 3IN1 e do DarwinFPV 1504 3600KV. O estudo de encaixe inclui cotas de referência para câmera, placa de vídeo, rádio e GPS, além dos espaços para bateria, antenas, cabos e alimentação.

## 2026-12-16 — Compras e carrinho do NETRUNNER e do Spectre

- Registrada a conferência de pedidos e carrinho relatada pelo autor, com variantes a verificar e valores históricos sinalizados. A documentação e o site indicam a Cube G4 e os quatro motores DarwinFPV no carrinho atual.

## 2026-12-15 — FH8810: arquitetura de software e pipeline de vídeo

- Análise estática offline das extrações: rootfs é initramfs embutido no kernel (BusyBox + uClibc 0.9.32.1); app principal `apollo` estava empacotado com UPX 3.94 (desempacotado para estudo).
- Pipeline mapeado pela API do SDK Fullhan: Sensor SC1145 → VI → ISP → VPSS → VENC (H.264) → RTSP/nuvem/FLV; VPU ligado ao encoder; saída CVBS e áudio. RTSP é servidor próprio (métodos e SDP H.264 Main@4.0 documentados). ONVIF e nuvem ICHANO presentes.
- Sensor SC1145: i²c-0 @0x30, registradores de 16 bits, ID `0x3107=0x11`, reset GPIO2; `libsc1145.so` com init/ganho/AWB. Wi-Fi `rtl8189etv` + wpa_supplicant/hostapd.
- Cross-compile: alvo ARMv6/EABI/uClibc 0.9.32.1; `vermagic 3.0.8 ... ARMv6` para módulos. Levantadas as alavancas de latência (GOP/rc/buffers). Detalhe em `docs/04-fh8810-lab.md`.
- Binários proprietários e workspace de Ghidra ficam só em `local/ghidra/` (fora do Git). Nada foi regravado na câmera; nada publicado remotamente nesta sessão.

## 2026-12-15 — FH8810: shell root, backup integral e análise de firmware

- Login de root pela porta 23 confirmado; inventário somente leitura (kernel Linux 3.0.8/ARMv6, mapa de flash, serviços, drivers). **Backup integral dos 8 MiB verificado byte a byte** (6/6 partições md5 == dispositivo); imagens e hashes só em `local/` (fora do Git).
- Análise offline em WSL (binwalk/7z/jefferson): CramFS e JFFS2 extraídos. **Sensor identificado: SmartSens SC1145** (`sensor=sc1145`; `userdata/sensor.bin → sensor_sc1145.bin`). Identidade do firmware lida em `sysinfo` (ANJIA/AJ0006/FH8810/SDK FH881X V2.0).
- Firmware de referência **AJ0186** baixado para diretório isolado e analisado offline, **não instalado**: SoC FH8812 e Wi-Fi diferentes → incompatível para regravação; só referência.
- Ferramenta `software/fh8810/tftp-recv.mjs` (servidor TFTP local, só recepção) e comando `shell` somente leitura em `fh8810.mjs`. Registro em `tests/2026-12-15-fh8810-firmware-backup.md` e `docs/04-fh8810-lab.md`.

## 2026-12-16 — FH8810: Telnet, mapa da interface e API sem autenticação

- Ferramenta local somente leitura `software/fh8810/fh8810.mjs` (GET e leitura de banner Telnet; IP via `local/camera.env`, logs em `local/`).
- Confirmado login de shell na porta 23 (sem credenciais enviadas). `getAllPort` revelou RTSP 8554 e DEV_MANAGE 6688; portas 6688/8554/1234 abertas, 554/1935/22 fechadas. Vários GETs da API respondem sem autenticação. Registro em `tests/2026-12-15-fh8810-telnet-api.md` e `docs/04-fh8810-lab.md`.

Mudanças do **repositório e do site**. O histórico de decisões técnicas do projeto está em [docs/07-decisoes.md](docs/07-decisoes.md).

Formato: data (AAAA-MM-DD), o que mudou e por quê. Não registrar aqui resultados de teste não observados.

## 2026-12-15 — Publicação

- Repositório público criado em https://github.com/FadingAster/spectre-netrunner e GitHub Pages ativado: https://fadingaster.github.io/spectre-netrunner/ (build verificado, sem erros de console).
- O workflow de CI ficou fora do primeiro envio por falta da permissão `workflow` no token do `gh`. Foi enviado no mesmo dia, depois que o autor liberou essa permissão.

## 2026-12-15 — Nome Spectre e decisões de publicação

- Aeronave nomeada **Spectre**. Título do site, cabeçalhos e README passam a `Spectre / NETRUNNER`.
- Detalhe pessoal sobre o iPhone removido de `docs/03-video.md`, do dossiê arquivado e do site. O texto original fica em `local/`, fora do Git.
- Licença: nenhuma por ora (todos os direitos reservados). Repositório será público. Orçamento mantido visível.

## 2026-12-15 — Estrutura inicial do repositório e site

- Dossiê consolidado `NETRUNNER_documentacao_completa.md` dividido nos arquivos de origem (`README.md`, `AGENTS.md`, `PROMPT_CODEX.md`, `docs/01` a `docs/08`) sem alteração de conteúdo; o dossiê original foi preservado em `docs/arquivo/`.
- Site estático para GitHub Pages: `index.html` (página única com seções), `doc.html` (visualizador dos Markdown) e `site/` (CSS/JS próprios, sem dependências). Diagramas SVG próprios com versão textual; espaço reservado rotulado para imagens futuras.
- Ferramentas sem dependências: `scripts/serve.mjs` (pré-visualização local) e `scripts/check-site.mjs` (links, âncoras, manifesto e varredura de privacidade). Workflow `.github/workflows/check-site.yml` roda a verificação em cada push.
- `.gitignore` para dados locais, dumps de firmware, capturas de rede e segredos; área privada `local/`.
- Pastas `hardware/`, `firmware/`, `software/`, `tests/` e `assets/` criadas com README explicando o uso; todas sem conteúdo técnico ainda.
- `README.md` e `AGENTS.md` receberam seções novas sobre estrutura, site e manutenção; o conteúdo original foi mantido.
- Nada foi publicado remotamente: nome do repositório, conta e visibilidade aguardam confirmação do autor.
