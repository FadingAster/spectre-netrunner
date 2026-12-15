# 01 — Aeronave FPV

Nome da aeronave: **Spectre** (decisão do usuário, 15/12/2026). NETRUNNER continua sendo o nome da estação terrestre.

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
