# Changelog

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
