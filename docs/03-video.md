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
- **Pendente:** uso das duas câmeras ao mesmo tempo, partida sem tela, alimentação sem a bateria original, calor, massa da placa e um nariz novo.
- **Alternativa: Xiaomi 12 Pro** (encontrado pelo autor em 20/12/2026 por R$ 650, não comprado; segundo o autor, versão global com Snapdragon 8 Gen 1, linha verde na tela, toque e câmeras funcionando). Pesa 205 g inteiro, com grande-angular de 50 MP e 115° e [principal IMX707](https://www.mi.com/global/xiaomi-12-pro/specs). Os arquivos de câmera do aparelho indicam a grande-angular Samsung JN1, com até 60 fps de fábrica e sem modo de 120. A [Samsung](https://semiconductor.samsung.com/image-sensor/mobile-image-sensor/isocell-jn1/) anuncia 1080p a 240 fps para esse sensor, o que deixa 120 fps dentro do anunciado. Falta a tabela de registradores desse modo: o [driver do Linux](https://github.com/torvalds/linux/blob/master/drivers/media/i2c/s5kjn1.c) só traz 4080 × 3072 a 30 fps e 8160 × 6144 a 10 fps.
- **Condição de compra:** versão global ou bootloader já desbloqueado. Segundo um [guia que resume as regras da Xiaomi](https://droid-developers.com/bootloader-unlock-xiaomi/), aparelhos da China continental não entram no desbloqueio oficial.
- **Próximo passo (PROPOSTA):** medir o atraso com um celular que o autor já tenha, transmitindo por Wi-Fi de 5 GHz ao computador, antes de qualquer compra.

### O que fica do Xiaomi 12 Pro e onde vai (20/12/2026)

**ESTIMATIVA**, sem nada medido no aparelho. O tamanho da placa saiu das fotos; o peso não foi encontrado.

- **Encontrado:** aparelho de 163,6 × 74,6 × 8,16 mm e 205 g. Grande-angular e teleobjetiva são módulos separados, de [3 g cada](https://www.fixshop.eu/spare-parts-xiaomi-others-xiaomi-12-pro-2201122c-2201122g/xiaomi-12-pro-2201122c-2201122g-rear-camera-module-50mp-uw-41020000bh5y-genuine-service-pack/) segundo uma loja de peças. Bateria BP45 de 87 × 62 × 4 mm e 55 g em um [anúncio](https://www.amazon.in/Voopick-Original%C2%AE-2201122C-2201122G-Warranty/dp/B0DHNFWLFY). A placa fica em cima, a bateria no meio e uma placa pequena, com o USB, embaixo ([desmontagem](https://vrm24.com/instructions/how-to-disassemble-xiaomi-12-pro)).
- **Tamanho da placa:** ~68 × 46 mm, medido nas [fotos da desmontagem](https://vrm24.com/instructions/how-to-disassemble-xiaomi-12-pro) usando a largura do aparelho como escala (erro estimado de ~2 mm). Tem recortes grandes para as câmeras e o alto-falante, que não podem virar apoio. Câmera principal: ~22 × 20 mm; as outras duas, ~11 × 11 mm e ~9 × 9 mm. Falta identificar qual delas é a grande-angular. **Busca de 21/12/2026:** Xiaomi e lojas de peça não publicam as medidas dos módulos; só a massa de ~3 g da grande-angular e da teleobjetiva. As medidas acima continuam por foto (erro de ~2 mm) e as profundidades usadas no CAD (8 mm na principal, 6 mm na grande-angular) são HIPÓTESE: medir com paquímetro quando o celular chegar ([roteiro](../tests/celular-12pro-chegada.md)). **Peso:** 15 a 30 g (**HIPÓTESE**).
- **Fica:** placa principal, grande-angular, câmera principal, placa do USB e o cabo dela, botão de ligar e, até prova em contrário, a plaquinha de proteção da bateria.
- **Sai:** tela, moldura de metal, tampa, células da bateria, carga sem fio, alto-falantes, motor de vibração e leitor de digital. Teleobjetiva e câmera frontal saem só se o sistema ligar sem elas.
- **Entra:** dissipador, regulador de ~4 V e suporte. A câmara de vapor sai com a moldura.
- **Massa:** o conjunto ficaria em ~40 a 70 g, contra ~37 g da MC800S com o regulador de 12 V. Drone de ~275 a 305 g, contra ~271 g da rev. K.
- **Lugar (PROPOSTA):** placa deitada no comprimento, acima da Cube e deslocada para a frente, com as duas câmeras num nariz pequeno. O corpo subiria ~8 a 10 mm. Na [rev. L do frame](01-drone.md#frame-adaptado-a-placa-do-xiaomi-12-pro-rev-l-20-12-2026) (estudo, 20/12/2026), a placa ficou centrada entre as hélices, o corpo subiu 5 mm e as câmeras foram em pé num nariz de TPU. Pela conta de `scripts/spectre-placa-celular.mjs`, uma placa de 50 × 70 mm nessa posição praticamente não cobre as hélices.
- **Flat:** quanto mais à frente a placa, menor o prolongamento, de ~2 a 4 cm. Nas fotos, as câmeras ficam coladas à placa, com flats de poucos milímetros, então os originais **não alcançam** o nariz. Da borda da câmera à ponta do conector são ~6 mm nas três. Conectores de ~0,35 mm de passo: 34 contatos na principal, 30 na de ~11 × 11 mm e 24 na de ~9 × 9 mm, contados na foto. **PROPOSTA:** flat prolongador com macho numa ponta e fêmea na outra, sem cortar o original, com impedância controlada. Não foi encontrado um feito para este modelo. Um fabricante de Shenzhen anuncia prolongadores genéricos, macho e fêmea, de [24, 30, 34, 40 e 60 vias com passo de 0,35 ou 0,4 mm](https://www.alibaba.com/product-detail/24-30-34-40-60P-camera_1601243050814.html), com amostra em [outro anúncio dele](https://www.alibaba.com/product-detail/BTB-Male-Female-Cable-0-35_1601147543586.html). Modelo do conector, altura e impedância não informados: mesma contagem não garante encaixe. Para iPhone existem [prolongadores de teste](https://www.sunsky-online.com/p/EDA006497705/For-iPhone-12-12-Pro-Rear-Camera-Extension-Test-Flex-Cable.htm).
- **Câmara de vapor:** ~2.900 mm² segundo a [Xiaomi](https://www.mi.com/ng/product/xiaomi-12-pro/). Fica na moldura do meio, sob a placa e a bateria. **HIPÓTESE:** pode ser reaproveitada se sair inteira, sem dobrar nem furar. Plano B: chapa fina de cobre ou dissipador de alumínio. Não ligar a placa por muito tempo sem um dos dois.
  - **21/12/2026, pelas fotos de uma desmontagem em vídeo que o autor mostrou:** a câmara de vapor parece fazer parte da moldura do meio (retângulo grande sob a bateria, subindo até a placa), não uma peça solta (**HIPÓTESE**, conferir ao abrir). Cortar a moldura estragaria a câmara. O cobre visível na placa é folha fina sobre as blindagens; as duas manchas de pasta cinza marcam onde a câmara encostava. **PROPOSTA:** dissipador de alumínio com aletas sobre as duas manchas, com almofada térmica, no vento das hélices; espaço reservado no CAD de ~46 × 55 × 6 mm. A câmara só volta se sair solta da moldura. Medir a temperatura do processador no teste de chegada.

### Câmeras no nariz e lente extra (21/12/2026)

- **CONFIRMADO** pelo autor: as duas câmeras em pé, uma em cima da outra. A de **filmar (principal) fica em cima**, sem hélice na imagem; a de **pilotar (grande-angular) fica embaixo**, com uma pontinha de hélice no canto, "como o retrovisor do carro". **ESTIMATIVA** por `scripts/spectre-visao.mjs` na posição do nariz da rev. L, inclinação de 25°: principal em cima, 0% de hélice; grande-angular embaixo, ~1,3% com ~150° na diagonal e ~10% com ~160°.
- **SELECIONADO** pelo autor: lente extra **Kenko Real Pro 0,4x Super Wide** (código KCL-040W) sobre a grande-angular, para chegar perto de 150°. Ficha da loja: **Ø26 × 14,8 mm e 14 g** ([B&H](https://www.bhphotovideo.com/c/product/1294174-REG/kenko_kcl_040w_real_pro_0_4x_super.html)). Não comprada; preço em reais não levantado. Desconfiar de "Kenko" muito barata.
  - **ESTIMATIVA** do ângulo pela conta do aumento sobre os 115° da grande-angular: ~150°. Lente extra não segue a conta à risca; o real, o escurecimento dos cantos e a nitidez só aparecem no teste.
  - No drone, o clipe sai: o nariz de TPU segura a lente centrada e paralela à da câmera, com uma borda à frente do vidro para proteger.
  - Descartadas para voo: Apexel 0,45x com rosca de 37 mm (~40 mm de diâmetro, confirmado pelo manual que o autor consultou) e genéricas de rosca de 30 mm (~32–34 mm estimados). As 0,6–0,68x pequenas abrem só ~135° (estimativa).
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
