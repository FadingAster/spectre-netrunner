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
