# 03 — Vídeo digital modular

## Requisitos e evolução

- FPV digital, latência suficientemente baixa para pilotagem, autonomia e massa reduzidas; filmagem também é desejada. H.265 (HEVC) é preferência por eficiência de banda, não requisito absoluto; H.264 pode ser usado em experiências.
- OpenIPC + WFB-ng escolhidos como caminho de referência. OpenIPC é firmware/ecossistema para hardware de câmera compatível; WFB-ng é transporte de vídeo/dados, não encoder. Compatibilidade depende de SoC/sensor/driver/placa e adaptador RF.
- Mario AIO, Thinker e BETAFPV P1 foram avaliados; unidades prontas acima de ~R$500 motivaram a opção DIY. Não comprar AIO por padrão.
- Dois fluxos de vídeo (pilotagem/estação, ou pilotagem/filmagem) foram discutidos. Não confundir dois fluxos codificados com duas câmeras físicas.
- **CONFIRMADO · 18/12/2026.** O autor pretende usar a Sony IMX335 para pilotagem FPV ao vivo e, simultaneamente, reaproveitar o módulo de câmera do iPhone para filmagem gravada a bordo, com recuperação dos arquivos após o voo. A gravação extra dispensa transmissão de vídeo em tempo real. Esta decisão atualiza o plano anterior de câmeras intercambiáveis. A implementação da segunda câmera permanece experimental.

## Candidata: placa IMX335 de 19 × 19 mm (20/12/2026)

**PROPOSTA**, a conferir com o vendedor. Anúncios do AliExpress mostram uma placa OpenIPC com SSC338Q ou SSC30KQ e IMX335, de 19 × 19 mm, [uma delas com gravação em cartão SD](https://www.aliexpress.us/item/3256809593514256.html). Se confirmada, é bem menor que a MC800S (38 × 38 mm) e diminuiria o nariz.

- **Quadros por segundo:** a [OpenFPV](https://openfpv.com.ua/en/hardware/vtx/sigmastar-ssc30kq) lista, para SSC30KQ + IMX335, 1920 × 1080 a 60 fps e 1280 × 720 a 120 fps, com atraso de ~60 ms em 720p a 60 fps. São valores da página, não medidos aqui.
- **Preço:** resultados de busca entre ~US$ 22 e US$ 127, sem saber a que variante cada um se refere. As páginas não abriram para conferência.
- **SUPERADO no mesmo dia:** o autor encontrou a versão de 19 × 19 mm por R$ 800 a 900, e a de 38 × 38 mm com SSC30KQ a partir de R$ 300. A pequena sai por preço. A MC800S continuava selecionada naquele momento.
- **Risco da SSC30KQ:** a página do [OpenIPC](https://openipc.org/cameras/vendors/sigmastar/socs/ssc30kq) diz que o WFB mal roda no núcleo único dela. Os 720p a 120 fps da OpenFPV não foram confirmados com o rádio em uso.
- **Conferir:** versão com SSC338Q (dois núcleos), o que mede 19 × 19 mm, sensor e lente incluídos, tensão, USB para o EU2, comprimento do flat e qualidade da gravação no cartão.

## Estudo: placa e câmeras de um Xiaomi 12 no lugar da MC800S (20/12/2026)

**PROPOSTA** do autor: comprar um Xiaomi 12 usado (~R$ 650, valor informado), retirar a tela, alimentar a placa pela bateria do drone, pilotar pela grande-angular e gravar pela câmera principal. **Nada foi comprado.** Ver a decisão abaixo.

**SELECIONADO** pelo autor (20/12/2026): **Xiaomi 12 Pro**, para pilotar e filmar, assumindo o risco de a rota precisar de mais desenvolvimento. A MC800S passa a plano B. Ordem de trabalho (**PROPOSTA**): testar o aparelho inteiro, pedir o desbloqueio, medir atraso e calor ainda montado e só então desmontar, pesar e redesenhar o nariz.

**COMPRADO/REGISTRADO** (21/12/2026, informado pelo autor): Xiaomi 12 Pro usado, aguardando entrega. Valor final confirmado: 3 × R$ 231 = R$ 693 (R$ 650 do celular + R$ 43 da garantia). O IMEI e os dados do vendedor não entram no repositório.

- **A favor:** o Xiaomi 12 tem [suporte oficial do LineageOS](https://wiki.lineageos.org/devices/cupid/). Uma [placa de Mi 8 já voou sem tela](https://circuitdigest.com/news/a-23-used-phones-motherboard-becomes-the-4g-video-and-control-link-for-this-rc-plane) num aeromodelo, com modificação do sistema e 400–500 ms de atraso pelo 4G.
- **Atraso:** não foi encontrada medição de celular com Android transmitindo por WFB-ng. Um [projeto de FPV entre dois celulares](https://github.com/rtyfghvbnlndl/DualPhoneFPV) relata ~146 ms em 720p30. O [OpenIPC](https://openipc.org/low-latency) declara cerca de 30 ms em hardware compatível. São valores dos próprios projetos.
- **Sensores identificados** pela [lista de arquivos do LineageOS](https://github.com/LineageOS/android_device_xiaomi_cupid): grande-angular OmniVision OV13B10 e principal Sony IMX766 (há também arquivos para o IMX707).
- **Modos de fábrica** (leitura offline das tabelas de modos dos arquivos de câmera do aparelho, em 20/12/2026; não medido em um aparelho):

| Câmera | Modos |
|---|---|
| Grande-angular OV13B10 | 4208 × 3120 e 4208 × 2368 a 30 fps; 2104 × 1560 a 60 fps; 3296 × 2472 a 24 fps (calculado) |
| Principal IMX766 | 4096 × 2304 a 60 fps; 1920 × 1080 a 120 e a 240 fps |

- **1080p a 120 fps na grande-angular:** não existe entre os modos de fábrica. O relato do autor combina com a câmera principal.
- **Limite com o sensor reprogramado (ESTIMATIVA):** o OV13B10 lê ~95 mil linhas por segundo nos modos encontrados. Isso daria 1080 linhas a ~86 fps, ~766 a 120 fps e ~370 a 240 fps. O [driver do Linux](https://github.com/torvalds/linux/blob/master/drivers/media/i2c/ov13b10.c) traz 1364 × 768 a 120 fps, usando ~66% da largura do sensor.
- **CONFIRMADO** pelo autor (20/12/2026): se a rota do Xiaomi 12 seguir, a grande-angular pilota em 720p a 120 fps. O ponto de partida é o modo de 1364 × 768 do driver do Linux. Esse modo não vem no aparelho e colocá-lo é **HIPÓTESE** a testar, com 60 fps de fábrica como reserva.
- **Rádio:** o [devourer](https://github.com/OpenIPC/devourer), do OpenIPC, informa transmissão com o BL-M8812EU2 (47–51 Mbps em 5 GHz) e funcionamento no Android sem root. Não foi encontrado exemplo de um celular como transmissor de vídeo com ele.
- **Onde fica o atraso:** no projeto DualPhoneFPV, o trecho da câmera ao codificador domina, e o total equivale a ~4,4 quadros a 30 fps. Mantida essa proporção, seriam ~75 ms a 60 fps e ~40 ms a 120 fps. **HIPÓTESE:** parte do atraso é fixa e não cai com os quadros.
- **Trocar o Android por Linux:** o suporte às câmeras desse chip (SM8450) ainda [não está no Linux oficial](https://github.com/omnipha/linux-qualcomm-sm8450/issues/25). Um [projeto com outro aparelho](https://github.com/aaronsb/sm-x800-linux/issues/27) já captura imagem bruta.
  - **Atualizado em 26/12/2026 (lido no código e nos textos dos projetos, nada testado aqui):** as câmeras já funcionam em versões não oficiais. O [porte do Xiaomi 12S Pro](https://github.com/menglilongxia/xiaomi-12s-pro-kali-linux) (Snapdragon 8+ Gen 1) traz um driver da IMX707 e declara 45 a 50 fps nela e 31 fps na S5KJN1. O [porte do realme GT 2 Pro](https://github.com/omnipha/linux-qualcomm-sm8450) (SM8450) captura fotos com a S5KJN1.
  - **Compressor de vídeo em Linux puro:** no porte do 12S Pro ele vem desligado, porque reiniciava o aparelho. Outros projetos já resolveram, em versões não oficiais e só em aparelhos com o Snapdragon 8+ Gen 1 (SM8475): o autor do [porte do Xiaomi Pad 6 Pro](https://github.com/Seeker0472/liuqin-nixos) relata 1800 quadros H.265 em 1080p60, e o do [ASUS Zenfone 9](https://github.com/denialwm/linux-perpetua/pull/206), H.264 em 1080p. A causa era uma área de memória protegida que o firmware exige. O [porte do 12T Pro](https://github.com/royka1/linux-diting/commit/6f0f90966bf1cc6e18b0fb28e8c32fe7f3796e49) também traz a correção.
  - **HIPÓTESE:** a mesma correção serve no 12 Pro (SM8450), que tem o mesmo bloco de vídeo. Não foi encontrado teste nele, nem um porte dele com câmera e compressor juntos. A correção fica no kernel, então exige o bootloader desbloqueado. No Android de fábrica o compressor já funciona e nada disso é necessário.
- **Pendente:** uso das duas câmeras ao mesmo tempo, partida sem tela, alimentação sem a bateria original, calor, massa da placa e um nariz novo.
- **Alternativa: Xiaomi 12 Pro** (encontrado pelo autor em 20/12/2026 por R$ 650, não comprado; segundo o autor, versão global com Snapdragon 8 Gen 1, linha verde na tela, toque e câmeras funcionando). Pesa 205 g inteiro, com grande-angular de 50 MP e 115° e [principal IMX707](https://www.mi.com/global/xiaomi-12-pro/specs). Os arquivos de câmera do aparelho indicam a grande-angular Samsung JN1, com até 60 fps de fábrica e sem modo de 120. A [Samsung](https://semiconductor.samsung.com/image-sensor/mobile-image-sensor/isocell-jn1/) anuncia 1080p a 240 fps para esse sensor, o que deixa 120 fps dentro do anunciado. Falta a tabela de registradores desse modo: o [driver do Linux](https://github.com/torvalds/linux/blob/master/drivers/media/i2c/s5kjn1.c) só traz 4080 × 3072 a 30 fps e 8160 × 6144 a 10 fps.
- **Condição de compra:** versão global ou bootloader já desbloqueado. Segundo um [guia que resume as regras da Xiaomi](https://droid-developers.com/bootloader-unlock-xiaomi/), aparelhos da China continental não entram no desbloqueio oficial.
- **Próximo passo (PROPOSTA):** medir o atraso com um celular que o autor já tenha, transmitindo por Wi-Fi de 5 GHz ao computador, antes de qualquer compra.

### O que fica do Xiaomi 12 Pro e onde vai (20/12/2026)

**ESTIMATIVA**, sem nada medido no aparelho. O tamanho da placa saiu das fotos; o peso não foi encontrado.

- **Encontrado:** aparelho de 163,6 × 74,6 × 8,16 mm e 205 g. Grande-angular e teleobjetiva são módulos separados, de [3 g cada](https://www.fixshop.eu/spare-parts-xiaomi-others-xiaomi-12-pro-2201122c-2201122g/xiaomi-12-pro-2201122c-2201122g-rear-camera-module-50mp-uw-41020000bh5y-genuine-service-pack/) segundo uma loja de peças. Bateria BP45 de 87 × 62 × 4 mm e 55 g em um [anúncio](https://www.amazon.in/Voopick-Original%C2%AE-2201122C-2201122G-Warranty/dp/B0DHNFWLFY). A placa fica em cima, a bateria no meio e uma placa pequena, com o USB, embaixo ([desmontagem](https://vrm24.com/instructions/how-to-disassemble-xiaomi-12-pro)).
- **Tamanho da placa:** ~68 × 46 mm, medido nas [fotos da desmontagem](https://vrm24.com/instructions/how-to-disassemble-xiaomi-12-pro) usando a largura do aparelho como escala (erro estimado de ~2 mm). Tem recortes grandes para as câmeras e o alto-falante, que não podem virar apoio. Câmera principal: ~22 × 20 mm; as outras duas, ~11 × 11 mm e ~9 × 9 mm. A grande-angular é a de ~9 × 9 mm e a teleobjetiva é a de ~11 × 11 mm (**OBSERVADO** em 25/12/2026, só em foto de loja; ver "Flat"). **Busca de 21/12/2026:** Xiaomi e lojas de peça não publicam as medidas dos módulos; só a massa de ~3 g da grande-angular e da teleobjetiva. As medidas acima continuam por foto (erro de ~2 mm) e as profundidades usadas no CAD (8 mm na principal, 6 mm na grande-angular) são HIPÓTESE: medir com paquímetro quando o celular chegar ([roteiro](../tests/celular-12pro-chegada.md)). **Peso:** 15 a 30 g (**HIPÓTESE**).
- **Fica:** placa principal, grande-angular, câmera principal, placa do USB e o cabo dela, botão de ligar e, até prova em contrário, a plaquinha de proteção da bateria.
- **Sai:** tela, moldura de metal, tampa, células da bateria, carga sem fio, alto-falantes, motor de vibração e leitor de digital. Teleobjetiva e câmera frontal saem só se o sistema ligar sem elas.
- **Entra:** dissipador, regulador de ~4 V e suporte. A câmara de vapor sai com a moldura.
- **Massa:** o conjunto ficaria em ~40 a 70 g, contra ~37 g da MC800S com o regulador de 12 V. Drone de ~275 a 305 g, contra ~271 g da rev. K.
- **Lugar (PROPOSTA):** placa deitada no comprimento, acima da Cube e deslocada para a frente, com as duas câmeras num nariz pequeno. O corpo subiria ~8 a 10 mm. Na [rev. L do frame](01-drone.md#frame-adaptado-a-placa-do-xiaomi-12-pro-rev-l-20-12-2026) (estudo, 20/12/2026), a placa ficou centrada entre as hélices, o corpo subiu 5 mm e as câmeras foram em pé num nariz de TPU. Pela conta de `scripts/spectre-placa-celular.mjs`, uma placa de 50 × 70 mm nessa posição praticamente não cobre as hélices.
- **Flat:** quanto mais à frente a placa, menor o prolongamento, de ~2 a 4 cm. Nas fotos, as câmeras ficam coladas à placa, com flats de poucos milímetros, então os originais **não alcançam** o nariz. Da borda da câmera à ponta do conector são ~6 mm nas três. Conectores de ~0,35 mm de passo: 34 contatos na principal, 30 na de ~11 × 11 mm e 24 na de ~9 × 9 mm, contados na foto. **OBSERVADO** em 25/12/2026: as fotos das peças avulsas, vendidas com o nome de cada câmera, dão 34 na principal, 30 na teleobjetiva e **24 na [grande-angular](https://acc.4phones.eu/products/xiaomi-12-pro-2201122g-back-camera-module-50mp-ultrawide)**. Conferir no aparelho. O passo pode ser 0,35 ou 0,4 mm: a foto não tem escala para separar os dois. *(Superado em 29/12/2026: medido em 0,35 mm, ver "Passo medido na placa" abaixo.)* **PROPOSTA:** flat prolongador com macho numa ponta e fêmea na outra, sem cortar o original, com impedância controlada. Não foi encontrado um feito para este modelo. Um fabricante de Shenzhen anuncia prolongadores genéricos, macho e fêmea, de [24, 30, 34, 40 e 60 vias com passo de 0,35 ou 0,4 mm](https://www.alibaba.com/product-detail/24-30-34-40-60P-camera_1601243050814.html), com amostra em [outro anúncio dele](https://www.alibaba.com/product-detail/BTB-Male-Female-Cable-0-35_1601147543586.html). Modelo do conector, altura e impedância não informados: mesma contagem não garante encaixe. Para iPhone existem [prolongadores de teste](https://www.sunsky-online.com/p/EDA006497705/For-iPhone-12-12-Pro-Rear-Camera-Extension-Test-Flex-Cable.htm). **CONFIRMADO** pelo autor (25/12/2026): tentar primeiro esse genérico; sob medida só se não encaixar. **Anúncios relidos em 25/12/2026:** mínimo de 100 peças, amostra de 30 vias por R$ 57,87 sem frete nem imposto, comprimento sob medida. Não citam o 12 Pro, o modelo do conector, a altura nem impedância controlada.
  - **Conector (informado pelo autor em 29/12/2026):** marca LCN (Linkconn), série 0508. **OBSERVADO** na [foto da grande-angular](https://shop.headlane.co.uk/shop/product/xiaomi-12-pro-rear-50mp-camera-module-ultra-wide-angle-41020000bh5y-26226): "LCN" gravado dentro do conector, 2 × 12 contatos. Na [principal](https://shop.headlane.co.uk/shop/product/xiaomi-12-pro-rear-50mp-main-camera-module-56000l00l200-26138), 2 × 17, sem marca legível. As duas câmeras trazem o lado macho. A série não vem gravada; ver a conferência por foto abaixo.
  - **Ficha da série (CATÁLOGO):** passo de 0,35 mm, 0,7 mm de altura encaixado e 2,2 mm de largura. Machos [BAM92-24073-0508](https://en.linkconn.com/products_details/98.html) (5,83 mm de comprimento) e [BAM92-34073-0508](https://en.linkconn.com/products_details/102.html) (7,58 mm); fêmeas BAF92-24073-0508 e [BAF92-34073-0508](https://en.linkconn.com/products_details/103.html). Cada contato leva até 0,3 A. A ficha dá 5 A para o contato de alimentação, que parece ser a aba metálica das pontas (**HIPÓTESE**): o cabo precisa ligar as abas também.
  - **Conferência por foto (29/12/2026):** nas fotos de frente da 4phones, de 3000 px, lê-se "LCN 1C" na [principal](https://acc.4phones.eu/products/xiaomi-12-pro-2201122g-back-camera-module-50mp-wide), no mesmo lugar em que o desenho da série 0508 traz "LCN 1A". As proporções foram comparadas com os desenhos da LCN, usando o passo de 0,35 mm como escala:

    | Medida | Grande-angular, foto | Principal, foto | Desenho 0508 | Desenho 050701 |
    |---|---:|---:|---:|---:|
    | Comprimento | ~5,86 mm | ~7,63 mm | 5,83 e 7,58 mm | 5,83 mm (sem 34 vias) |
    | Largura do corpo | ~1,30 mm | ~1,28 mm | 1,30 mm | 1,04 mm |
    | Ponta a ponta das trilhas de solda | ~2,46 mm | ~2,43 mm | 2,40 mm | 2,20 mm |

    O modelo de 0,4 mm da LCN ([BAM04-24083-0500](https://en.linkconn.com/products_details/74.html)) tem pontas de plástico; nas duas câmeras elas são de metal. **OBSERVADO:** marca LCN nas duas e proporções da série 0508. Na de 24, é o único do catálogo consultado que bate. Na de 34 resta um rival, o [BAM92-34083-0515](https://en.linkconn.com/products_details/86.html), de 0,35 mm, 0,8 mm de altura e descontinuado, sem desenho no site: a foto de frente não mostra a altura.
  - **Passo medido na placa (29/12/2026):** a [foto do passo 17 do guia da VRM24](https://vrm24.com/instructions/how-to-disassemble-xiaomi-12-pro) mostra a placa do 2201122G com os três conectores à mostra e o celular inteiro na largura. Régua: os [74,6 mm de largura](https://www.mi.com/global/product/xiaomi-12-pro/specs/) publicados pela Xiaomi, que ocupam 1.588 px.

    | Câmera | Contatos na placa | Passo na foto | Passo calculado | Se fosse 0,4 mm |
    |---|---:|---:|---:|---:|
    | Principal | 2 × 17 = 34 | 7,61 px | ~0,357 mm | 8,51 px |
    | Teleobjetiva | 2 × 15 = 30 | 7,61 px | ~0,357 mm | 8,51 px |
    | Grande-angular | 2 × 12 = 24 | 7,61 a 7,69 px | ~0,357 a 0,361 mm | 8,51 px |

    **OBSERVADO:** os três têm o mesmo passo, a 2 a 3% de 0,35 mm e a ~10% de 0,4 mm, que fica descartado. O catálogo da LCN tem a série 0508, de 0,35 mm, também em [30 vias](https://en.linkconn.com/products_details/101.html). É medida por foto: fecha o passo, não a altura do encaixe.
  - **Outros caminhos sem o celular:** o [esquema elétrico do 12 Pro](https://notebookschematics.com/xiaomi-mi-12-pro-schematic-silkscreen/), vendido por US$ 5,75 em site de terceiros. O anúncio não mostra se o modelo do conector aparece, e a origem do arquivo não é oficial.
  - **Teste com o celular na mão:** do centro do primeiro ao do último contato de uma fileira, 3,85 mm na de 24 e 5,6 mm na de 34. Se der 4,4 e 6,4 mm, o passo é 0,4 mm e a série é outra.
  - **Cabo pronto:** nenhum de 24 ou 34 vias achado no AliExpress em 29/12/2026, nem para o 12S Pro. Conectores avulsos: [fêmea de 24](https://pt.aliexpress.com/item/1005012721630225.html), R$ 12,79 mais R$ 30,13 de frete; [100 fêmeas de 34](https://pt.aliexpress.com/item/1005012547181392.html), R$ 129,59; 10 machos de 34, R$ 21,12. O macho de 24 não apareceu no AliExpress nem no Alibaba. No [OEMsTrade](https://www.oemstrade.com/search/BAM92-24073-0508), um distribuidor lista estoque dele, só por cotação e para fabricantes. A JLCPCB mostra os quatro com estoque zero: aceita encomenda só da fêmea de 24 (mínimo de 441, US$ 8,69); os outros três o cliente teria de enviar.
  - **Cabo de outro Xiaomi que pode servir (29/12/2026):** existe quem fabrique extensão de câmera pronta, por modelo de celular. O [anúncio no 1688](https://detail.1688.com/offer/1023437442766.html) para Xiaomi 11 a 15 lista 73 opções. **Não há 12 Pro**, mas há Xiaomi 12:
    - traseira: 6,5 cm ¥15, 10 cm ¥25, 18 cm ¥40;
    - frontal: 6,5 cm ¥15, 10 cm ¥25.

    **OBSERVADO** nas fotos da 4phones: a [principal do Xiaomi 12](https://acc.4phones.eu/products/xiaomi-12-2201123g-back-camera-50-mp-wide-original) tem 2 × 17 contatos, pontas de metal, ~7,7 mm de comprimento e gravação do mesmo formato e no mesmo lugar da principal do 12 Pro. A [frontal](https://acc.4phones.eu/products/xiaomi-12-2201123g-12-pro-2201122g-front-camera-module-32mp-wide), que é a mesma peça no 12 e no 12 Pro, tem 2 × 12 contatos, pontas de metal, ~5,8 mm de comprimento e ~2,5 mm entre as pontas das trilhas, como a grande-angular. **HIPÓTESE:** o cabo da traseira do 12 serve na principal, e o da frontal serve na grande-angular.

    **Antes de comprar, confirmar com o vendedor:** se todos os contatos passam direto, um a um, sem terras unidos entre si (a pinagem do 12 Pro pode ser outra, e uma união errada daria curto); se as abas das pontas estão ligadas; e se o "traseira" do Xiaomi 12 é a principal. O anúncio declara uma camada, sem controle de impedância, sem blindagem e sem teste: pode falhar em resolução ou taxa alta, e vale ao menos para provar na bancada. O 1688 não envia ao Brasil. Um [anúncio no Alibaba](https://www.alibaba.com/product-detail/FPC-Camera-s-Front-and-Rear_1601961667805.html) usa as mesmas fotos, a partir de 1 peça, R$ 17,47 mais frete, mas nas opções só mostra 30 vias: é preciso pedir pelo modelo do celular.
  - **Soldar em casa (PROPOSTA, plano B):** o ferro sozinho não serve para 0,35 mm. Falta estação de ar quente (~R$ 235 a 245), pasta de solda (~R$ 16 a 36) e microscópio (~R$ 75 a 215), preços do AliExpress em 29/12/2026. Usar estêncil, pedido junto com a placa, e pasta comum de 183 °C: a de 138 °C é mais quebradiça, ruim com vibração. Treinar com conectores de sobra e medir cada via, de ponta a ponta e entre vizinhas, antes de ligar no celular.
  - **PROPOSTA:** desenhar os dois cabos como placa flexível e mandar fabricar já montada: fêmea do lado da câmera, macho do lado da placa, ~120 mm, ligação 1:1 com as abas. A JLCPCB [monta placa flexível](https://jlcpcb.com/help/article/PCB-assembly-faqs), a partir de 2 peças, e 0,35 mm é o limite dela. Não controla impedância e mostra estoque zero dos conectores de 34. Desenhar só depois de medir os conectores.
  - **Preço (ESTIMATIVA, 29/12/2026):** calculadora e [tabela](https://jlcpcb.com/help/article/pcb-assembly-price) da JLCPCB, 5 chapas com os dois cabos, blindagem e reforço. Dólar a R$ 5,77, imposto de 60% sobre produto e frete mais ICMS de 17%, regra da [Receita](https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/preciso-pagar-impostos-nas-compras-internacionais/quanto-pagarei-de-imposto) para loja fora do Remessa Conforme. Não confirmado se a JLCPCB participa.
    - **Já montado:** placa US$ 52,69, montagem ~US$ 101 a 135 e frete US$ 34,19. Com imposto, **~R$ 2100 a 2450**, fora os conectores. A montagem só tem preço fechado depois de enviar o desenho.
    - **Só a placa, para soldar aqui:** US$ 52,69 mais US$ 7,73 de frete. Com imposto, **~R$ 670**, mais ~R$ 190 de conectores e a solda, sem preço. Falta achar o macho de 24.
    - **Fabricante de cabos de câmera:** só há a referência da amostra de 30 vias, R$ 57,87 sem frete nem imposto. **PROPOSTA:** é o primeiro caminho a tentar.
  - **Extensores genéricos:** o [anunciado "para Xiaomi 11 a 14"](https://www.alibaba.com/product-detail/FPC-Camera-s-Front-and-Rear_1601961667805.html), R$ 17,47, só tem opção de 30 vias, e a peça da foto traz "0.4-30P": essa opção **não serve** nas duas câmeras. As outras opções do mesmo tipo de cabo estão em "Cabo de outro Xiaomi que pode servir", abaixo.
- **Câmara de vapor:** ~2.900 mm² segundo a [Xiaomi](https://www.mi.com/ng/product/xiaomi-12-pro/). Fica na moldura do meio, sob a placa e a bateria. **HIPÓTESE:** pode ser reaproveitada se sair inteira, sem dobrar nem furar. Plano B: chapa fina de cobre ou dissipador de alumínio. Não ligar a placa por muito tempo sem um dos dois.
  - **21/12/2026, pelas fotos de uma desmontagem em vídeo que o autor mostrou:** a câmara de vapor parece fazer parte da moldura do meio (retângulo grande sob a bateria, subindo até a placa), não uma peça solta (**HIPÓTESE**, conferir ao abrir). Cortar a moldura estragaria a câmara. O cobre visível na placa é folha fina sobre as blindagens; as duas manchas de pasta cinza marcam onde a câmara encostava. **PROPOSTA:** dissipador de alumínio com aletas sobre as duas manchas, com almofada térmica, no vento das hélices; espaço reservado no CAD de ~46 × 55 × 6 mm. A câmara só volta se sair solta da moldura. Medir a temperatura do processador no teste de chegada.
  - **25/12/2026, OBSERVADO** na [desmontagem da WekiHome](https://www.youtube.com/watch?v=DjcVDDrLwgM) (aos 6 minutos): a câmara é uma **peça de cobre separada**, encaixada na moldura pelo lado da tela. Tirar inteira parece possível (**HIPÓTESE**); não dobrar nem furar. Medida na foto: ~90 × 45 mm, com uma parte comprida de ~30 mm de largura (a área medida, ~2.965 mm², bate com os 2.900 anunciados).
  - **Não cabe no Apex 5" com a placa entre as colunas**, que deixam 19 mm. **PROPOSTA:** chapa de alumínio de 1 mm (64 × 42 mm, com abas) presa nas colunas do meio, almofada térmica de 1 mm entre ela e a placa, e 6 dos dissipadores de 14 × 14 × 6 mm já comprados. [Estudo](01-drone.md#a-placa-do-celular-no-apex-5-25-12-2026)

- **Calor gravando o tempo todo (29/12/2026):**
  - **OBSERVADO num teste de terceiros:** gravando em 4K a 60 fps, com brilho no máximo, o 12 Pro foi de 35% a 23% em 30 min 21 s ([MySmartPrice](https://www.youtube.com/watch?v=Ocoqm8yVx2Q), de 5:49 a 6:52). Com a bateria de 17,8 Wh, são **~4,2 W** (3,9 a 4,6, pelo arredondamento da porcentagem). A carcaça marcava 38,9 °C. O apresentador reclama que o Xiaomi para a gravação a cada 5 min; conferir se o nosso app sofre isso.
  - **ESTIMATIVA do que sobra na placa:** sem a tela (~0,4 a 1,2 W, pelo perfil de consumo da ROM, que parece herdado em parte de outro modelo) e sem chip de celular, ~3,2 W com uma câmera. A segunda câmera, o vídeo de pilotar e o rádio no USB somam ~0,7 a 1,5 W (**HIPÓTESE**, sem medição). Conta feita com **4,5 W** (faixa de 3,3 a 5,5).
  - **O problema é a área, não o consumo:** o celular inteiro tem ~283 cm² para soltar calor; a placa sozinha, ~63.
  - **ESTIMATIVA com 4,5 W** (`hardware/drone/cad/spectre-apex5-estudo/geometry/calor.py`), em graus acima do ar depois de estabilizar, processador / borda da placa. O vento de cada coluna é HIPÓTESE:

    | Em cima da placa | Massa | Bancada, sem vento | Pairando | Voando |
    |---|---|---|---|---|
    | Chapa de 1 mm + 6 dissipadores (desenho atual) | ~24 g | 71 / 60 | 29 / 18 | 18 / 8 |
    | Folha de grafite de 0,1 mm + 6 dissipadores | ~15 g | 74 / 60 | 32 / 18 | 21 / 8 |
    | Só a folha de grafite | ~3 g | 111 / 94 | 45 / 29 | 28 / 13 |

  - **Grafite no lugar da chapa (ideia do autor):** espalha quase tão bem quanto a chapa e tira ~9 g, mas quem entrega o calor ao ar são os dissipadores. A folha conduz eletricidade (precisa de filme isolante) e não segura pancada, que é o outro trabalho da chapa. **Descartado pelo autor em 29/12/2026:** fica a chapa com os 6 dissipadores.
  - **Sem vento não dá para gravar por muito tempo:** com o desenho atual, a borda sobe 15 graus em ~3,5 min na bancada e em ~6 min pairando. **PROPOSTA:** ventoinha na bancada e gravar só a partir da decolagem.

### Câmeras no nariz e lente extra (21/12/2026)

- **CONFIRMADO** pelo autor: as duas câmeras em pé, uma em cima da outra. A de **filmar (principal) fica em cima**, sem hélice na imagem; a de **pilotar (grande-angular) fica embaixo**, com uma pontinha de hélice no canto, "como o retrovisor do carro". **ESTIMATIVA** por `scripts/spectre-visao.mjs` na posição do nariz da rev. L, inclinação de 25°: principal em cima, 0% de hélice; grande-angular embaixo, ~1,3% com ~150° na diagonal e ~10% com ~160°.
  - **Ângulo visto em vídeo de terceiros (OBSERVADO em 26/12/2026, não é o aparelho do autor):** num [teste de vídeo do 12 Pro](https://www.youtube.com/watch?v=hlIb9dgB8oI), de 2:05 a 2:50 (a fala confirma a grande-angular, em 4K a 60 com estabilização), o giro da câmera dá **~82° de largura** (79° a 82° em três trechos; a volta completa fecha perto de 360° com o mesmo valor). A principal deu 63° a 66°, também com estabilização.
  - **Segundo vídeo, com a lente dita pelo autor dele (OBSERVADO em 26/12/2026):** [Xiaomi 12 contra 12 Pro](https://www.youtube.com/watch?v=ud90KyedcVI), a partir de 3:29. Na grande-angular, o **12 comum grava 4K só a 30 fps, e o 12 Pro, a 60**. No 12 Pro, no mesmo lugar, os objetos aparecem ~1,6 vez maiores na principal que na grande-angular. **ESTIMATIVA:** ~91° de largura na grande-angular, se a principal tiver os ~65° medidos no outro vídeo. Os dois vídeos não batem (82° e 91°); a causa não foi separada.
  - **A estabilização corta bastante a grande-angular.** O app a desliga no vídeo de pilotar; sem ela, **ESTIMATIVA** de ~99° a 60 fps. Conferir no aparelho: não se sabe quanto do corte é da estabilização e quanto é da correção de distorção.
  - **Vista do drone (ESTIMATIVA, câmera a 25°, estudo do Apex 5"):** sem a Kenko, nenhuma hélice na imagem; com ela, ~0,1%, nos cantos.
- **SELECIONADO** pelo autor: lente extra **Kenko Real Pro 0,4x Super Wide** (código KCL-040W) sobre a grande-angular, para chegar perto de 150°. Ficha da loja: **Ø26 × 14,8 mm e 14 g** ([B&H](https://www.bhphotovideo.com/c/product/1294174-REG/kenko_kcl_040w_real_pro_0_4x_super.html)). Não comprada; preço em reais não levantado. Desconfiar de "Kenko" muito barata.
  - **ESTIMATIVA** do ângulo pela conta do aumento sobre os 115° da grande-angular: ~150°. Lente extra não segue a conta à risca; o real, o escurecimento dos cantos e a nitidez só aparecem no teste.
  - No drone, o clipe sai: o nariz segura a lente centrada e paralela à da câmera, com uma borda à frente do vidro para proteger. Desde 29/12/2026 o nariz é de PETG, e a borda é um para-choque de TPU separado.
  - Descartadas para voo: Apexel 0,45x com rosca de 37 mm (~40 mm de diâmetro, confirmado pelo manual que o autor consultou) e genéricas de rosca de 30 mm (~32–34 mm estimados). As 0,6–0,68x pequenas abrem só ~135° (estimativa).
  - **Revisão de 29/12/2026 (OBSERVADO):** a [Kenko](https://kenkoglobal.com/product/real_pro_0_4x_super_wide_lens/) marca a 0,4x como fora de linha. Não apareceu na busca do AliExpress nem na primeira página do Mercado Livre; na B&H, US$ 25,90 sob encomenda. Os 165° da ficha são para celulares de uma câmera só (iPhone 3 a 7, Galaxy S3 a S7).
  - **Risco (HIPÓTESE):** lente feita para a câmera principal pode mostrar um círculo preto em cima da grande-angular. A [Apexel](https://www.shopapexel.com/blogs/how-to-tutorials/black-borders-in-your-lens-shots-master-alignment-in-3-minuteswhy-do-my-lens-photos-have-black-edges) avisa que isso sempre acontece com as dela. **ESTIMATIVA:** a imagem útil da Kenko ficaria com 50 a 70% da diagonal, ~2.000 a 2.700 pixels de largura depois de cortar, o que ainda basta para 720p. Nenhum teste com o 12 Pro foi encontrado.
  - **PROPOSTA, alternativa de FPV:** lente de encaixe da Flywoo para a câmera do DJI O4, que tem ~117°, quase o ângulo da nossa. Declara 155°, 7,5 g e 21 × 23,5 × 20,5 mm ([teste](https://oscarliang.com/flywoos-wide-angle-lens-dji-o4/): leve perda de nitidez e mais reflexo contra o sol). No AliExpress, R$ 195,59 com filtros e frete, mais ~R$ 40 de imposto, em 29/12/2026. Servir na câmera do 12 Pro é **HIPÓTESE**; o nariz teria que mudar.
  - **Medidas por foto (ESTIMATIVA, 29/12/2026, erro de ~0,3 mm):** a grande-angular do 12 Pro tem base de **8,4 × 8,4 mm**, lente redonda de Ø8,2 mm, vidro de Ø7,2 mm e 6 a 7 mm de altura. Escala: os 11 passos de 0,35 mm do conector na [foto de costas](https://acc.4phones.eu/products/xiaomi-12-pro-2201122g-back-camera-module-50mp-ultrawide). A câmera do O4 tem [13,44 × 12,36 × 16,5 mm](https://oscarliang.com/dji-o4-air-unit-lite/) (catálogo) e, pela foto, vidro de ~Ø6 a 7,5 mm.
  - **Comparação (ESTIMATIVA):** a 1 mm do vidro, a luz que entra na imagem ocupa ~Ø10,3 mm na nossa câmera e ~Ø9,3 a 10,8 mm na do O4. As duas pedem quase o mesmo da lente extra. No 3D, a parte da frente da Flywoo (~11 mm, **HIPÓTESE**) entra no furo da Kenko com 0,2 mm de folga; a caixa de trás bate no nariz e teria que ser cortada, ou o nariz redesenhado.
- **Requisito do autor (CONFIRMADO):** a placa de energia e a plaquinha do USB do celular estão entre as peças que mais precisam de proteção. **PROPOSTA** a desenhar na próxima revisão, com as medidas reais: placa de energia nossa, desenhada para caber na frente da Cube, sob a placa do celular; plaquinha do USB deitada sobre o EU2, entre as placas; GPS em cima; mochila traseira retirada e antenas numa presilha nos espaçadores traseiros.
- **CONFIRMADO** pelo autor: a pilotagem quer 720p a 120 fps **com o ângulo inteiro** (~150° com a lente extra). Um modo de 120 fps que recorte o centro do sensor fecharia o ângulo (no Xiaomi 12, o modo do Linux usa ~66% da largura). **Rota escolhida:** criar o modo "juntando pixels" (binning) no sensor inteiro, a partir dos modos que o aparelho já traz, e ajustar por tentativa. Depende do desbloqueio. Até lá, pilotar no modo de fábrica de 60 fps; conferir no primeiro teste se ele usa o sensor inteiro.
- **Roteiro do dia da chegada:** [ficha](../tests/celular-12pro-chegada.md) e `tests/celular-cameras.ps1`, mais o [app de teste das câmeras](../software/spectre-camera-teste/README.md), que pede 720p a 120, 4K a 60, as duas juntas e o estabilizador desligado, gravando o giroscópio. **Rotas de modificação depois do desbloqueio (PROPOSTA):** root pelo Magisk sobrepondo arquivos de configuração de câmera, sem reescrever partições nem mexer no bootloader; travas de fps e exposição iguais (`multiCameraFPSMatchMask`, `multiCameraExposureTimeMatch`) a testar.
- **Prioridade no primeiro teste (CONFIRMADO pelo autor):** ver se o estabilizador mecânico (OIS) da câmera principal pode ser desligado pelo sistema de câmera do Android. **HIPÓTESE:** desligado, ele segura a lente no centro, e a estabilização passa a ser eletrônica ou feita depois, pelo giroscópio. Com a câmera fechada, a lente do OIS costuma ficar solta, então o apoio macio da câmera de filmar vale de qualquer forma.

### Leitura offline dos arquivos de câmera do 12 Pro (21/12/2026)

Arquivos de câmera do 12 Pro publicados num repositório de arquivos de fornecedor usado pelo LineageOS, **não lidos do aparelho do autor**. São proprietários: cópia só em `local/`, fora do Git. Nada foi executado nem gravado em aparelho.

- **Câmera de pilotar (grande-angular):** Samsung **S5KJN1**, módulo Sunny. Tem só memória de calibração: **sem motor de foco e sem estabilizador mecânico**. Nada se mexe dentro dela, o que é bom para a vibração.
- **Câmera de filmar (principal):** Sony **IMX707**, módulo Semco, com motor de foco (AK7314) e **estabilizador mecânico (BU24618)**.
- **Desligar o estabilizador:** a configuração de estabilização eletrônica tem as opções `EISv3DisableOIS` e `EISv2DisableOIS`, hoje em 0. Ligá-las exige editar arquivo do sistema, ou seja, o desbloqueio. **HIPÓTESE:** fazem o estabilizador mecânico parar quando a estabilização eletrônica está ativa. O teste pelo app, sem desbloqueio, continua sendo o primeiro passo. Há também uma opção de gravar o giroscópio da estabilização (`EISv3GyroDumpEnabled`), a investigar para estabilizar o vídeo depois.
- **Vídeo com estabilização de fábrica:** 720p e 1080p a 30 fps, 1080p a 60, 4K a 60 e 8K a 24.
- **Modos de fábrica da grande-angular (decodificados do arquivo do sensor):**

| Saída | fps | Parte do sensor usada |
|---|---|---|
| 8160 × 6144 | 10 | inteira, resolução cheia |
| 4080 × 3072 | 30 | inteira, pixels juntados 2 × 2 |
| 4080 × 2296 | 30 | **largura inteira**, 16:9 |
| 3840 × 2160 | 60 | **94% da largura**, 16:9 |
| 3040 × 2280 | 30 | recorte |

  - **Consequência:** o modo de 60 fps de fábrica perde só ~6% da largura, cerca de 103° → ~99° na horizontal (ESTIMATIVA). Com a Kenko, continua perto dos ~150° na diagonal.
  - Do modo de 30 para o de 60 fps mudam só a janela do sensor, o tamanho de saída, os dois tempos (linha e quadro) e quatro registradores internos. É esse o "mapa" para criar o modo de 120 fps.
  - **ESTIMATIVA para 120 fps com a largura inteira:** só juntando mais linhas (4080 × 1148), chega a ~100 fps. Juntando também colunas (2040 × 1148), cabe 120 fps com folga, **se** o sensor ler a linha mais rápido com menos colunas (não comprovado). Essa saída tem a mesma vazão de dados do modo 4080 × 2296 a 30 fps, que o celular já usa. Notas e registradores só em `local/`.
- **Referências públicas do mesmo sensor:** os drivers abertos (Linux e Rockchip) trazem só 4080 × 3072 a 30 fps e 8128 × 6144 a 10 fps. Servem de base de registradores, mas não existe receita pública de 120 fps. Pelo modo de 30 fps desses drivers, cada linha leva ~8,2 µs. Para 120 fps em 16:9 juntando mais 2 × 2 (~1.150 linhas úteis), cada linha precisaria de ~6,9 µs (ESTIMATIVA): exige leitura de linha mais rápida que no modo de 30 fps, plausível com metade das colunas, a confirmar.

### Limites da câmera sem root (24/12/2026)

Leitura offline do arquivo do sensor principal e da ROM oficial `OS3.0.4.0.VLBMIXM`. **Não é o aparelho do autor**, que pode chegar com outra versão. Nada foi executado nem gravado em aparelho.

**Modos de fábrica da principal IMX707 (OBSERVADO no arquivo do sensor):**

| Saída | fps | Parte do sensor usada |
|---|---|---|
| 8192 × 6144 | 28 | inteira, resolução cheia |
| 7680 × 4320 | 30 | 94% da largura |
| 4096 × 3072 | 30 | inteira, também em 12 bits |
| 4096 × 2304 | 30 e 60 | largura inteira, 16:9; 12 bits só a 30 |
| 1920 × 1080 | **120 e 240** | 94% da largura |
| 1280 × 720 | 480 | 62% da largura |

- **Teto de cada câmera traseira:** grande-angular e teleobjetiva param em 3840 × 2160 a 60 fps. Só a principal tem 120 fps ou mais. A frontal tem 1632 × 918 a 120 fps.
- **Consequência:** sem root, 120 fps existe só na principal, com ângulo bem mais fechado. Na grande-angular, continua dependendo do desbloqueio.
- **App comum vê só as duas primeiras câmeras (OBSERVADO no código do Android da ROM).** A lista completa só vai para apps de uma relação fixa, comparada pelo **nome do pacote**, mais uma relação que a Xiaomi atualiza pela internet. O `spectre.camerateste` não está na relação fixa.
  - A restrição aparece na listagem e na lanterna, não na abertura. **HIPÓTESE:** abrir a grande-angular direto pelo número funciona. O app já tenta os números de 0 a 19.
  - **Plano B (HIPÓTESE):** compilar o app de uso próprio com o nome de pacote `org.codeaurora.snapcam`, que está na relação e não vem instalado na ROM. Não precisa de root.
- **PENDENTE no aparelho:** quais câmeras aparecem, 120 fps com ou sem lotes, as duas câmeras juntas e o estabilizador desligado ([ficha](../tests/celular-12pro-chegada.md)).

### App do drone: o que já existe e teste de atraso pelo Wi-Fi (21/12/2026)

- **Projetos abertos olhados** (só leitura, nada copiado para o repositório):
  - [OpenIPC/devourer](https://github.com/OpenIPC/devourer) (GPL-2.0): driver do rádio em espaço de usuário, pela libusb, inclusive no Android sem root. A página dele lista o **BL-M8812EU2** com recepção e transmissão em 5 GHz (no 2,4 GHz ele transmite, mas nenhum receptor decodifica). É o caminho para o celular mandar vídeo pelo EU2 sem mexer no sistema.
  - [OpenIPC/PixelPilot](https://github.com/OpenIPC/PixelPilot) e [FPVue_android](https://github.com/gehee/FPVue_android) (GPL-3.0): o lado de **receber** WFB-ng no Android. Servem de referência para a NETRUNNER, não para o drone.
  - [DualPhoneFPV](https://github.com/rtyfghvbnlndl/DualPhoneFPV) (sem licença declarada; usado só como ideia): celular como câmera de FPV por Wi-Fi comum, Camera2 → codificador do chip → RTP/UDP. **Medição deles, em outro celular (Android 10, 720p a 30 fps):** ~146 ms da câmera à tela do PC, dos quais ~70 ms entre a câmera e o codificador. Baixar a resolução para 640 × 480 não mudou essa parte; por isso eles concluem que o atraso está no sistema de câmera e no codificador, não no tamanho da imagem.
- **App oficial da Xiaomi no LineageOS:** os portes públicos para o 12 Pro ([MIUI Camera](https://github.com/kyokusanaghi/proprietary_vendor_xiaomi_miuicamera-zeus), [Leica Camera](https://github.com/yildizahmet033-commits/android_vendor_xiaomi_leicacamera-zeus)) não fazem engenharia reversa: empacotam o app da Xiaomi e cinco bibliotecas de ligação, e usam os algoritmos que já estão na partição de fábrica do aparelho. O ajuste de cor, ruído e nitidez de cada sensor fica nos mesmos arquivos de câmera do aparelho, também usados pelo LineageOS.
- **Feito (PROPOSTA de núcleo do app do drone):** modo "Wi-Fi" no app de teste. Câmera de pilotar → codificador do chip direto pela superfície (sem cópia) → RTP/UDP, porta 5600, para o PC na mesma rede. Usa o que os projetos acima mediram como útil: sem quadros B, modo de baixo atraso do codificador, cabeçalho a cada quadro-chave, pacotes de 1.200 bytes. Acrescenta: estabilização eletrônica desligada no vídeo de pilotar, redução de ruído e nitidez no modo rápido, saída marcada como "chamada de vídeo" se o sistema aceitar e exposição fixa opcional. Mede, a cada quadro, o tempo da câmera até o codificador entregar. No PC, `pc/receber.ps1` mostra o vídeo no ffplay sem fila e `pc/relogio.html` serve para medir o atraso total por print da tela.
  - **CONFIRMADO no PC, sem celular (21/12/2026):** o empacotamento RTP do app, com vídeo gerado pelo ffmpeg (720p60, 8 Mbps, 4 s): H.264 e H.265 com 240 de 240 quadros recebidos, sem erro, imagem decodificada idêntica (`teste/rtp-teste.sh`). Atraso no celular: **não medido**.
  - **Divisão do atraso (feito em 21/12/2026):** o celular manda, junto com o vídeo, os horários de cada quadro e acerta o relógio com o PC a cada 200 ms. O receptor do PC (`pc/receber.mjs`) mostra por etapa: exposição, leitura do sensor, processamento de imagem, compressor, saída no celular e Wi-Fi, mais o total até o PC. Mostra também os quadros perdidos em cada parte: pulados pela câmera, perdidos no compressor e pacotes e quadros perdidos no Wi-Fi. Decodificar e mostrar na tela fica pela diferença com o relógio na tela. O "processamento" é **ESTIMATIVA**: usa a hora em que o sistema entrega o resumo do quadro.
  - **CONFIRMADO no PC, sem celular (21/12/2026):** com horários inventados (8 + 7 + 13 + 12 ms), o receptor achou os mesmos valores; o acerto de relógio errou ~0,2 ms. Com 1 de cada 50 pacotes jogado fora (2%), apontou 2,0% de perda.
  - **Observado no mesmo teste:** 2% de pacotes perdidos estragaram 80 de 300 quadros (~27%), porque cada quadro de 720p a 8 Mbps ocupa ~14 pacotes. Sem correção de erro, pouca perda no rádio vira muita imagem quebrada. Por isso o WFB-ng manda pacotes extras de correção (FEC).
  - No drone, só a saída muda: o UDP vira o EU2 pelo devourer (**SELECIONADO** pelo autor, 21/12/2026). **Licença:** o devourer é GPL-2.0 e o WFB-ng, GPL-3.0; usá-los dentro do app obriga a abrir o código do app nessa licença. Enquanto o app for só de uso próprio, a GPL não obriga nada; se ele for distribuído, o código vai junto sob GPL.

### Mapa de gargalos do 12 Pro, antes da chegada (22/12/2026)

Leitura offline dos arquivos de fornecedor publicados para o LineageOS do 12 Pro (`zeus`), **não lidos do aparelho do autor**. Cópias e textos extraídos só em `local/celular/vendor-zeus/`. Nada foi executado nem gravado em aparelho. **Limite da evidência:** pela lista do próprio LineageOS, os arquivos de câmera vêm do 12 Pro global (HyperOS `OS3.0.4.0.VLBMIXM`), mas os de mídia e desempenho vêm do 12T Pro (`diting`), que é outro chip. O codificador do aparelho de fábrica pode ter outros valores. Conferir no aparelho com o inventário do app. **Atualização (23/12/2026):** a `libqcodec2_v4l2codec.so` usada aqui é idêntica (mesmo SHA-256) à da partição vendor da ROM oficial do 12 Pro `OS3.0.4.0.VLBMIXM`. Para essa biblioteca, a ressalva do 12T Pro não vale mais; os outros arquivos de mídia e desempenho não foram comparados.

**Serviços no caminho do vídeo (CONFIRMADO nos arquivos `.rc`):**

| Serviço | Papel | Prioridade declarada |
|---|---|---|
| `vendor.qti.camera.provider@2.7-service_64` | Câmera (CamX/CHI da Qualcomm). Hospeda também o pós-processamento da Xiaomi (`IMiPostProcService`) e o `quickcamera` | E/S em tempo real (`ioprio rt 4`), `SYS_NICE`, perfis de desempenho de câmera |
| `vendor.qti.media.c2@1.0-service` | Codificador e decodificador (Codec2 sobre V4L2, firmware `vpu20_4v`) | `ioprio rt 4`, grupo de primeiro plano |
| `vendor.qti.hardware.perf-hal-service` | Ajustes de desempenho (frequência, `timerslack` por processo) | root |

**Codificador (CONFIRMADO nos arquivos, a conferir no aparelho):**

- `c2.qti.avc.encoder` e `c2.qti.hevc.encoder` anunciam **intra-refresh**, CBR e VBR. 720p: até 960 fps no H.264 e 245 no H.265 (pontos de desempenho declarados). Os decodificadores têm versões `.low_latency`; os codificadores não anunciam o recurso de baixo atraso no XML.
- **Quadros B automáticos:** a configuração liga quadros B sozinha até certos limites ("non-ref B" até 4K a 60; "Hier-B" até 1080p a 60). **720p a 120 fica dentro do limite do Hier-B** (432.000 contra 489.600 macroblocos por segundo, conta pelos números do arquivo). Quadros B fazem o codificador segurar quadros. O app já pede `KEY_MAX_B_FRAMES = 0`; agora ele também **mede** se algum quadro sai fora de ordem.
- **Pré-processamento ativo para todo vídeo:** desfoque adaptativo (`enc_auto_blur`), CVP (`enc_cvp_enable`) e "content adaptive coding" (`enc_bitrate_savings = 3`). **HIPÓTESE:** podem somar tempo por quadro. `pipeline_extra_output_buffers = 2`. **Corrigido em 23/12/2026:** no driver, o desfoque e a codificação adaptativa só valem em taxa variável (VBR). O app usa taxa constante (CBR), então os dois ficam desligados. O CVP não foi conferido.
- **Parâmetros de fornecedor encontrados na biblioteca** (nomes de chave, sem os nomes de campo): `qti-ext-enc-low-latency`, `-vbvdelay` (tamanho do buffer de taxa), `-slice`, `-error-correction`, `-content-adaptive-mode`, `-blurinfo`, `-hier-b-preconditions`, `-single-non-ref-b-preconditions`, `-b-frame-preconditions`, `-initial-qp`, `-peak-bitrate`, `-bitrate-boost-margin` e `qti-ext-cpu-affinity-set-mask`. **Os nomes dos campos não aparecem no binário.** Não serão adivinhados: o app lista os nomes completos no aparelho (`getSupportedVendorParameters`, Android 12+). O `vendor.qti-ext-enc-low-latency.enable` que o app já usa é palpite; se o campo tiver outro nome, o codificador ignora a dica.
  - **Corrigido em 23/12/2026 (QtiVideoExt):** a afirmação de que os campos não aparecem no binário estava errada para parte deles, e o `low-latency.enable` deixou de ser palpite. A Qualcomm publica o [QtiVideoExt](https://github.com/CodeLinaro-mirror/la_platform_vendor_qcom_opensource_video-qapi) (Java, BSD-3-Clause-Clear; espelho do CodeLinaro), com os nomes das chaves e uma lista de campos e faixas do **SM8550, não do SM8450**. As chaves completas abaixo vêm dessa lista; as faixas podem ser outras no 12 Pro.
    - `vendor.qti-ext-enc-low-latency.enable` (0 ou 1): é o nome que o app já usa. **O driver já liga o baixo atraso sozinho em CBR** (OBSERVADO desmontando o `msm_video.ko` da ROM). A chave deve ser redundante no app, não um ganho novo.
    - `vendor.qti-ext-enc-ltr-count.num-ltr-frames` (0 a 2), `vendor.qti-ext-enc-ltr.mark-frame` e `.use-frame`: quadros de referência de longo prazo (LTR). Os três campos também estão na `libqcodec2_v4l2codec.so` já extraída, junto com a mensagem "B-frame disabled with LTR!".
    - `vendor.qti-ext-enc-slice.spacing` (macroblocos) e `.delivery-mode` (0 ou 1): fatias. Ver o que o 12 Pro aceita logo abaixo.
    - `vendor.qti-ext-enc-error-correction.resync-marker-spacing-bits`: a biblioteca extraída usa este nome; a constante Java do QtiVideoExt traz `resync-marker-spacing.bits`, que não bate.
    - `vendor.qti-ext-enc-vbvdelay.value`: só 200 ou 300 no SM8550. O driver aberto do SM8450 traz os mesmos valores (200 a 300, passo 100), então VBV curto por esta chave não serve.
    - **PROPOSTA:** usar só os nomes, sem incluir a biblioteca. A consulta de faixas dela depende de `vendor.qti-ext-caps-query-*`, ausente dos textos da biblioteca extraída, e de Android 13. Continua valendo conferir com `getSupportedVendorParameters` no aparelho. Nada disso foi testado em aparelho.
  - **LTR e fatias no 12 Pro (23/12/2026, leitura offline da ROM oficial; nada testado em aparelho):**
    - **LTR:** OBSERVADO na biblioteca, no driver (`msm_video.ko`) e no firmware (`vpu20_4v`). No [driver aberto do SM8450](https://github.com/LowTension/android_kernel_xiaomi_sm8475/tree/HEAD/techpack/video), são até 2 posições; `mark-frame` é o índice (0 ou 1), `use-frame` é máscara de bits (1, 2 ou 3), e exige CBR (ou controle de taxa desligado), que o app já usa.
    - **Dividir em fatias:** existe, até 10 por quadro, também só em CBR ou sem controle de taxa. **Limite de 60 fps:** acima disso o driver ignora o pedido e volta a uma fatia. O limite foi conferido desmontando o `msm_video.ko` da ROM. Em 720p a 120 fps, portanto, não funciona do jeito direto. **HIPÓTESE a testar:** declarar 60 fps e alimentar 120. A taxa de bits **não** deve ser reduzida, como estava escrito aqui: o driver mede o intervalo entre os quadros e informa o fps real ao compressor (OBSERVADO no módulo da ROM), então a taxa cairia mesmo à metade.
    - **Entregar cada fatia assim que fica pronta:** OBSERVADO no firmware (mensagens "FW slice delivery mode"), mas **ausente** da biblioteca e da tabela de recursos do driver; o SM8550 tem o controle no driver. Um app comum não consegue ligar. **Atualizado em 23/12/2026:** o número do comando do SM8550 (`0x0300017F`) **não aparece no firmware do 12 Pro**. Nenhum dos 17 comandos que só o SM8550 tem aparece, e 103 dos 123 do SM8450 aparecem. Portanto, root e um driver com o comando do SM8550 provavelmente **não bastam**.
      - **OBSERVADO numa cópia do firmware, só leitura:** a lista de comandos do compressor tem 65 itens, todos já conhecidos no driver aberto do SM8450, e nenhum liga a entrega por fatias.
      - **Corrigido em 23/12/2026:** a primeira leitura apontou a chave errada (a que era zerada na partida). O campo consultado na função que entrega os pedaços é preenchido pelo comando `HFI_PROP_HEIC_GRID_ENABLE`, o modo de foto HEIC em blocos (OBSERVADO na cópia do firmware).
      - **Caminho pelo HEIC (ideia do autor, HIPÓTESE):** comprimir cada quadro como foto HEIC em blocos e enviar bloco a bloco. Talvez dispense root, se o codificador HEIC estiver aberto aos apps e entregar os blocos separados. Limites OBSERVADOS no driver e no firmware: só qualidade constante e todo quadro inteiro, sem aproveitar o anterior. Portanto, muito mais dados no rádio e sem LTR. O arquivo de codecs da ROM (`media_codecs_taro.xml`) declara o `c2.qti.heic.encoder` com **1 a 20 fps** e desempenho de 6 fps em 1080p. Não serve para pilotar, a menos que o limite real seja bem maior.
      - **Em aberto:** se o firmware aceita o modo em blocos em H.264 ou H.265 comum. Ele trata o HEIC à parte em muitos pontos, e a leitura do arquivo não basta para decidir.
      - **Root não resolve isso:** o firmware é assinado pela Xiaomi, e o driver pede ao sistema de segurança do processador que o autentique ao carregar.
      - **ESTIMATIVA do que se perde:** em 720p, com 4 fatias, no máximo ~2 ms por quadro (três quartos dos ~2,7 ms da etapa de pixels). Não justifica root nem driver modificado por este motivo.
    - **Qualidade por região (ROI):** só funciona em VBR (OBSERVADO no módulo da ROM). Não combina com o CBR do app. Descartada por enquanto.
    - **Tamanho de cada quadro pelo app (HIPÓTESE):** com `vendor.qti-ext-enc-bitrate-mode.value=0` (sem controle de taxa) e `vendor.qti-ext-enc-frame-qp.value`, o app escolheria a compressão quadro a quadro, para nenhum ficar grande demais. É o efeito que se queria do VBV curto. As duas chaves estão na biblioteca, e LTR e fatias aceitam esse modo. Sem CBR, a chave de baixo atraso volta a ser necessária.
    - **Velocidade do compressor (HIPÓTESE):** no driver aberto, 720p a 120 fps fica no modo de qualidade. Pedir velocidade acima de ~136 fps passa para o modo econômico, que gasta menos da metade dos ciclos e perde qualidade. **ESTIMATIVA** a 240 MHz, só da etapa de pixels: de ~2,7 para ~1,4 ms por quadro. Para comparar no app: `v:operating-rate=240`.
    - **Motorola do ensaio:** os drivers abertos do mesmo chip também têm LTR e fatias até 60 fps, e também não têm o controle de entrega por fatias. O driver do aparelho do autor não foi lido, mas em 23/12/2026 ele recusou o pedido de entrega por fatias (OBSERVADO no log; medidas em [09-spectre-sistema-embarcado.md](09-spectre-sistema-embarcado.md)).

**Câmera (CONFIRMADO nos arquivos; o efeito é HIPÓTESE):**

- `camxoverridesettings.txt` traz `FPSForHALOutputBufferCombined=120`, e a biblioteca da câmera tem funções de lote (`GetFPSAndBatchSize`, `HandleBatchRequest`, `GetNumBatchedFrames`). Na sessão de alta velocidade, o Android pede quadros em lotes (120/30 = 4 por pedido). **HIPÓTESE:** a 120 fps a câmera entrega de 4 em 4, o que pode somar até ~25 ms, mais do que os ~8 ms ganhos com o quadro mais curto. O app agora mede isso ("câmera entrega em lotes de ~N") e permite comparar com a sessão normal a 120 fps (`semlote`), se o sistema aceitar.
- Outros pontos ligados a atraso: `EISv3FrameDelay` (atraso da estabilização eletrônica, que o app já desliga), `numPCRsBeforeStreamOn=1` (só afeta a partida), `perFrameSensorMode=TRUE` (troca de modo do sensor por quadro), MCTF por DME (filtro de ruído no tempo) e `maxLivePendingRequests`.

**Estimativa do caminho inteiro em 720p a 120 fps (ESTIMATIVA, nada medido):**

| Etapa | Ordem de grandeza | Alavanca |
|---|---|---|
| Exposição + leitura do sensor | ~8 ms no modo de 120 fps; ~16 ms no de 60 | Modo do sensor; exposição curta fixa |
| Processamento (ISP) | 1 a 3 quadros de pipeline | Estabilização desligada, ruído e nitidez em modo rápido, modelo do pedido (`preview`), sem lotes |
| Compressor | ~meio quadro a 1 quadro | Sem quadros B, baixo atraso, intra-refresh no lugar do quadro-chave grande, ~~VBV curto~~ (só 200 ou 300 ms, 23/12/2026) |
| Rádio | ~3 ms por quadro médio em MCS7/20 MHz, com FEC 8/12 | Fechar o bloco de FEC no fim de cada quadro, sem esperar o tempo-limite (20 ms no PixelPilot) |
| Receptor + tela | fora do celular | NETRUNNER |

**O que o app passou a medir (feito em 22/12/2026, compila; não rodou em aparelho):**

- **Inventário (passo 0):** por câmera, a profundidade máxima do pipeline, a latência de sincronização, os resultados parciais, os usos de saída e todas as chaves de fornecedor, em `chaves-fornecedor-camera-<id>.txt`.
- **Passo 0b, novo:** para cada codificador de hardware H.264/H.265, os recursos e todos os parâmetros de fornecedor com o nome completo e o tipo, em `parametros-<codificador>.txt`. Os ligados a fila ou atraso também aparecem na tela.
- **Modo Wi-Fi:** profundidade do pipeline por quadro (também no CSV), detector de lotes, contador de quadros fora de ordem e uma linha de opções para comparar (`ir=N`, `preview`, `semlote`, `v:chave=valor`). Leitor das opções testado no PC.
- **"Verificar o rádio USB"** (até 26/12, "Rádio USB: verificar")**:** lista os aparelhos USB, pede permissão para o EU2 (`0bda:a81a`), abre, lê os descritores e fecha, **sem tomar a interface nem transmitir**. Mostra se as saídas são de 512 bytes (USB 2.0 de alta velocidade) ou de 64 bytes (12 Mbps, que não serve).

### Ligação do EU2 no celular (PROPOSTA, 22/12/2026)

- **Chip:** o BL-M8812EU2 usa o **RTL8812EU** (`0bda:a81a`, geração "Jaguar3"), não o RTL8812AU. No kernel, os drivers são outros. Pelo devourer, os dois usam a mesma interface.
- **Caminho já pronto em código aberto:** o [PixelPilot](https://github.com/OpenIPC/PixelPilot) (GPL-3.0) abre o adaptador pelo `UsbManager`, passa o descritor de arquivo ao `libusb_wrap_sys_device` e cria o rádio pelo devourer, com o RTL8812EU compilado. Ele tem também um transmissor WFB-ng (FEC zfex 8/12 e cifra libsodium) que **lê UDP local na porta 5600**, a mesma porta para onde o nosso app já manda o RTP.
- **Ordem proposta:**
  1. Sem NDK: o botão "Rádio USB" confirma que o celular enxerga o EU2 em alta velocidade.
  2. Com NDK: compilar o devourer e o transmissor do PixelPilot para arm64 e mandar o app para `127.0.0.1:5600` sem mudar o núcleo dele.
  3. Depois: ligar direto por JNI, sem o UDP local, e fechar o bloco de FEC no fim de cada quadro.
- ~~**Pendente:** o NDK não está instalado no WSL (decisão do autor).~~ *Superado em 22/12/2026: o autor liberou o NDK; o r29 já estava no WSL e compila arm64 para Android 11+ (conferido).*
- **Licença:** GPL, já registrada acima.
- **Segurança:** ligar o EU2 só com as duas antenas ou carga de 50 Ω, alimentado pelo regulador de 5 V e não pela saída OTG do celular sem medir a corrente (até 1,8 A pela página do OpenIPC). Nenhuma transmissão até conferir canal, largura e potência na regulamentação.

### 20 ou 40 MHz no rádio: EU2 ou RTL8812AU (22/12/2026)

**Ideia do autor (22/12/2026):** usar um RTL8812AU no drone para transmitir em 40 MHz, porque o EU2 só transmite em 20.

- **CONFIRMADO na página do OpenIPC:** o RTL8812EU e o BL-M8812EU2 transmitem em 5, 10 e 20 MHz; **40 MHz só na recepção**. O motivo dado é limitação do driver, não do chip ([OpenIPC](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/)).
- **CONFIRMADO na documentação do devourer:** com o RTL8812AU, ~85 Mbps no ar em MCS7/40 MHz, contra ~52 em 20 MHz. Para o RTL8812EU, ele publica só 20 MHz (51 e 47 Mbps). As notas do chip tratam canais de 40 e 80 MHz na troca de canal, mas não há medição de transmissão em 40 MHz no EU. **HIPÓTESE:** o devourer talvez transmita em 40 MHz com o EU2. É testável na bancada com um segundo adaptador recebendo, antes de comprar outro rádio.
- **ESTIMATIVA do efeito no atraso:** a 12 Mbps e 120 fps, cada quadro tem ~12,5 kB, ou ~19 kB com o FEC. Isso leva ~3 ms no ar em 20 MHz e ~1,8 ms em 40 MHz: **~1 ms a menos por quadro**. O ganho grande dos 40 MHz é de **taxa** (imagem melhor ou mais margem), não de atraso. Ele só pesa no atraso nos quadros grandes, como o quadro-chave, que o intra-refresh já elimina.
- **Custo de 40 MHz (ESTIMATIVA):** o ruído dobra, ~3 dB a menos de sensibilidade, cerca de 70% do alcance no espaço livre com a mesma potência. O canal fica duas vezes mais largo, mais exposto a interferência e mais restrito pela regulamentação. Também é preciso conferir tamanho, massa, alimentação e calor de um módulo AU no frame da rev. M, que tem berço para o EU2.
- **DJI O4:** a largura de 60 MHz não foi conferida aqui, e é um sistema fechado diferente; a comparação só pela largura não se transfere.
- **AU que cabe no drone (24/12/2026):** o autor voltou a preferir o AU no drone. **CONFIRMADO** na [página do OpenIPC](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812au/): o BL-R8812AF1 é pequeno, transmite em 40 MHz, dá até **20 dBm (100 mW)**, usa 3,3 V e esquenta rápido. O BL-M8812EU2 dá até **29 dBm (800 mW)** e usa 5 V. **ESTIMATIVA:** 9 dB a menos são ~35% do alcance no espaço livre no mesmo canal, e ~25% com 40 MHz. Nenhuma das duas potências é tratada como autorizada.
- **OBSERVADO no AliExpress (24/12/2026):** em dois anúncios do BL-R8812AF1, a opção com o chip AU está esgotada e só resta uma "solução alternativa" com outro chip. Há placas AU maiores, com cabo USB, sem ficha de potência nem de tamanho no anúncio.
- **Decisão:** nenhuma em 22/12. **24/12/2026, CONFIRMADO pelo autor:** EU2 nas duas pontas, no drone e na estação. O AU fica para um teste futuro. Nada da parte do celular muda com a escolha do rádio.

### Boot, proteções e desempenho pela ROM oficial (22/12/2026)

Leitura offline da OTA completa oficial global do 12 Pro (`OS3.0.4.0.VLBMIXM`: Android 15 no system, vendor congelado no Android 12). **Não é o aparelho do autor**, que pode chegar com outra versão. Imagens, catálogo e textos ficam só fora do Git. Nada foi gravado nem executado.

**Boot e proteções (OBSERVADO na ROM):**

- **Partições:** A/B, com partições dinâmicas e A/B virtual (`ro.build.ab_update`, `ro.virtual_ab.enabled`). O aparelho foi lançado no Android 12 (`first_api_level` 31).
- **Ramdisks:** não existe `init_boot`.
  - O ramdisk genérico fica no `boot` (cabeçalho v4, kernel GKI 5.10). Se o Magisk for usado, é essa imagem que ele altera.
  - O ramdisk do fabricante, com a tabela de montagem do primeiro estágio, fica no `vendor_boot`.
  - O `recovery` é uma partição própria, só com ramdisk.
- **Boot verificado (AVB) ligado.**
  - O `vbmeta` cobre boot, vendor_boot, dtbo, vendor, odm, vendor_dlkm e mi_ext.
  - O `vbmeta_system` (system, system_ext, product) e o recovery são encadeados.
  - Índices de rollback do AVB: 0 no `vbmeta`, 1 no recovery e 1777593600 no `vbmeta_system`. Esse último número é a data de 01/05/2026, a mesma do patch de segurança. Com o bootloader travado, um sistema com índice menor é recusado.
- **Anti-rollback de hardware (Qualcomm).**
  - Todos os firmwares assinados têm metadados de assinatura v2.0 com o ID de fabricante `0x72` e **versão de anti-rollback do fabricante = 1**. Isso vale para o xbl (inclusive os dois programas dentro dele), abl, tz, hyp, aop, devcfg, keymaster e os demais.
  - Leitura do campo: **HIPÓTESE forte**. A posição dele vem do formato de assinatura da Qualcomm, não de documento da Xiaomi.
  - Esse índice fica gravado em fusível e continua valendo com o bootloader destravado.
  - **Regra a seguir:** nunca gravar firmware (xbl, abl, tz...) de ROM com índice menor que o do aparelho. Ler `fastboot getvar anti` no aparelho antes de qualquer gravação ([ficha de chegada](../tests/celular-12pro-chegada.md)). Instalar o LineageOS não grava esses firmwares, mas o guia dele pede uma versão de firmware: conferir o índice dela também.
- **Dados:** `/data` é cifrado (por arquivo e por metadados). O desbloqueio apaga tudo.

**Desempenho (OBSERVADO na ROM; o efeito é HIPÓTESE até medir):**

- **Processador:** 4 + 3 + 1 núcleos (pequenos, médios, principal), com o escalonador WALT.
  - O núcleo principal pode ser estacionado (`core_ctl`, mínimo 0). Dos três médios, até um pode desligar (mínimo 2).
  - Grupos de núcleos: apps em primeiro plano usam todos; os de fundo, só 0 a 2. A câmera tem um grupo próprio com todos os núcleos.
- **Perf HAL da Qualcomm (v2.3):** só tem reforços para toque, rolagem, abertura de app, taxa de quadros da tela e um "modo desempenho". **Nenhum é de câmera ou de codificador.**
- **A câmera pede desempenho sozinha:** o CamX/CHI tem travas próprias para:
  - pré-visualização;
  - gravação HD, FHD, UHD e 8K;
  - codificação em alta taxa de quadros (`VIDEO_ENCODE_HFR`, até 480 fps);
  - **app de terceiros na câmera traseira** (`THIRD_PART_REAR`).
- **Caminho próprio para apps de terceiros:** `isThirdPartyMode`, com ajuste de imagem separado. **HIPÓTESE:** o nosso app cai nesse caminho, e a 120 fps vale a trava HFR.
- **Power HAL AIDL v1:** as sessões de dica de desempenho (ADPF) exigem a v2. **HIPÓTESE forte:** o `PerformanceHintManager` não funciona aqui. O modo sustentado talvez funcione. O passo 0c do app confirma as duas coisas.
- **Serviços de desempenho da Xiaomi** (miperf, miuibooster, perfservice): pela lista de autorização, só atendem os apps da própria Xiaomi (launcher e barra do sistema).
- **Temperatura:**
  - `mi_thermald` com `thermal-engine-v2` e 40 perfis (normal, câmera, vídeo, 4K, jogos, "sem limite"...), **criptografados**. Não serão decifrados.
  - O sistema escolhe o perfil pelo app que está na tela.
  - O perfil ativo aparece em `/sys/class/thermal/thermal_message/sconfig`, que o app e o script leem.
- **PROPOSTA para o voo:**
  - Primeiro, medir atraso e temperatura com o sistema de fábrica.
  - Depois do desbloqueio, com root: fixar um piso de frequência e impedir o estacionamento do núcleo principal durante o voo (`core_ctl`, `scaling_min_freq`), sem depender dos reforços da Xiaomi.
  - Sem root, a única alavanca é o modo sustentado, se existir.
- **Feito (22/12/2026, compila; não rodou em aparelho):**
  - passo 0c no [app de teste](../software/spectre-camera-teste/README.md): modo sustentado, dicas de desempenho, estado e folga térmica, frequências e perfil da Xiaomi;
  - seção de boot e desempenho em `tests/celular-cameras.ps1`.

### Sistema embarcado, orçamento de atraso e comandos (22/12/2026)

Arquitetura do celular (Android de fábrica + app nosso), kernel e drivers lidos da ROM, orçamento de 30 e 15 ms, canal de comandos SPC1 e roteiro S0–S6: [09-spectre-sistema-embarcado.md](09-spectre-sistema-embarcado.md).

**23/12/2026:** o rádio WFB-ng do celular (devourer + WFB-ng no próprio app, vídeo e SPC1 pelo EU2) está escrito e testado só no PC, com um rádio falso. Nada foi transmitido. Ver [09 — Rádio WFB-ng no celular](09-spectre-sistema-embarcado.md#rádio-wfb-ng-no-celular-código-pronto-em-23-12-2026-sem-aparelho).

## Arquitetura de pilotagem e filmagem

**ADIADO no Spectre · 18/12/2026.** O autor decidiu tirar a câmera do iPhone e o gravador do drone por agora, porque o desenvolvimento vai demorar muito mais que o resto. O objetivo e a arquitetura abaixo continuam como trilha de pesquisa em paralelo, sem encaixe reservado no frame. O Spectre segue só com o FPV da IMX335, e o nariz modular permite acrescentar a segunda câmera depois. [Decisões](07-decisoes.md)

```mermaid
flowchart LR
  CAM[IMX335] --> SOC[SoC de FPV / OpenIPC]
  SOC --> RF[Rádio de vídeo / WFB-ng]
  RF --> GCS[NETRUNNER]
  SOC -.-> DVR[Gravação FPV opcional]
  IPH[Módulo do iPhone] --> REC[Host dedicado / ISP / encoder]
  REC --> SD[Armazenamento local]
```

- **CONFIRMADO · 18/12/2026.** A câmera do iPhone terá um host dedicado à captura do sensor, ao processamento e à gravação em armazenamento local no drone. O modelo do host, o driver, a alimentação e o armazenamento ainda serão definidos. O OpenIPC e o WFB-ng compõem a rota de pilotagem com a IMX335. A gravação do iPhone será independente desse enlace de vídeo.
- **Intenção do autor · 18/12/2026.** O processador dedicado será da Rockchip (interpretação do nome ditado), com interface de câmera MIPI. Confirmar o modelo e a placa escolhida. A compatibilidade da pinagem, do número de lanes CSI-2, dos clocks, das tensões, do driver do sensor e do ISP precisa ser verificada entre as duas peças. [Documentação Linux de drivers de sensor](https://docs.kernel.org/6.1/driver-api/media/camera-sensor.html) · [CSI-2](https://docs.kernel.org/5.10/driver-api/media/csi2.html)
- A gravação FPV também pode ser avaliada. Há suporte a microSD em placas OpenIPC como a Mario AIO, usado aqui como exemplo de arquitetura. A documentação do Majestic prevê gravação local e várias fontes em hardware e builds compatíveis. Os recursos da placa FPV específica precisam ser verificados. [Mario AIO](https://docs.openipc.org/hardware/openipc/vtx/fpv-mario-aio/) · [Majestic](https://github.com/OpenIPC/wiki/blob/master/en/majestic-streamer.md)
- Prever iniciar a gravação antes da decolagem, conferir o estado do gravador, encerrar ou recuperar os arquivos após o pouso e validar o comportamento na perda de alimentação. Resolução, FPS, bitrate, duração, capacidade do armazenamento e sincronização entre as duas gravações serão definidos conforme o hardware.
- ~~O CAD deverá estudar os dois encaixes no nariz, em arranjo vertical ou lateral, com campo de visão livre, volume para eletrônica e armazenamento, ventilação e acesso ao cartão/conector.~~ *Superado em 18/12/2026:* o CAD atual considera só a IMX335. Quando o gravador estiver validado em bancada, estudar uma nova versão do módulo do nariz e comparar massa, centro de gravidade e consumo com a configuração de FPV simples.

## Alternativas

| Caminho | Papel atual | Limitações |
|---|---|---|
| SigmaStar SSC338Q + Sony IMX335 | Referência para vídeo FPV OpenIPC | Comprar só quando necessário; validar placa, sensor, drivers, lente e interfaces |
| Placa SSC30KQ + IMX335 | Alternativa econômica (R$ 275 antes de impostos, 18/12/2026). Selecionada e depois substituída em 18/12 | Referência Anjoy MC-L12; confirmar SKU, firmware, modos de vídeo e interfaces |
| SSC338Q + IMX415 | **SELECIONADO** em 18/12/2026: Anjoy MC800S, versão de 12 V, lente de 2,8 mm, R$ 392 antes de impostos | Não é compra registrada. Dimensões, tensão do módulo, flash, firmware do EU2 e modos de vídeo no OpenIPC a confirmar em bancada |
| Módulo de câmera de iPhone | Segunda câmera para gravação local, pesquisa experimental com hardware existente | Sensor, interface, pinout, rails, driver, ISP, encoder, armazenamento e adaptação a verificar |
| Placa A10 inteira do iPhone | Avaliada, não priorizada | Massa, energia, acesso ao iOS e integração desfavoráveis |
| Fullhan FH8810 recuperado | Bancada experimental gratuita | H.264 apenas, OpenIPC não confirmado, latência real desconhecida |

Referências comerciais de planejamento anteriores: MC-L12 ~US$11 e MC800S ~US$24. Valores não revalidados; não são cotações finais nem recomendações de compra.

**Revisão de 18/12/2026.** A rota DIY com SSC338Q/IMX335 e rádio externo permanece como referência de projeto. A placa processadora específica continua a selecionar. O Thinker Base reapareceu na pesquisa de 16/12 somente como exemplo dimensional de uma placa comercial SSC338Q para o estudo de encaixe do Spectre. Os modelos Anjoy da tabela continuam como alternativas a avaliar.

**Computador de placa única como processador de vídeo do drone (PROPOSTA, 23/12/2026; pergunta do autor, sem compra):**

- **Raspberry Pi 5:** não tem compressor H.264 próprio e usa o processador comum ([documento da Raspberry Pi](https://pip-assets.raspberrypi.com/categories/685-app-notes-guides-whitepapers/documents/RP-010033-WP-1-H.264%20encoding%20performance%20on%20Raspberry%20Pi%205_series%20computers.pdf)). Não indicado para o drone.
- **Rockchip (placas Radxa):** a biblioteca aberta do compressor, a MPP, traz a entrega de cada fatia em separado (`MPP_ENC_SPLIT_OUT_LOWDELAY`) e quadros de longo prazo em H.264 e H.265 ([rk_venc_cmd.h](https://github.com/rockchip-linux/mpp/blob/develop/inc/rk_venc_cmd.h), [guia da MPP](https://github.com/rockchip-linux/mpp/blob/develop/doc/Rockchip_Developer_Guide_MPP_EN.md)). É o que o driver da Qualcomm recusou no Motorola. **PENDENTE:** quais chips e placas aceitam essas opções, e o atraso real da câmera nelas.
- **Limite comum:** a câmera do 12 Pro não encaixa nessas placas. Seria um sensor com driver pronto, como o IMX415, com imagem inferior para filmar.

### Outras plataformas de vídeo (23/12/2026)

**PROPOSTA — pesquisa de alternativas ao Xiaomi 12 Pro.** Dados de fabricante e documentação de projetos externos, sem testes no Spectre. A meta continua sendo FPV a 720p120 e filmagem local a 4K60 em simultâneo, com cerca de 30 ms de atraso ponta a ponta e 15 ms em investigação.

| Candidato | Possibilidades | Pendente |
|---|---|---|
| Sony Xperia 1 IV / 5 IV (SM8450) | Mesmo Snapdragon 8 Gen 1; Sony anuncia leitura a 120 fps e gravação 4K120 nas três câmeras traseiras, inclusive a grande-angular. Caminho de desbloqueio oficial para variantes elegíveis e LineageOS disponível. [Xperia 1 IV](https://sony.mediaroom.com/2022-05-11-Sony-Electronics-New-Xperia-1-IV-is-a-Powerhouse-in-Content-Creation-with-the-Worlds-First-True-Optical-Zoom-Lens-i) · [Xperia 5 IV](https://www.sony.eu/presscentre/with-creativity-at-its-core-xperia-5-iv-is-the-premium-smartphone-for-experiencing-and-creating-content-all-in-a-compact-design) · [LineageOS 1 IV](https://lineageos.github.io/lineage_wiki/devices/pdx223/) · [LineageOS 5 IV](https://lineageos.github.io/lineage_wiki/devices/pdx224/) | Confirmar `Bootloader unlock allowed: Yes` antes de comprar; os modos do app da Sony podem não estar disponíveis no nosso app. Testar concorrência das câmeras, atraso, calor e funções da câmera após desbloqueio. |
| Sony Xperia 5 V | Snapdragon 8 Gen 2, principal de 48 MP Exmor T e ultra-wide de 12 MP; duas câmeras e suporte LineageOS. [Sony](https://www.sony.eu/presscentre/sony-introduces-its-latest-premium-smartphone-xperia-5-v) · [LineageOS](https://lineageos.github.io/lineage_wiki/devices/pdx237/) | Confirmar modos de alta velocidade da ultra-wide no app e custo. A mesma dependência dos binários do ISP e câmera permanece. |
| Rockchip RK3588S / Radxa CM5 | SoM de 55 × 41 mm, Linux, encoder H.264/H.265 até 8K30, ISP duplo. [Radxa](https://docs.radxa.com/en/som/cm/cm5) · [Ficha RK3588S](https://dl.khadas.com/products/edge2/datasheet/rockchip-rk3588s-datasheet-v1.0.pdf) | Exige placa-base, sensores suportados e medições de consumo, massa, 120 fps e latência. O suporte ao ISP no Linux principal ainda está em desenvolvimento. [Ideas on Board](https://www.ideasonboard.com/news/announcing-rockchip-rk3588-isp-support/) |
| Khadas Edge2 (RK3588S2) | Placa de 82 × 57,5 mm; fabricante documenta duas câmeras de 4K60 simultâneas (rev. V13, CAM2 + CAM3). Módulos próprios IMX678 (1/1,8", lente 178,6° diagonal) e IMX585 (1/1,2"). [Placa](https://www.khadas.com/edge2) · [Modos](https://docs.khadas.com/products/sbc/edge2/add-ons/imx678-mipi-camera) · [IMX678](https://www.khadas.com/product-page/imx678-camera) · [IMX585](https://www.khadas.com/product-page/imx585-camera) | Custo e tamanho do conjunto altos; não há confirmação de 120 fps nessa configuração nem de saída parcial do encoder durante captura. |

**Investigação adicional:** o [Waybeam](https://github.com/OpenIPC/waybeam) disponibiliza código do aplicativo de câmera, encoder e gravação para o SSC338Q e outros SoCs. Sua documentação descreve entrega parcial por fatias no Hi3516CV610 ([API](https://github.com/OpenIPC/waybeam/blob/master/documentation/HTTP_API_CONTRACT.md)); os números do projeto são medições de etapas específicas, não do enlace Spectre. É uma rota a avaliar para reduzir a latência do FPV. O SDK de mídia ainda usa componentes de fornecedor.

Reaproveitar os módulos IMX707 e S5KJN1 em outro processador exigiria identificar conectores, tensões, clocks, barramento e driver, além de calibrar o novo ISP e integrar foco/estabilização quando aplicável. Os candidatos acima podem ser avaliados com seus próprios sensores já suportados. A compra do Xiaomi permite usar o app atual e medir os gargalos antes de escolher outra plataforma.

**23/12/2026 — estudo de reaproveitamento dos dois módulos do Xiaomi.** O autor esclareceu que a pesquisa de um processador/placa alternativa deve aproveitar as câmeras já compradas, com R$ 400 como referência de orçamento. O [kernel 6.1 da Rockchip](https://github.com/rockchip-linux/kernel/blob/develop-6.1/drivers/media/i2c/s5kjn1.c) contém um driver para o S5KJN1 com modos 4080 × 3072 a 30 fps e 8128 × 6144 a 10 fps. Isso oferece uma base de software para estudar a ultra-wide, cuja identificação vem da ROM do Xiaomi. Falta confirmar o conector do módulo, a compatibilidade elétrica, a captura no Rockchip e o modo de 120 fps. Não foi localizado driver público equivalente do IMX707 para RK3588. Outra placa do 12 Pro da mesma variante, com bootloader comprovadamente desbloqueado, reduziria a necessidade de portar as câmeras e calibrar o ISP; nenhuma placa funcional nessa faixa de preço foi confirmada. Outro aparelho com Snapdragon 8 Gen 1 exige verificar o suporte aos módulos e não resolve por si só o problema do sensor principal. Sem compra registrada.

**Divisão Xiaomi + RK3588 (PROPOSTA do autor):** câmeras ligadas ao Xiaomi e encoder em uma placa Rockchip. A interface USB-C do Xiaomi 12 Pro foi identificada como USB 2.0, sem saída de vídeo cabeada, em [teste do Notebookcheck](https://www.notebookcheck.net/Xiaomi-12-Pro-review-Powerful-premium-smartphone-with-Snapdragon-8-Gen-1.600884.0.html). **ESTIMATIVA:** vídeo YUV 4:2:0 de 8 bits, sem compressão, ocuparia 1,33 Gbit/s em 720p120 e 5,97 Gbit/s em 4K60, acima dos 480 Mbit/s teóricos do USB 2.0 mesmo separadamente. Codificar no celular antes de transportar o vídeo ao Rockchip manteria a dependência do encoder Qualcomm. A ligação direta dos sensores ao RK3588 continua experimental. Para controle de voo, a SpeedyBee F405 V4 permanece a interface dedicada de giroscópio, PID, ESC e ELRS. O celular pode ser investigado como computador auxiliar (telemetria e processamento de imagem), com a controladora independente.

## Módulo óptico do iPhone

- Telefone antigo disponível, provável iPhone 7 Plus Rose Gold; modelo e sensor não confirmados. A pesquisa é física, sobre o módulo, e não usa o sistema do aparelho.
- Módulo traseiro removido/avaliado, proteção metálica solta relatada. Conservar lente, flex e contatos; evitar poeira/ESD.
- Objetivo: usar sensor existente com hardware próprio, investigar identificação, pinagem, alimentação, clocks, comunicação de controle, MIPI CSI-2 ou interface real, driver e integração ISP. MIPI não está confirmado para o módulo exato. OIS/AF podem requerer interfaces próprias.
- Não há driver funcional comprovado do módulo do iPhone para SSC338Q. Adaptador e instrumentos podem custar mais do que um IMX335 pronto; aprendizado é parte do valor. Orçamento experimental de R$50 foi sugestão anterior, não limite aprovado.
- A IMX335 passa a ser a câmera pretendida para FPV. A pesquisa do iPhone segue em paralelo como subsistema de filmagem local. O módulo óptico precisa de um host compatível que controle o sensor, processe a imagem, codifique o vídeo e escreva os arquivos. A identificação do sensor e a integração do driver são os primeiros passos. [Documentação de desenvolvimento de câmeras Raspberry Pi](https://www.raspberrypi.com/documentation/accessories/camera-software.html#camera-sensors)

## Rádio e recepção

EU2 / BL-M8812EU2 selecionado no contexto WFB-ng. Confirmar chipset, interfaces, drivers, número de módulos e bandas em cada ponta, alimentação e dissipação. Não pressupor que um único adaptador seja transmissor e receptor simultâneo ou que seja compatível com FH8810. Definir frequência final com análise de coexistência com ELRS 2,4 GHz. Testar em bancada, sem transmitir potência acima do permitido.

## Métricas a medir

- Latência ponta a ponta (sensor até display), não apenas ping; recuperação após perda de pacotes, jitter, estabilidade e qualidade.
- Resolução e FPS efetivos, bitrate, GOP, uso de encoder, gravação e compatibilidade com receptores.
- Filmagem local: duração gravada, integridade e recuperação dos arquivos, acesso ao armazenamento, consumo, temperatura e efeito sobre o FPV simultâneo.
- Consumo, temperatura, peso completo, alcance técnico em ambiente legal e seguro, interferência com controle.
- 1080p120 e 30–50 ms apareceram em propostas anteriores, não como requisitos definitivos nem capacidades comprovadas. Não anunciar no site como resultados.
