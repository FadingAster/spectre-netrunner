# 01 — Aeronave FPV

Nome da aeronave: **Spectre** (decisão do usuário, 15/12/2026). NETRUNNER continua sendo o nome da estação terrestre.

**Revisão de projeto · 16/12/2026.** Este documento reúne o plano atual do Spectre, do posicionamento das placas à ordem de montagem. O autor confirmou em 16/12 que o frame será desenhado em CAD no projeto. O Crux35 fica como referência histórica da seleção original. A plataforma de 3,5″ segue como base da revisão. Carbono cortado em CNC é a preferência inicial para a estrutura, com geometria, construção e material a validar.

## Classe 5" de 6S com frame pronto (25/12/2026)

**SELECIONADO** pelo autor em 25/12/2026: o Spectre volta para **5"** de 6S, agora com um **frame pronto** em vez do corte sob medida. Motivo: mais força para voar rápido na montanha levando a placa do celular. Nada do 4" foi comprado. O orçamento do frame sob medida da rev. M, pedido em 22/12, continua sem aprovação.

As peças abaixo estão **no carrinho, não compradas**. O frame só deve ser comprado depois de medir a placa do celular.

| Elemento | Modelo | Estado |
|---|---|---|
| Frame | **Apex 5"** (cópia vendida pela Readytosky), 225 mm, braços de 5,5 mm | **PROPOSTA**, no carrinho. Furação da controladora vista em foto de outra cópia do Apex: 30,5 e 20,5 mm. |
| Motores | 4 × **Emax ECO II 2207 1700KV** | **SELECIONADO** em 21/12, no carrinho. Empuxo de ~1,98 kg vem de uma revenda, não verificado. |
| Controladora | **SpeedyBee F405 V4** (30,5 × 30,5) | **SELECIONADO** em 21/12, no carrinho. |
| ESC | **SpeedyBee BLS 55A** 4 em 1 | **SELECIONADO** em 21/12, no carrinho. |
| Hélices | **HQProp 5 × 4,3 × 3** (5,0") | **PROPOSTA**, no carrinho. As de 5,1" quase encostariam: são 130 mm entre os motores da frente e os de trás. |
| Bateria | LiPo **6S 1.200 mAh**, 150C anunciados (Tattu R-Line 5.0) | **PROPOSTA**, no carrinho, no lugar da de 1.100. Os motores podem pedir ~133C juntos (ESTIMATIVA). |
| Receptor, GPS, vídeo | HappyModel EP1 (ELRS); GPS com bússola HGLRC M100-5883; Xiaomi 12 Pro + BL-M8812EU2 | EP1 e GPS no carrinho; celular e EU2 comprados. |

**GPS com bússola (26/12/2026).** O autor decidiu trocar o GPS por um com bússola; o modelo é **PROPOSTA**.

- **HGLRC M100-5883:** 21 × 21 × 8,02 mm e 7,73 g ([revenda](https://www.racedayquads.com/products/hglrc-m100-5883-gps-module-10th-gen)), contra 2,5 g do Flywoo GM10 Nano V3.1. Coube no estudo de CAD, atrás da bateria.
- **Por que ele:** foi o mais rápido a achar 8 satélites (33 s) numa [comparação de Oscar Liang](https://oscarliang.com/gps-review/), e sai ~R$ 45 mais barato que o anterior.
- **Para que serve a bússola:** saber para onde o drone aponta quando está parado. Os pontos flutuando na imagem precisam disso.
- **Ligação:** seis fios em vez de quatro; os dois a mais (SDA e SCL) vão nos contatos da F405 V4 feitos para isso ([ficha](https://oscarliang.com/speedybee-f405-v4-bls-55a-60a-stack/)).
- **Chip:** há anúncios com QMC5883L e com QMC5883P. O código do Betaflight 2025.12 trata os dois; o 4.5 só tem o L.
- **Risco:** os fios da bateria e dos motores geram campo magnético e atrapalham a bússola. Montar o GPS longe deles, calibrar e conferir antes de confiar. Se errar muito, subir o GPS num suporte.

**Antenas do drone: três.** Duas de 5,8 GHz, do vídeo (uma em cada saída do EU2), e uma de 2,4 GHz, do controle, que vem com o receptor EP1. A do GPS fica dentro do módulo dele. O autor notou em 29/12/2026 que a do controle faltava no 3D; agora está no [estudo](../hardware/drone/cad/spectre-apex5-estudo/handoff.md).

**Antenas do rádio de vídeo (26/12/2026).** **SELECIONADO** pelo autor: circulares ("cogumelo"), todas LHCP. Para o drone, duas iFlight Albatross V2.1 u.FL de 90 mm. No carrinho, não compradas.

- **CATÁLOGO:** 5,3 a 6 GHz, ~2,9 dBi, VSWR até 1,76 ([iFlight](https://shop.iflight.com/fpv-gears-cat59/Mini-Quads-cat358/quad-parts-cat20/Albatross-5.8GHz-V2-Antenna-UFL-LHCP-Pro2201)).
- **Por que circular:** entre duas lineares, o alcance cai quando o drone inclina de lado, uns 30% a 45° e 50% a 60° (**ESTIMATIVA**, só pela geometria). A circular quase não sente isso ([explicação](https://www.maartenbaert.be/quadcopters/antennas/polarization/)).
- **As duas pontas iguais:** tudo LHCP. Misturar linear com circular perde cerca de 3 dB, uns 30% de alcance (**ESTIMATIVA**).
- **Superado no mesmo dia:** 5 antenas sem marca, sem VSWR no anúncio, e depois a Flywoo Bipolar de 90 mm, linear.
- **Faixa (pesquisa de 26/12/2026):** manter o vídeo em 5.725 a 5.850 MHz, canais 149 a 165, na bancada e no voo. Limites do [Ato 14.448 da Anatel](https://informacoes.anatel.gov.br/legislacao/atos-de-certificacao-de-produtos/2017/1139-ato-14448), com a revisão de 2025:
  - 5.725 a 5.850 MHz: até 1 W no transmissor;
  - 5.470 a 5.725 MHz: até 250 mW;
  - 5.150 a 5.250 MHz: até 1 W para ponto de acesso e 250 mW para cliente; ao ar livre, só 125 mW irradiados acima de 30° de elevação;
  - nas duas faixas de baixo, sem controle automático de potência (TPC), o limite é 500 mW irradiados, já com o ganho da antena. O nosso programa não tem esse controle.

  O limite não é autorização para o nosso equipamento.
- **Bancada:** usar a menor potência do rádio. **ESTIMATIVA:** a 3 m, 0,8 W chega ao receptor com cerca de −20 dBm, forte demais para um teste normal.
- **O que o OpenIPC diz (26/12/2026):** não achei marca nem modelo recomendado. A wiki pede [duas antenas de 5 GHz no EU2 antes de transmitir](https://github.com/OpenIPC/wiki/blob/master/en/fpv-bl-m8812eu2-wifi-adaptors.md), e a página do modo por Wi-Fi comum sugere [misturar direcional e omnidirecional](https://docs.openipc.org/use-cases/fpv/apfpv). O transmissor EMAX de 200 mW feito para ele vem com [duas antenas lineares u.FL](https://www.rotorama.com/product/emax-openipc-wyvern-link-alpha-200mw-vtx).
- **Quem voou longe com OpenIPC** (relato dos autores dos vídeos, não medido por nós):
  - [28 km, 2023](https://www.youtube.com/watch?v=lESVx8rLqSI), num avião: circular "cloverleaf" no ar; no chão, uma helicoidal e uma patch de ~12 dBi; rádio AR9271, MCS 1, 8 Mbps. O AR9271 é de 2,4 GHz, então o número não vale para 5,8 GHz.
  - [4 km, 2026](https://www.youtube.com/watch?v=Paw-68lK3Ro), com transmissor RunCam WiFiLink 2: no chão, dois rádios, um deles o **BL-M8812EU2** com duas helicoidais de 12 voltas num rastreador.
- **A desenhar:** ajustar as duas luvas em "V" da cauda à medida real das antenas.

Tudo abaixo é **ESTIMATIVA**, a conferir com as peças na mão:

- **Tamanho:** 130 × 183 mm entre os motores ([dados de uma cópia do Apex](https://intofpv.com/t-hskrc-apex-5-frame-impulserc-apex-5-clone?pid=114057)); ~31 × 26 cm com as hélices.
- **Massa:** ~650 a 720 g com a bateria. O menor valor é do [estudo de CAD](#a-placa-do-celular-no-apex-5-25-12-2026), que só conta o carbono pelo volume; o maior usa os 138 g que a loja dá para o frame com ferragens. Pesar. Acima de 250 g: exige cadastro na ANAC; regras do espaço aéreo e dos rádios a conferir antes de voar.
- **Força/peso:** ~9 com a bateria cheia, já contando a queda de tensão.
  - **Conta refeita em 29/12/2026,** com o drone em 674 a 732 g (três câmeras, pés e frame pelo CAD ou pelo peso da loja): **~9 com a bateria cheia, ~7,5 no meio e ~6,5 no fim**. A margem é de ±1, porque o motor e a bateria não foram medidos. Base: [ensaio de bancada](https://www.miniquadtestbench.com/assets/components/motordata/motorinfo.php?uid=287) da HQ 5×4,3×3 num 2207 de KV parecido (1.960 gf a 23,7 V), corrigido para 1700KV e para a tensão caindo até ~130 A. Os 1,98 kg da loja dariam 11 a 12, sem contar essa queda.
- **Tempo:** ~10 min em voo calmo; metade ou menos acelerando forte. A meta de mais de 14 min não é alcançada.
- **Placa do celular:** atravessada numa bandeja impressa, entre as colunas e embaixo da placa de cima. Ver o estudo abaixo.
- **Imagem de pilotar:** no lugar original da câmera, as hélices devem aparecer nos cantos; o nariz impresso mais à frente reduz isso.
- **Orçamento:** [05-inventario-orcamento.md](05-inventario-orcamento.md#orcamento-do-spectre-5-com-frame-pronto-25-12-2026).

### A placa do celular no Apex 5" (25/12/2026)

**ESTIMATIVA:** [estudo de CAD](../hardware/drone/cad/spectre-apex5-estudo/handoff.md) com o frame medido por fotos do anúncio (erro de 1 a 2 mm). Nada comprado nem medido. **Não é desenho de corte.**

![Spectre no Apex 5" em quatro vistas: inteiro, sem a bateria, explodido e de lado](../hardware/drone/spectre-apex5.png)

- **A placa vai atravessada**, com os 68 mm na largura do drone. No comprido ela bate nas colunas do frame, que deixam 19 mm livres.
- **A bandeja entra onde ficava a placa de cima**, presa por orelhas de 2 mm entre as colunas originais e espaçadores M3 novos (dois de 8 mm por coluna). A placa de cima sobe 19 mm e a bateria continua no carbono. Nada do frame é cortado.
- **Lugar para o dissipador** (**CONFIRMADO** pelo autor em 25/12/2026): é ele que pede os 19 mm; sem ele bastariam 12.
- **Chapa de alumínio presa nas colunas** (ideia do autor, 25/12/2026): a chapa de 1 mm dos dissipadores ganhou abas até as quatro colunas do meio e fica presa entre os dois espaçadores. Uma pancada em cima desce pelas colunas. Custou 2 mm de altura e ~7 g.
- **Almofada térmica entre a chapa e a placa do celular** (ideia do autor): macia, isolante, de 1 mm, apertada para ~0,8 mm. Pasta térmica não serve aqui, porque precisa das peças encostadas e o vão varia com a altura de cada componente. Tamanho (30 × 30 mm) e posição são **HIPÓTESE** até medir a placa.
- **Folgas até a hélice:** 8,0 mm na placa do celular e 6,8 mm na bandeja. Com as medidas do anúncio (130 × 183 mm), 7,7 e 6,4 mm. Nenhuma batida entre as peças do modelo.
- **Equilíbrio:** centrado com a bateria ~8 mm para trás.
- **Imagem:** com o nariz impresso à frente, a hélice ocupa 0,1% da imagem de pilotar e nada da principal.
- **Câmera principal com inclinação própria** (pedido do autor, 26/12/2026): ela saiu do nariz fixo e foi para um berço que gira em dois parafusos M2. **25° para o rolê**, em voo rápido, e **10° para filmar evento**, devagar. Troca com uma chave, sem imprimir outra peça; dois riscos mostram os ângulos. A grande-angular, que pilota, continua fixa a 25°.

![Nariz do Spectre com a câmera principal num berço laranja que gira: de frente, a 25° e a 10°](../hardware/drone/spectre-apex5-camera-principal.png)

  - Conferido no modelo de 5 em 5 graus, de 0 a 25°: não bate em nada, não aparece na imagem de pilotar e nada do nariz entra na imagem da principal. Custou ~2,5 g, sem os parafusos.
  - **Tremor (ESTIMATIVA, 29/12/2026):** em TPU, o nariz balançava na mesma frequência dos motores com o drone pairando, e a principal tremia 7 a 20 vezes mais do que num suporte firme. Orelhas mais grossas, a ideia anterior, não resolviam.
  - **CONFIRMADO** pelo autor (29/12/2026): nariz e berço refeitos em **PETG**, com um para-choque de TPU separado na frente da lente. Pela conta, o tremor fica igual ao de um suporte perfeito, desde que os tubos do nariz entrem apertados entre as placas. Numa batida de bico no concreto ele trinca fácil: imprimir um de reserva. [Conta e fontes](../hardware/drone/cad/spectre-apex5-estudo/handoff.md)
  - **HIPÓTESE:** a lente do estabilizador da principal, pendurada em molas, pode tremer mesmo com o suporte firme. Testar com os motores ligados antes de filmar para valer.

![Nariz do Spectre em azul, com o berço da câmera principal em azul-claro e o para-choque laranja em volta da lente de pilotar](../hardware/drone/spectre-apex5-nariz-petg.png)

- **Flats das câmeras (29/12/2026, ESTIMATIVA):** ~119 mm na principal, ~98 mm na grande-angular e ~97 mm na teleobjetiva, se ela for embaixo do drone, já com 10 mm de sobra. **Cabos de 12 cm servem nas três; de 10 cm, não na principal.** [Estudo](../hardware/drone/cad/spectre-apex5-estudo/handoff.md)
- **Flats das câmeras (25/12/2026, superado):** ~110 mm nas duas, porque os conectores ficam no meio da placa. Os 40 mm previstos em 25/12 não bastam; o alvo passou a 120 mm, e [cabo pronto não foi encontrado](03-video.md). Se o sinal passa nesse comprimento é **HIPÓTESE**.
- **Ponto fraco:** a lente fica ~28 mm à frente da placa de baixo e recebe a batida primeiro.

**Conta de queda (25/12/2026), ESTIMATIVA** por `node scripts/spectre-queda.mjs`. É conta, não ensaio: chão rígido, sem contar hélice, motor nem terra macia, então serve mais para achar o ponto fraco do que para prever uma queda.

| Batida no concreto | Aguenta até | O que cede |
|---|---|---|
| Queda sobre um motor | ~1,5 a 1,6 m (0,5 a 3,2 m, conforme o carbono) | Braço, junto à borda da placa |
| Batida de lado num motor | ~17 km/h | Braço |
| Queda de barriga | ~1,0 a 5,0 m (~2,2 no caso do meio) | Placa de cima encosta nos dissipadores da placa do celular |
| Queda de cabeça para baixo | ~0,4 a 1,9 m (~0,8 no caso do meio) | O mesmo, com o peso do drone sobre a bateria |
| Bateria presa pelas cintas | ~50 g de tranco (**HIPÓTESE**) | A bateria escapa antes de as colunas romperem |

Força que chega na placa do celular, pela mesma conta (parada em 3 mm e maciez da almofada são **HIPÓTESE**):

| Batida no concreto | Chapa apoiada na placa do celular (antes) | Chapa presa nas colunas (agora) |
|---|---:|---:|
| De barriga, 1 m | ~60 N | só o aperto normal |
| De barriga, 2 m | ~210 N | só o aperto normal |
| De cabeça para baixo, 1 m | ~360 N | ~100 N |
| De cabeça para baixo, 1,5 m | ~820 N | ~400 N |

- **Leitura:** de cabeça para baixo a força cai de 1,3 a 4,3 vezes, conforme a almofada e o apoio da placa de cima, mas não zera: a chapa de 1 mm é fina e entorta. Com 2 mm melhora pouco (~300 N a 1,5 m). Não se sabe quanta força a placa do celular aguenta.
- Para comparar com o 4" (~3,1 m sobre um motor), a conta tem de usar a mesma distribuição de peso antiga: assim o Apex dá ~2,1 a 2,3 m. Ele aguenta menos altura porque é mais pesado e tem o braço mais comprido. A tabela usa a distribuição do modelo novo, mais severa.
- **PROPOSTA 1:** apoiar a bateria em duas tiras de TPU de ~3 mm em cima das colunas do meio, e não no vão. É o que tira o peso do meio da placa de cima. TPU em vez de EVA, que amassaria; as tiras também afastam a bateria das cabeças dos parafusos dessas colunas, que hoje ficariam debaixo dela e não estão no modelo. A bateria termina no meio da coluna da frente e precisa ir ~3 mm para a frente, o que leva o centro de peso ~1 mm junto. Efeito ainda não calculado.
- **PROPOSTA 2:** anel de metal de 2 mm dentro das orelhas impressas (bandeja e nariz). O plástico cede com o calor e o aperto, e o parafuso afrouxaria.
- **Pendente:** ensaio de verdade com um braço de reserva; conferir a placa de cima com o frame na mão.

## Classe 4" de 6S (24/12/2026)

> **Substituída em 25/12/2026** pela de 5" com frame pronto. Fica como histórico.

**SELECIONADO** pelo autor em 24/12/2026: o Spectre passa de 5" para **4"**, com bateria **LiPo 6S de 850 mAh**. Motivo: um drone menor, com força para manobra e velocidade. O 5" abaixo e a rev. M ficam como histórico; nenhuma peça dele foi comprada. **O orçamento do frame de 5", pedido em 22/12, não deve ser aprovado.**

| Elemento | Modelo | Estado |
|---|---|---|
| Hélices | **4"**, furo de 5 mm | **SELECIONADO** o tamanho; modelo a escolher. |
| Bateria | LiPo **6S 850 mAh**, ~60 × 30 × 45 mm, 145 a 150 g (catálogo: Tattu R-Line V5, Ovonic, GNB) | **SELECIONADO** o formato. Preferir 150C: os motores podem puxar ~112 A juntos. |
| Motores | 4 × T-HOBBY **F2203.5 2850KV** (4 × M2 em Ø12 mm, eixo M5, 19,7 g com fio) | **PROPOSTA.** Ficha: 1.069 g por motor com hélice 4023 em 6S. Alternativa: DeepSpace Aether 2006 2550KV, de mesma furação. |
| Controladora e ESC | **SpeedyBee F405 AIO** 40 A, 6S (33 × 33 × 8 mm, 13,6 g, furação 25,5) | **PROPOSTA.** Conferir a versão à venda (a V2 foi vista em 18/12). |
| Frame | **JeNo 3/3,5"** da WE are FPV (CC BY 4.0), com braços 14 mm mais longos e de 5 mm | **PROPOSTA**, em estudo de CAD. Não existe JeNo de 4" publicado pelos autores. |
| Receptor, GPS, vídeo | ELRS à parte (a escolher); Flywoo GM10 Nano V3.1; Xiaomi 12 Pro + BL-M8812EU2 | Mantidos. |

![Estudo de CAD do Spectre de 4 polegadas](../hardware/drone/spectre-4pol.png)

**Estudo de CAD, não é desenho de corte.** Receita, créditos, medidas e pendências em [`hardware/drone/cad/spectre-4pol-estudo/`](../hardware/drone/cad/spectre-4pol-estudo/handoff.md). Resultados, todos **ESTIMATIVA**:

- **Tamanho:** 189 mm de motor a motor, na diagonal; ~25 × 21 cm com as hélices.
- **Massa:** ~446 g com a bateria. Acima de 250 g, como o 5": exige cadastro na ANAC; regras do espaço aéreo e dos rádios a conferir antes de voar.
- **Força/peso:** ~9,7 pela ficha do motor. Com a bateria cedendo em voo: ~7,5 cheia, ~7 no meio e ~6 no fim. **O autor aceitou não manter 8 o voo todo**; só o 5" manteria (~9,5, ~8 e ~7,5).
- **Tempo:** 8 a 10 min em voo calmo; 4 a 5 min misturando manobra e passeio. A meta de mais de 14 min não é alcançada com esta bateria.
- **Bateria deitada** em cima, escolha do autor em 24/12/2026: 46 mm de largura contra 49 da bandeja, então o corpo não cresce. Três velcros de 15 mm presos na placa de cima, que ganhou quatro abas. O drone fica 12 mm mais baixo que com a bateria em pé (64 contra 76 mm).
- **Cauda** pequena e lisa, em gota, também a pedido do autor: só a plaquinha do USB e as antenas. A placa de energia foi para a frente, embaixo das câmeras, numa reserva mais estreita (16 × 30 mm) que ainda precisa ser confirmada no projeto dela.
- **Equilíbrio:** ~1,4 mm à frente do centro dos motores com a bateria toda para trás; acertar com as peças pesadas.
- **Placa do celular** na bandeja de PETG da rev. M, a 4,8 mm das hélices (mínimo de 3 mm).
- **Antes de cortar:** medir a placa e as câmeras do celular, escolher a hélice e confirmar motor e controladora.
- **Orçamento:** [05-inventario-orcamento.md](05-inventario-orcamento.md#orcamento-do-spectre-4-de-6s-24-12-2026).

## Classe 5" de 6S (21/12/2026)

> **Substituída em 24/12/2026** pela de 4" e retomada em 25/12/2026 [com frame pronto](#classe-5-de-6s-com-frame-pronto-25-12-2026). O frame sob medida (rev. M) fica como histórico.

**SELECIONADO** pelo autor em 21/12/2026: o Spectre deixa de ser um 3,5" de 4S e passa a ser um **5" de 6S**, aceitando passar de 250 g e fazer o registro. Referência do autor: um 5" de 6S com 635 g visto em vídeo. Nenhuma peça do 3,5" tinha sido comprada. O que está abaixo sobre a classe de 3,5" (componentes, hélices, revisões A a L) fica como histórico.

| Elemento | Modelo | Estado |
|---|---|---|
| Frame | **JeNo 5.1** v1.6.0 da WE are FPV (CC BY 4.0) como base, adaptado às nossas peças | **SELECIONADO** pelo autor como base. Estudo de CAD: rev. M. |
| Motores | 4 × **Emax ECO II 2207 1700KV** (furação 16 mm, eixo M5) | **SELECIONADO.** ~US$ 16 cada em loja americana. Empuxo máximo de ~1,98 kg pela ficha de uma revenda, não verificado. Diâmetro e altura da ECO II não publicados; o CAD usa os da ECO original (Ø27,45 mm) como HIPÓTESE. |
| Hélices | **5"** (o JeNo 5.1 é feito para **5,1"**, o padrão dele) | **SELECIONADO** pelo autor em 21/12/2026 o tamanho de 5"; modelo a escolher. Com 5,1" sobram 3,5 mm entre as hélices do mesmo lado; com 5", 6,0 mm (medido no CAD da rev. M), margem para um braço levemente empenado depois de uma queda. Perda de empuxo pequena (ESTIMATIVA). |
| Controladora | **SpeedyBee F405 V4** (41,6 × 39,4 × 7,8 mm, 10,5 g, furação 30,5 × 30,5) | **SELECIONADO.** O autor achou por R$ 216 + imposto, em loja com 427 vendidos e 4,9 estrelas. Comprada separada do ESC para ficar abaixo de US$ 50 por pedido. |
| ESC | **SpeedyBee BLS 55A** 4 em 1, 30,5 × 30,5 (45,6 × 44 × 8 mm, 23,5 g) | **SELECIONADO.** R$ 190 + imposto. Os motores 2207 de 6S pesquisados puxam ~35 a 40 A no máximo, pelos fabricantes. Um anúncio barato da pilha completa foi descartado pelas reclamações de peça chegando ruim. |
| Receptor | ELRS 2,4 GHz à parte | A escolher (a Cube tinha embutido). |
| Bateria | LiPo **6S 1.100 mAh** (referência CNHL Black Series: 75 × 35 × 39,5 mm, ~211 g) | **SELECIONADO** o formato. 1700KV com 6S no lugar de 2400KV com 4S: rotação parecida, menos corrente e calor; a placa de energia do celular passa a receber até 25,2 V. |
| GPS, vídeo | Flywoo GM10 Nano V3.1; Xiaomi 12 Pro + BL-M8812EU2 | Mantidos. |

- **Massa estimada:** ~600 a 700 g com a bateria (ESTIMATIVA, a pesar). Acima de 250 g exige cadastro na ANAC; regras do espaço aéreo e dos rádios a conferir antes de voar.
- **Orçamento:** [05-inventario-orcamento.md](05-inventario-orcamento.md#orcamento-do-spectre-5-de-6s-21-12-2026).
- **Ligar a primeira vez com limitador de corrente** ("smoke stopper"), como já previsto para a Cube.

## Spectre rev. M: base JeNo 5.1 (21/12/2026)

**Estudo de CAD, não é desenho de corte.** A placa e as câmeras do celular foram medidas por fotos; o celular ainda não chegou. Receita em `hardware/drone/cad/spectre-rev-m/`, com os arquivos originais do JeNo 5.1 em `inputs/` e os créditos em `handoff.md`. 137 verificações do plugin de CAD aprovadas (folgas, posições, peças e lista), com hélice de 5", sem a casca (21/12).

![Spectre rev. M em 3D](../hardware/drone/spectre-rev-m.png)

![Spectre rev. M vista de cima](../hardware/drone/spectre-rev-m-planta.png)

[Ver o Spectre rev. M em 3D](../hardware/drone/spectre-rev-m-3d.html) (gira com o mouse).

**Pacote de orçamento (21/12/2026):** DXF, STEP, STL e PDF em escala 1:1 em [`hardware/drone/fabricacao/spectre-rev-m/`](../hardware/drone/fabricacao/spectre-rev-m/LEIA-ME.md). *22/12/2026 (informado pelo autor): pedido de orçamento enviado, aguardando resposta.*

- 8 peças de carbono, em 2,5, 3 e 6 mm: placas de baixo e de cima modificadas; placa do meio, chave e 4 braços do JeNo original.
- 6 peças impressas: nariz e cauda de TPU; bandeja, 2 tubos e berço do EU2 de PETG.
- Serve só para pedir preço. O corte e a impressão esperam as medidas do celular. Os pacotes das rev. J e K estão superados.
- Escareados e rebaixos lidos do STEP original do JeNo: placa do meio com 4 M3 e 4 M2 na face de cima, braço com o rebaixo da porca de pressão. Os rebaixos decorativos de 0,5 mm ficaram de fora.
- Gerado por `hardware/drone/cad/fabricacao_jeno51.py` a partir da entrega de 137 verificações aprovadas. O script relê cada DXF e confere caixa, furos e contornos fechados.

- **Base:** JeNo 5.1 v1.6.0 da WE are FPV (CC BY 4.0). Braços, placa do meio, chave e a placa de baixo seguem o JeNo; motores a 111,9 mm do centro.
- **Espaçadores:** os 4 do meio do JeNo cairiam dentro da placa do celular. Saem e entram 2 laterais em (±30; −3), em orelhas arredondadas; mais para trás eles batem na placa do meio e nos braços. Ficam 6 espaçadores de 35 mm (JeNo: 8 de 30 mm). Os braços têm parafusos próprios e não dependem deles.
- **Placa de cima de 3 mm** (JeNo: 2 mm). **ESTIMATIVA** por conta de viga com a bateria: 0,76 da tensão e 0,79 da flexão do JeNo original; com 2,5 mm ficava acima do JeNo.
- **Placa do celular** deitada sobre a pilha da controladora, câmeras para a frente e processador para cima: 1 mm de ar embaixo e 3,2 mm em cima (medidos no CAD). Fica numa **bandeja de PETG** (era TPU; PETG pelo calor da placa, escolha do autor em 21/12) com grades de fendas nas laterais, presa nos espaçadores laterais e apertada pela placa de cima; nada pesa nos amortecedores da controladora.
- **Nariz de TPU (21/12, segunda versão):** arredondado e mais fino, seguindo as curvas do JeNo; principal em cima, grande-angular com a Kenko 0,4x embaixo, as duas a 25°. Em volta da Kenko, um aro com **borda pequena em pétalas**: a altura muda em cada direção para não entrar na imagem (0,8 mm nos lados, 0,5 nos cantos, 2,4 em cima e embaixo; conferido no CAD com 72 raios a partir da borda do vidro, que é HIPÓTESE de Ø22). Quilha estreita por baixo e pontes até os anéis dos espaçadores da frente.
- **Traseira:** EU2 num berço na furação traseira do JeNo, plaquinha do USB por cima com a entrada virada para trás. **Cauda de TPU** (no lugar da presilha) presa nos espaçadores de trás, com as duas antenas espetadas para cima, para trás e abertas para os lados (35°).
- **Estilo das peças impressas:** nariz (TPU), bandeja (PETG) e cauda (TPU) seguem o mesmo desenho, mas continuam **peças separadas e abertas**; capa fechada descartada pelo autor por causa do calor. Sem escrita "SPECTRE". **Cores (escolha do autor, 21/12):** TPU azul-escuro e carbono preto. Detalhe assimétrico para depois.
- **Casca: ADIADA (decisão do autor, 21/12).** Fica para depois e **sai do modelo principal**: o desenho abaixo está guardado no CAD (liga com `COM_CASCO = True` no `build.py`) e deve ser revisto quando voltar (orelhas novas dos velcros, GPS). Sem casca, o GPS volta para cima da placa de cima, atrás.
- **Casca de fibra de vidro em gota (21/12, estudo guardado; escolhas do autor):** casca lisa e baixa sobre o corpo, no estilo da foto de referência do autor, laminada à mão sobre um molde de papelão. A bateria apoia direto na placa de cima, num encaixe na medida, e sobe para fora da casca: o freestyle fica igual e a casca não carrega a bateria. A casca cobre a placa do celular, a controladora e a traseira; a saia tem 6 guelras diagonais de cada lado; por baixo da placa de cima a casca é aberta na frente e atrás (atrás é a saída de ar). Faixa magenta diagonal só do lado esquerdo. Presa nos parafusos de cima dos 6 espaçadores. GPS num calço em cima da casca, atrás.
  - **Frente fechada com aberturas de ar:** uma grade de TPU de 1,5 mm no próprio nariz fecha a frente do corpo por baixo da placa de cima, com 4 fendas de ar e a passagem central dos flats das câmeras. Fica no nariz porque a placa de cima atravessa a frente: numa peça só, a casca não entraria por cima.
  - **Bateria (21/12, escolha do autor): três velcros presos na placa de cima**, para a bateria ficar firme quando o drone gira e para voar com ou sem a casca. **No comprido** (20 mm): cada ponta dá um laço numa barrinha de carbono entre 2 fendas da placa de cima, na frente e atrás da bateria, onde não há placa do celular embaixo. **Dois de lado** (15 mm, pedido do autor): um na frente e um atrás das orelhas dos espaçadores do meio, com laço na borda de orelhas novas da placa de cima. O de trás fica mais para dentro para manter 5 mm das hélices de trás, e a parede da bandeja é rebaixada embaixo do laço dele. Nenhum dos dois passa por cima da placa do celular (folga de 1,7 mm ou mais no CAD; a menor é o laço do velcro de lado de trás). Velcro antiderrapante embaixo. Três furos do JeNo que caíam nas fendas novas foram fechados; os rasgos de cinta originais do meio ficam sem uso. A casca ganhou recortes na borda do encaixe por onde os velcros passam.
  - **Borrachinha na borda do encaixe (ideia do autor):** 4 tiras de borracha de ~1,5 mm coladas no corte da casca, em volta da bateria (os velcros passam entre elas), descendo 3 mm por dentro; ficam a 0,3 mm da bateria e evitam que ela bata na fibra. O encaixe tem 1,8 mm de folga para caber a borracha. Colar com cola de contato: cola quente sozinha amolece no calor.
  - **Parafusos da casca:** nos parafusos de cima dos 6 espaçadores (o mesmo parafuso da placa de cima, ~1 mm mais comprido): 2 abas na frente, 2 atrás e 2 pés por dentro nos espaçadores do meio, com **furos de 7 mm na casca** para a chave passar.
  - Substitui, no mesmo dia, a capa alta que cobria a bateria inteira (bateria entrando por trás): o autor preferiu a gota baixa da foto.
  - **Fabricação só depois do teste de calor na bancada:** sem hélices, com um ventilador na frente, comparar o drone sem casca e com o molde de papelão. O mesmo molde, se aprovado, serve para laminar a fibra.
  - **Peça separada, feita depois (decisão do autor, 21/12):** a casca só é feita depois de o drone estar montado (e do teste de calor). O desenho fica pronto e guardado no CAD. As peças impressas vão para fabricação junto com o frame de carbono: nariz e cauda em TPU; bandeja, apoios da bandeja e berço do EU2 em PETG, por causa do calor da placa do celular e do rádio. A bateria fica presa pelos velcros na placa de cima, com ou sem casca. Antes do pedido, conferir as medidas da placa do celular e do vidro da Kenko, que definem o nariz e a bandeja.
  - Fibra de vidro em vez de TPU: escolha do autor pela leveza e por não ter impressora. A fibra não bloqueia o sinal do GPS nem do rádio; carbono bloquearia. Numa queda forte pode trincar; conserta com remendo por dentro.
- **Frente do corpo:** nossa placa de energia (reserva de 22 × 30 × 8 mm) deitada entre a pilha e o nariz.

| Resultado (ESTIMATIVA) | Valor |
|---|---|
| Massa com a bateria 6S 1.100 | ~648 g sem a casca (estrutura ~151 g; 25 g de fios, parafusos, velcros e receptor como HIPÓTESE). A casca guardada somaria ~16 g |
| Bateria e CG | bateria ~8,5 mm atrás do centro; CG ~0,2 mm atrás do centro dos motores e ~1,3 mm abaixo do meio das hélices (sem casca) |
| Hélice na imagem (hélice de 5") | grande-angular de ~150°: ~2% (pontinha nos cantos); principal: 0% |
| Folga entre as hélices do mesmo lado | 6,0 mm com 5" (escolha); 3,5 mm com 5,1", o padrão do JeNo 5.1 |
| Folga das hélices até as peças | velcro de lado de trás ~5,7 mm (a menor; mínimo do CAD: 5); placa de cima ~6,4 (orelhas de trás); nariz ~7,4; cauda 8,2; velcro de lado da frente 9,0; bandeja 9,0; antenas 9,0 |
| Casca (guardada, fora do modelo) | encaixe com 1,8 mm de folga; borrachinha a 0,3 mm da bateria; saia a 1,5 mm da placa do meio e a 4 mm dos braços; 3,3 mm do nariz |
| Velcros da bateria | no comprido: 3,5 mm da placa do celular, 4,3 da bandeja, ~18 das hélices; de lado da frente: 4,4 da placa do celular, 2,5 da bandeja, 9,0 das hélices; de lado de trás: 1,7 da placa do celular, 0,7 da bandeja, 5,7 das hélices |
| Nariz e cauda (TPU maciço) | nariz ~17,5 g (era ~22); cauda ~5,3 g. Com preenchimento menor devem pesar menos |
| Passagem de ar em volta da placa do celular | vão sobre a placa ~147 mm²; fendas laterais ~84 mm² de cada lado; frente e trás da bandeja ~140 mm² cada; grade da frente do corpo ~420 mm²; guelras da casca ~324 mm² de cada lado; saída de trás ~910 mm². Só a área desenhada: a temperatura será medida |

**A medir quando o celular chegar:** furos e espessura da placa, câmeras, flats, peso, diâmetro do vidro da Kenko. **Antes de fabricar o casco:** teste de calor com o molde de papelão; gabaritos do molde tirados do CAD. **Depois:** dissipador, se o teste de calor pedir; fundo da bandeja em FR4.

## Objetivos

| Requisito | Meta de projeto | Estado |
|---|---|---|
| Categoria | FPV digital, voo externo, freestyle leve e filmagem | Decisão |
| Manobrabilidade | Preservar a resposta em manobras de freestyle leve com a bateria e o vídeo instalados | **CONFIRMADO** como condição para aceitar mais massa em 16/12/2026. Validação pendente. |
| Proteção lateral | Aros em torno das hélices de 3,5″, abertos por cima e por baixo | **CONFIRMADO** pelo autor em 18/12/2026. Fixação, material, massa e resistência a validar. |
| Campo de visão | Suporte lateral de câmera com a base recuada para liberar a região abaixo da lente | **CONFIRMADO** pelo autor em 18/12/2026. Verificar a imagem com a lente e inclinação reais. |
| Alcance técnico | 1–3 km | Meta não testada; não equivale a autorização de voo |
| Cruzeiro | ~60 km/h | Meta não testada |
| Autonomia | >14 min, especialmente no perfil de cruzeiro | Meta não testada |
| Massa total de decolagem | <250 g como referência, incluindo bateria e vídeo | **Meta flexível.** O autor aceita avaliar um conjunto acima de 250 g se mantiver a manobrabilidade. |
| Custo | Minimizar custo sem sacrificar desempenho essencial; reaproveitar hardware | Decisão |
| Modificabilidade | Hardware/firmware/software abertos quando possível | Decisão |
| Controle | ELRS 2,4 GHz | Decisão |
| Navegação | GPS | Decisão de incluir; modelo pendente |
| Vídeo | Digital; H.265 preferido, baixa latência | Decisão / desempenho pendente |
| Modularidade | Braços substituíveis, aros removíveis sem desmontar os braços e nariz das câmeras como módulo único | **CONFIRMADO** pelo autor em 18/12/2026 como critério principal da geometria. Interfaces a projetar. [Modularidade](#modularidade) |
| Filmagem a bordo | IMX335 para FPV e segunda câmera reaproveitada do iPhone gravando localmente durante o voo | Objetivo **CONFIRMADO** em 18/12/2026. Integração no Spectre **ADIADA** na mesma data: o frame atual considera só o FPV. A pesquisa segue em [03-video.md](03-video.md). |

## Componentes da primeira montagem

| Elemento | Modelo ou referência | Estado em 16/12/2026 |
|---|---|---|
| Frame | Projeto próprio em CAD para hélices de 3,5″, geometria **Wide X** | **CONFIRMADO** o desenho próprio (16/12) e a geometria Wide X (18/12/2026). **Substituído em 21/12/2026** pela base JeNo 5.1 ([classe 5"](#classe-5-de-6s-21-12-2026)). |
| Motores | 4 × DarwinFPV 1504 3600KV | **Substituído em 21/12/2026** (não comprado) pelos ECO II 2207. Antes: **No carrinho.** Conferir furação, eixo, parafusos, fios, plugues e corrente com a hélice escolhida. |
| Hélices | HQProp T3.5×2×3 | **Substituído em 21/12/2026** (hélices de 5"). Antes: **SELECIONADO.** Conferir versão, montagem no eixo e pares CW/CCW. |
| Controle e propulsão | BETAFPV Cube G4 2–4S 30 A **3IN1**, uma placa com FC, ESC e RX ELRS 2,4 GHz | **Substituído em 21/12/2026** (não comprado; só aguenta até 4S e 30 A) pela SpeedyBee F405 V4 + ESC 55A. Antes: **No carrinho.** Confirmar versão do anúncio, revisão, acessórios e firmware da placa recebida. |
| Navegação | 1 módulo GPS/GNSS serial | **CONFIRMADO** incluir. Modelo, tensão, sinais e dimensões a definir. |
| Bateria | LiPo 4S compacta como referência de manobras. Li-ion 4S como candidata para autonomia. | **Substituído em 21/12/2026** pela LiPo 6S 1.100 mAh. Antes: **PROPOSTA.** Capacidade, formato e conector precisam de confirmação. |
| Vídeo FPV | IMX335, placa processadora de vídeo e módulo RF | Xiaomi 12 Pro (placa e câmeras), **SELECIONADO** em 20/12/2026 e **COMPRADO/REGISTRADO** em 21/12/2026, aguardando entrega. Plano B: MC800S (SSC338Q + IMX415)/OpenIPC com WFB-ng, selecionada em 18/12/2026. Rádio BL-M8812EU2 **SELECIONADO**. Placa exata, lado de uso e quantidades pendentes. [Estudo de vídeo](03-video.md) |
| Filmagem local | Módulo de câmera reaproveitado do iPhone, host Rockchip dedicado (modelo e marca exata a confirmar) com MIPI e armazenamento a bordo | **ADIADO** no Spectre em 18/12/2026. Fora do frame, da massa e da montagem atuais. Pesquisa em paralelo; poderá entrar depois por um nariz modular. |

### Especificações de catálogo da Cube e dos motores

| Referência consultada em 16/12/2026 | Dados do fabricante |
|---|---|
| BETAFPV Cube G4 2–4S 30 A 3IN1, SKU `01040023_1` | Placa de **33,2 × 33,2 mm**, furação de **26 × 26 mm**, massa de **6,8 ± 0,2 g**. STM32G473, ESC Bluejay e ELRS serial 2,4 GHz integrados. Alimentação 2–4S LiPo/LiHV e cabo XT30 no kit oficial. Portas de motor laterais de passo 1,25 mm, designadas JST1.25 pela BETAFPV. [Ficha oficial](https://betafpv.com/products/cube-2-4s-brushless-flight-controller) · [Comparativo dimensional da BETAFPV](https://betafpv.com/collections/components/products/cube-2-4s-20a-brushless-flight-controller) |
| DarwinFPV 1504 3600KV, versão 4S | Corpo de **Ø18,25 × 18,5 mm**, furação **9 × 9 mm** com quatro roscas M2, eixo de **Ø1,5 mm** e massa de **9,1 ± 0,2 g** com fios de 28 AWG e 150 mm. A galeria mostra fios com pontas livres. Confirmar se o lote vem assim e prever quatro chicotes de três vias compatíveis com a Cube caso necessário. [Ficha oficial](https://cdn.shopify.com/s/files/1/0585/5841/5023/files/94259a9ed379e62894a647240bfe8189_131121e9-f7a8-4de8-ac1c-ea55398f885a_2048x2048.jpg?v=1710237544) · [Foto do cabo na galeria DarwinFPV](https://darwinfpv.com/cdn/shop/files/4_32a28059-ae78-43e6-a3aa-cab6b8c435a1.jpg?v=1775726673&width=1000) |

A DarwinFPV usou esse motor com as HQProp T3.5×2×3 no BabyApe II 4S, junto de uma LiPo 4S de 850 mAh. O ensaio separado da DarwinFPV para o motor registrou **12,1 A e 418 gf a 16 V e 100%** com hélice Gemfan 3520, por motor. Corrente e empuxo do conjunto Spectre com as HQProp seguem a medir. Conferir a espessura do braço e a profundidade útil da rosca ao escolher o comprimento dos parafusos M2. [Configuração de fábrica do BabyApe II](https://darwinfpv.com/products/babyape-%E2%85%B1-fpv-drone-rtf) · [Ensaio do 1504 3600KV](https://cdn.shopify.com/s/files/1/0585/5841/5023/files/3600_2048x2048.jpg?v=1710237737)

### Variações de hélices de 3,5″

**Decisão de 18/12/2026.** Manter a plataforma de 3,5″. A intenção é prever a troca de modelos dentro dessa categoria e reservar folgas suficientes para os aros. Os três valores de uma hélice como 3,5×2×3 representam o diâmetro em polegadas, o passo em polegadas e a quantidade de pás. O passo descreve um avanço geométrico nominal por volta. A carga real depende do perfil, passo, largura, massa da pá e regime de giro.

| Modelo | Diâmetro de catálogo | Passo | Pás | Massa por hélice | Papel no projeto |
|---|---:|---:|---:|---:|---|
| [HQProp T3.5×2×3](https://darwinfpv.com/products/darwinfpv-hqprop-t3-5x2x3grey-propeller) | 3,5″ (88,9 mm nominais) | 2″ | 3 | 1,5 g | Seleção original, usada pela DarwinFPV com os motores de referência. |
| [HQProp T3.5×2,5×3](https://www.hqprop.com/hqprop-t35x25x3-2cw2ccw-poly-carbonate-p0354.html) | 3,5″ nominal | 2,5″ | 3 | 1,55 g | Alternativa com passo maior; escolher variante de eixo de 1,5 mm e medir corrente. |
| [HQProp T3.5×2,2](https://www.hqprop.com/hqprop-t35x22grey-2cw2ccw-poly-carbonate-p0359.html) | 3,5″ nominal | 2,2″ | 2 | 1,1 g | Candidata para comparar consumo e resposta. Conferir pares CW/CCW no anúncio, pois a descrição do kit tem divergência de código. |
| [Gemfan 3520-3](https://www.gemfanhobby.com/3520-hurricane-pc-3-blade-t-mount.html) | 89,5 mm | 2″ | 3 | 1,8 g | Referência de diâmetro real de catálogo e de montagem T-mount de 1,5 mm. |

O aro deverá considerar o maior diâmetro efetivo entre as hélices escolhidas, com margem para tolerância, montagem e flexão. A compatibilidade com o eixo e o encaixe, a corrente, o aquecimento e a resposta são critérios do ensaio de cada modelo.

## Placas e ligações

```mermaid
flowchart LR
  TX[NETRUNNER / ELRS TX] <-->|Controle e telemetria| FC[Cube 3IN1 / RX + FC + ESC]
  GPS[GPS] -->|UART a confirmar| FC
  FC --> MOT[4 motores]
  BAT[Pack 4S candidato] --> FC
  BAT --> PWR[Alimentação de vídeo a dimensionar]
  PWR --> SOC[Placa OpenIPC / processador de vídeo]
  PWR --> VTX[Módulo RF de vídeo]
  CAM[IMX335] -->|Interface da placa| SOC
  SOC -->|USB se confirmado na placa| VTX
  FC -.->|OSD opcional via UART| SOC
  VTX -->|WFB-ng| GCS[Recepção de vídeo / Linux em terra]
```

O diagrama representa funções. A implementação da alimentação de vídeo pode usar o BEC da Cube ou um regulador dedicado, conforme a medição do conjunto. O controle ELRS e a FC precisam funcionar com o vídeo desligado. A conexão opcional para OSD leva informações da FC ao vídeo. O gravador do iPhone com host dedicado foi retirado do diagrama em 18/12/2026, quando sua integração no Spectre foi adiada. A arquitetura dele segue em [03-video.md](03-video.md#arquitetura-de-pilotagem-e-filmagem).

| Ligação | Interface de projeto | Conferência antes da montagem |
|---|---|---|
| Bateria → Cube | Entrada principal. A ficha da Cube 3IN1 lista XT30. | Tensão do pack e proteção, polaridade, comprimento e retenção do cabo. |
| Cube → quatro motores | Saídas do ESC integrado. A ficha lista JST de 1,25 mm para os motores. | Confirmar os plugues do lote. Registrar a posição de cada motor no frame, seu número no Betaflight e o sentido de giro antes de colocar as hélices. |
| GPS → Cube | UART1 como primeira proposta, com UART2 disponível na ficha. A UART3 atende o ELRS interno. | Conferir revisão da FC, alimentação, níveis lógicos, pinagem e baud rate do módulo. |
| Sensor → processador de vídeo | Sensor, lente, cabo flex e placa vendidos ou documentados como compatíveis. | Conferir peça e revisão, conector, encaixe do flex, driver e firmware. A pesquisa do módulo de iPhone segue em paralelo. |
| Processador → rádio de vídeo | USB candidato para o BL-M8812EU2, com alimentação conforme o módulo. | Confirmar host USB da placa, firmware/driver, alimentação, dissipação e antenas. Conferir o SKU do módulo no carrinho da estação e a quantidade necessária para cada ponta. |
| Cube → processador de vídeo | UART4 e MSP DisplayPort se o conjunto escolhido suportar OSD. | Confirmar pinagem, níveis lógicos e suporte nas versões de Betaflight e OpenIPC escolhidas. |
| PC → Cube | USB via adaptador da Cube 3IN1, listado no kit do fabricante. | Conferir conteúdo do anúncio e reservar acesso ao conector com a aeronave montada. |

Na primeira versão, a **proposta** é usar módulos prontos, suportes CAD e chicotes definidos por conector. Reavaliar se compensa desenhar uma PCB adaptadora quando os módulos, a alimentação e o espaço tiverem sido medidos e os testes de bancada mostrarem o que ela precisa resolver.

A tabela usa a documentação da controladora e dos sistemas de GPS e vídeo. [BETAFPV Cube 3IN1](https://betafpv.com/products/cube-2-4s-brushless-flight-controller) · [GPS no Betaflight](https://betaflight.com/docs/wiki/guides/current/Gps) · [OpenIPC e WFB-ng](https://docs.openipc.org/use-cases/fpv/wfb-ng/quick-start/) · [BL-M8812EU2](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/#bl-m8812eu2) · [OSD no OpenIPC](https://docs.openipc.org/use-cases/fpv/wfb-ng/advanced-setup/)

## Distribuição física proposta

| Posição | Elementos e verificação de encaixe |
|---|---|
| Centro | Cube em amortecedores, com montagem de 26 × 26 mm e corpo de 33,2 × 33,2 mm de catálogo. Confirmar a altura da placa montada, o espaço para os plugues laterais e o acesso ao USB. A orientação da placa e dos eixos precisa constar no CAD e na configuração de voo. |
| Nariz | Módulo frontal removível com a IMX335 em suporte lateral e placa inferior recuada para liberar o campo abaixo da lente. Interface de fixação e passagem do flex padronizadas, para trocar o módulo inteiro. Verificar a imagem com a lente instalada, o ângulo, o cabo e o espaço dos aros dianteiros. |
| Região central e traseira | Reservar envelope ventilado para a placa de vídeo e o transmissor. A posição final depende do cabo da câmera, das antenas, dos conectores e da dissipação. |
| Parte superior, perto do centro | Bateria com cintas, retenção contra deslizamento e espaço para ajuste longitudinal. Validar centro de gravidade com cada pack proposto. |
| Traseira ou suporte elevado | GPS e saídas das antenas em suportes próprios. Verificar afastamento de fontes de ruído, rota dos cabos, alívio de tração e folga das hélices. |
| Braços | Motores e fios fixados fora dos discos das hélices. Conferir furação, comprimento de parafusos e profundidade disponível no motor. |
| Perímetro das hélices | ~~Aros laterais abertos por cima e por baixo. Prever fixação e folgas necessárias para acomodar variações das hélices de 3,5″.~~ *Aros adiados em 18/12/2026 por causa da massa. Ver [modelo 3D rev. A](#modelo-3d-de-envelopes-rev-a-18-12-2026).* |

### Componentes selecionados para o CAD

**Revisão de 18/12/2026.** Seleção dos componentes que definem os volumes, antes da geometria. SELECIONADO significa escolhido para o CAD, não comprado.

| Sistema | Escolha | Dados de catálogo | Estado |
|---|---|---|---|
| GPS | Flywoo GOKU GM10 Nano V3.1, sem bússola | **12 × 16 × 4,5 mm**, **2,5 g**, chip M10050, alimentação de 3,3–5 V, quatro ilhas (RX, TX, VCC, GND), 115200 bps e 10 Hz por padrão, US$ 18,99 no site. UBLOX a partir do Betaflight 4.3. [Flywoo](https://flywoo.net/products/goku-gm10-nano-v3.1-gps) | **SELECIONADO** pelo autor em 18/12/2026; **trocado em 26/12/2026** por um com bússola. Corrente não publicada: medir. |
| Rádio de vídeo | LB-LINK BL-M8812EU2 | **32 × 32 × 3,4 mm** na LB-LINK. Pela página do OpenIPC: USB 2.0, **5,0 V ± 0,25 V até 1800 mA**, duas saídas IPEX, até 29 dBm. A potência autorizada é outra questão e não é assumida. [OpenIPC](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/) · [LB-LINK](https://www.lb-link.com/M8812EU2-2T2R-802-11a-n-ac-WiFi-Module-pd548696668.html) | **SELECIONADO** pelo autor em 18/12/2026. O item do carrinho ditado como `PLM 882L2` foi **CONFIRMADO** pelo autor como o BL-M8812EU2 (18/12/2026). |
| Placa de vídeo + câmera | Anjoy **MC800S**: SSC338Q + Sony IMX415, versão com cabo de 12 V, IR-cut e lente de foco ajustável de **2,8 mm** | Pelo anúncio relatado pelo autor: sensor de 8 MP, 1/2,8″, H.265/H.264, sem módulo Wi-Fi, entrada **DC 12 V, 170 mA** (≈ 2,0 W; valor do anúncio, provavelmente típico, a medir em operação e na partida). Opções de lente de 2,8, 3,6, 4 e 6 mm e versões de 48 V, 12 V e só o módulo. **R$ 392 antes de impostos.** Os fps do anúncio (até 20 fps em 3840 e 30 fps em 3072 ou menos) são da câmera de segurança com firmware de fábrica, não do OpenIPC. A OpenIPC documenta a placa Anjoy SSC338Q + IMX415 com NOR na wiki SigmaStar. Num teste de estação terrestre do OpenIPC com SSC338Q + IMX415 (NOR 16 MB) foram usados 1280×720 a 90 fps e 1920×1080 a 30/60 fps. Uma discussão do wfb-ng cita 720p120. Dimensões, furação, massa, tensão do módulo e consumo: **medir**. [Wiki SigmaStar](https://github.com/OpenIPC/wiki/blob/master/en/fpv-sigmastar.md) · [Teste OpenIPC Steam Deck](https://www.github.com/OpenIPC/steam-groundstations) · [Discussão wfb-ng](https://www.github.com/svpcom/wfb-ng/discussions/336) · [MC800S-V3 na Flymod](https://flymod.net/en/item/ssc338q_imx415) | **SELECIONADO** pelo autor em 18/12/2026. Substitui a SSC30KQ + IMX335 (R$ 275 antes de impostos), que passa a alternativa econômica: dois núcleos reduzem o principal risco da rota. |
| Bateria | LiPo 4S e Li-ion 4S em comparação | Ver [estimativa abaixo](#comparacao-lipo-e-li-ion). | Autor pediu para avaliar a Li-ion também (18/12/2026). |

#### Consequências da rota MC800S para o CAD e a bancada

Fontes: [wiki SigmaStar](https://github.com/OpenIPC/wiki/blob/master/en/fpv-sigmastar.md), [wiki do BL-M8812EU2](https://github.com/OpenIPC/wiki/blob/master/en/fpv-bl-m8812eu2-wifi-adaptors.md) e [Thinker](https://docs.openipc.org/hardware/openipc/vtx/fpv-thinker-aio/).

- **Rádio.** O MC800S não traz Wi-Fi. O vídeo usa o BL-M8812EU2. O E28 (SX1281) é o rádio ELRS de **controle** do NETRUNNER e não transmite vídeo.
- **Firmware.** Gravar o OpenIPC pela UART ou pela rede e conferir o tamanho da flash. Existe uma build SSC338Q com o driver do RTL8812EU para a Thinker (`ssc338q_fpv_openipc-urllc-aio-nor`). Confirmar se ela serve ao MC800S ou se será preciso compilar com `BR2_PACKAGE_RTL88X2EU_OPENIPC=y`. Guardar backup do firmware de fábrica em `local/` antes de regravar.
- **Alimentação.** A versão de 12 V traz a placa de interface (energia e Ethernet), útil na bancada e removível no voo. No drone: regulador 4S → tensão do módulo (provavelmente 12 V, a confirmar). O EU2 pede **5 V acima de 3 A** com dissipador e ventoinha. **Consequência para o CAD:** reservar volume e fixação para dois reguladores, ou um só se o módulo aceitar 5 V, além do resfriamento do rádio.
- **Regulador de 12 V com bateria baixa (risco).** A 4S cai de 16,8 V para ~13,2 V perto do fim, e menos sob carga. Um abaixador para 12 V precisa de folga acima da saída e pode deixar de regular no fim do voo, reiniciando a câmera. O controle não depende do vídeo. Antes de fechar o regulador, verificar na placa recebida: a faixa de tensão aceita pelo módulo; se os 12 V só passam pela placa de interface e o módulo trabalha com 5 V; ou se é preciso um regulador elevador-abaixador. Medir o consumo real.
- **Balanço de potência do vídeo (estimativa).** Câmera ~2 W pelo anúncio. EU2 até 5 V × 1,8 A = 9 W pela página do OpenIPC, mais de 10 W em potência alta pela wiki. O rádio domina o consumo do vídeo. Para comparação, o pack LiPo de 850 mAh tem ~12,6 Wh nominais. Medir no ensaio de bancada.
- **Ligação do EU2.** D+ e D− em par trançado até a USB do MC800S, mais GND comum. Os 5 V do rádio vêm do regulador.
- **IR-cut.** O filtro mecânico deve ficar na posição diurna. Configurar no OpenIPC e conferir as cores na bancada.
- **Lente e FOV.** Estimativa para a lente retilínea de 2,8 mm na largura do sensor (3864 × 1,45 µm ≈ 5,6 mm): **~90° na horizontal** e ~98° na diagonal. As lentes de 3,6, 4 e 6 mm dão ~76°, ~70° e ~50°. Bem menos aberto que os ~140° da câmera FPV da Thinker. A distorção da lente real altera esses valores. **Observado pelo autor nas fotos do anúncio (18/12/2026):** o suporte rosqueado da lente só aparece na versão com lente. **Decisão:** comprar com a lente de 2,8 mm, que garante imagem na bancada e fica de reserva. Fichas de lentes M12 para IMX415 indicam mais abertura que o cálculo retilíneo, por causa da distorção: uma 2,8 mm 8 MP da TOWIN lista **105° H / 122° D** ([TOWIN 2,8 mm](https://www.towinlens.com/product/wide-angle-lens-s02812810516icr)). **PROPOSTA de lente grande-angular:** M12 × 0,5 de **2,1 mm**, classe 8 MP, para formato 1/2,8″ ou maior, f/2,0–2,5. Exemplos com ficha para a IMX415: Commonlands 2,1 mm, **129° H / 142° D**, f/2,4 ([Commonlands IMX415](https://commonlands.com/pages/image-sensors/imx415)); TOWIN 2,1 mm 8 MP, **125° H / 156° D**, F2,5 ([TOWIN 2,1 mm](https://www.towinlens.com/product/wide-angle-lens-s02112810822f)). Lentes de 4 MP não servem bem aos 8 MP do sensor. Confirmar antes que a rosca é M12 (cerca de 12 mm), o comprimento da lente no nariz e o FOV da ficha do fabricante. Com ~125–130° horizontais, os aros dianteiros tendem a aparecer nas bordas no Wide X (~97° livres no modelo plano). Compensar no CAD com câmera mais alta, mais avançada ou mais inclinada. Lentes grande-angulares são mais longas e alteram o comprimento do módulo do nariz.
- **Superado em 18/12/2026.** A SSC30KQ + IMX335 tinha como riscos o processador de um núcleo (relato de que o WFB "mal roda"), o driver do EU2 numa flash pequena e o regulador dedicado. Continua como alternativa econômica. [OpenFPV](https://openfpv.com.ua/en/hardware/vtx/sigmastar-ssc30kq) · [OpenIPC SSC30KQ](https://openipc.org/cameras/vendors/sigmastar/socs/ssc30kq)

#### Comparação LiPo e Li-ion

Valores calculados a partir dos dados de catálogo das células e dos packs. **São estimativas, não pesagens.** A massa da Li-ion conta só as células, sem fios, níquel, isolamento e conector.

| Pack 4S | Fonte | Energia nominal | Massa | Envelope | Corrente de catálogo |
|---|---|---:|---:|---|---|
| GNB LiPo 550 mAh | Gaoneng | 14,8 V × 0,55 Ah ≈ **8,1 Wh** | 65 g | 58 × 31 × 21 mm | 80C no nome do produto |
| GNB LiPo 850 mAh | Gaoneng | 14,8 V × 0,85 Ah ≈ **12,6 Wh** | 102 g | 64 × 30 × 31 mm | 80C no nome do produto |
| 4S1P Molicel P28A (18650) | [Molicel](https://www.molicel.com/product/inr-18650-p28a/) | 4 × 3,6 V × 2,8 Ah ≈ **40,3 Wh** | 4 × 46 g = **184 g** só de células | Células de Ø18,6 × 65,2 mm (máx.). Por exemplo, 2 × 2 ≈ 37 × 37 × 65 mm ou 4 lado a lado ≈ 74 × 65 × 19 mm. | 35 A |
| 4S1P Murata VTC6 (18650) | [Murata](https://www.murata.com/en-global/products/batteries/cylindrical) | 4 × 3,6 V × 3,12 Ah ≈ **44,9 Wh** | 4 × 46,6 g ≈ **186 g** só de células | Células de Ø18 × 65 mm | 30 A contínuos |

**Observação técnica (estimativa).** O ensaio da DarwinFPV registrou 12,1 A por motor a 100% com hélice Gemfan 3520. Quatro motores somariam cerca de 48 A em aceleração máxima. Isso passa dos 30–35 A de catálogo de um pack 4S1P de 18650. Um pack Li-ion 1P só faz sentido para cruzeiro, com aceleração limitada na configuração da FC. Um pack 2P (cerca de 370 g só de células) é incompatível com a manobrabilidade pretendida. A corrente real com as HQProp ainda precisa ser medida. A Li-ion tem mais que o triplo da energia do pack de 850 mAh, com cerca de 1,8 vez a massa. A autonomia efetiva depende da massa total e da tensão sob carga, a medir.

**CONFIRMADO pelo autor em 18/12/2026.** Projetar a baia superior da bateria para o maior envelope entre os packs candidatos: cerca de 65 mm de comprimento, 37 mm de largura e 37 mm de altura, que acomoda a LiPo de 850 mAh e uma 4S1P de 18650 em 2 × 2. Isso exige cintas e batentes ajustáveis e conferência do centro de gravidade com cada pack.

### Cotas para o estudo de encaixe

Em 16/12/2026 foram pesquisados modelos comerciais para estimar volumes. A revisão de 18/12 mantém a escolha original de vídeo DIY com sensor, SoC e rádio externo. **Thinker Base e Flywoo GM10 são referências de dimensão.** A seleção da placa de vídeo, do módulo de câmera, do GPS e do pack específico segue em aberto.

| Sistema a posicionar | Plano original | Referência dimensional provisória para CAD |
|---|---|---|
| Câmera FPV no nariz | IMX335 pretendida para pilotagem | Módulo IMX335 do Thinker com face de **14 × 14 mm**. Reservar profundidade para lente, inclinação, encaixe no suporte e saída do flex. [OpenIPC](https://docs.openipc.org/hardware/openipc/vtx/fpv-thinker-aio/#camera-options) |
| Placa processadora de vídeo | SSC338Q como SoC de referência; SSC30KQ como alternativa econômica. Placa específica a selecionar conforme [estudo de vídeo](03-video.md). | Comparativo com o Thinker Base, exemplo comercial de placa SSC338Q de **25 × 25 mm**. Furação **20 × 20 mm** na PCB e **25,5 × 25,5 mm** com dissipador. Massa de referência de aproximadamente **13,4 g** com câmera e dissipador. [OpenIPC](https://docs.openipc.org/hardware/openipc/vtx/fpv-thinker-aio/) |
| Rádio de vídeo | BL-M8812EU2 como candidato anterior; quantidade e lado de uso a confirmar | Placa de **32 × 32 × 3,4 mm**, USB 2.0, banda de 5 GHz e alimentação de 5 V. Reservar dissipação, cabos, suporte e duas saídas de antena IPEX/MHF-1. O rádio ELRS de controle é integrado à Cube e tem sua própria antena. [LB-LINK](https://www.lb-link.com/M8812EU2-2T2R-802-11a-n-ac-WiFi-Module-pd548696668.html) · [OpenIPC](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/#bl-m8812eu2) |
| GPS | Incluir GPS; modelo a selecionar | Flywoo GOKU GM10 Nano V3.1 como exemplo pesquisado, **12 × 16 × 4,5 mm** e **2,5 g**. Reservar suporte e saída do chicote para a UART da Cube. [Flywoo](https://flywoo.net/products/goku-gm10-nano-v3.1-gps) |
| Bateria e distribuição | LiPo 4S compacta como proposta de referência; Li-ion 4S como candidata à autonomia | GNB LiPo 4S 850 mAh, **64 × 30 × 31 mm**. Incluir cinta, plugue XT30, cabo de balanceamento e ajuste de posição do pack. Reservar volume para capacitor, isolamento e regulador separado se os testes de alimentação indicarem necessidade. [Gaoneng](https://www.gaoneng.shop/products/gaoneng-gnb-4s-14.8v-850mah-80c-xt30-lipo-battery) |

Fazer vista superior e lateral com todos os volumes instalados, inclusive curso de retirada da bateria e acesso aos plugues. Comparar placa de vídeo e rádio lado a lado ou em níveis diferentes antes de fechar largura, altura e rota de ventilação. A geometria final dependerá das dimensões e do campo de visão da lente da IMX335. A segunda câmera não tem espaço reservado no frame desde 18/12/2026. Se for retomada, entra por uma nova versão do módulo do nariz.

No levantamento, registrar dimensões em milímetros a partir do centro do frame e da direção do nariz. As hélices HQProp de 3,5″ têm diâmetro nominal de 88,9 mm, antes da folga de projeto. Para cada módulo, anotar fonte da cota, contorno incluindo componentes, altura, posição dos furos, conector com plugue instalado, espaço para retirar o plugue e massa. Cotar folga dos discos das hélices, acesso de ferramenta, troca de câmera/bateria, proteção contra atrito dos cabos e isolamento elétrico entre placas e estrutura. [Ficha da HQProp T3.5×2×3 na DarwinFPV](https://darwinfpv.com/products/darwinfpv-hqprop-t3-5x2x3grey-propeller)

Comparar uma base monobloco com uma de braços substituíveis usando massa prevista, custo de corte, acesso aos parafusos e custo de reposição. O desenho pode usar impressão 3D para conferir encaixes em bancada e, se aprovados, para suportes de câmera, GPS e antena. O protótipo de encaixe e o frame estrutural têm critérios de validação próprios.

### Primeiro esboço de posicionamento

**REGISTRO DE PROPOSTA · 18/12/2026.** O [primeiro estudo de posicionamento](../hardware/drone/layout-preliminar.svg) reuniu as vistas superior e lateral para um X simétrico de 156 mm entre eixos de motor na diagonal. Durante a revisão, o autor identificou a pequena folga junto às hélices e o contorno da base abaixo da câmera. O primeiro esboço fica como referência da revisão geométrica; o modelo definitivo, as distâncias, o contorno, os braços e os níveis estão em estudo.

No modelo simplificado em planta, com os discos nominais de 88,9 mm, o pack de referência centrado de 64 × 30 mm deixa cerca de 1,9 mm de distância até o disco mais próximo. O envelope de 32 × 32 mm do rádio, centrado 16 mm atrás do centro do frame, deixa cerca de 1,0 mm. Esses valores são cálculos geométricos antes das folgas, tolerâncias e volumes reais. A sobreposição das projeções da bateria, Cube e vídeo representa a hipótese de montagem em alturas distintas.

Para evoluir o primeiro CAD, fechar a disposição das placas, a bateria de referência e a posição dos motores. Levantar as alturas instaladas, os dissipadores, a câmera e sua lente, dimensões e saídas do GPS, espaço dos conectores, antenas, cabos e fixações. Depois comparar as versões de braços e revisar a folga tridimensional com as hélices.

### Modularidade

**CONFIRMADO pelo autor · 18/12/2026.** A modularidade é o critério principal para escolher a geometria. São três módulos:

| Módulo | Intenção do autor | O que o projeto precisa resolver |
|---|---|---|
| Braços substituíveis | Trocar um braço com seu motor sem refazer o frame | Junta braço–corpo (por exemplo, braço preso entre placas), número e posição dos parafusos, rigidez e folga da junta, passagem dos fios do motor e custo de reposição. |
| Aros removíveis | Tirar ou pôr os aros sem desmontar os braços, para voar com ou sem proteção | Fixação independente do braço, acesso aos parafusos ou presilhas, rigidez do aro sozinho, massa e efeito na inércia com e sem aros. *ADIADO em 18/12/2026: aros retirados do Spectre pela massa (~44 g estimados para os quatro).* |
| Nariz como módulo | Trocar o conjunto da câmera inteiro | Interface frontal padronizada (furação, passagem do flex, conector), campo de visão livre com e sem aros e espaço para uma versão futura com segunda câmera. |

O tamanho do frame fica livre. O estudo de geometria deverá calcular a menor distância entre motores que atende a cada arranjo com esses módulos. O cálculo será feito depois que os componentes de volume forem selecionados. **PROPOSTA:** as interfaces e a forma de fixação serão definidas no estudo de geometria.

### Geometrias em comparação

A [prancha de geometrias e resistência](../hardware/drone/geometrias-frame.svg) compara seis arranjos e ilustra o suporte lateral da câmera com a base recuada. O formato, a distância entre motores, o tipo de braço e a construção do conjunto ainda serão escolhidos pelo autor.

| Arranjo | Ideia geométrica | O que avaliar no Spectre |
|---|---|---|
| True X | Quatro motores em configuração quadrada e simétrica | Distribuição equilibrada de alavancas de roll e pitch quando o centro de gravidade está centrado. Campo de visão da câmera, espaço central e dos aros. |
| Wide X | Distância lateral maior que a longitudinal | Reserva de largura e alavanca de roll. A proximidade frente–trás das hélices e a distribuição das massas precisam de revisão. |
| Stretch X | Distância longitudinal maior que a lateral | Reserva de comprimento e alavanca de pitch. Conferir folga lateral, espaço da bateria e interação aerodinâmica entre rotores. |
| Deadcat | Motores dianteiros deslocados para fora e para trás em relação ao X | Favorecer o campo de visão frontal. Conferir centro de gravidade, alavancas diferentes e resposta da Cube com a geometria assimétrica. |
| H | Duas travessas ligadas por corpo central | Acesso e espaço para os módulos. A distribuição das massas, rigidez das juntas e vibração determinam as consequências para o voo. |
| Plus (+) | Um motor à frente, outro atrás e dois nas laterais | Configuração própria no mixer. Conferir a interferência do motor frontal no campo da câmera. |

#### Dimensionamento preliminar (18/12/2026)

**ESTIMATIVA** gerada por `node scripts/spectre-geometria.mjs --svg` ([prancha](../hardware/drone/geometrias-dimensionadas.svg)). Disco de 89,5 mm, aro removível de Ø102,5 mm externo e margens de 3 mm (hipóteses de estudo). A placa MC800S e o módulo do nariz entram com cotas **HIPOTÉTICAS** até a medição. O modelo é em planta e conservador: a câmera fica acima do plano das hélices e inclinada, o que tende a liberar mais ângulo que o calculado.

| Geometria | Diagonal eq. com aros (mm) | Externo com aros (mm) | FOV horizontal livre dos aros | Restrição limitante |
|---|---:|---|---:|---|
| True X | 191 | 238 × 238 | ~62° | Módulo do nariz |
| Wide X | 184 | 253 × 208 | ~97° | Entre hélices vizinhas |
| Stretch X | 208 | 222 × 273 | ~26° | Módulo do nariz |
| Deadcat | 179 | 257 × 210 | ~112° | Baia da bateria |
| H (posições do Wide X) | 184 | 253 × 208 | ~97° | Entre hélices vizinhas |
| Plus | 218 | 320 × 320 | 0° | Módulo do nariz |

**Escolha do autor (18/12/2026): Wide X.** Leitura que apoiou a escolha. A lente de 2,8 mm (~90° horizontais) fica livre dos aros no Wide X, no H e no Deadcat. Uma lente grande-angular de FPV (~140–160°) vai mostrar parte dos aros em qualquer arranjo neste modelo plano. Isso exige conferir no CAD 3D a altura e a inclinação da câmera e o avanço do nariz. Stretch X e Plus ficam maiores e com pior visão nesta configuração.

O quadro registra princípios e aplicações usuais, com resultados de voo do Spectre pendentes. A resposta angular depende tanto das alavancas dos motores quanto do momento de inércia das massas. A Cube precisará de configuração compatível com a posição e orientação reais de cada motor. [Geometrias FPV](https://oscarliang.com/fpv-drone-frames/) · [Wide X e outros arranjos](https://www.rotorama.com/t-ramy) · [Mixer Betaflight](https://betaflight.com/docs/wiki/guides/current/Mixer) · [Dinâmica de quadricópteros](https://www.intechopen.com/chapters/76926)

Exemplo geométrico preliminar para comparar espaço, com disco de estudo de 90 mm, folga radial hipotética de 4 mm e largura ilustrativa de 2,5 mm para o aro. Isso produz um aro de 98 mm de diâmetro interno e 103 mm externo. No primeiro X de 156 mm, as projeções desses aros invadiriam cerca de 5,1 mm do envelope da bateria e 6,0 mm do envelope do rádio. Um X de 180 mm, como exemplo alternativo, deixaria cerca de 6,5 mm e 5,7 mm respectivamente, com largura e comprimento externos de aproximadamente 230 mm. Os números consideram apenas os envelopes planos anteriores. Fixação, tolerâncias, resistência, deformação e alturas ainda precisam de validação. A geometria escolhida poderá exigir outras cotas.

#### Modelo 3D de envelopes rev. A (18/12/2026)

**ESTIMATIVA em CAD.** Primeiro modelo 3D do Spectre, feito com o plugin Physical Engineering (build123d, runtime no WSL). Fonte editável: [`hardware/drone/cad/spectre-rev-a/`](../hardware/drone/cad/spectre-rev-a/handoff.md). O gerador `geometry/build.py` marca cada cota como CATÁLOGO, DECISÃO, HIPÓTESE ou ESTIMATIVA. As saídas geradas (STEP, GLB, visualizador, BOM e medições) ficam em `local/cad/`, fora do Git, e são refeitas pelo builder do plugin. [Imagem do modelo](../hardware/drone/spectre-rev-a.png)

Decisões do autor usadas, todas de 18/12/2026:

- **Braço preso entre placas** (SELECIONADO como primeiro conceito de junta): placa inferior de 2 mm, braços de 4 mm e placa de fixação de 2 mm por cima, nas espessuras de estudo.
- **Sensor separado por flat** (informado pelo autor a partir das fotos do anúncio): só o sensor com o suporte M12 vai no nariz, e a placa do processador fica no centro, acima da Cube.
- **Aros retirados do Spectre** (ADIADO): na primeira montagem, os quatro aros (faixa de 8 mm, 2,5 mm de parede, abas e postes em PETG) somavam cerca de **44 g estimados**, ~11 g por aro. O autor decidiu tirá-los. Pouco antes, tinha escolhido prender o aro pelos parafusos do motor, decisão superada junto com os aros. O gerador mantém a geometria (`AROS = False`) para reavaliar.

Sem aros, o raio do Wide X cai de 92,0 para **80,7 mm** do centro a cada motor, uma diagonal equivalente de ~161 mm. O estudo em planta dava 80,6 mm, e o modelo arredonda para cima para manter 3 mm entre hélices vizinhas. Níveis de estudo em z: braços de 2 a 6 mm, motores de 6 a 24,5 mm, envelope da hélice de 25,5 a 31,5 mm (espessura de 6 mm, hipótese), Cube a 10 mm, placa do processador a 21 mm, placa superior a 33 mm e baia da bateria de 35 a 72 mm. Lente a z = 24 mm, inclinada 20° para cima (hipótese).

Resultado do builder (`assembly-build` e `assembly-verify`, 39 verificações):

| Verificação (mínimo de 3 mm) | Folga medida em 3D |
|---|---:|
| Hélices vizinhas laterais (fd–td) | **3,08 mm** (a mais apertada) |
| Hélice traseira – placa superior | 3,23 mm |
| Hélice – baia da bateria | 5,95 mm |
| Hélice – suporte do nariz | 6,36 mm |
| Hélice traseira – EU2 com dissipador | 7,00 mm |
| Hélice – placa MC800S | 9,69 mm |
| Hélice – câmera | 12,59 mm |
| Campo de visão da lente de 2,8 mm (~90° H × 59° V) – hélices, motores e braços (mínimo de 1 mm) | 6,63 mm |

- **Primeira tentativa recusada.** Com a placa superior de ±22 mm de largura, as hélices passavam a 1,5 mm dela (cálculo: disco até x = 21,4 mm e 1,5 mm abaixo da placa). O builder recusou a montagem em 2 das 39 verificações. A placa foi estreitada para ±18,5 mm, a largura da baia, e a mesma verificação passou sem mudar o limite.
- **Lente de 2,1 mm (diagnóstico separado).** Com uma pirâmide de 129° H × 73° V (ficha da Commonlands; vertical estimada por proporção), as duas hélices dianteiras entram nas bordas da imagem, na faixa de x = 25–76 mm e y = 64–91 mm. Para usar essa lente sem ver hélices, seria preciso subir ou avançar a câmera, ou aceitar hélices nas bordas. Comparar quando a lente for escolhida.
- **Bateria em cima mantida (CONFIRMADO pelo autor, 18/12/2026).** A baia sobre a placa superior parece uma corcunda no modelo, mas a posição não muda a massa, só o centro de gravidade e a inércia. **Estimativa** com massas de catálogo e ~45 g de frame recortado (hipótese): com a LiPo 850 (102 g), o CG fica a ~31 mm de altura, ~2,5 mm acima do centro do plano das hélices (28,5 mm), porque motores, braços, Cube e EU2 estão embaixo. Com a Li-ion 4S 2×2 (184 g), o CG sobe para ~38 mm, ~9 mm acima, com mais inércia em roll e pitch. A caixa do modelo tem os 37 mm de altura das 18650; a LiPo tem 31 mm. **Prioridade definida pelo autor (18/12/2026):** o Spectre é otimizado para manobras com a LiPo. A Li-ion fica para voos ocasionais de exploração, com mais autonomia, usando a mesma baia, sem mudar o frame por causa dela. A ideia de baixar a pilha para a Li-ion foi descartada. A bateria embaixo do frame foi descartada: viraria apoio no pouso e atrapalharia a visão inferior da câmera.
- **Massa da estrutura (estimativa).** As placas e os braços modelados maciços, sem furos nem alívios, em carbono de 1,6 g/cm³, somam **~75 g**. É um teto pessimista: um frame real recortado pesa bem menos. A meta flexível de 250 g torna o alívio das placas uma tarefa da próxima revisão.

#### Esqueleto estrutural rev. B (18/12/2026)

**ESTIMATIVA em CAD.** Fonte: [`hardware/drone/cad/spectre-rev-b/`](../hardware/drone/cad/spectre-rev-b/handoff.md). A rev. A fica como base de comparação. [Vista 3D](../hardware/drone/spectre-rev-b.png) · [Planta das placas e braços](../hardware/drone/spectre-rev-b-planta.png)

- **Junta dos braços.** O braço de 4 mm entra até 22 mm do centro e fica apertado por 2 parafusos M3, a 27 e 39 mm do centro, entre a placa inferior e a placa de fixação (2 mm cada). As placas ganham abas de 16 mm sobre a raiz do braço, com pelo menos ~6 mm de material em volta de cada furo. As abas ficam ~17,5 mm abaixo das hélices.
- **Ponta do braço.** 4 furos M2 de 9 × 9 mm, de catálogo, e furo central de 5 mm para o eixo.
- **Pilha.** 4 espaçadores M3 de 25 mm em (±14; ±22,5) mm, na frente e atrás da MC800S, e calços de 4 mm entre as placas nesses pontos. O EU2 recuou 5 mm (centro em y = −42 mm). A Cube vai na placa de fixação, com furos M2 de 26 × 26 mm.
- **Placa superior.** Rasgos para 2 cintas de até 15 mm e 3 recortes de alívio. A placa inferior tem um recorte sob o EU2, que serve também de entrada de ar.
- **Verificações.** O builder aprovou as 60 verificações, e o `assembly-verify` as refez. Folgas novas: espaçador–MC800S 1,0 mm, espaçador–EU2 1,0 mm, calço–braço 0,9 mm, espaçador–Cube 3,4 mm, abas–hélices 17,5 mm. As folgas das hélices e do campo de visão da rev. A não mudaram. As folgas de 1 mm dependem das medidas reais da MC800S e do EU2.
- **Massa da estrutura (estimativa).** Primeira versão: 77,6 g, porque as abas de 22 mm pesavam ~11 g por placa. Com o centro estreitado para ±20 mm, abas de 16 mm e recortes maiores: **~65,5 g**, mais ~3,9 g de espaçadores e calços de alumínio, sem parafusos. Distribuição: placa inferior 12,3 g, placa de fixação 13,4 g, placa superior 8,4 g, suporte do nariz 4,2 g e 4 braços de 6,8 g (27,3 g). Os braços são ~42% da estrutura. A junta entre duas placas, que permite trocar os braços, custa uma placa a mais em relação a um frame de peça única.
- **Ajustes pedidos pelo autor (18/12/2026).** (1) **Folga de ~6 mm entre hélices vizinhas**, em vez de 3 mm, por causa da flexão das hélices e dos braços, de braços tortos depois de batidas e da interação aerodinâmica. Raio de 80,7 para **83,3 mm** do centro a cada motor: diagonal de ~167 mm, ~226 × 185 mm com as hélices. (2) **Mais 2 calços no eixo**, em (0; 28) e (0; −57) mm, para amarrar as duas placas, que trabalham juntas como uma viga em "I" se estiverem bem ligadas. Para a porca do calço traseiro caber sob o EU2, o rádio subiu de 1 para 3 mm acima da placa de fixação, o corpo cresceu 2 mm para trás (y = −62 mm) e o recorte traseiro encolheu 2 mm. Resultado: **65 verificações aprovadas** (entrega `spectre-rev-b-002`). Folgas: hélices vizinhas **6,06 mm**, hélice–placa superior 5,2 mm, hélice–bateria 8,1 mm, hélice–EU2 7,9 mm, calço traseiro–EU2 5,0 mm. Campo de visão da lente de 2,8 mm livre com folga de 7,1 mm. A lente de 2,1 mm continua mostrando as hélices dianteiras nas bordas. Estrutura com **~67,1 g** estimados e ~4,2 g de espaçadores e calços. As folgas de 1 mm dos espaçadores até a MC800S e o EU2 continuam dependendo das medidas reais.

#### Junta reforçada rev. C (18/12/2026)

**ESTIMATIVA em CAD**, pedida pelo autor depois da estimativa de queda (abaixo). Fonte: [`hardware/drone/cad/spectre-rev-c/`](../hardware/drone/cad/spectre-rev-c/handoff.md). [Planta](../hardware/drone/spectre-rev-c-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-c.png)

- **Placa de fixação de 2,5 mm** (era 2 mm). Ela continua no meio do sanduíche, sobre os braços; de cima, só as abas aparecem. A versão de 3 mm também foi modelada (82,2 g de estrutura), mas sobrava: pela conta, 2,5 mm já faz a aba aguentar mais que o braço.
- **Batente central:** estrela de carbono de 4 mm, da mesma chapa dos braços, entre as placas. Cada braço tem uma **lingueta de 8 × 5 mm** na raiz, que encaixa num entalhe do batente com 0,15 mm de folga. Numa batida lateral, o braço apoia no batente em vez de forçar só os parafusos. Furo central de 8 mm para os fios. Os parafusos M2 da Cube atravessam placa de fixação, batente e placa inferior.
- **Parafuso externo da junta** de 39 para 43 mm do centro; aba até 51 mm.
- **Verificações:** 70 aprovadas (entrega `spectre-rev-c-002`). Folga entre batente e braços medida: 0,15 mm, como projetado. Folgas das hélices e da câmera iguais às da rev. B.
- **Queda (`scripts/spectre-queda.mjs`, seção rev. C):** quando o braço chega à ruptura, a aba de 2,5 mm fica em ~352 MPa (~59% da resistência estimada). O parafuso externo recebe ~3,3 kN, contra ~4,5 kN de esmagamento do furo. A lingueta de 8 mm, ~104 MPa de cisalhamento; a de 6 mm ficava no limite (~139 MPa). Agora o braço volta a ser o "fusível", como pede a modularidade. Os valores dependem das propriedades reais do carbono.
- **Massa da estrutura (estimativa):** **~78,7 g**, contra 67,1 g na rev. B. Acréscimos: placa de fixação +3,5 g, batente 5,1 g, placa inferior com recorte central menor por causa dos furos da Cube, linguetas. **Próximo passo sugerido:** uma rodada de alívio, com recortes extras nas placas onde a conta mostra folga.

#### Nariz no padrão FPV e fios rev. D (18/12/2026)

**ESTIMATIVA em CAD**, com o pedido do autor: suporte de câmera no padrão já usado em FPV e lente grande-angular na IMX415. Fonte: [`hardware/drone/cad/spectre-rev-d/`](../hardware/drone/cad/spectre-rev-d/handoff.md). [Planta](../hardware/drone/spectre-rev-d-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-d.png)

- **Suporte no padrão FPV "micro".** O sensor e o suporte M12 ficam numa gaiola impressa de 19 mm de largura, o tamanho de câmera FPV mais comum, presa entre duas laterais por um parafuso M2 de pivô e outro de trava num rasgo em arco. Inclinação ajustável de **0° a 50°**; referência a 30°. As laterais e a base são uma peça impressa (TPU ou PETG). A base fica presa sob os 2 espaçadores dianteiros, que passam a 23 mm, e no calço dianteiro. A placa inferior continua recuada, com a visão de baixo livre.
- **Posição da lente.** A frente da lente fica em y = 60 mm e z = 32 mm a 30°, 6 mm mais à frente e 8 mm mais alta que nas revisões anteriores, escolha feita pela simulação abaixo.
- **Lente grande-angular (PROPOSTA).** M12 de 2,1 mm (Commonlands, 129° H / 142° D, ficha do fabricante). `node scripts/spectre-visao.mjs` traça os raios de cada pixel e mede a parte da imagem coberta por hélices: na posição antiga, ~3%; na nova, **~0,7% a 20°, ~0,3% a 30° e 0% a partir de 40°**. Com a lente de 2,8 mm, as hélices não aparecem em nenhuma posição. No CAD, a 30° a lente de 2,1 mm ainda toca as pontas das hélices dianteiras (sobreposição de 14 mm³, contra ~4.480 mm³ na posição antiga).
- **Lente de 1,8 mm (pergunta do autor, sem ficha).** Supondo ~160° H, as hélices cobririam ~3,4% da imagem a 30° na posição nova. Uma lente tão curta também pode não cobrir o sensor de 1/2,8″ inteiro, dando cantos pretos, e distorce mais. **PROPOSTA:** manter a 2,1 mm como referência. A 1,8 mm só entra com ficha que confirme FOV e círculo de imagem para a IMX415.
- **Fios dos motores.** Dois pares de rasgos de abraçadeira (1,5 × 3 mm) por braço, a 62 e 68 mm do centro. Ficam fora do trecho mais carregado: o momento ali é ~66% e ~47% do da raiz, e o rasgo tira ~21% da largura. Os fios seguem por cima do braço e da aba até as portas laterais da Cube. O furo central de 8 mm do batente fica para outros fios.
- **Verificações:** 74 aprovadas (entrega `spectre-rev-d-001`). Curso da câmera de 0° a 50°: 2,4 mm das peças fixas. Gaiola–laterais: 0,5 mm. Lente de 2,8 mm livre com folga de 14 mm. Uma verificação inicial, nariz–espaçador dianteiro, foi retirada porque o contato é intencional (a base fica sob o espaçador). Pelo desenho, as laterais ficam a 1,0 mm do espaçador.
- **Massa da estrutura (estimativa):** ~79,4 g; o suporte do nariz tem ~5,4 g em PETG.

#### Cauda com reguladores e antenas rev. E (18/12/2026)

**ESTIMATIVA em CAD**, com a [proposta de alimentação do vídeo](#alimentacao-do-video-e-antenas-do-eu2-proposta-18-12-2026). Fonte: [`hardware/drone/cad/spectre-rev-e/`](../hardware/drone/cad/spectre-rev-e/handoff.md). [Planta](../hardware/drone/spectre-rev-e-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-e.png)

- **Por que atrás.** Os reguladores não cabem no corpo: entre o EU2, a MC800S e as placas não sobram nem 4 mm. Atrás do corpo, a faixa central até ~18 mm para cada lado fica fora do alcance das hélices traseiras.
- **Cauda na própria placa inferior.** O autor preferiu a cauda integrada a uma bandeja impressa separada (testada no mesmo dia: ~4,5 g em PETG e 2 parafusos). A placa inferior de carbono ganha uma cauda de 44 × 33 mm, com ~3,3 g a mais. Ela tem uma janela de 26 × 14 mm sob os reguladores, para ar e massa, e rasgos de abraçadeira.
- **Reguladores ("tamanho comum", pedido do autor).** Envelope do regulador de 5 V: Matek BEC12S-PRO, 35 × 24 × 5,5 mm, deitado na cauda. Envelope do buck-boost de 12 V: Pololu S13V25F12, 23 × 23 × 10 mm, por cima, com 2 mm de ar. A compra será de equivalentes (AliExpress, Mercado Livre ou Amazon). Refazer as folgas com as peças recebidas.
- **Antenas.** Presas no fundo da cauda por abraçadeira e termorretrátil, o jeito comum no FPV. Ficam em "V" a 90° entre si, 45° da vertical para fora e 30° para trás. O envelope de Ø5 × 40 mm é hipótese.
- **Verificações:** 89 aprovadas (entrega `spectre-rev-e-004`), entre elas:
  - antenas a ~20 mm das hélices traseiras e cauda a 23,5 mm;
  - reguladores a 15,5 mm das hélices, 6 mm do EU2 e ~18 mm do GPS. A meta de ≥ 10 mm até o GPS reduz o ruído; é critério de projeto, não exigência de fabricante;
  - o regulador de 5 V fica a 1,5 mm da placa de fixação.
- **Massa da estrutura (estimativa):** ~81,8 g. Os reguladores somam ~8,8 g de catálogo e as antenas ~3 g (hipótese).
- **Centro de gravidade (ESTIMATIVA, com massas de catálogo e hipóteses):** a MC800S, o EU2 com dissipador, o sensor com lente e as hélices não foram pesados.
  - Na rev. D, o CG ficava ~2 mm atrás do centro dos motores. Com a cauda, fica **~6,5 mm atrás**: os motores traseiros carregam ~57% do peso, contra ~43% nos dianteiros.
  - Para voltar ao centro, a LiPo teria de ir ~18 mm para a frente, e a placa superior só deixa ~0,5 mm. Se a MC800S aceitar 5 V e o regulador de 12 V sair, o CG fica em ~5,5 mm.
  - *Superado na mesma data:* em vez de alongar a placa superior, a [rev. F](#x-recuado-para-centralizar-o-cg-rev-f-18-12-2026) recua o "X" dos motores 9 mm. O cálculo no modelo deu ~5,7 mm para a rev. E.

#### "X" recuado para centralizar o CG rev. F (18/12/2026)

**ESTIMATIVA em CAD.** Pedido do autor: corrigir o CG da rev. E mantendo os três andares (base, eletrônica empilhada, bateria em cima). Fonte: [`hardware/drone/cad/spectre-rev-f/`](../hardware/drone/cad/spectre-rev-f/handoff.md). [Planta](../hardware/drone/spectre-rev-f-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-f.png)

- **Três andares mantidos (decisão do autor, 18/12/2026).** Dois andares mais largos poriam placas sob os discos das hélices: o corpo só pode ir a ~±27–29 mm do centro, e a Cube e a MC800S lado a lado pedem ~±38 mm. A bateria dentro ou embaixo baixaria o CG para longe das hélices, o que é pior para manobras.
- **O que mudou.** O "X" recua **9 mm** em relação ao corpo: braços, motores, hélices, batente central e abas da junta. Placas, pilha, nariz, bateria, EU2, GPS e cauda ficam onde estavam. Recuar só a bateria não dava: a lente sobe acima da placa superior a partir de ~30° de inclinação.
- **Por que 9 mm e não 6.** Braços, motores, hélices e batente (~80 g) andam junto com o "X". Por isso, cada milímetro de recuo corrige só ~0,7 mm de CG.
- **CG (ESTIMATIVA, agora calculado no próprio modelo).** Estrutura por volume × densidade; os demais itens com massas de catálogo ou hipóteses (MC800S 10 g, EU2 com dissipador 8 g, câmera com lente 6 g, hélices 2,5 g cada, antenas 1,5 g cada).
  - Rev. E: ~5,7 mm atrás do centro dos motores. A conta à mão anterior dava ~6,5 mm.
  - Rev. F: **~0,3 mm à frente**, ou seja, centrado.
  - Massa estimada sem fios e parafusos: ~278 g com a LiPo de 850 mAh.
  - O recuo é um parâmetro (`X_RECUO`): ajustar depois de pesar as peças.
- **Consequências.**
  - Os dois espaçadores traseiros laterais cairiam sobre a raiz dos braços traseiros. Passam a **um espaçador central** em (0; −22,5), o único ponto livre entre a MC800S e o EU2. A placa superior fica com três apoios.
  - Os dois furos M2 dianteiros da Cube saem do batente: bucha M2 de 4 mm em cada um.
- **Bônus na câmera.** A lente fica 9 mm mais à frente das hélices. Com a de 2,1 mm, `node scripts/spectre-visao.mjs --lente 2.1 --incl 30 --y 69 --z 32` dá **0% de hélices** de 0° a 40°; antes eram ~0,3% a 30°. A de 1,8 mm hipotética cai para ~1,5% a 30°. A folga do campo de visão da lente de 2,8 mm sobe de 14 para 19,6 mm.
- **Verificações:** 93 aprovadas (entrega `spectre-rev-f-001`), entre elas:
  - hélices dianteiras a 5,7 mm da placa superior e 6,7 mm da bateria; traseiras a 5,4 mm da placa superior e 7,7 mm do EU2;
  - antenas a 12,8 mm das hélices;
  - espaçador central a 1,0 mm da MC800S e do EU2;
  - calço central a 1,6 mm do batente.
- **Massa da estrutura (estimativa):** ~81,9 g.

#### Capa modular contra chuvisco com visual cyberpunk rev. G (19/12/2026)

**ESTIMATIVA em CAD.** Pedido do autor: capa nas laterais, na frente e na cauda, com um visual meio cyberpunk e futurista. Alívios de massa ficam para depois de pesar as peças (decisão do autor). Fonte: [`hardware/drone/cad/spectre-rev-g/`](../hardware/drone/cad/spectre-rev-g/handoff.md). [Planta](../hardware/drone/spectre-rev-g-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-g.png)

- **Capa principal (TPU, ~6,1 g).**
  - Paredes facetadas de 1,2 mm em volta da pilha. São mais largas no meio (±22,5 mm) e estreitas na frente e atrás (±20 mm), onde as hélices passam mais perto.
  - Na frente, "bochechas" diagonais ao lado do nariz. Sobre o EU2, três fendas inclinadas de cada lado.
  - Aberta embaixo e atrás, para o EU2 ventilar.
  - Presa por presilhas em C que encaixam por pressão nos 3 espaçadores, logo abaixo da placa superior. Tira e põe sem desmontar.
- **Capota da cauda (TPU, ~2,3 g).** Teto em duas águas com aleta central e saias laterais sobre os reguladores. É presa pelas mesmas abraçadeiras, que passam por rasgos no teto.
- **Visual.** O cyberpunk vem das facetas, das bochechas, das fendas inclinadas, da aleta e da cor do TPU (no render, ciano e magenta). LEDs ficam como ideia futura; ainda não foram desenhados nem estimados.
- **Verificações:** 119 aprovadas (entrega `spectre-rev-g-001`), entre elas:
  - capa a 3,5 mm das hélices traseiras e 5,7 mm das dianteiras;
  - capa a 0,3 mm da MC800S (envelope de 38 mm, hipótese) e a 2,7 mm do EU2;
  - capa a 0,37 mm do nariz; curso da câmera de 0° a 50° sem mudança (2,4 mm);
  - capota a 1,1 mm do regulador de 12 V e a 4,6 mm das antenas.
  - Uma primeira tentativa falhou com a capa a 0,2 mm da MC800S e a bochecha encostando no nariz. As peças foram corrigidas sem mexer nos limites.
- **Massa e CG.** A capa fica fora do total da estrutura (~81,9 g) e do voo normal. Com ela, o conjunto vai a ~287 g estimados, e o CG passa a ~0,2 mm atrás do centro dos motores.
- **Risco (mantido da proposta).** Temperatura do EU2 e da MC800S com a capa: medir na bancada com e sem ela antes de voar com a capa. É para chuvisco leve.

#### Base JeNo 3,5" adaptada às nossas peças rev. I (19/12/2026)

**ESTIMATIVA em CAD.** Decisões do autor em 19/12/2026:
- deixar a capa de lado por enquanto;
- usar como base o **JeNo 3/3,5"** v1.2.1, versão 3,5" multi plates, e modificar só o necessário para caber as nossas peças.

O JeNo é da WE are FPV (nochamo e Jérôme "Jéjé FPV"), https://github.com/WE-are-FPV/JeNo-3-3.5, sob licença CC BY 4.0. O DXF original vai sem alteração em `inputs/`, com o crédito. Fonte: [`hardware/drone/cad/spectre-rev-i/`](../hardware/drone/cad/spectre-rev-i/handoff.md). [Planta](../hardware/drone/spectre-rev-i-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-i.png)

- **Fica como no JeNo:**
  - braços de 4 mm, separados, presos por porca de pressão e encaixados na chave central;
  - contornos e recortes das placas;
  - placa de cima com os rasgos da cinta;
  - placas laterais da câmera de 25°.
- **Mudanças para as nossas peças:**
  1. Corpo de 31 mm em vez de 20 mm, para a Cube e a MC800S empilhadas. As placas laterais da câmera ficam 11 mm mais altas.
  2. Espaçadores do meio recuados 2,7 mm para livrar a MC800S.
  3. Furação de 26 × 26 na placa do meio para a Cube.
  4. Cauda na placa de baixo para os reguladores e as antenas, como na rev. E.
  5. Berço impresso para o EU2, que não tem furação de fixação. É preso na furação 20 × 20 do JeNo e segura a placa pelas bordas.
  6. Câmera com gaiola de 19 mm entre as placas laterais.
- **O que muda em relação às revisões A a G:**
  - A câmera passa a ter **inclinação fixa de 25°**. O suporte de 0° a 50° sai.
  - A folga entre hélices vizinhas fica em **5,7 mm**, a do JeNo, contra os ~6 mm decididos em 18/12.
  - A bateria vai para y = +16 mm, um pouco à frente, para centrar o CG.
- **Verificações:** 91 aprovadas (entrega `spectre-rev-i-001`). As folgas mais apertadas dependem de envelopes que são hipótese:
  - espaçador do meio a 0,57 mm da MC800S;
  - EU2 a 0,59 mm dos espaçadores;
  - câmera a 0,55 mm das placas laterais.
  - Uma primeira tentativa falhou com o berço encostando nos espaçadores. Ele ganhou recortes e o EU2 foi centralizado, sem mexer nos limites.
- **Massa e CG (estimativa):**
  - estrutura de ~53,9 g (rev. G: ~81,9 g);
  - total de ~254 g com a LiPo de 850 mAh, sem fios e parafusos;
  - CG a 0,1 mm do centro dos motores.
- **Câmera:** a lente fica acima do disco das hélices. `spectre-visao.mjs` (agora com `--R` e `--ang`) dá 0% de hélices na imagem com a lente de 2,1 mm de 20° a 30°.
- **Queda:** com o perfil real do braço, tirado do DXF, a conta estima ~2,3–2,4 m sobre um motor, contra ~1,9 m da rev. H. Detalhes em [Resistência estrutural](#resistencia-estrutural).
- **Rev. H (estudo parado).** A versão arredondada com capa de TPU em 2 metades ficou registrada em [`spectre-rev-h/`](../hardware/drone/cad/spectre-rev-h/handoff.md), sem continuidade por decisão do autor.

#### Sem cauda, com mochila de TPU rev. J (19/12/2026)

**ESTIMATIVA em CAD.** Pedido do autor: tirar a cauda ("bunda") e prender as antenas num suporte de TPU nos espaçadores traseiros, como os suportes de TPU do JeNo. Fonte: [`hardware/drone/cad/spectre-rev-j/`](../hardware/drone/cad/spectre-rev-j/handoff.md). [Planta](../hardware/drone/spectre-rev-j-planta.png) · [Vista 3D](../hardware/drone/spectre-rev-j.png)

- **Placa de baixo com o contorno do JeNo**, sem a cauda de carbono.
- **Mochila de TPU** (~6,6 g, desenho nosso) presa nos dois espaçadores traseiros:
  - regulador de 12 V em pé na frente, regulador de 5 V em pé atrás;
  - duas luvas para as antenas do EU2 em "V";
  - janelas para ventilar.
- **Por que os dois reguladores foram para a mochila:** sob a placa de cima, o de 5 V ficaria a 2,87 mm da hélice traseira (mínimo 3 mm) e, girado, batia nos espaçadores. Empilhar os dois sobre o EU2 deixaria só 0,5 mm de ar para ele.
- **GPS 4,5 mm à frente**, a 10,8 mm do regulador de 12 V e a 16 mm das antenas.
- **MC800S de 38 × 38 mm** (informado pelo autor em 19/12/2026; a altura continua hipótese). Por isso ela não cabe atrás da Cube, entre espaçadores a ~33 mm, e o corpo de 31 mm continua.
- **Verificações:** 107 aprovadas (entrega `spectre-rev-j-001`). Antenas a 7 mm das hélices; mochila a 5,8 mm das hélices e a 1 mm do EU2; EU2 com ~18 mm livres acima.
- **Comparação com a rev. I:**
  - estrutura de ~56,9 g, ~3 g a mais;
  - CG centrado com a bateria no mesmo lugar (y = +16);
  - traseira ~15 mm mais curta, flexível e barata de reimprimir;
  - antenas e reguladores mais longe do GPS.
- **CONFIRMADO pelo autor em 19/12/2026:** este é o formato do frame.
- **Pacote de orçamento (19/12/2026):** DXF, STEP, STL e PDF em escala 1:1 em [`hardware/drone/fabricacao/spectre-rev-j/`](../hardware/drone/fabricacao/spectre-rev-j/LEIA-ME.md). São 10 peças de carbono em 4 espessuras e 2 impressas. Serve para pedir preço; o corte espera as medidas reais.
- **Vão da frente (ESTIMATIVA):** ~28 mm entre a MC800S e a câmera, dos quais ~10 mm até os espaçadores dianteiros. **PROPOSTA:** estudar ali o regulador de 5 V em pé, o que aliviaria a mochila e deixaria a bateria recuar ~5 mm. Falta conferir a passagem do flat da câmera.

#### Bloco da câmera no nariz e corpo baixo rev. K (19/12/2026)

**ESTIMATIVA em CAD.** Fonte: [`hardware/drone/cad/spectre-rev-k/`](../hardware/drone/cad/spectre-rev-k/handoff.md). [Planta](../hardware/drone/spectre-rev-k-planta.png) · [Vistas 3D](../hardware/drone/spectre-rev-k.png) · [Pacote de orçamento](../hardware/drone/fabricacao/spectre-rev-k/LEIA-ME.md)

- **Motivo.** A placa do sensor da MC800S também tem 38 × 38 mm (foto do anúncio enviada pelo autor). A frente da rev. J, para um sensor de 19 mm, não serve. *A rev. J fica superada.*
- **O que mudou:**
  - MC800S em bloco num nariz de TPU, a 25°, sem as placas laterais de carbono;
  - braços 2,5 mm mais longos, para o bloco passar entre as hélices dianteiras;
  - corpo de 20 mm em vez de 31 mm;
  - suporte traseiro de TPU pequeno, com os dois reguladores e as antenas, no lugar da mochila.
- **Câmera:** ponta da lente 7,4 mm atrás da linha da frente das hélices; 0% de hélices na imagem com as lentes de 2,8 e de 2,1 mm.
- **Folgas:** bloco da câmera a 3,4 mm das hélices (mínimo 3); hélices vizinhas a 8,7 mm; LiPo e Li-ion a pelo menos 5,5 mm.
- **Massa e CG:** estrutura de ~57,5 g, total de ~271 g com a LiPo de 850 mAh, CG no centro dos motores com a bateria em y = −1,3. O bloco da câmera entra com 32 g (ESTIMATIVA por soma das partes, faixa de 27 a 38 g); a primeira conta usava 19 g.
- **Verificações:** 111 aprovadas (entrega `spectre-rev-k-001`).
- **Carbono:** 8 peças em 3 espessuras. Nenhuma depende mais da altura da MC800S. Antes de cortar, conferir a furação da Cube e a largura de 38 mm do bloco.
- **Medidas do bloco:** espaçador, furação, conectores e lente são ESTIMATIVA pela foto. Afetam o nariz impresso.

#### Frame adaptado à placa do Xiaomi 12 Pro rev. L (20/12/2026)

**ESTIMATIVA em CAD, só para reservar espaço.** Fonte: [`hardware/drone/cad/spectre-rev-l/`](../hardware/drone/cad/spectre-rev-l/handoff.md). [Planta](../hardware/drone/spectre-rev-l-planta.png) · [Vistas 3D](../hardware/drone/spectre-rev-l.png)

- **Motivo.** O autor selecionou o Xiaomi 12 Pro como câmera (ver [vídeo](03-video.md)) e pediu o frame adaptado à placa. O celular ainda não foi comprado; placa e câmeras foram medidas em fotos. Não serve para cortar.
- **Pedidos do autor:** placa bem ventilada por baixo; mudanças seguindo as curvas do JeNo; placas com bastante carbono, sem janelas grandes; folha de grafite sobre o processador a avaliar (descartada em 29/12/2026).
- **O que mudou:**
  - placa do celular (~46 × 68 mm) deitada entre a Cube e a placa de cima, com dissipador por cima. Fica 1 mm de ar sobre a Cube, e ~65% da parte de baixo da placa fica sem nada embaixo, com laterais abertas;
  - espaçadores do meio nas laterais, em orelhas arredondadas, e os da frente adiantados, com frente arredondada nova na placa de cima. Os do JeNo cairiam dentro da placa do celular;
  - corpo de 25 mm (rev. K: 20 mm) e braços +1 mm, para dar folga aos cantos da placa;
  - nariz de TPU novo, com as duas câmeras do celular em pé a 25°, entrando por trás;
  - suporte traseiro com a nossa placa de energia, que substitui os dois reguladores da MC800S, e a plaquinha do USB do celular.
- **Folgas:** placa do celular a 4,1 mm das hélices (mínimo 3); é a folga que mais depende da medida real. Nariz a 3,9 mm; hélices vizinhas a 9,9 mm.
- **Câmera:** a grande-angular (~103° × 71° estimados) fica com 0% de hélices na imagem. Com o nariz 8 mm mais atrás, as hélices cobriam ~1%.
- **Massa e CG:** estrutura de ~62 g e total de ~285 g com a LiPo de 850 mAh (rev. K: ~271 g). O CG fica no centro dos motores com a bateria em y = +12,2.
- **Verificações:** 134 aprovadas (entrega `spectre-rev-l-001`).
- **Pendências:** medir placa, câmeras e lado do processador; definir a fixação da placa e o lado do dissipador; desenhar a placa de energia; medir o calor filmando.

### Resistência estrutural

#### Estimativa de queda e impacto nos braços (rev. B, 18/12/2026)

**ESTIMATIVA** por `node scripts/spectre-queda.mjs`. Braço em balanço a partir da borda da aba (34,3 mm livres até o motor). O impacto é tratado como rígido: a energia cinética da massa efetiva vai toda para a flexão do braço. Hélice, sino do motor, chão macio e atrito são ignorados, então os números absolutos são conservadores e servem para comparar variantes. Carbono com 55 GPa e 600 MPa (HIPÓTESE). Massas e raios de giração estimados pelo modelo: ~250 g com a LiPo e ~330 g com a Li-ion.

| Largura do braço (4 mm de espessura) | Energia até romper | Queda plana (só a inércia da ponta) | Queda sobre um motor, LiPo | Idem, Li-ion | Batida lateral na ponta, LiPo |
|---:|---:|---|---|---|---|
| 12 mm | 0,60 J | ~4,5 m | ~1,7 m | ~1,3 m | ~17 km/h |
| 14 mm | 0,70 J | ~5,2 m | ~2,0 m | ~1,5 m | ~18 km/h |

- **Sensibilidade.** Com resistência de 400 a 800 MPa e módulo de 45 a 70 GPa, a queda sobre um motor vai de ~0,7 a ~4,2 m. O material real decide o valor; o ensaio de bancada com um braço de reserva vale mais que a conta.
- **Largura.** Para seção retangular, a energia até a ruptura é proporcional ao volume do trecho livre. O braço de 12 mm economiza ~4 g nos quatro e perde ~14% de energia. **PROPOSTA:** manter 14 mm.
- **Junta, fora do plano (achado).** Quando o braço chega à ruptura, a borda da aba da placa de fixação recebe ~1,5 kN. Com 2 mm de placa e 10 mm de aba além do parafuso externo, a aba chega a ~695 MPa e **rompe antes do braço**. Com 6,5 mm de aba, ~452 MPa, margem pequena. Com placa de 3 mm, ~200–310 MPa.
- **Junta, no plano (achado).** Numa batida lateral, o braço transmite ~78 N·m à junta. Com os parafusos a 12 mm um do outro, cada um recebe ~6,5 kN, acima do cisalhamento estimado de um M3 classe 8.8 (~4,8 kN em cisalhamento duplo) e do esmagamento do furo do braço (~4,5 kN). Com 20 mm entre os parafusos, ~3,9 kN, ainda perto do limite.
- **Leitura.** Pela modularidade, o braço (peça barata e fácil de trocar) deveria quebrar antes da placa (peça cara, que exige desmontar a pilha). Hoje é o contrário. *Aplicado na [rev. C](#junta-reforcada-rev-c-18-12-2026).* **PROPOSTAS originais para a rev. C:** placa de fixação de 3 mm (~+7 g); parafusos da junta mais afastados (~20 mm) ou um batente que trave o giro do braço no plano, por exemplo as raízes dos braços encostando num bloco central; aba com menos balanço além do parafuso externo.


#### Braço afinado (rev. H) e braço do JeNo (rev. I), 19/12/2026

**ESTIMATIVA** por `node scripts/spectre-queda.mjs`, viga de seção variável com a força no eixo do motor. As hipóteses de material são as mesmas acima.

- **Rev. H (estudo parado).**
  - O braço de 14 mm afinado até 11 mm continua rompendo na raiz e aguenta ~1,9 m sobre um motor, contra ~1,7 m do braço reto.
  - Um rasgo de alívio de 6 mm no meio derrubaria para ~0,7 m, então ficou de fora.
- **Rev. I (braço do JeNo, 4 mm).** O perfil foi tirado do DXF por `hardware/drone/cad/perfil_braco_jeno.py`.
  - A largura vai de ~11 mm junto às placas até 8 mm entre r 57 e 64 mm.
  - Pela conta, ele rompe junto à borda da placa do meio (r ≈ 29 mm) com ~340 N na ponta, metade da força do braço de 14 mm. Isso alivia a junta.
  - Absorve ~0,9 J: **~2,3–2,4 m** sobre um motor, com ~254 g, e ~23 km/h numa batida lateral.
  - O ensaio de bancada com um braço de reserva continua valendo mais que a conta.

- **Braços e transições.** Modelar a abertura para o motor, a ligação ao corpo, o perfil de largura ao longo do vão e as transições arredondadas. Um braço em balanço com força na ponta tem momento de flexão crescente até a raiz, aproximadamente `M = F × L` na junção. O alargamento local, inclusive no trecho intermediário, a orientação das fibras e as aberturas podem influenciar rigidez à flexão e torção, distribuição de tensões e modos de vibração. [Teoria de vigas](https://mechanics.ju.se/SolidMechanics/BeamTheory.html)
- **Largura e espessura.** Para uma seção retangular idealizada, o momento de área para flexão fora do plano é `I = b × t³ / 12`, sendo `b` a largura e `t` a espessura da placa. A rigidez elástica depende de `EI` nesse modelo. Um braço de laminado de carbono exige as propriedades e orientações das camadas reais. [Teoria de vigas](https://mechanics.ju.se/SolidMechanics/BeamTheory.html) · [Propriedades dos laminados](https://www.mdpi.com/2079-6439/14/3/29)
- **Furação, juntas e aros.** Conferir tensões locais junto aos furos, distância às bordas, comprimento dos parafusos, transferência de carga ao corpo, flexão, torção e deformação dos aros. Comparar braços inteiriços com braços substituíveis e prever como reparar colisões ou desgaste. [Estudo de concentração de tensão em laminados](https://www.mdpi.com/2504-477x/10/4/196)
- **Verificação antes da fabricação.** Definir materiais reais, espessuras, disposição de fibras, cargas de empuxo, torção e impactos considerados. Comparar rigidez, tensões, modos de vibração, massa e deflexão das variantes em CAD, cálculo e análise estrutural. Validar o protótipo com as medidas e ensaios correspondentes, incluindo o espaço das hélices.

## Energia e autonomia

- O autor aceita considerar mais massa para o conjunto, desde que preserve a manobrabilidade. A **proposta** é partir de uma LiPo 4S compacta com massa e envelope conhecidos para o CAD e verificar se uma Li-ion 4S candidata à autonomia cabe na mesma estrutura.
- Em conversa anterior foi sugerida LiPo 4S 850 mAh como primeiro pack. Estimativa antiga de 213–228 g e 7–12 min era apenas um cenário, não pesagem nem teste; não representa garantia com sistema de vídeo definitivo.
- Para comparar volumes no primeiro esboço, usar como referências de catálogo duas LiPo 4S com XT30. A GNB 850 mAh tem **64 × 30 × 31 mm** e **102 g** nominais. A GNB 550 mAh tem **58 × 31 × 21 mm** e **65 g** nominais. São candidatas para o estudo de espaço e massa. A escolha do pack depende também da carga dos motores com as hélices previstas e da folga para cabos e cinta. [GNB 850 mAh](https://www.gaoneng.shop/products/gaoneng-gnb-4s-14.8v-850mah-80c-xt30-lipo-battery) · [GNB 550 mAh](https://www.gaoneng.shop/products/gaoneng-gnb-4s-14.8v-550mah-80c-xt30-lipo-battery)
- 4S Li-ion, inclusive a opção 18650, segue em estudo. Avaliar massa, corrente contínua e de pico, tensão sob carga, geometria, retenção do pack e esforço no frame próprio.
- Para a alimentação de vídeo, medir a carga combinada de processador, rádio e periféricos nos modos de partida e operação. A ficha da Cube 3IN1 declara BEC de 5 V / 3 A e a página do OpenIPC lista até 1,8 A para a referência BL-M8812EU2. São dados de documentação. Aprovar BEC compartilhado ou regulador dedicado com base em carga e margem medidas, temperatura e estabilidade da FC ao conectar ou desligar o vídeo. [BEC da Cube](https://betafpv.com/products/cube-2-4s-brushless-flight-controller) · [Requisitos do EU2](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/#specifications)
- **LiPo 4S 850 mAh mantida como referência (CONFIRMADO pelo autor, 18/12/2026),** acima da meta flexível de 250 g. O modelo da rev. F estima ~278 g sem fios, parafusos e cintas, ou ~295–305 g realistas. A LiPo de 550 mAh (65 g) reduziria ~37 g.
- **Empuxo e velocidade (ESTIMATIVA de ordem de grandeza, nada medido).**
  - O ensaio da DarwinFPV dá 418 gf por motor a 16 V com a Gemfan 3520. A HQProp T3.5×2×3 não foi ensaiada.
  - Com ~300 g, a relação empuxo/peso fica em ~5,6:1 com a bateria cheia e ~4,3:1 com a tensão caída (~14 V). É faixa de drone de freestyle bem manobrável.
  - Velocidade de passo da hélice (3600 KV × ~14 V × ~80% de carga, passo de 2″): ~123 km/h, um teto teórico. Em reta, drones desse porte costumam ficar abaixo disso por causa do arrasto e da hélice "descarregando". Uma ordem de grandeza plausível é **~70–100 km/h** em arrancadas curtas com a bateria cheia, a medir pelo GPS.
  - A ~48 A com tudo no máximo, os 850 mAh durariam ~1 min. A velocidade máxima é só em trechos curtos.
  - Respeitar VLOS e as regras aplicáveis.
- Escolher carregador balanceado apropriado à química e número de células; conectores, proteção e fixação ainda pendentes.
- Não misturar química/células de procedência ou estado incompatível; montagem de packs exige ferramentas e procedimento apropriados.

### Alimentação do vídeo e antenas do EU2 (PROPOSTA, 18/12/2026)

**PROPOSTA**, com dados de anúncio e documentação ainda não medidos. Nada foi comprado nem energizado.

**Arquitetura.** A Cube alimenta só a FC, o receptor ELRS e o GPS pelo BEC dela. O vídeo tem reguladores próprios ligados direto nos terminais da bateria. Assim, um curto ou uma partida pesada do rádio de vídeo não derruba a controladora, coerente com a regra de o controle funcionar com o vídeo desligado. Com isso, a opção "BEC compartilhado" do item acima vira o plano B: só se a medição mostrar margem folgada.

| Carga | Dados de documentação | Regulador proposto | Requisitos |
|---|---|---|---|
| BL-M8812EU2 | 5,0 V ± 0,25 V, até 1,8 A ([OpenIPC](https://docs.openipc.org/use-cases/fpv/net-cards/rtl8812eu/)); a [Rotorama](https://www.rotorama.com/product/bl-m8812eu2-wi-fi-modul-rtl8812eu) recomenda fonte de 5 V separada com folga de corrente | Abaixador de 5 V dedicado | Entrada que cubra a 4S inteira (~12–17 V). **≥ 3 A contínuos**, porque a wiki cita mais de 10 W em potência alta. Ventoinha de 5 V do dissipador ligada nele também. |
| MC800S | Entrada de 12 V, 170 mA pelo anúncio (~2 W) | **Pendente da placa recebida** (ver abaixo) | ≥ 0,5 A para cobrir a partida e o IR-cut. |

**Por que a câmera fica pendente.** A 4S cai de 16,8 V para ~13,2 V no fim do voo e menos ainda nas acelerações. Um abaixador para 12 V perde a regulação aí e pode reiniciar a câmera no meio do voo. Opções, em ordem de preferência:

1. **Ler o regulador da própria MC800S, com a placa desligada.** Com lupa, anotar a marcação do CI conversor de entrada e consultar a faixa na ficha do fabricante. Se ele aceitar, por exemplo, 5 V, a câmera pode sair do mesmo regulador de 5 V do EU2 (refazer o balanço) ou de um segundo de 5 V. Se aceitar até ~17 V, ela pode ir direto na bateria com filtro. É **HIPÓTESE** até ver a placa. Essa leitura não exige energizar nada.
2. **Regulador elevador-abaixador (buck-boost) de 12 V**, que mantém os 12 V em toda a descarga. É um pouco maior e mais pesado.
3. Abaixador simples de 12 V, só se o teste mostrar que a câmera aguenta a queda sem reiniciar. É a pior opção.

**Balanço de energia (estimativa).** EU2 ~9 W + câmera ~2 W, com ~88% de eficiência, dá ~12,5 W, ou ~0,85 A a 14,8 V. Num voo de 5 min, isso é ~1 Wh, ~8% da LiPo de 850 mAh (~12,6 Wh). É pouco perto dos motores (até ~12 A cada um no ensaio da DarwinFPV), mas não desprezível. Medir em bancada quando houver fonte adequada.

**Antenas do EU2.** O módulo é 2T2R, com duas saídas u.FL (IPEX MHF1), só em 5 GHz. A faixa não se sobrepõe ao ELRS de 2,4 GHz.

- **Tipo:** dois dipolos de 5 GHz (5,1–5,9 GHz) com cabo e plugue u.FL, de ~1–2 g cada (estimativa). As antenas da estação ainda não foram compradas ([02-netrunner.md](02-netrunner.md)).
- **Posição:** na traseira, com as pontas para fora do frame, em "V" a ~90° entre si (uma para cada lado, inclinadas para baixo). As polarizações diferentes ajudam nas curvas e o "V" reduz pontos cegos. Manter longe do carbono, que é condutor e faz sombra, e fora do disco das hélices traseiras. Prender com tubo termorretrátil ou suporte impresso nos espaçadores traseiros.
- **Segurança e regulamentação:** nunca ligar o EU2 sem as duas antenas ou carga de 50 Ω, porque o amplificador pode queimar ([Rotorama](https://www.rotorama.com/product/bl-m8812eu2-wi-fi-modul-rtl8812eu)). Canal, largura (5, 10 ou 20 MHz para transmissão no OpenIPC) e potência só depois de conferir a regulamentação aplicável. Os 29 dBm do módulo não são potência autorizada. Na bancada, usar a menor potência.

**Candidatos pesquisados (18/12/2026, dados de fabricante e lojas, sem compra).**

| Função | Modelo | Entrada | Saída | Tamanho e massa | Observação |
|---|---|---|---|---|---|
| 5 V do EU2 (preferido) | Matek BEC12S-PRO | 9–55 V | 5,2 V (padrão), 8 V ou 12 V; **5 A** contínuos, 9 A de pico | 35 × 24 × 5,5 mm, **5 g** | Proteção TVS, sobrecorrente e temperatura. 5,2 V fica dentro dos 4,75–5,25 V do EU2, mas no limite: medir. Na saída de 12 V, pede **≥ 14 V** de entrada (queda de 2 V), então **não serve para a câmera**. [RMRC](https://www.readymaderc.com/products/details/matek-bec12s-pro) · [FPV Faster](https://www.fpvfaster.com.au/collections/esc/products/matek-bec12s-pro-9-55v-input-5v-8v-12v-5a-output) |
| 5 V do EU2 (alternativa) | Pololu D36V28F5 | 5,3–50 V | 5 V; 3,2 A (a 36 V de entrada, limitado por temperatura) | 17,8 × 20,3 × 8,8 mm, **3,3 g** | Menor e mais leve, mas com menos folga de corrente. US$ 31,95 na Pololu, importado. [Pololu](https://www.pololu.com/product/3782/specs) |
| 12 V da câmera (preferido) | Pololu S13V25F12 (buck-boost) | 2,8–22 V | 12 V ± 4%; 2,5 A típicos, 0,5–3 A conforme a entrada | 22,9 × 22,9 × 9,7 mm, **3,8 g** | Mantém 12 V até o fim da descarga. Máximo de 22 V: a 4S cheia tem 16,8 V (LiHV, 17,4 V), então pôr capacitor perto da entrada contra picos. Proteção contra inversão até 20 V. US$ 18,95. [Pololu](https://www.pololu.com/product/4984/specs) |
| 12 V da câmera (alternativa) | Pololu S18V20F12 (buck-boost) | 3–30 V | 12 V; 2 A típicos | 21 × 43 × 9,7 mm, **7,5 g** | Mais margem de entrada, o dobro da massa. US$ 29,95. [Pololu](https://www.pololu.com/product/2577/specs) |
| Antenas do EU2 | Dipolos lineares 5,8 GHz u.FL de FPV: HGLRC, Flywoo Light Brass (3 dBi de ficha), Happymodel (par) | — | — | massa a conferir no anúncio | Feitos para o vídeo analógico de 5,8 GHz, servem aos canais Wi-Fi da faixa de 5,7–5,85 GHz. Para canais mais baixos (5,1–5,3 GHz), o casamento piora. A escolha do canal depende da regulamentação. Lineares, como as antenas Wi-Fi da estação; evitar as circulares (LHCP/RHCP) de FPV. [HGLRC](https://www.getfpv.com/hglrc-5-8ghz-u-fl-linear-dipole-antenna.html) · [Flywoo](https://fpvracing.ch/en/dipol/4322-flywoo-light-brass-58ghz-antenna-ufl-dipole.html) · [Happymodel](https://speedyfpv.com/products/happymodel-dipole-antenna-ipex-u-fl-connector-2-pieces) |

Não usar módulos genéricos sem ficha, como os de "buck-boost automático" sem datasheet. Os MP1584 e Mini-360 não aguentam 3 A contínuos. A Matek UBEC DUO (5 V e 12 V, 4 A cada) pesa 32 g e o 12 V dela também é abaixador.

**Compra pelo AliExpress, Mercado Livre ou Amazon (autor, 18/12/2026).** Os anúncios podem não ser desses modelos. Critérios para aceitar um equivalente:

- **5 V do EU2:** abaixador síncrono com entrada que cubra a 4S com folga (pelo menos ~9–25 V), saída fixa de 5,0–5,2 V e **≥ 3 A contínuos**. Muitos anúncios dão só o pico. Em torno de 35 × 25 mm e 6 g, com marca e ficha (fabricantes de FPV como Matek ou Holybro). Saída ajustável por trimpot só se ajustada e medida antes de ligar o EU2, que não aceita mais de 5,25 V.
- **12 V da câmera:** o anúncio precisa dizer **"step up/step down"** (buck-boost) e manter 12 V com entrada **abaixo de 12 V**, cobrindo pelo menos ~10–18 V. ≥ 0,5 A, em torno de 25 × 25 mm e 5 g. O anúncio deve trazer o nome do CI, para conferir a ficha. Módulos grandes de buck-boost servem na bancada, mas são pesados para o voo.
- **Desconfiar** de anúncios sem ficha, de cópias de marcas e de correntes "máximas" sem valor contínuo.
- **Antes de ligar qualquer carga:** medir a saída sem carga, o que exige multímetro. Registrado em [05-inventario-orcamento.md](05-inventario-orcamento.md) que ainda não há um disponível. *22/12/2026: há um multímetro emprestado.*

**Combinação proposta:** BEC12S-PRO para o EU2 e a ventoinha, mais S13V25F12 para a MC800S. São ~8,8 g de reguladores. Nada foi comprado, e os preços em reais estão a cotar. Se a leitura da placa mostrar que a MC800S aceita 5 V, ela pode sair da própria BEC12S-PRO (5 A cobrem ~1,8 A do EU2, a câmera e a ventoinha, a medir) e o S13V25F12 sai da lista.

**Consequência para o CAD.** Reservar dois envelopes de regulador perto da traseira, longe do GPS: **35 × 24 × 5,5 mm** (BEC12S-PRO) e **23 × 23 × 10 mm** (S13V25F12), mais os fios. *Feito na [rev. E](#cauda-com-reguladores-e-antenas-rev-e-18-12-2026).* Reservar também uma passagem curta do par trançado USB do EU2 e dois pontos de fixação das antenas na traseira.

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

Usar 250 g como referência para o balanço e comparar a massa prevista em cada configuração antes da cotação. Registrar a massa adicionada e o benefício esperado de cada proposta acima dessa referência. Para aceitar a configuração mais pesada, comparar massa, centro de gravidade, tensão sob carga, resposta e recuperação após manobras leves no mesmo frame. Registrar condições do ensaio e o ganho de autonomia observado, quando aplicável.

### Modelo de autonomia (planejamento)

Energia nominal aproximada (Wh) = tensão nominal do pack × capacidade (Ah). Tempo ideal (h) = energia utilizável (Wh) / potência média (W). Medir potência e energia realmente utilizável em ensaios; incluir reserva, tensão sob carga, vento e perfil de manobra. Não extrapolar alcance a partir de tempo ideal.

## Sequência de montagem e validação

| Etapa | Entrega necessária para avançar |
|---|---|
| 1. Levantar as peças | Identificar Cube, motores e hélices exatos, conferir os conectores e pesar as peças. Definir pack de referência, modelo do GPS e envelope de câmera, processador e rádio. |
| 2. Validar módulos e alimentação | Registrar a configuração original da Cube. Conferir interfaces do GPS e do vídeo em bancada. Para fechar o espaço do regulador e da ventilação, medir consumo, estabilidade da alimentação e aquecimento no modo previsto. |
| 3. Modelar e conferir | Montagem CAD editável do frame e dos envelopes. Comparar geometrias, resistência, rigidez, vibração e massa. Conferir campo de visão, folgas de hélices e aros, bateria, conectores, acesso de ferramenta e troca de módulos. Confirmar encaixes relevantes em bancada. |
| 4. Fechar fabricação | Revisão do frame aprovada com material, espessura, tolerâncias, furos e quantidade. Entregar DXF/STEP e desenho cotado conforme o fornecedor, com lista de ferragens e peças impressas da mesma revisão. |
| 5. Montar e integrar | Montar Cube e motores, conferir isolamento, polaridade e continuidade. Sem hélices, verificar ELRS, mapa e sentido dos motores, armar/desarmar e failsafe com vídeo desligado. Em seguida integrar GPS e vídeo, verificar antenas, dissipação, latência e coexistência dos enlaces. Simular no solo perdas separadas de vídeo e controle. |
| 6. Validar conjunto | Inspecionar retenção dos componentes, pesar a aeronave completa, conferir o centro de gravidade e registrar a configuração final. Avançar para ensaio de voo controlado conforme as regras locais e os resultados de solo. |

A lista da montagem precisa indicar, por ligação, origem, destino, conector, pinos, tensão/nível, bitola, comprimento e rota do chicote. Completar com BOM por revisão, ferragens, vista de montagem, configuração original e registros dos testes. Usar o [modelo de registro](../tests/modelo-registro-de-teste.md) e os critérios de [roadmap](06-roadmap-testes.md). Para configurar e testar o comportamento em perda de sinal, consultar o [guia de failsafe do Betaflight](https://betaflight.com/docs/wiki/guides/current/Failsafe).

## Decisões para a revisão

**Ordem decidida pelo autor em 18/12/2026:** fechar primeiro os componentes que definem os volumes e depois escolher a geometria.

1. **Componentes de volume.** Selecionar a bateria de referência (LiPo 4S; Li-ion 4S como estimativa), a placa de vídeo com sensor e lente de FOV conhecido, o rádio de vídeo, o GPS e a reserva para o regulador do vídeo. A rota SSC338Q + IMX335 serve de referência técnica para o FPV.
2. **Geometria modular.** *Concluído em 18/12/2026: Wide X escolhido.* Com esses envelopes, comparar True X, Wide X, Stretch X, Deadcat, H e Plus pelos critérios de [modularidade](#modularidade), e depois por visão, espaço, manobrabilidade e resistência. Calcular a menor distância entre motores com e sem aros.
3. **Disposição e alimentação.** Escolher a disposição do conjunto e a alimentação do vídeo, a validar em bancada. *Primeira disposição modelada em 18/12/2026 ([rev. A](#modelo-3d-de-envelopes-rev-a-18-12-2026)): Cube no centro, placa do processador acima, EU2 atrás, GPS na traseira da placa superior e sensor no nariz.*
4. **Revisão B do CAD.** *Esqueleto feito em 18/12/2026 ([rev. B](#esqueleto-estrutural-rev-b-18-12-2026)); pendentes abaixo.* Braços de 4 mm (CONFIRMADO em 18/12/2026); parafusos M3 na junta e nos espaçadores e M2 nos motores e na Cube (recomendação registrada em [decisões](07-decisoes.md)). Posição dos furos da junta dos braços, alívios das placas, rota do flat, das antenas e dos fios dos motores, espaço do regulador e medição da MC800S e do sensor quando chegarem.
5. **Proteção contra chuvisco (PROPOSTA, conversa com o autor em 18/12/2026).** Verniz de placa (conformal coating) em todas as placas, aplicado só depois dos testes de bancada, porque a gravação do OpenIPC pode precisar da UART da MC800S. Massa estimada de 1 a 3 g. Não cobrir conectores, USB, IPEX, o dissipador e a ventoinha do EU2, a lente, os botões e um eventual barômetro da Cube. Complemento: **capa modular** removível, usada só com tempo duvidoso. Fechada em cima e na frente, aberta embaixo e atrás com bordas viradas para baixo, para ventilar. Presa por clipes ou 2 parafusos nos espaçadores da placa superior. Massa estimada de 6 a 10 g em TPU ou PETG. A bateria em cima já cobre a pilha contra a chuva que cai de cima. **Risco:** o EU2 pode passar de 9 W. Reservar o espaço da capa na rev. B e fechar o desenho só depois de medir na bancada a temperatura do EU2 e da MC800S com e sem capa. É para chuvisco leve: com chuva de verdade, pousar, tirar a bateria e secar antes de religar. *Desenhada na [rev. G](#capa-modular-contra-chuvisco-com-visual-cyberpunk-rev-g-19-12-2026) (19/12/2026).*
   - **Cabos das câmeras (29/12/2026).** O autor pediu o verniz neles também. **PROPOSTA:** verniz só nas soldas das duas pontas do cabo, com o conector tampado, porque ele [escorre para dentro dos contatos](https://forum.digikey.com/t/conformal-coating-processing-tips-for-samtec-connectors/10641) e pode deixar a câmera sem imagem. No resto do cabo, que já vem isolado, fita Kapton onde ele passa perto do carbono ou de um parafuso: o risco ali é raspar, não molhar. Depois de testar as câmeras, uma fita Kapton por cima de cada conector encaixado.

A câmera do iPhone e o gravador não entram nesta revisão (adiados em 18/12/2026).
