# 02 — NETRUNNER V1 / estação terrestre FPV

## Conceito

Cyberdeck de campo modular, estética **Netrunner** (cyberpunk técnica, assimétrica, módulos aparentes). Identidade anterior preto/violeta industrial foi substituída pela direção Netrunner. Não é uma rádio comercial convencional: o controle Xbox USB é a entrada de pilotagem escolhida. O computador para vídeo é independente do caminho crítico de controle.

## Uso em campo e etapas da maleta (19/12/2026)

**CONFIRMADO** pelo autor: a maleta abre no porta-malas do carro, o controle Xbox entra no USB e o drone é pilotado por ela. A tela de 3,5″ mostra um radar com a posição do drone em relação à maleta. Um controle próprio fica para depois.

1. **Básico:** energia, controle, radar e receptor de vídeo, com a imagem num notebook com Linux ao lado.
2. **Tela de ~7″ na tampa** e computador Linux pequeno dentro da maleta.
3. **Antena móvel** com os motores da câmera FH8810, fora do carro (teto ou tripé), porque a lataria bloqueia o sinal. A maleta já nasce com a saída e o espaço para ela.
4. **Controle próprio** e bateria interna.

**PROPOSTA:** a posição da maleta vem do ponto de decolagem, com o drone saindo ao lado, sem GPS próprio. **Pendente:** medir a maleta por dentro e identificar as peças recebidas. A maleta ainda não chegou (informado pelo autor em 19/12/2026).

**CONFIRMADO** pelo autor (19/12/2026): a maleta não será furada. O desenho do painel e o acabamento externo estão definidos e não são publicados.

**Informado pelo autor (19/12/2026):** a maleta é de ABS.

## Arquitetura

```mermaid
flowchart LR
  X[Xbox USB] --> S[ESP32-S3]
  UI[Encoder / joystick auxiliar / teclas] --> S
  S --> D[TFT 3,5 e indicadores]
  S <-->|Interface serial a definir| W[ESP32-WROOM-32]
  W <-->|SPI e pinos RF a validar| E[EBYTE E28-2G4M27S]
  E <-->|ELRS 2,4 GHz| RX[Drone]
  AIR[Vídeo do drone] -->|Enlace WFB-ng candidato| VR[EU2 RX / antena de vídeo]
  VR --> L[Notebook Linux ou SBC futuro]
  L --> MON[Monitor externo ou tela existente]
  P[Power bank / futura bateria interna] --> R[Regulação e proteção]
  R --> S
  R --> W
  R --> E
  R --> VR
```

### Controle

- ESP32-S3 com expansão para host USB do Xbox. Compra do Kit A registrada em 16/12/2026. A variante consta como N16R8 no histórico e foi ditada como N16R18 na conferência dos pedidos. Verificar a inscrição do módulo, a porta USB nativa, o protocolo/modelo do Xbox e a alimentação de 5 V para o controle.
- ESP32-WROOM-32 USB-C dedicado ao rádio ELRS TX. Comunicação com S3 ainda precisa ser definida (serial/CRSF é candidato; validar). Não assumir que basta conectar o módulo para virar TX funcional: mapear SPI, BUSY/DIO, reset, alimentação, PA/LNA e target do firmware.
- EBYTE E28-2G4M27S, opção JKS/SX1281 conforme registro de compra; 2,4 GHz, potência nominal reportada 27 dBm (~500 mW). Confirmar datasheet da variante, níveis lógicos, requisitos de corrente, pinagem, firmware ELRS e permissões regulatórias. Não usar potência máxima indiscriminadamente.
- Xbox USB é a única entrada principal selecionada; gimbals dedicados descartados no V1. Dock portátil separada adiada. Possibilidade de usar a mesma maleta conectada ao PC.
- Joystick analógico 2 eixos, encoder tipo rodinha de mouse e três teclas mecânicas fazem parte do plano de interface auxiliar. Em 16/12/2026, o autor cogitou adiar teclas e switches e começar por USB. Trackball descartada; chave de três posições descartada; joystick de cinco direções foi avaliado, não confirmado.
- Chave protegida (amarela escura), avisos sonoros por um alto-falante reaproveitado do notebook Samsung (25/12/2026, no lugar do buzzer; nunca ligado direto ao pino do ESP32), barra de LED e iluminação interna; funções e lógica de segurança a validar. TFT de 3,5″ confirmado como display local; telas maiores/ultrawide avaliadas, não selecionadas por custo.

### Vídeo e computação

- Recepção digital OpenIPC/WFB-ng com adaptador EU2, via USB para notebook/PC ou eventual SBC; uso com celular discutido mas depende de driver/OTG/software.
- BL-M8812EU2 é a referência do carrinho anterior. Em 16/12/2026, foi relatado no carrinho um módulo com código ditado como `PLM 882L2`. Confirmar SKU, status de compra, função RX/TX e quantidade para cada ponta. 5,8 GHz foi opção selecionada no carrinho de vídeo. Frequência e modo de transmissão finais seguem a validar, incluindo coexistência com ELRS 2,4 GHz.
- Linux no notebook/SBC futuro para decodificação e exibição. Radxa (3W em conceito) avaliado, não confirmado como compra. Não tornar o Linux dependência do controle.
- **Gravação comandada pela NETRUNNER (CONFIRMADO pelo autor, 21/12/2026):** o celular do Spectre grava o vídeo bom na memória dele e só a imagem de pilotar desce pelo EU2. O botão de gravar fica no controle Xbox e o comando sobe pelo próprio link de vídeo, que funciona nos dois sentidos (**HIPÓTESE** a confirmar na montagem). Caminho: Xbox → ESP32-S3 → computador Linux da maleta → EU2 ⇄ EU2 → app no celular. O ELRS não carrega vídeo nem esse comando: fica só com o controle do voo e a telemetria. Se o vídeo cair, a gravação continua.
- **Software (PROPOSTA):** dois apps nossos. No drone, o app Android (evolução de `software/spectre-camera-teste`) codifica a câmera de pilotar, transmite pelo EU2, grava a câmera de filmar e obedece aos comandos. Na maleta, um programa no Linux recebe o vídeo, mostra na tela com um aviso de "● GRAVANDO" confirmado pelo celular e repassa o botão vindo do S3 pela serial USB. A base é o WFB-ng do OpenIPC; o que é nosso são o canal de comandos e o aviso na tela.
- Óculos FPV e segundo receptor/segunda visualização foram discutidos para expansão. Não são itens obrigatórios nesta fase. Estudo de preço, fazer ou comprar (25/12/2026): [orçamento](05-inventario-orcamento.md). O autor prefere fazer o próprio, com tela HDMI, sem celular e com a caixa quadrada do estudo (29/12/2026); [estudo de CAD](../hardware/netrunner/cad/oculos-fpv-estudo/handoff.md).
- Monitor externo removível; notebook Samsung antigo desmontado, prata, aproximadamente 2012, CPU i3/i5 incerta. Placa-mãe e tela disponíveis, estado desconhecido. Conceito visual citava tela 13,3″ Samsung Series 5 Ultra (~294×166 mm), mas modelo real/pinagem e funcionamento da tela ainda precisam ser verificados. Controladora LCD depende do painel; não comprar sem part number. Reaproveitar placa-mãe pode aumentar consumo e não elimina os ESP32 dedicados.
- **Notebook identificado (25/12/2026):** o autor informou Samsung Série 5 de 13", placa **Lotus-13R** de 2012, com pontos de oxidação e **sem teste**. Pela placa, é o **NP530U3C**, de 3ª geração Intel ([esquema citado](https://notebookschematics.com/samsung-530u3c-schematic-samsung-lotus-13r-schematic/)); i3 ou i5 a conferir. Tem HDMI, uma USB 3.0 e duas USB 2.0 ([Notebookcheck](https://www.notebookcheck.net/Review-Samsung-Series-5-530U3C-A01DE-Ultrabook.77219.0.html)). Fonte de 40 W; 19 V e 2,1 A pela ficha do modelo irmão, NP530U3B ([iFixit](https://www.ifixit.com/Device/Samsung_Series_5_Notebook_NP530U3B)). Restam bateria antiga, RAM, HD de 2,5", cooler, plaquinha com 2 USB e Wi-Fi Intel 6235. Tela com vidro aparentemente inteiro, dobradiça quebrada e cabo a verificar.
- **PROPOSTA (25/12/2026):** usar essa placa como o computador da etapa 2, com a tela pequena pela HDMI. O vídeo teria de ser H.264, porque a geração não tem decodificador de H.265 (**HIPÓTESE** a confirmar nela). **Pendente:** medir a placa, limpar a oxidação, testar com fonte de 19 V e resolver a alimentação, que o power bank de 5 V não atende. O autor quer usar a bateria do próprio notebook, que acha que já foi trocada uma vez; estado **não medido**. Só ligar na placa depois de ver se está reta, medir a tensão e testar a placa com a fonte. Nada comprado para isso.

## Ligações do controle (proposta de 20/12/2026)

**PROPOSTA.** Nada foi montado nem medido. [Desenho das ligações](../hardware/netrunner/ligacoes-controle.svg). São três blocos, cada um numa plaquinha, para montar, testar e trocar em separado.

| De | Para | Observação |
|---|---|---|
| Power bank de 5 V | Entrada USB-C, fusível, chave e trilho de 5 V | Pelo menos 2 A (**ESTIMATIVA**). Conferir se a plaquinha USB-C recebe 5 V de um cabo C–C |
| Trilho de 5 V | ESP32-S3, ESP32-WROOM-32 e USB-A do Xbox | Não ligar o trilho e o USB do PC na mesma placa ao mesmo tempo antes de conferir a proteção dela |
| Trilho de 5 V | Um conversor, ajustado para 3,3 V | Ajustar com multímetro antes de ligar o E28 |
| Conversor de 3,3 V | VCC do E28 (pino 1) | O E28 aceita 2,5–3,6 V e consome 580 mA típicos ao transmitir. Capacitor cerâmico junto do pino |
| USB-A fêmea: D−, D+ | GPIO 19 e 20 do S3 | O conector próprio dá 5 V ao Xbox sem depender da porta da placa, que em muitas placas só recebe |
| GPIO 17 do S3 | GPIO 13 do WROOM | CRSF num fio só: comandos vão e telemetria volta |
| GND | Todas as peças | Comum |

**WROOM para o E28.** GPIO do alvo oficial `DIY ESP32 E28 2.4GHz TX` do ExpressLRS e pinos da ficha da EBYTE:

| Sinal | GPIO do WROOM | Pino do E28 |
|---|---:|---:|
| MISO | 19 | 3 |
| MOSI | 23 | 4 |
| SCK | 18 | 5 |
| NSS | 5 | 6 |
| RX_EN | 27 | 8 |
| TX_EN | 26 | 9 |
| NRESET | 14 | 11 |
| BUSY | 21 | 12 |
| DIO1 | 4 | 13 |
| GND | GND | 2, 7, 10 e 16 |

**Ordem, com um teste por etapa:**

1. Energia: medir 5 V e 3,3 V sem nada ligado.
2. Xbox no S3: ver os comandos na tela do PC.
3. WROOM e E28: gravar o ExpressLRS, conferir a antena e só então transmitir, na potência mínima.
4. S3 + rádio + Cube: ver os canais no Betaflight, sem hélices, e testar a perda de sinal.
5. Tela, chaves, botões e som.
6. Vídeo, em separado, pelo USB do notebook.

**Riscos e pendências:**

- **Xbox por fio no S3 é a parte mais incerta.** Não foi encontrado um projeto pronto e confirmado. O S3 tem USB host, mas falta o suporte ao protocolo do Xbox, que varia por geração. Plano B: Bluetooth LE, nos controles que têm, ou ler o Xbox no notebook durante os testes.
- **Informado pelo autor (20/12/2026):** o controle é um Xbox One e o ESP32-S3 ainda não chegou. O [programa de teste](../firmware/netrunner/teste-xbox/README.md) já compila, mas nunca rodou em placa.
- **Controle medido no PC (20/12/2026, observado em três gravações):** reconhecido por cabo no Windows como Xbox One, `045e:02dd`. Todos os botões, as setas, os cliques e os gatilhos respondem. O analógico esquerdo alcança os extremos e descansa perto do centro (desvio de ~8%). **O analógico direito, na vertical, descansa em ~60% para cima** e, segurado para baixo, fica perto do zero. Nesse estado não serve para pilotar. Causa a confirmar; próximo passo é limpar e medir de novo. O LB está solto, segundo o autor, mas registra. Houve três desconexões no fim da última gravação, sem causa conhecida. Medidor: `firmware/netrunner/teste-xbox/tests/medir-xbox.ps1`.
- **Nova medição (21/12/2026, observado):** mesmo quadro. Analógico direito, vertical, parado entre ~36% e ~62% para cima (pula sozinho); para baixo chega a ~76% do curso. Analógico esquerdo e horizontal do direito descansam a até ~8% do centro e alcançam os extremos. Gatilhos chegam a 255; todos os botões registram; LB sem toques falsos. Duas desconexões em 2,5 min (uma de ~16 s), causa ainda desconhecida (cabo, porta ou conector do controle).
- **Antena do E28:** a ficha cita antena na própria placa e também IPEX. **HIPÓTESE:** pode ser preciso mudar um resistor para usar a externa; isso apareceu num resumo de busca e a fonte não foi confirmada. Olhar o módulo recebido antes de comprar a antena ou transmitir.
- Conferir se o módulo recebido é mesmo o E28-2G4M27S, por causa do sufixo `JKS`, e se as placas expõem esses GPIO.
- Falta comprar: multímetro (*22/12/2026: há um emprestado*), fusível e capacitores. Ferro de solda a confirmar. *29/12/2026: fios, placas perfuradas, resistores, pinos e conectores foram [comprados em 28/12](05-inventario-orcamento.md) e estão a caminho.*

Fontes: [pinagem do alvo E28](https://github.com/ExpressLRS/targets/blob/master/TX/DIY%202400%20E28.json) · [gravação do ExpressLRS](https://www.expresslrs.org/quick-start/transmitters/diy2400/) · [pinos do E28](https://www.cdebyte.com/products/E28-2G4M27S/2) · [parâmetros do E28](https://www.cdebyte.com/products/E28-2G4M27S/1) · [5 V na porta USB do S3](https://esp32.com/viewtopic.php?t=27826) · [gerações do controle Xbox](https://github.com/mattiasbrandt/protoArtoo/issues/312)

## Mecânica e layout

- Maleta rígida preta, 250×200 mm; altura nominal 76 mm em compra/conceitos e 66 mm em discussão posterior. Medir dimensões úteis internas, especialmente altura, antes de cortar a base.
- Tampa própria, fechamento independente do monitor. Monitor externo removível, suporte articulado/engate rápido; conceito de inclinação 0–120° e HDMI + alimentação USB-C não validado.
- Base de acrílico transparente de 3 mm, tamanho útil preliminar ~194×128 mm (medir). Espaçadores M3 pretos; PCB perfurada preta; fiação organizada e módulos substituíveis.
- Layout conceitual: alimentação à esquerda, processamento no centro, RF à direita, afastamento entre antenas e cabos de sinal; projetar conectores externos USB-A/USB-C, antenas removíveis, fixação e ventilação.

## Energia

- Power bank foi fonte inicial escolhida; usuário deseja bateria interna posteriormente. Topologia final, capacidade, BMS e carregador não fechados.
- Cinco conversores ajustáveis foram relatados como comprados em 16/12/2026. Conferir o código do CI por divergência com o registro MP1584EN. O abaixador adicional anunciado para 4–38 V está no carrinho, com modelo a confirmar. Verificar entrada, saída, corrente e condições térmicas de cada módulo e ajustar a saída antes de conectar cargas.
- INA226 para monitoramento de corrente/tensão, verificar variante do shunt e faixa. Fusível, chave, proteção de inversão, conectores, trilhas/fios e carregamento devem ser dimensionados.
- Conceitos antigos mostram entrada 12–24 V e rails 5 V/3,3 V; isso não confirma uma implementação. Não misturar com alimentação USB 5 V do power bank sem arquitetura definida.
- Medir consumo de cada módulo em repouso e pico, particularmente RF, monitor e SBC. Autonomia de pior caso ainda não medida.

## Antenas

- As antenas de 3 dBi e 5 dBi **não foram compradas** (correção do autor em 19/12/2026). O E28 precisa de uma antena de 2,4 GHz antes de ser energizado. Ao escolher, confirmar faixa, conectores, impedância e função antes de usar. Ganho informado não é medida.
- **26/12/2026:** são três antenas na estação: duas de 5,8 GHz para o vídeo e uma de 2,4 GHz para o controle. As de vídeo têm que ser circulares LHCP, como as do drone; a de controle é de haste. No vídeo, uma circular para todo lado e uma direcional, uma em cada saída do EU2. **SELECIONADO** pelo autor: a para todo lado é a GEPRC Momoda2 LHCP SMA de 90 mm, no carrinho, não comprada. A direcional fica para depois; até lá, a segunda saída usa uma de haste, porque o EU2 não pode ligar com saída vazia.
- Direcional terrestre é opção futura para o vídeo; antena compacta no drone. Separar enlaces de controle e vídeo, medir interferência e desempenho.

## Módulo futuro: Antenna Tracker

**Atualização de 19/12/2026:** entra como etapa 3 da [maleta](#uso-em-campo-e-etapas-da-maleta-19-12-2026). Continua sem compras nem desenvolvimento até o básico funcionar; por agora só se reservam a saída e o espaço.

- **CONFIRMADO** pelo autor (19/12/2026): a antena móvel é ligada na maleta e usa o mecanismo da câmera Wi-Fi FH8810, que gira para os lados e para cima e para baixo. O giro de 360° é informado pelo autor e falta medir.
- **PROPOSTA:** aproveitar a base e a cabeça da câmera como módulo, com a antena leve no lugar da lente. Os motores seriam comandados pela maleta, por uma plaquinha de acionamento, e não pela placa da câmera, que continua na bancada.
- **Motor (inscrição ditada pelo autor em 19/12/2026):** Maintex `W24BYJ`, 5 V DC. A ficha desse modelo não foi encontrada. **HIPÓTESE:** motor de passo com redução, da mesma família do 28BYJ-48 ([ficha genérica](https://cdn.shopify.com/s/files/1/0015/7571/4865/files/datasheet_28BYJ-48.pdf)). Com 5 fios, o acionamento usual é um ULN2003 por motor; com 4 fios, o acionador é outro.
- **CONFIRMADO no backup do firmware** (leitura offline de `board.cfg` em 19/12/2026): cada motor usa 4 sinais próprios da placa, ligados em sequência de 8 meios-passos. Giro lateral nos GPIO 6, 14, 12 e 13; cima e baixo nos GPIO 39, 40, 44 e 45. Cursos configurados: 448 e 140.
- **HIPÓTESE:** com a redução típica de 1:64 e uma unidade de curso igual a 8 meios-passos (512 por volta), os cursos dariam ~315° para os lados e ~98° para cima e para baixo. Mais engrenagens no caminho mudam essa conta. Quatro sinais mais o comum de 5 V dão 5 fios por motor, o que combina com o ULN2003.
- **Informado pelo autor:** há um cabo solto de 5 vias com conector nas duas pontas (azul em cima, branco embaixo), e os motores não têm encaixe de 5 pinos. A placa do sensor, na cabeça, tem um encaixe de 5 pinos com a inscrição "motor" (observado pelo autor em 19/12/2026).
- **HIPÓTESE:** esse cabo leva um dos motores até o encaixe "motor" da placa do sensor, e os sinais sobem da placa de baixo pelo flat. Falta ver se a placa de baixo tem um encaixe igual, para o outro motor, e onde fica o chip acionador.
- **Pendente:** contar os fios de cada motor, ver se há batente de fim de giro e deixar folga no cabo da antena, para ele não enrolar.

**ADIADO por decisão expressa** (registro de 15/12/2026). Guardar os dois motores e engrenagens pan/tilt da câmera FH8810, junto com cabos. Conceito: módulo externo removível que orienta antena direcional a partir do GPS/telemetria do drone. Torque, alimentação, posição, precisão e controle ainda não identificados. Não comprar peças nem desenvolver nesta fase.
