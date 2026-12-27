# 06 — Roadmap e validação

Sequência incremental proposta a partir das decisões atuais. O usuário deseja comprar a estrutura física do drone aos poucos, iniciar a fonte de bancada e desenvolver o vídeo FPV com a IMX335 em paralelo à pesquisa do módulo de iPhone para gravação local, sem gastar agora no Antenna Tracker.

| Fase | Entrega | Critério de conclusão | Estado |
|---|---|---|---|
| 0 | Documentação GitHub e arquivos de contexto | Repositório/README/site reproduzíveis, fatos separados de hipóteses | Em preparação |
| 1 | Bancada de energia | Ferramentas e alimentação verificadas, cabos isolados e proteção | Pendente. Multímetro emprestado disponível desde 22/12/2026; [roteiro do cabo](../tests/bancada-energia-cabo-fh8810.md) |
| 2 | FH8810-Lab | Mapeamento, identificação de serviços, shell/backup se possível | API HTTP e portas já testadas |
| 3 | Pesquisa de câmera iPhone para filmagem a bordo | Modelo/sensor/interface identificados, viabilidade técnica e financeira, processamento e gravação local validados | Inicial. Fora do Spectre por agora (18/12/2026). |
| 4 | Estrutura e montagem do Spectre | Peças identificadas e pesadas, CAD conferido, frame fabricado e FC/ESC/RX integrados conforme o [plano do Spectre](01-drone.md) | Frame próprio decidido. Seleção dos componentes de volume antes da geometria modular. |
| 5 | NETRUNNER controle | Xbox via USB, comunicação S3/WROOM, ELRS testado e failsafe | Arquitetura selecionada |
| 6 | NETRUNNER energia/interface | Distribuição elétrica, TFT, controles auxiliares e autonomia | Componentes escolhidos |
| 7 | Vídeo digital | Solução compatível, transmissão em bancada e latência medida | Pendente. Meta de 30 ms (investigar 15 ms); orçamento estimado e roteiro S0–S6 do celular em [09-spectre-sistema-embarcado.md](09-spectre-sistema-embarcado.md) (22/12/2026). S0 feito offline, sem aparelho; código do rádio (S2) pronto e testado no PC com rádio falso em 23/12/2026 |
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
| Vídeo | Latência vidro-a-vidro, FPS, perda/jitter, consumo | Pendente. Divisão por etapa, canal de comandos e rádio WFB-ng (com perda sorteada) testados só no PC; resolução de 1 ms exige o medidor de LED (PROPOSTA) |
| Filmagem local (adiada no Spectre) | Arquivos recuperáveis após o voo, comportamento na perda de alimentação, massa, consumo, temperatura e estabilidade do FPV simultâneo | Pendente |
| Massa | Balança com drone completo e cada bateria | Pendente |
| Autonomia | Perfil de voo controlado, energia utilizada, reserva | Pendente |
| Integração | Comportamento em perda separada de controle e vídeo | Pendente |

## Registro de voo e regras da ANAC (26/12/2026)

Lido no texto do [RBAC nº 100, Emenda 00](https://pergamum.anac.gov.br/arquivos/RBAC100EMD00.pdf), de junho de 2026. Não é consultoria jurídica: reler antes do primeiro voo. **Não conferidos:** Anatel, DECEA e por quanto tempo guardar os registros.

| Situação | O que o texto diz |
|---|---|
| Voo de lazer, até 120 m de altura, com o piloto ou um observador vendo o drone | Fica fora do RBAC 100 (100.1(d)) |
| Outros voos, como trabalho | Todo piloto precisa passar na prova teórica (100.13(b)). Segundo a [página da ANAC](https://www.gov.br/anac/pt-br/assuntos/regulados/aviacao-geral/drones/pilotos), a partir de 01/01/2027 |
| Registro de todos os voos | Obrigatório para o operador da categoria específica, salvo dispensa, ou certificada (100.19(d)). Nos outros casos, é bom hábito |
| Pilotar olhando a tela ou os óculos | O piloto não vê o drone direto: precisa de um observador que veja, sem binóculo (100.3) |
| Drone que voa sozinho | O piloto precisa poder intervir em qualquer fase do voo (100.19(c)) |

O [Diário de voo](../software/spectre-diario/README.md) guarda os campos do modelo da ANAC e gera o PDF. Se um dia o registro for obrigatório para o Spectre, confirmar com a ANAC se este formato é aceito.

## Riscos e mitigação

- Elétrica: polaridade, curto, nível UART, reguladores, picos de RF; usar medição, isolamento, proteção e testes por etapa.
- RF: interferência, coexistência 2,4 GHz, antena incompatível, driver e potência; validar cada enlace separadamente e em conjunto. Consultar regras vigentes da ANATEL, ANAC e DECEA antes de operar, sem declarar autorização automática pelo peso.
- Software: firmware antigo vulnerável e sem suporte, API sem autenticação; isolar rede, evitar exposição WAN, não publicar credenciais/backups proprietários, não escrever flash sem backup.
- Mecânica: capacidade de fixação de baterias, peso do conjunto e suporte da tela; medir e conferir antes de fabricar peças.
- Custo: somar frete/imposto e componentes de integração; reavaliar experimental se mais caro que solução validada, sem desvalorizar aprendizado.
- Voo: validar armar/desarmar, failsafe, bateria, GPS e controle. Não operar longe ou sobre terceiros simplesmente por ter link de vídeo/controle. Metas de alcance e autonomia são aspiracionais.
