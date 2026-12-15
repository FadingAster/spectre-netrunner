# Dossiê técnico consolidado — FPV / NETRUNNER

Exportação unificada para leitura pelo Codex. Para links e estrutura de repositório, utilize o ZIP.

<!-- README.md -->

# Projeto FPV + NETRUNNER

**Snapshot de engenharia: 15/12/2026.** Projeto pessoal, em desenvolvimento, de uma aeronave FPV digital modular e sua estação terrestre, com reaproveitamento de eletrônica e foco em aprendizado. Não é um produto acabado nem um sistema de voo validado.

## Visão geral

- **Drone:** plataforma de 3,5 polegadas, baseada no HappyModel Crux35, para voo FPV, filmagem e manobras, buscando baixo custo, autonomia e peso abaixo de 250 g.
- **NETRUNNER V1:** estação terrestre modular de estética cyberpunk assimétrica, controle Xbox via USB, rádio ExpressLRS dedicado e expansão de vídeo digital e processamento Linux.
- **FH8810-Lab:** bancada experimental de engenharia reversa de uma câmera IP reaproveitada. Já inicializou e oferece uma API de vídeo HTTP, mas não é a câmera de voo definitiva.
- **Antenna Tracker:** proposta de módulo futuro; fora do escopo imediato.

## Documentação

| Documento | Conteúdo |
|---|---|
| [AGENTS.md](AGENTS.md) | Contexto operacional e regras para o Codex |
| [01 — Drone](docs/01-drone.md) | Objetivos, componentes, energia, peso e montagem |
| [02 — NETRUNNER](docs/02-netrunner.md) | Arquitetura, interfaces, RF, design e alimentação |
| [03 — Sistema de vídeo](docs/03-video.md) | OpenIPC, WFB-ng, EU2, IMX335, iPhone e alternativas |
| [04 — FH8810-Lab](docs/04-fh8810-lab.md) | Hardware, firmware, rede, API e próximos experimentos |
| [05 — Inventário e orçamento](docs/05-inventario-orcamento.md) | Compras, carrinhos, valores e pendências |
| [06 — Roadmap e testes](docs/06-roadmap-testes.md) | Fases, critérios de validação e riscos |
| [07 — Histórico de decisões](docs/07-decisoes.md) | Decisões, mudanças e hipóteses |
| [08 — Site GitHub](docs/08-site-github.md) | Briefing de uma página pública de documentação |
| [PROMPT_CODEX.md](PROMPT_CODEX.md) | Instrução inicial para criar o repositório e site |

## Estado resumido

| Subsistema | Estado |
|---|---|
| Aeronave | Componentes principais selecionados; montagem não confirmada |
| Controle terrestre | Dois ESP32 e módulo RF selecionados/compras registradas; integração não validada |
| Vídeo digital | Arquitetura modular definida; implementação e latência pendentes |
| FH8810 | Alimentação, Ethernet, interface administrativa e consultas HTTP testadas |
| Câmera do iPhone | Módulo disponível; identificação, interface e driver ainda em pesquisa |
| Autonomia, alcance e massa | Metas, sem medições de voo |

## Convenção de evidência

**CONFIRMADO** = decisão expressa ou resultado observado pelo usuário; **COMPRADO/REGISTRADO** = compra relatada ou registrada em resumo anterior, sem necessariamente significar recebido; **SELECIONADO** = peça escolhida, compra não comprovada; **HIPÓTESE** = inferência que precisa de teste; **PROPOSTA** = arquitetura ou ideia sem implementação; **ADIADO** = fora do escopo imediato.

Este snapshot consolida conversas e resumos recuperados em 15/12/2026. Não foi feita auditoria de notas fiscais nem validação independente de datasheets. Nenhuma meta de voo é apresentada como resultado medido. Dados de rede local e credenciais administrativas não devem ser publicados no site.


---

<!-- AGENTS.md -->

# AGENTS.md — contexto permanente do projeto FPV / NETRUNNER

## Missão

Atue como engenheiro de sistemas embarcados, RF, software, eletrônica e documentação. Este projeto já existe; não reinicie decisões sem explicar por quê. Leia README.md e docs/ antes de executar tarefas. O usuário é o proprietário do hardware de bancada. Priorize baixo custo, peças já adquiridas, aprendizado técnico e desenvolvimento incremental.

## Regras

- Separe resultado observado, decisão, estimativa, hipótese e proposta. Nunca invente benchmarks, compras, logs, pinagens, licenças, fotos ou resultados.
- Preserve arquitetura modular; controle de voo deve funcionar independentemente do computador Linux de vídeo. Não substituir componentes selecionados automaticamente.
- Não publique credenciais, IPs locais reais, CID/QR/serial do dispositivo, informações pessoais, dumps de firmware proprietário ou fotos que exponham identificadores. Use exemplos fictícios de rede nos conteúdos públicos e revise arquivos antes do commit. Não atribua licença ao firmware de terceiros.
- Antes de criar ou publicar repositório remoto, confira a conta/repositório de destino, visibilidade e autorização do usuário. Não confunda criar arquivos locais com publicação efetiva.
- Para investigação do FH8810, limite-se à câmera de propriedade do usuário. Comece com consultas não destrutivas; não faça brute force, não altere firmware, partições, bootloader, rede ou configurações persistentes sem autorização. Faça backup verificável antes de qualquer intervenção de escrita. Não usar firmware de outra revisão por similaridade.
- O cabo de alimentação artesanal atual funcionou, mas as emendas expostas, tensão nominal/polaridade da entrada não verificadas instrumentalmente e trava FFC quebrada são pendências de bancada. Não orientar novos testes energizados até adequar isolamento e confirmar alimentação. Não conectar UART antes de confirmar níveis lógicos. Não abrir fontes ligadas à rede elétrica.
- Não tratar antenas ou módulos RF como intercambiáveis sem verificar faixa, conector, impedância, alimentação, host, driver e regulamentação. Não emitir RF sem antena/carga adequada; não assumir que 27 dBm é potência autorizada.
- Não prometer voo a 1–3 km, autonomia >14 min ou massa <250 g. São metas. Validar requisitos legais aplicáveis antes de operar, respeitando VLOS e as autorizações necessárias. Não declarar isenção automática por massa.
- Preservar a configuração original e registrar comandos e saídas com data, sem segredos. Não publicar dados locais; use `.gitignore` e sanitização de logs. Não inventar referências de documentação externa.

## Prioridade imediata

1. Construir a documentação e página GitHub (ver PROMPT_CODEX.md e docs/08-site-github.md).
2. Continuar compras graduais da aeronave e a fonte de bancada, conforme orçamento.
3. Continuar pesquisa da câmera de iPhone em paralelo, antes de comprar IMX335 se fizer sentido; SSC338Q/IMX335 segue rota de referência.
4. FH8810: bancada didática, sem obrigação de virar câmera de voo. Porta 23 aberta, serviço Telnet provável; conexão/terminal ainda não comprovados. API de vídeo GET já confirmada. Consulte docs/04-fh8810-lab.md.
5. NETRUNNER V1: integrar entrada Xbox, rádio ELRS, energia, interface local e vídeo em fases. Antenna Tracker só depois.

## Layout sugerido para o repositório

Preserve a documentação em `docs/`; acrescente `hardware/`, `firmware/`, `software/`, `scripts/`, `tests/`, `assets/` e diretórios locais ignorados pelo Git para capturas e backups. A tecnologia do site fica a critério do Codex, desde que simples, estática, responsiva, reproduzível e documentada.


---

<!-- docs/01-drone.md -->

# 01 — Aeronave FPV

## Objetivos

| Requisito | Meta de projeto | Estado |
|---|---|---|
| Categoria | FPV digital, voo externo, freestyle leve e filmagem | Decisão |
| Alcance técnico | 1–3 km | Meta não testada; não equivale a autorização de voo |
| Cruzeiro | ~60 km/h | Meta não testada |
| Autonomia | >14 min, especialmente no perfil de cruzeiro | Meta não testada |
| Massa total de decolagem | <250 g | Meta, incluindo bateria e vídeo |
| Custo | Minimizar custo sem sacrificar desempenho essencial; reaproveitar hardware | Decisão |
| Modificabilidade | Hardware/firmware/software abertos quando possível | Decisão |
| Controle | ELRS 2,4 GHz | Decisão |
| Navegação | GPS | Decisão de incluir; modelo pendente |
| Vídeo | Digital; H.265 preferido, baixa latência | Decisão / desempenho pendente |

## Plataforma selecionada

| Elemento | Modelo | Observação |
|---|---|---|
| Frame | HappyModel Crux35, carbono, 3,5″ (~150 mm entre motores segundo registros prévios) | Selecionado; compra não comprovada |
| Motores | 4 × DarwinFPV 1504 3600KV | Selecionados; confirmar compatibilidade mecânica, conectores e corrente |
| Hélices | HQProp T3.5×2×3, lote de 20 | Selecionadas; conferir montagem e sentido de giro |
| Controladora | BETAFPV NEW Cube G4 2–4S 30A 3IN1 V1 | FC + ESC + receptor ELRS integrado conforme seleção anterior; confirmar SKU e firmware |
| RX | ELRS 2,4 GHz integrado inicialmente | Receptor dedicado é alternativa se necessário; não é compra obrigatória confirmada |
| GPS | A selecionar | Confirmar UART disponível e integração com FC |
| Bateria | 4S LiPo e/ou Li-ion | Capacidade, formato e packs finais pendentes |
| Vídeo | SoC + sensor + rádio externo; OpenIPC/WFB-ng como referência | Ver documento 03 |

O frame, motores e FC foram escolhidos para combinar voo leve com manobrabilidade. Não há pesagem nem ensaio de empuxo confirmados. A seleção de 3600KV não dispensa verificação de corrente com hélices de 3,5″ e bateria 4S.

## Energia e autonomia

- Desejo: packs intercambiáveis para dois perfis, LiPo para desempenho/manobras e Li-ion para autonomia; usuário mencionou dois packs de Li-ion e priorizar autonomia. Número final de packs e ordem de aquisição ainda não reconciliados.
- Em conversa anterior foi sugerida LiPo 4S 850 mAh como primeiro pack. Estimativa antiga de 213–228 g e 7–12 min era apenas um cenário, não pesagem nem teste; não representa garantia com sistema de vídeo definitivo.
- 4S Li-ion (inclusive hipótese 18650) discutida, mas não confirmada. Avaliar massa, corrente contínua/pico, resistência interna, capacidade de descarga, geometria, retenção do pack e esforço estrutural no Crux35. Não assumir que o frame comporta quatro células 18650 sem medição.
- Escolher carregador balanceado apropriado à química e número de células; conectores, proteção e fixação ainda pendentes.
- Não misturar química/células de procedência ou estado incompatível; montagem de packs exige ferramentas e procedimento apropriados.

### Balanço de massa a preencher

| Item | Massa medida (g) |
|---|---:|
| Frame e parafusos | TBD |
| 4 motores | TBD |
| FC/ESC/RX | TBD |
| Hélices | TBD |
| GPS + fios | TBD |
| SoC/sensor/lente/radio/antena | TBD |
| Alimentação e fixações | TBD |
| Bateria LiPo | TBD |
| Bateria Li-ion | TBD |
| Massa total com cada pack | TBD |

### Modelo de autonomia (planejamento)

Energia nominal aproximada (Wh) = tensão nominal do pack × capacidade (Ah). Tempo ideal (h) = energia utilizável (Wh) / potência média (W). Medir potência e energia realmente utilizável em ensaios; incluir reserva, tensão sob carga, vento e perfil de manobra. Não extrapolar alcance a partir de tempo ideal.

## Arquitetura funcional

```mermaid
flowchart LR
  TX[NETRUNNER / ELRS TX] <-->|Controle e telemetria| RX[ELRS RX]
  RX <--> FC[FC / ESC]
  GPS[GPS] --> FC
  FC --> MOT[4 motores + hélices]
  BAT[Bateria 4S candidata] --> FC
  BAT --> PWR[Regulação de vídeo a validar]
  PWR --> V[SoC + câmera + rádio]
  V -->|Vídeo digital| GCS[Receptor terrestre / Linux]
```

Os enlaces de controle e vídeo devem permanecer independentes na arquitetura. Perda de vídeo não equivale automaticamente a perda de controle. Implementar/validar failsafe, monitoramento da bateria e, se adequado, GPS Rescue conforme FC/firmware e ambiente; GPS não torna retorno autônomo garantido. Antes de qualquer voo, conferir sentido de motores sem hélices, armar/desarmar, failsafe e integridade elétrica. Em voo, seguir regulamentação e condições de segurança locais.


---

<!-- docs/02-netrunner.md -->

# 02 — NETRUNNER V1 / estação terrestre FPV

## Conceito

Cyberdeck de campo modular, estética **Netrunner** (cyberpunk técnica, assimétrica, módulos aparentes). Identidade anterior preto/violeta industrial foi substituída pela direção Netrunner. Não é uma rádio comercial convencional: o controle Xbox USB é a entrada de pilotagem escolhida. O computador para vídeo é independente do caminho crítico de controle.

## Arquitetura

```mermaid
flowchart LR
  X[Xbox USB] --> S[ESP32-S3 N16R8]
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

- ESP32-S3 N16R8 (16 MB flash, 8 MB PSRAM) com expansão, host USB para Xbox; variante adquirida conforme histórico. Verificar compatibilidade do protocolo/modelo Xbox, USB host/OTG e alimentação de 5 V para o controle.
- ESP32-WROOM-32 USB-C dedicado ao rádio ELRS TX. Comunicação com S3 ainda precisa ser definida (serial/CRSF é candidato; validar). Não assumir que basta conectar o módulo para virar TX funcional: mapear SPI, BUSY/DIO, reset, alimentação, PA/LNA e target do firmware.
- EBYTE E28-2G4M27S, opção JKS/SX1281 conforme registro de compra; 2,4 GHz, potência nominal reportada 27 dBm (~500 mW). Confirmar datasheet da variante, níveis lógicos, requisitos de corrente, pinagem, firmware ELRS e permissões regulatórias. Não usar potência máxima indiscriminadamente.
- Xbox USB é a única entrada principal selecionada; gimbals dedicados descartados no V1. Dock portátil separada adiada. Possibilidade de usar a mesma maleta conectada ao PC.
- Joystick analógico 2 eixos, encoder tipo rodinha de mouse e três teclas mecânicas são interface auxiliar; atribuições ainda a definir. Trackball descartada; chave de três posições descartada; joystick de cinco direções foi avaliado, não confirmado.
- Chave protegida (amarela escura), buzzer, barra de LED e iluminação interna; funções e lógica de segurança a validar. TFT de 3,5″ confirmado como display local; telas maiores/ultrawide avaliadas, não selecionadas por custo.

### Vídeo e computação

- Recepção digital OpenIPC/WFB-ng com adaptador EU2, via USB para notebook/PC ou eventual SBC; uso com celular discutido mas depende de driver/OTG/software.
- BL-M8812EU2 consta de carrinho fechado; role RX/TX e quantidade exata de unidades para ambos os lados devem ser confirmadas. 5,8 GHz foi opção selecionada no carrinho de vídeo; preferência anterior por 2,4 GHz discutida. Frequência e modo de transmissão finais não estão validados. Evitar interferência com ELRS 2,4 GHz; verificar bandas e antenas reais.
- Linux no notebook/SBC futuro para decodificação e exibição. Radxa (3W em conceito) avaliado, não confirmado como compra. Não tornar o Linux dependência do controle.
- Óculos FPV e segundo receptor/segunda visualização foram discutidos para expansão. Não são itens obrigatórios nesta fase.
- Monitor externo removível; notebook Samsung antigo desmontado, prata, aproximadamente 2012, CPU i3/i5 incerta. Placa-mãe e tela disponíveis, estado desconhecido. Conceito visual citava tela 13,3″ Samsung Series 5 Ultra (~294×166 mm), mas modelo real/pinagem e funcionamento da tela ainda precisam ser verificados. Controladora LCD depende do painel; não comprar sem part number. Reaproveitar placa-mãe pode aumentar consumo e não elimina os ESP32 dedicados.

## Mecânica e layout

- Maleta rígida preta, 250×200 mm; altura nominal 76 mm em compra/conceitos e 66 mm em discussão posterior. Medir dimensões úteis internas, especialmente altura, antes de cortar a base.
- Tampa própria, fechamento independente do monitor. Monitor externo removível, suporte articulado/engate rápido; conceito de inclinação 0–120° e HDMI + alimentação USB-C não validado.
- Base de acrílico transparente de 3 mm, tamanho útil preliminar ~194×128 mm (medir). Espaçadores M3 pretos; PCB perfurada preta; fiação organizada e módulos substituíveis.
- Layout conceitual: alimentação à esquerda, processamento no centro, RF à direita, afastamento entre antenas e cabos de sinal; projetar conectores externos USB-A/USB-C, antenas removíveis, fixação e ventilação.

## Energia

- Power bank foi fonte inicial escolhida; usuário deseja bateria interna posteriormente. Topologia final, capacidade, BMS e carregador não fechados.
- MP1584EN (5 unidades) e XL4015 (em carrinho) são conversores candidatos; verificar tensão de entrada/saída, capacidade térmica/corrente e ajustar antes de conectar cargas. MP1584 é buck, não eleva tensão.
- INA226 para monitoramento de corrente/tensão, verificar variante do shunt e faixa. Fusível, chave, proteção de inversão, conectores, trilhas/fios e carregamento devem ser dimensionados.
- Conceitos antigos mostram entrada 12–24 V e rails 5 V/3,3 V; isso não confirma uma implementação. Não misturar com alimentação USB 5 V do power bank sem arquitetura definida.
- Medir consumo de cada módulo em repouso e pico, particularmente RF, monitor e SBC. Autonomia de pior caso ainda não medida.

## Antenas

- Duas antenas compradas (3 dBi e 5 dBi conforme usuário); confirmar faixa, conectores, impedância e função antes de usar. Ganho informado não é medida.
- Direcional terrestre é opção futura para o vídeo; antena compacta no drone. Separar enlaces de controle e vídeo, medir interferência e desempenho.

## Módulo futuro: Antenna Tracker

**ADIADO por decisão expressa.** Guardar os dois motores e engrenagens pan/tilt da câmera FH8810, junto com cabos. Conceito: módulo externo removível que orienta antena direcional a partir do GPS/telemetria do drone. Torque, alimentação, posição, precisão e controle ainda não identificados. Não comprar peças nem desenvolver nesta fase.


---

<!-- docs/03-video.md -->

# 03 — Vídeo digital modular

## Requisitos e evolução

- FPV digital, latência suficientemente baixa para pilotagem, autonomia e massa reduzidas; filmagem também é desejada. H.265 (HEVC) é preferência por eficiência de banda, não requisito absoluto; H.264 pode ser usado em experiências.
- OpenIPC + WFB-ng escolhidos como caminho de referência. OpenIPC é firmware/ecossistema para hardware de câmera compatível; WFB-ng é transporte de vídeo/dados, não encoder. Compatibilidade depende de SoC/sensor/driver/placa e adaptador RF.
- Mario AIO, Thinker e BETAFPV P1 foram avaliados; unidades prontas acima de ~R$500 motivaram a opção DIY. Não comprar AIO por padrão.
- Dois fluxos de vídeo (pilotagem/estação, ou pilotagem/filmagem) foram discutidos. Não confundir dois fluxos codificados com duas câmeras físicas.
- Decisão atual: câmeras fisicamente intercambiáveis conforme finalidade, ou eventualmente seleção de duas câmeras compartilhando sistema de transmissão. Instalar duas câmeras simultâneas não foi aprovado. Troca física somente desenergizada. Gravação local é desejada, mas suporte microSD e throughput do hardware final ainda precisam ser comprovados.

## Alternativas

| Caminho | Papel atual | Limitações |
|---|---|---|
| SigmaStar SSC338Q + Sony IMX335 | Referência para vídeo FPV OpenIPC | Comprar só quando necessário; validar placa, sensor, drivers, lente e interfaces |
| Placa SSC30KQ + IMX335 | Alternativa econômica encontrada | Referência Anjoy MC-L12; confirmar SKU, firmware, modos de vídeo e interfaces |
| SSC338Q + IMX415 | Alternativa integrada | Referência Anjoy MC800S; não é compra aprovada |
| Módulo de câmera de iPhone | Pesquisa experimental com hardware existente | Sensor, interface, pinout, rails, driver, ISP e adaptação desconhecidos |
| Placa A10 inteira do iPhone | Avaliada, não priorizada | Massa, energia, acesso ao iOS e integração desfavoráveis |
| Fullhan FH8810 recuperado | Bancada experimental gratuita | H.264 apenas, OpenIPC não confirmado, latência real desconhecida |

Referências comerciais de planejamento anteriores: MC-L12 ~US$11 e MC800S ~US$24. Valores não revalidados; não são cotações finais nem recomendações de compra.

## Módulo óptico do iPhone

- Telefone antigo disponível, provável iPhone 7 Plus Rose Gold; modelo e sensor não confirmados. A pesquisa é física, sobre o módulo, e não usa o sistema do aparelho.
- Módulo traseiro removido/avaliado, proteção metálica solta relatada. Conservar lente, flex e contatos; evitar poeira/ESD.
- Objetivo: usar sensor existente com hardware próprio, investigar identificação, pinagem, alimentação, clocks, comunicação de controle, MIPI CSI-2 ou interface real, driver e integração ISP. MIPI não está confirmado para o módulo exato. OIS/AF podem requerer interfaces próprias.
- Não há driver funcional comprovado do módulo do iPhone para SSC338Q. Adaptador e instrumentos podem custar mais do que um IMX335 pronto; aprendizado é parte do valor. Orçamento experimental de R$50 foi sugestão anterior, não limite aprovado.
- Usuário decidiu priorizar compras da estrutura física do drone e pesquisa do iPhone em paralelo, antes de comprar IMX335; IMX335 permanece rota de referência.

## Rádio e recepção

EU2 / BL-M8812EU2 selecionado no contexto WFB-ng. Confirmar chipset, interfaces, drivers, número de módulos e bandas em cada ponta, alimentação e dissipação. Não pressupor que um único adaptador seja transmissor e receptor simultâneo ou que seja compatível com FH8810. Definir frequência final com análise de coexistência com ELRS 2,4 GHz. Testar em bancada, sem transmitir potência acima do permitido.

## Métricas a medir

- Latência ponta a ponta (sensor até display), não apenas ping; recuperação após perda de pacotes, jitter, estabilidade e qualidade.
- Resolução e FPS efetivos, bitrate, GOP, uso de encoder, gravação e compatibilidade com receptores.
- Consumo, temperatura, peso completo, alcance técnico em ambiente legal e seguro, interferência com controle.
- 1080p120 e 30–50 ms apareceram em propostas anteriores, não como requisitos definitivos nem capacidades comprovadas. Não anunciar no site como resultados.


---

<!-- docs/04-fh8810-lab.md -->

# 04 — FH8810-Lab: engenharia reversa de câmera IP

## Objetivo e estado

Câmera IP Wi-Fi PTZ genérica reaproveitada gratuitamente. O objetivo atual é aprender engenharia reversa, APIs, Linux embarcado, firmware, sensores e processamento de vídeo. Não é o transmissor definitivo do drone. Não há vídeo testado, porque o sensor está desconectado. Não há shell confirmado nem backup de flash concluído até este snapshot.

## Hardware

| Item | Informação | Confiança |
|---|---|---|
| Placa principal | YYF100 V1.1 | Leitura visual reportada; V1.3 era hipótese anterior, corrigida |
| SoC | Fullhan FH8810, U4 | Identificado nas fotos |
| CPU / RAM | ARM1176JZF-S, 64 MB DDR2 integrada | Informação de pesquisa anterior, revalidar datasheet |
| Encoder | H.264 por hardware; JPEG citado em datasheet | H.264 confirmado pela API; JPEG não testado |
| Placa óptica | B1731 / LT0135 V1.0 | Marcações reportadas; não são modelo do sensor |
| Sensor | CMOS, modelo e interface desconhecidos | Visível; identificação pendente |
| Memória flash | U5, provável SPI NOR | Modelo e capacidade ainda desconhecidos |
| Ethernet | RJ45, provável IP101GR PHY e LH16111SN magnéticos | Rede testada; CIs a confirmar |
| Wi-Fi | Módulo separado na placa e duas antenas | Chipset ainda desconhecido |
| UART | TX0/RX0, TX1/RX1, GND; marcações 5V e 1V8 | Serigrafia reportada; níveis UART não medidos |
| microSD | Slot presente | Armazenamento não testado |
| Periféricos | Motores pan/tilt, alto-falante, IR, lente e filtro IR-CUT, flex, conectores | Reaproveitáveis, funcionamento individual não testado |

A trava do conector FFC/FPC do sensor quebrou nas extremidades. Guardada separadamente; não colar nem forçar. Avaliar substituição/reparo apropriado antes de restaurar imagem.

## Alimentação e experimento de bancada

Fonte original não localizada. Placas/câmeras semelhantes e serigrafia indicavam 5 V; entrada nominal e polaridade do conector ainda não verificadas instrumentalmente. Foram encontradas fontes de 9 V/1 A, 12 V/3 A, 12 V/2 A e 6 V/450 mA. Apenas o plugue da fonte de 6 V encaixou; sua fonte NÃO foi usada para energizar a placa.

O usuário fabricou um cabo USB-A para plugue DC usando carregador USB 5 V/3 A e pedaço do cabo da fonte de 6 V. Um controle de ar-condicionado alimentado por pilhas, com interrupção de um contato por papel, serviu como teste de continuidade improvisado dos cabos desconectados. O teste indicou fio tracejado do plugue = centro, fio inscrito = contato externo. No cabo USB, rosa e branco foram associados respectivamente ao VBUS e GND pela orientação dos contatos adotada durante o teste. Não foi feita medição independente de tensão. A primeira solda do usuário permitiu o funcionamento da placa: LED vermelho constante, Ethernet, ping e HTTP. Isso não certifica a qualidade do cabo nem a alimentação nominal.

**Pendência de segurança:** emendas sem isolamento adequado, cabo fino e ausência de multímetro. Não repetir energização antes de corrigir essas condições e verificar alimentação. Não conectar UART sem identificar nível lógico. Não abrir fontes de rede elétrica. Não afirmar que o cabo está seguro só porque funcionou.

## Rede e firmware

- Notebook Windows com WSL; sem Ethernet física. Placa conectada ao roteador por RJ45; notebook acessa via Wi-Fi. PC principal desligado durante limpeza.
- Roteador apresentou dispositivo Ethernet, confirmado funcional pela interface HD-IPC. IP local real foi omitido desta documentação publicável; o operador pode obtê-lo na lista DHCP. Use variável `CAMERA_IP` nos scripts; exemplo documental `192.168.1.100` não é o IP real.
- Ping: 4 enviados, 4 recebidos, 0% perda; mínimo 3 ms, máximo 8 ms, média informada 4 ms, TTL 64 (compatível com Linux, não prova do OS). Isso mede rede, não latência de vídeo.
- Acesso administrativo web confirmado com credenciais padrão conhecidas pelo usuário; não incluí-las no site, logs públicos ou Git.
- Firmware HD-IPC `v170825.1030`, provável data 25/08/2017 10:30 pelo formato, não confirmada. Interface copyright 2015–2017. Ecossistema LiveYes provável.
- Sensor, motores, alto-falante, IR desconectados; antenas mantidas conectadas no teste. Firmware inicializa sem sensor.

### Portas TCP observadas

| Porta | Conexão | Interpretação |
|---:|---|---|
| 22 | Não | SSH não observado |
| 23 | Sim | Telnet provável; handshake e autenticação ainda não testados |
| 80 | Sim | HTTP confirmado |
| 443 | Sim | HTTPS possível; protocolo não testado |
| 554 | Não | RTSP nessa porta não observado; não prova ausência de RTSP |
| 8000 | Não | Serviço não observado |
| 8080 | Não | Serviço não observado |
| 8899 | Não | Serviço não observado; ONVIF ainda não descartado |

Manter a câmera em rede local isolada, sem exposição à internet; firmware antigo, Telnet provável e consultas sem autenticação são riscos.

## API PSIA/YG descoberta pelo DevTools

A aba Network, filtro Fetch/XHR, revelou `capabilities`, `VideoAudio.xml`, `0`, `Network.xml`, `interfacesByuserIP` e `PPPoE` (404 observado). Os nomes não confirmam métodos ou URLs completos além dos testados.

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/PSIA/YG/videoSetting/0` | 200 OK, configuração Main Stream |
| GET | `/PSIA/YG/videoSetting/0/capabilities` | 200 OK, capacidades |
| GET | `/PSIA/YG/videoSetting/1` | 200 OK, configuração Substream |
| GET | `/PSIA/YG/videoSetting/1/capabilities` | 200 OK, capacidades |

Consultas via `curl.exe` retornaram XML sem credenciais explícitas. Cabeçalhos observados: `HTTP/1.1 200 OK`, `Connection: keep-alive`, `X-Frame-Options: SAMEORIGIN`. Não foi testado se escritas exigem autenticação. Não confundir API com shell.

### Estado e limites declarados

| Parâmetro | Main (0) | Sub (1) |
|---|---:|---:|
| Resolução atual | 1280×720 | 640×360 |
| Resoluções declaradas | 1280×720, 720×576 (listas pareadas, a confirmar) | 720×576, 720×480, 640×480, 640×360, 528×384, 352×288, 352×240 (listas pareadas, a confirmar) |
| FPS atual | 15 | 15 |
| FPS permitido | 1–30 | 1–30 |
| Bitrate atual (Kbps) | 800 | 350 |
| Bitrate permitido (Kbps) | 256–8192 | 32–2048 |
| Controle | CBR/VBR | CBR/VBR |
| Qualidade atual e faixa | 5; 0–5 | 5; 0–5 |
| GOP atual e faixa | 50; 1–400 | 50; 1–400 |
| Codec | H.264 apenas | H.264 apenas |

Capacidade declarada, não medição. Perfil experimental proposto: 720p/30 FPS, CBR 2500 Kbps, GOP 10; não foi aplicado. H.265 não listado pelo encoder; transcodificar em terra não reduz banda já transmitida.

### Respostas XML originais (reformatadas, valores preservados)

Main configuração:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth>1280</videoResolutionWidth>
  <videoResolutionHeight>720</videoResolutionHeight>
  <VideoQualityControlType>CBR</VideoQualityControlType>
  <fixedQuality>5</fixedQuality>
  <maxFrameRate>15</maxFrameRate>
  <constantBitRate>800</constantBitRate>
  <videoCodecType>H.264</videoCodecType>
  <GovLength>50</GovLength>
</VideoSetting>
```
Main capacidades:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth opt="1280,720">1280</videoResolutionWidth>
  <videoResolutionHeight opt="720,576">720</videoResolutionHeight>
  <VideoQualityControlType opt="CBR,VBR">CBR</VideoQualityControlType>
  <fixedQuality opt="0,1,2,3,4,5">5</fixedQuality>
  <maxFrameRate min="1" max="30">15</maxFrameRate>
  <constantBitRate min="256" max="8192">800</constantBitRate>
  <videoCodecType opt="H.264">H.264</videoCodecType>
  <GovLength min="1" max="400">50</GovLength>
</VideoSetting>
```
Sub configuração:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth>640</videoResolutionWidth>
  <videoResolutionHeight>360</videoResolutionHeight>
  <VideoQualityControlType>CBR</VideoQualityControlType>
  <fixedQuality>5</fixedQuality>
  <maxFrameRate>15</maxFrameRate>
  <constantBitRate>350</constantBitRate>
  <videoCodecType>H.264</videoCodecType>
  <GovLength>50</GovLength>
</VideoSetting>
```
Sub capacidades:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth opt="720,720,640,640,528,352,352">640</videoResolutionWidth>
  <videoResolutionHeight opt="576,480,480,360,384,288,240">360</videoResolutionHeight>
  <VideoQualityControlType opt="CBR,VBR">CBR</VideoQualityControlType>
  <fixedQuality opt="0,1,2,3,4,5">5</fixedQuality>
  <maxFrameRate min="1" max="30">15</maxFrameRate>
  <constantBitRate min="32" max="2048">350</constantBitRate>
  <videoCodecType opt="H.264">H.264</videoCodecType>
  <GovLength min="1" max="400">50</GovLength>
</VideoSetting>
```

## Continuação técnica

Após adequar a bancada, confirmar serviço da porta 23 e solicitar credenciais autorizadas se necessário. Se houver shell, coletar informações somente leitura: `uname -a`, `/proc/cpuinfo`, `/proc/meminfo`, `/proc/mtd`, `/proc/cmdline`, `mount`, `df -h`, `ps`, `ls -la /`, `ls -la /dev`. Identificar kernel, BusyBox, processos, drivers, flash e bootloader. Não assumir comandos disponíveis. Planejar backup integral e validar hash/tamanho antes de qualquer escrita. Não atualizar firmware nem usar imagem de outra placa. Armazenar backup fora do Git público.

Desenvolvimento futuro: biblioteca própria para consultar capacidades/settings de ambos os canais, explorar protocolo de vídeo e logs, medir latência quando sensor for reparado. Alterações de configurações só após backup e autorização; não adivinhar método PUT/POST. Portar OpenIPC é tarefa avançada, não requisito atual; sem suporte oficial identificado para o FH8810. O agente pode registrar logs, scripts e documentação localmente.

## Referências de investigação (links citados em conversas anteriores; não reabertos neste snapshot)

- https://github.com/OpenIPC/ipctool — ferramenta de identificação de câmeras; compatibilidade FH8810 a verificar.
- https://www.cctvforum.com/topic/51615-fh8810-sc1145-bootstrap-image/ — relato FH8810/SC1145, console e backup; sensor e placa não necessariamente iguais.
- https://github.com/pingumacpenguin/FH86XX_Cameras/wiki — família Fullhan, principalmente FH8616; não prova suporte ao FH8810.
- https://github.com/TFyre/yi-outdoor-1080p-ptz — abordagem em outro SoC Fullhan; não usar firmware diretamente nesta câmera.
- https://github.com/OpenIPC — ecossistema de referência.


---

<!-- docs/05-inventario-orcamento.md -->

# 05 — Inventário, compras e orçamento

Valores em reais, registros históricos de dezembro de 2026. Não são cotações atuais. Os status refletem conversas, não comprovantes fiscais. Não somar cenários alternativos nem somar o subtotal do carrinho aos itens que já o compõem.

## Aeronave: seleção original (10–12/12)

| Item | Qtd. | Valor listado | Estado |
|---|---:|---:|---|
| HappyModel Crux35 | 1 | 85,61 | Selecionado |
| DarwinFPV 1504 3600KV | 4 | 234,76 (lote) | Selecionado |
| BETAFPV NEW Cube G4 2–4S 30A 3IN1 V1 | 1 | 317,99 | Selecionado |
| HQProp T3.5×2×3 | 20 | 61,51 (lote) | Selecionado |
| **Subtotal** | | **699,87** | Registro histórico |
| **Com impostos/fretes** | | **991,10** | Estimativa histórica |

Vídeo, GPS, baterias, carregador, fixações e outros complementos não incluídos nesse cenário.

Outro carrinho recuperado (14/12), ainda não comprovado como compra: motores R$257,56 antes de encargos / R$381,58 final; FC R$320,99 / R$393,22 final; hélices R$62,10 / R$113,43 final. Soma final dos três = R$888,23, sem frame. Não somar ao cenário R$991,10. Preços anteriores divergem porque são snapshots diferentes. Receptor dedicado, se necessário, está pendente. Um receptor BETAFPV SuperX ELRS Nano foi visualizado por R$172,15; não é seleção/compra confirmada. Motores HappyModel também foram visualizados, não substituem a seleção DarwinFPV.

## NETRUNNER: primeiras compras registradas

| Item | Qtd. | Valor (R$) |
|---|---:|---:|
| ESP32-S3 N16R8 Kit A com expansão | 1 | 63,63 |
| ESP32-WROOM-32 USB-C | 1 | 35,60 |
| EBYTE E28-2G4M27S JKS | 1 | 57,58 |
| Maleta rígida | 1 | 57,71 |
| MP1584EN | 5 | 21,74 |
| Espaçadores M3 | kit 200 | 26,53 |
| Chave protegida amarela | 1 | 17,83 |
| USB-A | 5 | 12,81 |
| Adaptador USB-C | 1 | 9,40 |
| Tubos termorretráteis | kit | 11,34 |
| **Total registrado** | | **314,17** |

O usuário informou não ter termorretrátil disponível durante o teste FH8810; compra registrada não equivale a material entregue/em mãos. Confirmar entregas antes de planejar montagem.

## Segundo carrinho NETRUNNER (fechado segundo usuário)

Valor total relatado R$465,00. Lista recuperada parcialmente: não é possível reconciliar cada linha com total sem comprovantes.

| Item | Referência de valor ou estado |
|---|---|
| BL-M8812EU2 | R$127,95–147,18 em estimativas; usuário relata ter pegado EU2 |
| TFT 3,5″ | R$71,47 |
| WS2812B | R$37,36 |
| INA226 | R$24,56 |
| PCB perfurada preta 7×9 | R$20,40 (5, carrinho anterior) |
| Suportes magnéticos | R$16,78 (8, carrinho anterior) |
| XL4015, JST, stick analógico, switches/keycaps, bornes, fios, buzzer | Presentes no relato de carrinho; preços/quantidades finais não recuperados |
| Antenas | 2 adquiridas conforme usuário: 3 dBi e 5 dBi; preço, faixa e entrega a confirmar |
| Encoder, 3 teclas, chave protegida, barra de LED | Escolhidos para interface; conferir itens exatos e evitar duplicação |

Acumulado registrado: R$314,17 + R$465,00 = **R$779,17**. Estimativa histórica do restante R$238–430; projeção do total da estação R$1.017,17–1.209,17. Não é orçamento final do sistema completo e não inclui os itens da aeronave acima.

Itens restantes/validar: bateria interna+BMS (se adotada), carregador, acrílico 3 mm, fusível, conector de carga, controladora LCD compatível e suportes. Power bank como opção inicial. Fios/jumpers 20–26 AWG foram adiados em um momento; conferir se incluídos depois. Ferro de solda comprado e usado; não há multímetro disponível. Capacitores e cabos pendentes conforme integração.

## Vídeo aéreo: cenários históricos, sem impostos/frete e sem receptor terrestre

| Cenário | SoC + sensor/lente | EU2 | Regulação | Antena | Cabos/dissipação | Subtotal |
|---|---:|---:|---:|---:|---:|---:|
| SSC30KQ + IMX335 | 65 | 65 | 15 | 20 | 20 | 185 |
| SSC338Q + IMX415 | 140 | 65 | 15 | 20 | 20 | 260 |
| AIO comercial | | | | | | ~500 ou mais |

Valores são apenas estimativas anteriores e a referência de R$65 para EU2 não bate com a referência do carrinho terrestre; conferir variante, função, quantidade e custo final antes de fechar compra. A câmera do iPhone é material existente, mas adaptador/driver/instrumentação não têm custo final conhecido. Não apresentar economia garantida. A bancada FH8810 foi iniciada sem compra específica adicional, reaproveitando carregador, cabo, câmera e ferramentas já existentes; custo incremental relatado R$0, não custo total de ferramentas.

## Estoque relevante para reaproveitamento

- Câmera PTZ FH8810 completa desmontada: placas, lente, IR-CUT, LEDs IR, motores e engrenagens, alto-falante, cabos/antenas, conectores e parafusos; não dessoldar enquanto for bancada funcional.
- iPhone antigo provável 7 Plus, módulo de câmera traseira; identificação e condição a confirmar.
- Notebook Samsung antigo desmontado, placa-mãe/tela/heatpipe/antenas Wi-Fi, estado desconhecido.
- Switch Multilaser RE105 5 portas, 5 V DC 600 mA (fonte não confirmada); mouse USB sem fio e dongle.
- Fontes 9 V/1 A, 12 V/3 A, 12 V/2 A e 6 V/450 mA; cabo da última sacrificado; carregador USB 5 V/3 A utilizado. Não usar fontes de tensão diferente na câmera. Adaptadores não devem ser presumidos existentes.
- Ferro de solda; álcool isopropílico 99,8%; ferramentas limitadas; não há multímetro. Não usar álcool no sensor exposto. Outros eletrônicos antigos existem, mas não são automaticamente parte deste projeto.

## Planilha futura

Registrar `id`, `subsistema`, `modelo/SKU`, `quantidade`, `status`, `preço unitário`, `frete/imposto`, `total`, `data`, `fornecedor`, `peso medido`, `tensão`, `corrente`, `evidência`, `pendências`. Usar estados: selecionado, carrinho, comprado, enviado, recebido, validado, descartado. Não inventar status nem tratar preço de lote como unitário.


---

<!-- docs/06-roadmap-testes.md -->

# 06 — Roadmap e validação

Sequência incremental proposta a partir das decisões atuais. O usuário deseja comprar a estrutura física do drone aos poucos, iniciar a fonte de bancada e a pesquisa de câmera reaproveitada antes de comprar IMX335, sem gastar agora no Antenna Tracker.

| Fase | Entrega | Critério de conclusão | Estado |
|---|---|---|---|
| 0 | Documentação GitHub e arquivos de contexto | Repositório/README/site reproduzíveis, fatos separados de hipóteses | Em preparação |
| 1 | Bancada de energia | Ferramentas e alimentação verificadas, cabos isolados e proteção | Pendente |
| 2 | FH8810-Lab | Mapeamento, identificação de serviços, shell/backup se possível | API HTTP e portas já testadas |
| 3 | Pesquisa de câmera iPhone | Modelo/sensor/interface identificados, viabilidade técnica e financeira | Inicial |
| 4 | Estrutura drone | Peças em mãos, massa medida, encaixes, FC/ESC/RX integrados | Seleção feita |
| 5 | NETRUNNER controle | Xbox via USB, comunicação S3/WROOM, ELRS testado e failsafe | Arquitetura selecionada |
| 6 | NETRUNNER energia/interface | Distribuição elétrica, TFT, controles auxiliares e autonomia | Componentes escolhidos |
| 7 | Vídeo digital | Solução compatível, transmissão em bancada e latência medida | Pendente |
| 8 | Integração e voo controlado | Testes de solo, alcance progressivo dentro de limites legais, autonomia/peso medidos | Pendente |
| 9 | Expansões | Monitor/removível, SBC/óculos, Antenna Tracker | Futuro; tracker explicitamente adiado |

Fases 2, 3, 4 e 5 podem evoluir em paralelo conforme disponibilidade de ferramentas e peças. Não condicionar o drone inteiro ao sucesso do FH8810 ou do iPhone.

## Matriz de testes

| Teste | Evidência necessária | Resultado atual |
|---|---|---|
| FH8810 energia e boot | LED, HTTP e rede; tensão/polaridade medida para bancada segura | LED e HTTP observados; verificação elétrica pendente |
| FH8810 API | GET de capacidades/settings de dois canais | Passou, HTTP 200 |
| FH8810 Telnet | Banner/protocolo e acesso autorizado | Porta aberta; sessão não realizada |
| FH8810 firmware | Backups com tamanho/hash e procedimento de recuperação | Pendente |
| FH8810 sensor | Conector reparado, modelo e frames efetivos | Pendente |
| Xbox host | Entradas estáveis, desconexão detectada | Pendente |
| ELRS TX/RX | Link, telemetria, failsafe, latência, configuração de potência legal | Pendente |
| Alimentação GCS | Tensões sob carga, consumo/pico, temperatura | Pendente |
| FC/ESC | Configuração, sentido de giro sem hélices, monitoramento | Pendente |
| Vídeo | Latência vidro-a-vidro, FPS, perda/jitter, consumo | Pendente |
| Massa | Balança com drone completo e cada bateria | Pendente |
| Autonomia | Perfil de voo controlado, energia utilizada, reserva | Pendente |
| Integração | Comportamento em perda separada de controle e vídeo | Pendente |

## Riscos e mitigação

- Elétrica: polaridade, curto, nível UART, reguladores, picos de RF; usar medição, isolamento, proteção e testes por etapa.
- RF: interferência, coexistência 2,4 GHz, antena incompatível, driver e potência; validar cada enlace separadamente e em conjunto. Consultar regras vigentes da ANATEL, ANAC e DECEA antes de operar, sem declarar autorização automática pelo peso.
- Software: firmware antigo vulnerável e sem suporte, API sem autenticação; isolar rede, evitar exposição WAN, não publicar credenciais/backups proprietários, não escrever flash sem backup.
- Mecânica: capacidade de fixação de baterias, peso do conjunto e suporte da tela; medir e conferir antes de fabricar peças.
- Custo: somar frete/imposto e componentes de integração; reavaliar experimental se mais caro que solução validada, sem desvalorizar aprendizado.
- Voo: validar armar/desarmar, failsafe, bateria, GPS e controle. Não operar longe ou sobre terceiros simplesmente por ter link de vídeo/controle. Metas de alcance e autonomia são aspiracionais.


---

<!-- docs/07-decisoes.md -->

# 07 — Histórico e decisões

Datas aproximadas do histórico recuperado, todas de dezembro de 2026. Nenhum item listado como decisão implica compra ou implementação.

| Data | Decisão / evento | Consequência |
|---|---|---|
| 10/12 | Crux35 3,5″, 1504 3600KV, Cube G4, HQProp, ELRS 2,4 GHz e vídeo digital | Plataforma definida; GPS incluído na intenção |
| 10–11/12 | OpenIPC/Mario AIO inicialmente avaliado; AIOs caros motivaram peças separadas | DIY, sensor + SoC + rádio externo |
| 11/12 | Reaproveitar módulo da câmera de iPhone antigo; A10 inteiro avaliado | Pesquisa de driver/pinagem, não depender da placa do telefone |
| 12–14/12 | NETRUNNER de estética cyberpunk assimétrica; arquitetura híbrida | Xbox USB + dois ESP32, ELRS dedicado, Linux separado |
| 12–14/12 | Maleta, acrílico, espaçadores, chave amarela, joystick, encoder, teclas e TFT 3,5″ | Layout modular, tela externa futura |
| 14–15/12 | Carrinhos da estação registrados, EU2 escolhido | Conferir entrega e variantes RF |
| 15/12 | IMX335/SSC338Q como referência OpenIPC; câmeras intercambiáveis | Priorizar pesquisa do iPhone antes de comprar IMX335; dois sensores simultâneos não aprovados |
| 15/12 | Comprar estrutura física gradualmente, fonte de bancada antes | Evitar comprometer orçamento com vídeo caro |
| 15/12 | Câmera Wi-Fi de segurança encontrada e desmontada | FH8810 + YYF100 V1.1; câmera experimental, H.264 apenas |
| 15/12 | Trava do flat quebrada; sistema óptico guardado | Reparo necessário antes de testar imagem |
| 15/12 | Antenna Tracker aceito e adiado | Guardar motores e engrenagens; não desenvolver agora |
| 15/12 | Cabo artesanal, primeira solda e boot bem-sucedido | Prova funcional inicial, isolamento/verificação elétrica pendentes |
| 15/12 | Rede via roteador; ping, HTTP, login administrativo | Firmware v170825.1030 identificado |
| 15/12 | DevTools/curl revelaram API PSIA/YG, dois canais | Limites de encoder registrados; nenhuma alteração persistente efetuada conforme conversa |
| 15/12 | Teste de portas: 23, 80 e 443 abertas | Próximo: confirmar Telnet e investigar firmware somente leitura |
| 15/12 | Migrar contexto para Codex e criar página GitHub | Este pacote é a entrega de transição |

## Opções descartadas ou adiadas

- AIO comercial de vídeo caro: não prioridade, reavaliar se DIY não compensar.
- Placa A10 inteira do iPhone: não priorizada para voo.
- Câmera FH8810 como vídeo definitivo: não priorizada após H.264 e ausência de OpenIPC identificado; bancada mantida.
- Gimbals próprios, trackball e chave de três posições: descartados no V1.
- Dock portátil separada, tela maior/ultrawide, SBC Radxa, óculos e Antenna Tracker: não fazem parte da etapa imediata.
- Bateria Li-ion específica, dupla câmera simultânea e seleção final de banda de vídeo: questões em aberto, não descarte definitivo.


---

<!-- docs/08-site-github.md -->

# 08 — Briefing para página GitHub

## Entrega desejada

Uma página de apresentação e documentação técnica do projeto FPV + NETRUNNER, construída pelo Codex no VS Code, com repositório organizado e site estático compatível com GitHub Pages. Nome final do repositório e do drone ainda não definidos; **NETRUNNER é o nome da estação**, não necessariamente da aeronave. Use título provisório `Projeto FPV / NETRUNNER` até decisão do usuário. Não criar repositório remoto ou publicar sem confirmar destino e visibilidade.

## Direção visual

Netrunner/cyberpunk técnico, fundo escuro, painéis assimétricos e estética de equipamento de campo, legibilidade acima de decoração. A interface deve ter personalidade, mas sem inventar logotipo, renders, fotos ou identidade definitiva. Diagramas técnicos, estados claros e tabelas responsivas. Sugestão visual (não decisão prévia): acentos âmbar e verde/ciano discretos, coerentes com chave amarela e eletrônica aparente. Priorizar contraste/acessibilidade, layout móvel, navegação por seções.

## Estrutura de conteúdo

- Home: conceito, objetivos, status geral e destaques técnicos com distinção entre metas e resultados.
- Drone: BOM, arquitetura, baterias, massa e autonomia a medir.
- NETRUNNER: controle, energia, layout, display, rádio e módulos futuros.
- Vídeo: OpenIPC, WFB-ng, opções de sensores, modularidade e pesquisa iPhone.
- FH8810 Lab: narrativa do reaproveitamento, primeiras conquistas, API XML e próximos experimentos; sanitizar dados sensíveis.
- Inventário e orçamento: cenários históricos e distinção comprado/carrinho/selecionado; ocultar valores se usuário preferir.
- Roadmap: fases, checklist de testes e changelog datado.
- Documentação: links aos Markdown do repositório.

## Implementação sugerida

Pode ser HTML/CSS/JS puro ou gerador estático simples. Escolher com justificativa; não exigir backend para ler documentação. Se usar Mermaid, garantir fallback textual. Usar caminhos relativos compatíveis com GitHub Pages de projeto e documentar como visualizar localmente, testar e publicar. Não incluir dependências desnecessárias. Não publicar dump de firmware nem credenciais. Imagens conceituais existentes poderão ser adicionadas pelo usuário posteriormente; usar placeholders rotulados ou diagramas próprios baseados nos documentos até que haja arquivos reais. Não copiar material de terceiros sem licença apropriada.

## Critérios de aceitação

- Site carrega localmente e funciona em viewport móvel/desktop.
- Links internos funcionam; sem erros de build ou console relevantes.
- Metas não aparecem como conquistas; exemplos de IP fictícios e credenciais ausentes.
- Não alegar que hardware foi montado, testado em voo, atingiu alcance ou que OpenIPC suporta FH8810.
- README explica estrutura, estágio atual e comandos de preview/deploy. Documentação não é substituída por marketing.
- Preservar AGENTS.md e fontes Markdown. Separar dados locais de conteúdo público.


---

<!-- PROMPT_CODEX.md -->

# Prompt para o Codex no VS Code

Estou continuando meu projeto pessoal de drone FPV digital e estação terrestre NETRUNNER. A pasta que você recebeu contém a documentação consolidada até 15/12/2026. Leia integralmente `AGENTS.md`, `README.md` e `docs/01-drone.md` a `docs/08-site-github.md` antes de agir.

Quero que você crie uma estrutura profissional de repositório e uma página/site estático para GitHub Pages apresentando e documentando o projeto. Não invente informações: o drone ainda está em fase de seleção/montagem gradual, a NETRUNNER tem componentes comprados mas integração pendente, e o FH8810-Lab é uma bancada experimental que já respondeu pela rede e API HTTP. O rastreador de antena é módulo futuro adiado.

1. Inspecione o workspace atual e preserve arquivos/código existentes. Não apague nem sobrescreva trabalho sem necessidade.
2. Organize a documentação, `AGENTS.md`, `README.md`, estrutura de assets e áreas técnicas futuras. Mantenha backups e logs privados fora do Git. Crie `.gitignore` adequado, sem excluir documentação.
3. Implemente um site responsivo com identidade Netrunner, navegação, diagramas, tabelas de componentes, estado do projeto, roadmap e changelog. Use os documentos fornecidos como fonte de verdade; diferencie decisão, compra, proposta e teste real. O nome da aeronave/repositório é provisório. Justifique a stack escolhida.
4. Valide o site localmente, links e build. Documente os comandos de preview e configuração GitHub Pages. Se houver necessidade de imagens, use diagramas ou placeholders explícitos; não invente fotografias do meu projeto.
5. Antes de publicar, faça uma revisão de privacidade e segurança, sem credenciais, IP local real, CID/QR/serial, dados pessoais ou firmware proprietário. Peça confirmação do nome do repositório, visibilidade e conta de destino antes de criar/publicar remotamente. Não invente URL de site.
6. Ao terminar, entregue resumo do que foi criado, estrutura dos arquivos, como testar, pendências e próximos passos. Não execute a investigação física da câmera durante a criação do site; ela é um trabalho posterior documentado.

O arquivo `AGENTS.md` é o contexto permanente para as próximas sessões. Atualize-o e os documentos quando novas descobertas forem confirmadas, preservando o histórico. Priorize uma solução simples, gratuita e fácil de modificar.
