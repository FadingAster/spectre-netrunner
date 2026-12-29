# Spectre no frame pronto Apex 5": como a placa do celular cabe

**Estudo de CAD de 25/12/2026, para conferir encaixe.** O frame está no carrinho e não foi comprado; o celular ainda não chegou. **Não é desenho de corte.**

**Créditos.** O Apex é projeto da ImpulseRC. O frame do carrinho é uma cópia da Readytosky. As placas e os braços daqui são um envelope medido por fotos de anúncio, com a furação de 30,5 mm da controladora como régua (erro esperado de 1 a 2 mm). Bandeja, nariz, berço e cauda são desenho nosso.

## A ideia

- **A placa vai atravessada**, com os 68 mm na largura do drone. No comprido ela bate nas colunas do frame, que deixam 19 mm livres entre si.
- **A bandeja entra onde ficava a placa de cima.** Quatro orelhas de 2 mm ficam apertadas entre as colunas originais e espaçadores novos.
- **A placa de cima sobe 19 mm**, com 16 espaçadores M3 macho-fêmea de 8 mm, dois sobre cada coluna original.
- **A chapa dos dissipadores fica presa nas quatro colunas do meio**, entre os dois espaçadores (ideia do autor). Nas outras quatro, arruelas somando 1 mm igualam a altura. A bateria continua apoiada no carbono.
- **Nada do frame é cortado nem furado.** Tirando os espaçadores e as peças impressas, ele volta ao original.

- **A câmera principal gira** (26/12/2026). Ela fica num berço entre duas orelhas do nariz, presa por dois parafusos M2 × 6 com a porca embutida por dentro. Os riscos do berço encontram o da orelha em 10° (curto) e 25° (comprido). A grande-angular com a Kenko continua fixa a 25°.

- **Nariz e berço de PETG, com para-choque de TPU** (29/12/2026, decisão do autor depois da conta de tremor, abaixo). Os dois tubos do nariz enchem o vão entre as placas, uma aba liga cada orelha à coluna, e a câmera principal prende no berço com um clique. O para-choque veste a ponta do nariz, passa até 4,5 mm à frente da lente e segura a Kenko pela beirada. ~4 g a mais que o de TPU.

- **Três antenas** (29/12/2026; o autor notou que só havia duas no desenho). Duas de 5,8 GHz do vídeo, em V, e uma de 2,4 GHz do controle, em pé, 4 cm atrás da cauda, para baixo: quem pilota costuma estar embaixo do drone, e assim o carbono não fica na frente. O recomendado é a antena [em pé, longe do carbono e do rádio de vídeo; qual ponta fica para cima não importa](https://oscarliang.com/antenna-positioning/). Para baixo é escolha nossa, não padrão da comunidade. Inclinar a ponta 35° para trás, ideia do autor, afasta do rádio de vídeo, mas a ponta, onde a antena funciona mal, passa a apontar para o piloto quando o drone vai embora: ~5 dB a menos (ESTIMATIVA). A distância vem de duas paredes de TPU em V, e o receptor EP1 fica entre elas. As duas do vídeo ainda estão desenhadas como hastes; as escolhidas são de cogumelo.

- **Teleobjetiva embaixo, opcional** (29/12/2026, `--tele`, em `geometry/tele_barriga.py`). Fica no vão que a placa do meio deixa atrás da placa de baixo, sob o rádio EU2, e olha para o chão, inclinada 15° para a frente: para andar, o drone abaixa o nariz, e assim ela fica perto do prumo num voo calmo. Um suporte de TPU usa a furação 20 × 20 que a placa já tem. O cabo desce entre a controladora e o EU2 e passa no furo do meio; a bandeja ganha uma fenda de 3 mm.
  - **Proteção (PROPOSTA):** janela plana e transparente de 1 mm, recuada 0,6 mm da borda. O autor sugeriu um domo de resina ou acrílico; um domo pequeno funciona como lente e tende a borrar uma câmera com zoom. Ele valeria a pena se a câmera girasse.
- **Pés de pouso** (29/12/2026, com `--tele`, em `geometry/pes.py`). Quatro iguais, de TPU, 1,5 g cada. Uma sela encaixa no braço, antes do motor, e um anel embaixo dela trabalha de mola. Uma abraçadeira de 2,5 mm passa por dentro do anel e por cima do braço, onde também segura os fios do motor. Só servem para o pouso; não protegem o motor.
  - **Por que não os prontos:** o mais indicado, o [Arm-Bumper da Addpex](https://www.thingiverse.com/thing:7081111) (CC BY-SA), foi medido: 5,6 e 6,7 g por peça maciça, e só 4 mm abaixo do braço. É proteção de motor, não pé. Nada dele foi usado aqui.

Por que 19 mm: a controladora e o ESC ocupam quase toda a altura original. A placa do celular precisa de um andar próprio, e o dissipador ocupa quase metade dele. Sem dissipador bastam 12 mm (espaçadores de 10); o autor decidiu deixar o lugar dele.

## Resultados (ESTIMATIVA)

| Conferência | Resultado |
|---|---|
| Batidas entre peças | Nenhuma. O teste de controle, com a placa 5 mm fora do lugar, acusa a batida |
| Placa do celular até a hélice | 8,0 mm (7,7 mm com as medidas do anúncio, 130 × 183) |
| Bandeja até a hélice | 6,8 mm (6,4 mm com as medidas do anúncio) |
| Entre as hélices do mesmo lado | 8 mm (3 mm com as medidas do anúncio) |
| Hélice na imagem | 0,1% na grande-angular com a Kenko; nada na principal |
| Antena do controle | 43 mm até o carbono, 32 mm até as do vídeo, 50 mm até o rádio de vídeo. Não passa da ponta das hélices de trás. A ponta fica 6 mm acima do fundo do frame |
| Giro do berço da principal, de 0 a 25° | Sem batida. Pelo menos 4,5 mm até a placa de cima, 2,0 mm até a Kenko e 0,6 mm até o para-choque. Fora da imagem de pilotar, e nada do nariz na imagem da principal. Três testes de controle acusam quando devem |
| Massa | ~662 g com a bateria 6S de 1.200, ~465 g sem ela. O carbono entrou pelo volume (~95 g); com os 138 g que a loja dá para o frame com ferragens, chega a ~690 a 720 g |
| Equilíbrio | Centrado com a bateria 8,3 mm para trás |
| Flats das câmeras | ~119 mm na principal, ~98 mm na grande-angular e ~97 mm na teleobjetiva embaixo, já com 10 mm de sobra. Posição dos conectores relida na foto em 29/12 (± 2 a 3 mm): antes, o da grande-angular estava errado |
| Teleobjetiva embaixo e pés (`--tele`) | Sem batida em 94 pares. Nada do drone na imagem dela; o controle, com a lente 15 mm mais alta, acusa. Cabo a 0,5 mm da borda do furo e a 1,6 mm do berço do EU2. O suporte desce 5,2 mm do fundo do frame e fica a 4,3 mm do chão. +12 g no total, com os pés; a bateria anda 1,4 mm para a frente |
| Pé de pouso | Descendo a 1 m/s nos quatro, afunda ~3,3 mm, menos que os 4,3 mm até a câmera. Conta de anel fino, com a rigidez do TPU por HIPÓTESE. Mais rápido que isso, o suporte da câmera encosta no chão |

## Calor

- Uma chapa de alumínio de 1 mm (64 × 42 mm, com abas de 34 mm até as colunas) espalha o calor do processador. Entre ela e a placa vai uma almofada térmica macia e isolante de 1 mm, apertada para 0,8 mm. Se a placa for mais alta ou mais baixa que o suposto, muda a espessura da almofada, não a chapa. Seis dos dissipadores de 14 × 14 × 6 mm já comprados vão em cima dela (PROPOSTA).
- **Quanto calor (ESTIMATIVA, 29/12/2026, `geometry/calor.py`):** ~4,5 W gravando o tempo todo. Com a chapa e os dissipadores, o processador fica ~29 graus acima do ar pairando e ~18 voando. Trocar a chapa por uma folha de grafite de 0,1 mm, com os mesmos dissipadores, dá ~3 graus a mais e ~9 g a menos, mas perde a proteção contra pancada: **descartado pelo autor em 29/12/2026**. Fontes e tabela: `docs/03-video.md`, em "Calor gravando o tempo todo".
- **Câmara de vapor do celular:** é uma peça separada, encaixada na moldura pelo lado da tela (OBSERVADO na desmontagem da WekiHome: https://www.youtube.com/watch?v=DjcVDDrLwgM, aos 6 minutos). Medida na foto: ~90 × 45 mm, com uma parte comprida de ~30 mm de largura. Não passa nos 19 mm entre as colunas. Tirar inteira, sem dobrar, é HIPÓTESE.
- Para usar a câmara, a placa teria que ir por cima da placa de cima, numa caixa impressa que também segurasse a bateria. Não foi desenhado.

## Arranjo das antenas (ESTIMATIVA, 29/12/2026, `scripts/spectre-antenas.mjs`)

O autor perguntou se valia estudar o conjunto e pediu que a conta se baseasse em estudos. São 480 combinações de direção do piloto e inclinação do drone; quanto mais perto de zero, melhor. Compara posições, não prevê alcance.

**Base:**
- **Badi, Rajan e Camp, 2020** ([artigo](https://s2.smu.edu/~camp/pubs/badi_tvt2020.pdf), IEEE Trans. Veh. Technol.): medições a 2,5 GHz num DJI Matrice 100, com placas e braços de carbono.
  - De costas para o rádio do chão, com a antena em pé: perda de 1 a 2,5 dB com o drone baixo (3° de elevação) e de 5 a 7,5 dB com ele alto (55°).
  - O corpo mudou o sinal em até 10 dB, conforme o giro, e em 3,3 dB na média.
  - A antena em pé para baixo variou tanto quanto a em pé para cima.
  - Bem em cima do rádio do chão, a antena deitada recebeu até 20 dB a mais que a em pé.
- **[ITU-R P.526-16](https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.526-16-202511-I!!PDF-E.pdf)**, itens 4.1 e 5.1: quanto do sinal contorna um obstáculo pequeno. Entrou no lugar dos 10 dB fixos da primeira versão. É usada aqui fora da faixa de ângulos da norma.

| Antena do controle | Média | 10% piores | Indo embora | De lado | Voltando |
|---|---|---|---|---|---|
| Junto da cauda, para baixo | −4,8 | −8,7 | −4,6 | −4,8 | −5,0 |
| **Recuada 31 mm (a do desenho)** | **−4,1** | **−7,4** | −4,5 | −3,8 | −4,2 |
| Torre, haste de 80 a 120 mm de altura | −4,4 | −9,7 | −4,7 | −4,3 | −4,1 |
| Torre, haste de 110 a 150 mm | −4,0 | −9,4 | −4,7 | −3,8 | −3,4 |
| Ao lado da placa do celular | −5,3 | −8,6 | −6,6 | −4,9 | −4,4 |
| Em cima, na frente da bateria | −5,7 | −10,2 | −7,9 | −5,6 | −3,8 |
| Junto da cauda, ponta 35° para trás | −7,3 | −12,5 | −9,4 | −7,4 | −5,0 |

- **Conferência com o medido:** com a antena para cima na borda de trás, parecida com a do estudo, o método dá 4,2 dB a 3° e 4,3 dB a 55°. Acerta o tamanho da perda, mas exagera com o drone baixo e fica abaixo do medido com ele alto. Diferenças de menos de ~1 dB não decidem nada.
- **Controle (PROPOSTA):** recuada, ideia do autor de uma torre puxando para trás. O ganho no sinal é pequeno (0,7 dB na média); o motivo principal é ficar a 50 mm do rádio de vídeo, e não a 19. Uma torre muito alta empata, mas balança e bate primeiro no chão. Ao lado, o corpo do drone tapa quando o piloto está do outro lado, como o autor apontou; fica como plano B.
- **Vídeo (PROPOSTA):** as duas em V, com 20° para trás no lugar de 35° quando as luvas forem refeitas: −2,2 contra −2,3 na média, e −3,4 contra −4,4 na volta. Na torre, −1,7: não compensa.
- **A ordem se mantém** com o espalhamento do corpo em −10 ou −20 dB, no lugar dos −14 usados.

## Tremor das câmeras (ESTIMATIVA, 29/12/2026, `geometry/tremor.py`)

Vibração medida em outros drones, aplicada num modelo das nossas peças. **Não é ensaio.** Balanço em pixels RMS: principal e teleobjetiva em 4K, grande-angular em 720p. "Forte" é o drone medido no estudo principal; "calmo", um drone bem mais liso.

| Montagem | Balança sozinha em | Principal, pairando (calmo a forte) | Grande-angular, pairando (calmo a forte) | Pior, acelerando no nível forte |
|---|---|---|---|---|
| Antes: nariz e berço de TPU, presos só pelos anéis | 57, 159 e 267 Hz | 3,8 a 34 | 0,3 a 3,0 | 38 e 3,2 |
| Antes, com a base e as colunas sem folga | 138, 199 e 377 Hz | 1,8 a 17 | 0,1 a 0,6 | 43 e 4,0 |
| Antes, só com o berço da principal duro | 147, 212 e 383 Hz | 2,1 a 16 | 0,1 a 0,7 | 48 e 4,1 |
| **Desenho novo, tubos apertados entre as placas** | 1.450 a 1.850 Hz | 0,3 a 1,7 | 0,1 a 0,4 | 1,2 a 2,7 e 0,4 |
| Desenho novo, se os tubos ficarem folgados | 371 Hz | 0,3 a 4,6 | 0,1 a 1,0 | 77 e 15 |
| Suporte perfeito, para comparar | — | 0,3 a 1,7 | 0,1 a 0,4 | — |

- **Os pixels:** quanto a imagem balança, em média (RMS). Em 1080p, metade do valor em 4K. A faixa é larga porque ainda não se sabe quanto este drone vai vibrar nem quão justo o nariz encaixa.
- **O motivo:** o nariz de TPU balançava perto de 160 a 200 Hz, a mesma rotação dos motores com o drone pairando (~183 Hz). Do mínimo ao máximo eles vão de ~110 a ~610 Hz, então a saída é o suporte balançar só acima disso. Orelhas mais grossas ou só o berço duro não resolvem.
- **Teleobjetiva embaixo:** o suporte de TPU serve. Balança só em ~840 Hz e aumenta o tremor em ~10% pairando: 0,6 a 4,0 px em 4K.
- **Fora da conta, na principal:** a lente do estabilizador fica pendurada em molas, com balanço próprio por volta de [60](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9891445) a [100 Hz](https://www.st.com/resource/en/white_paper/ois_white_paper.pdf). Se o comando dela não segurar a 183 Hz, a imagem anda junto com o tremor, mesmo com o suporte perfeito: até ~4 px no nível calmo e ~23 no forte, em 4K. **HIPÓTESE** a medir. A Apple [avisa](https://support.apple.com/102175) que vibração forte e prolongada pode estragar esse tipo de estabilizador.
- **O aperto decide:** folgado, o nariz novo entra na faixa dos motores e volta a tremer. Por isso há um arquivo próprio para imprimir, `features/nariz_aperto.stl`, 0,15 mm mais alto em cada ponta dos tubos, para os parafusos das colunas esmagarem a folga. O `print/nariz.stl` é a peça exata, só para conferência. Conferir o aperto depois de voar, porque o PETG cede com o calor.
- **Câmeras sem folga:** a conta supõe todas bem presas. Uma volta de fita fina na Kenko e fita dupla-face atrás da moldura das outras duas.
- **Batida (conta linear, `tremor.py batida`):** de bico no concreto, o PETG começa a trincar com ~500 a 1.000 N, o que dá uma queda livre de só ~0,1 a 0,3 m. É a peça que se sacrifica: imprimir uma de reserva. O TPU dobrava e passava a pancada para a lente. **HIPÓTESE:** nylon aguentaria mais batida com firmeza parecida.
- **Fontes:** vibração pairando com pico em 184 Hz e 20,8 m/s² ([Verma e outros, 2020](https://orbi.uliege.be/bitstream/2268/251898/1/1077546320905494.pdf)); nível calmo de 3,3 m/s² ([2026](https://arxiv.org/abs/2606.19929)); pico de 180 Hz num drone de 5" ([ArduPilot](https://ardupilot.org/copter/docs/common-imu-batchsampling.html)); rotação da nossa hélice ([ensaio](https://www.miniquadtestbench.com/assets/components/motordata/motorinfo.php?uid=287)); TPU 95A impresso com ~45 MPa a 10 Hz e amortecimento de ~0,10 ([2026](https://doi.org/10.1002/elsc.70078)), levado a 50 MPa a ~180 Hz por extrapolação. PETG impresso de 0,5 a 1,65 GPa conforme o estudo ([1](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680790), [2](https://pmc.ncbi.nlm.nih.gov/articles/PMC12694470/), [3](https://pmc.ncbi.nlm.nih.gov/articles/PMC7918060)); a tabela usa a faixa toda, e as frequências são com 1,2. Amortecimento do PETG, 0,03: HIPÓTESE.
- **Conferência:** viga de resposta conhecida com erro de ~1%. O resultado se mantém em três malhas, com o TPU de 40 a 70 MPa e o amortecimento de 0,07 a 0,2.
- **Limites:** drone rígido, câmeras sem folga no encaixe e vibração igual nos três eixos. O valor em pixels pode errar várias vezes; a comparação entre montagens é mais firme.

## A conferir

1. **Antes de comprar o frame:** comprimento, largura, espessura e furos da placa do celular; lado do processador e altura dos conectores.
2. Medidas do frame quando chegar: distância entre colunas, altura das colunas e folga até a hélice.
3. Se os flats de ~110 mm passam o sinal das câmeras. É mais do que os 40 mm previstos em 25/12.
4. Altura das cabeças dos parafusos dos braços sob o ESC (2 mm é HIPÓTESE; sobra 0,5 mm).
5. Temperatura do processador com a chapa e os dissipadores.
6. **Grande-angular menor que no desenho (ESTIMATIVA por foto, 29/12/2026):** ~8,4 × 8,4 mm, e o CAD usa 11 × 11. O bolso do nariz fica com ~1,6 mm de folga de cada lado: medir e corrigir **antes de imprimir**. Tamanho real da câmera principal: o berço foi feito para 22 × 8 × 20 mm (a profundidade é HIPÓTESE).
7. **Tremor**, com os motores ligados e antes de filmar para valer: as três câmeras, devagar e acelerando, com o estabilizador da principal ligado e desligado.
8. Se o pino do espaçador de cima (~6 mm) cabe no furo do de baixo depois de atravessar a chapa.
9. **Teleobjetiva:** altura real (7,5 mm é HIPÓTESE), lado, e se o conector do cabo passa no furo de 9 mm da placa do meio.
10. **Pés:** largura do braço a 72 mm do parafuso de dentro (~11,4 mm por foto) antes de imprimir. Imprimir um, testar no braço e só depois os outros três. Pedra ou grama alta ainda alcançam a janela.
11. **Antena do controle:** uma loja pede [40 mm entre ela e o transmissor de vídeo](https://www.unmannedtechshop.co.uk/blogs/knowledge-base/fpv-drone-antenna-placement-guide-vtx-gps-rc-mounting). Aqui dá 50 mm até o rádio e uns 35 a 45 mm até a cabeça das antenas de vídeo (ESTIMATIVA). Comparar na bancada o sinal do controle com o vídeo ligado e desligado; se cair, passar para o lado (ver "Arranjo das antenas"). Conferir também o diâmetro e comprimento reais da haste do EP1, e se o cabinho dela alcança o receptor.
12. **Cabos das câmeras:** fita Kapton onde passam perto do carbono e dos parafusos; verniz só nas soldas das pontas, sem entrar no conector (ver docs/01-drone.md).

A lente fica ~28 mm à frente da placa de baixo, então o nariz é o ponto mais exposto numa batida.

## Queda (ESTIMATIVA, `scripts/spectre-queda.mjs`)

- Sobre um motor, no concreto: ~1,5 a 1,6 m até romper o braço.
- **Placa do celular:** com a chapa presa nas colunas, a força nela cai de ~360 para ~100 N numa queda de 1 m de cabeça para baixo, e de ~820 para ~400 N a 1,5 m. O resto vem da bateria pesando no meio da placa de cima.
- **A incluir na próxima revisão (PROPOSTA):** duas tiras de TPU de ~3 mm sobre as colunas do meio para apoiar a bateria (que precisa ir ~3 mm para a frente para alcançar a coluna) e afastá-la das cabeças dos parafusos, e anéis de metal de 2 mm dentro das orelhas impressas. Ainda não estão no modelo.

## Refazer

`geometry/build.py <pasta de saída>` gera o modelo e recusa a exportação se houver batida ou folga abaixo do mínimo. Com `--sem-dissipador`, usa espaçadores de 10 mm. Com `--principal 10`, mostra a câmera principal a 10° (o padrão é 25°). Com `--tele`, inclui a teleobjetiva embaixo e os pés. Vistas do estudo: `hardware/drone/spectre-apex5-camera-principal.png` (nariz atual) e `hardware/drone/spectre-apex5.png`, esta ainda com o nariz, o GPS e as duas antenas de antes de 26/12. **A ajustar:** as luvas da cauda, para as duas antenas iFlight Albatross de 90 mm.
