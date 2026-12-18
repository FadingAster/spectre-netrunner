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
| 15/12 | Telnet (login de shell) e mapa da API confirmados; RTSP 8554 e DEV_MANAGE 6688 descobertos; API responde sem autenticação | Ferramenta somente leitura criada; próximo é shell autorizado após adequar bancada |
| 15/12 | Migrar contexto para Codex e criar página GitHub | Este pacote é a entrega de transição |
| 15/12 | Aeronave nomeada **Spectre**; repositório público; sem licença por ora; orçamento visível no site | Título do site `Spectre / NETRUNNER`; detalhe pessoal do iPhone retirado da documentação pública |
| 16/12 | **CONFIRMADO** pelo autor o desenho próprio do frame do Spectre em CAD | O Crux35 fica como referência histórica. A plataforma de 3,5″ segue como base da revisão. Corte CNC em carbono é a preferência inicial. Construção, dimensões e material serão fechados na revisão do CAD. [Plano do Spectre](01-drone.md) |
| 16/12 | **CONFIRMADO** pelo autor que 250 g é uma referência flexível para o Spectre | Um conjunto mais pesado pode ser considerado se preservar a manobrabilidade. Comparar as configurações pela massa completa e pela resposta com cada pack. [Plano do Spectre](01-drone.md) |
| 18/12 | **CONFIRMADO** pelo autor manter hélices de 3,5″, usar aros laterais abertos por cima e por baixo e suporte lateral da câmera com visão inferior livre | Comparar as geometrias do frame, o formato e a resistência dos braços e a posição das placas antes de escolher o desenho. O primeiro esboço X de 156 mm requer revisão de folgas e do nariz. [Estudo de geometrias e resistência](01-drone.md#geometrias-em-comparacao) |
| 18/12 | **CONFIRMADO** pelo autor o objetivo de usar IMX335 para FPV e o módulo do iPhone simultaneamente para gravação local | Atualiza a decisão de 15/12 sobre câmeras intercambiáveis. Prever dois encaixes no CAD e investigar processador, armazenamento, alimentação e massa do gravador. [Arquitetura de vídeo](03-video.md#arquitetura-de-pilotagem-e-filmagem) |
| 18/12 | **CONFIRMADO** pelo autor um host dedicado à câmera do iPhone | O host capturará o sensor e salvará os arquivos a bordo. Modelo e implementação a validar. OpenIPC/WFB-ng seguem na rota FPV da IMX335. |
| 18/12 | Autor indica processador Rockchip (interpretação do nome ditado) com interface MIPI para o gravador | Confirmar modelo, placa e compatibilidade elétrica e de software com o sensor reaproveitado. |

## Opções descartadas ou adiadas

- AIO comercial de vídeo caro: não prioridade, reavaliar se DIY não compensar.
- Placa A10 inteira do iPhone: não priorizada para voo.
- Câmera FH8810 como vídeo definitivo: não priorizada após H.264 e ausência de OpenIPC identificado; bancada mantida.
- Gimbals próprios, trackball e chave de três posições: descartados no V1.
- Dock portátil separada, tela maior/ultrawide, SBC Radxa, óculos e Antenna Tracker: não fazem parte da etapa imediata.
- Bateria Li-ion específica, implementação da gravação da segunda câmera e seleção final de banda de vídeo: questões em aberto.
