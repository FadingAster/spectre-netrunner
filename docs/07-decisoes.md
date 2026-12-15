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

## Opções descartadas ou adiadas

- AIO comercial de vídeo caro: não prioridade, reavaliar se DIY não compensar.
- Placa A10 inteira do iPhone: não priorizada para voo.
- Câmera FH8810 como vídeo definitivo: não priorizada após H.264 e ausência de OpenIPC identificado; bancada mantida.
- Gimbals próprios, trackball e chave de três posições: descartados no V1.
- Dock portátil separada, tela maior/ultrawide, SBC Radxa, óculos e Antenna Tracker: não fazem parte da etapa imediata.
- Bateria Li-ion específica, dupla câmera simultânea e seleção final de banda de vídeo: questões em aberto, não descarte definitivo.
