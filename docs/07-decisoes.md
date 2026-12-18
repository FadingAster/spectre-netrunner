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
| 18/12 | **CONFIRMADO** pelo autor o objetivo de usar IMX335 para FPV e o módulo do iPhone simultaneamente para gravação local | Atualiza a decisão de 15/12 sobre câmeras intercambiáveis. Prever dois encaixes no CAD e investigar processador, armazenamento, alimentação e massa do gravador. [Arquitetura de vídeo](03-video.md#arquitetura-de-pilotagem-e-filmagem) *Integração no Spectre adiada na mesma data (ver abaixo); o objetivo permanece.* |
| 18/12 | **CONFIRMADO** pelo autor um host dedicado à câmera do iPhone | O host capturará o sensor e salvará os arquivos a bordo. Modelo e implementação a validar. OpenIPC/WFB-ng seguem na rota FPV da IMX335. |
| 18/12 | Autor indica processador Rockchip (interpretação do nome ditado) com interface MIPI para o gravador | Confirmar modelo, placa e compatibilidade elétrica e de software com o sensor reaproveitado. |
| 18/12 | **ADIADO** pelo autor: câmera do iPhone, gravador e host saem do Spectre por agora, porque o desenvolvimento vai demorar muito mais que o resto | O frame, o balanço de massa e o plano de montagem consideram só o FPV com IMX335. A pesquisa do módulo segue em paralelo em [03-video.md](03-video.md), sem encaixe reservado no frame. O nariz modular permite acrescentar a segunda câmera depois. Modelo do host Rockchip ainda indefinido. |
| 18/12 | **CONFIRMADO** pelo autor: fechar os componentes que definem volumes (bateria de referência, placa de vídeo com IMX335 e lente, rádio de vídeo, GPS e alimentação do vídeo) antes de escolher a geometria | A geometria será dimensionada com os envelopes dos componentes selecionados. [Plano do Spectre](01-drone.md#decisoes-para-a-revisao) |
| 18/12 | **CONFIRMADO** pelo autor: modularidade como critério principal da geometria, com braços substituíveis, aros removíveis e nariz das câmeras como módulo único | Comparar as geometrias pela junta braço–corpo, pela fixação independente dos aros e pela interface frontal padronizada. Tamanho do frame livre: calcular a menor distância viável. [Modularidade](01-drone.md#modularidade) |
| 18/12 | **SELECIONADO** pelo autor: GPS Flywoo GM10 Nano V3.1, rádio de vídeo BL-M8812EU2 e placa de câmera SSC30KQ + IMX335 do AliExpress, escolhida pelo custo em vez da Thinker Base (SSC338Q) | A rota SSC30KQ exige compilar o firmware com o driver do EU2, regulador de 5 V dedicado (>3 A) e dissipação para o rádio. O desempenho de um núcleo com WFB-ng será testado em bancada; a SSC338Q fica como alternativa. Avaliar a Li-ion 4S junto com a LiPo. [Componentes selecionados](01-drone.md#componentes-selecionados-para-o-cad) *Placa substituída na mesma data, ver abaixo.* |
| 18/12 | **SELECIONADO** pelo autor: placa Anjoy MC800S (SSC338Q + IMX415), versão de 12 V com IR-cut e lente de 2,8 mm, R$ 392 antes de impostos, no lugar da SSC30KQ + IMX335 (R$ 275) | Dois núcleos reduzem o risco de desempenho com WFB-ng. Thinker Base indisponível: páginas da loja OpenIPC com erro 404 em 18/12/2026. A SSC30KQ fica como alternativa econômica. [Consequências](01-drone.md#consequencias-da-rota-mc800s-para-o-cad-e-a-bancada) |
| 18/12 | **CONFIRMADO** pelo autor: geometria **Wide X** para o Spectre | Motivos do autor: imagem livre para a câmera de FPV e, no futuro, para a do iPhone, e senso de direção claro no voo. Também atende à modularidade, com quatro braços independentes. Proporção e distância entre motores a fechar no CAD, a partir da estimativa preliminar (diagonal equivalente ~184 mm com aros, ~253 × 208 mm externos, cotas hipotéticas da MC800S e do nariz). [Dimensionamento](01-drone.md#dimensionamento-preliminar-18-12-2026) |
| 18/12 | **CONFIRMADO** pelo autor: baia de bateria para a LiPo 4S 850 mAh e para a Li-ion 18650 4S1P (~65 × 37 × 37 mm); rádio do carrinho é o BL-M8812EU2 | Lente grande-angular M12 de ~2,1 mm como PROPOSTA para depois. A lente de 2,8 mm da compra garante imagem na bancada. [Componentes](01-drone.md#componentes-selecionados-para-o-cad) |

## Opções descartadas ou adiadas

- AIO comercial de vídeo caro: não prioridade, reavaliar se DIY não compensar.
- Placa A10 inteira do iPhone: não priorizada para voo.
- Câmera FH8810 como vídeo definitivo: não priorizada após H.264 e ausência de OpenIPC identificado; bancada mantida.
- Gimbals próprios, trackball e chave de três posições: descartados no V1.
- Dock portátil separada, tela maior/ultrawide, SBC Radxa, óculos e Antenna Tracker: não fazem parte da etapa imediata.
- Câmera do iPhone e gravador a bordo no Spectre: adiados em 18/12/2026; pesquisa segue em paralelo.
- Walksnail Ascent Lite (kit de VTX e câmera, visto por R$ 265 antes de impostos): avaliado e descartado pelo autor em 18/12/2026. É um sistema fechado, sem DVR, com até 100 mW (FCC), receptor exclusivo Ascent e alimentação de 3–12,6 V. Mantida a rota OpenIPC. [Especificação da Caddx](https://en.caddxfpv.com.cn/support/lite-vtx.html) · [Review da fpvwiki](https://fpvwiki.co.uk/caddx-walksnail-ascent-lite-vtx)
- Bateria Li-ion específica, implementação da gravação da segunda câmera e seleção final de banda de vídeo: questões em aberto.
