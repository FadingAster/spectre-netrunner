# Spectre no frame pronto Apex 5": como a placa do celular cabe

**Estudo de CAD de 25/12/2026, para conferir encaixe.** O frame está no carrinho e não foi comprado; o celular ainda não chegou. **Não é desenho de corte.**

**Créditos.** O Apex é projeto da ImpulseRC. O frame do carrinho é uma cópia da Readytosky. As placas e os braços daqui são um envelope medido por fotos de anúncio, com a furação de 30,5 mm da controladora como régua (erro esperado de 1 a 2 mm). Bandeja, nariz, berço e cauda são desenho nosso.

## A ideia

- **A placa vai atravessada**, com os 68 mm na largura do drone. No comprido ela bate nas colunas do frame, que deixam 19 mm livres entre si.
- **A bandeja entra onde ficava a placa de cima.** Quatro orelhas de 2 mm ficam apertadas entre as colunas originais e espaçadores novos.
- **A placa de cima sobe 19 mm**, com 16 espaçadores M3 macho-fêmea de 8 mm, dois sobre cada coluna original.
- **A chapa dos dissipadores fica presa nas quatro colunas do meio**, entre os dois espaçadores (ideia do autor). Nas outras quatro, arruelas somando 1 mm igualam a altura. A bateria continua apoiada no carbono.
- **Nada do frame é cortado nem furado.** Tirando os espaçadores e as peças impressas, ele volta ao original.

- **A câmera principal gira** (26/12/2026). Ela fica num berço de TPU entre duas orelhas do nariz, presa por dois parafusos M2 × 6 com a porca embutida por dentro. Os riscos do berço encontram o da orelha em 10° (curto) e 25° (comprido). A grande-angular com a Kenko continua fixa a 25°.

Por que 19 mm: a controladora e o ESC ocupam quase toda a altura original. A placa do celular precisa de um andar próprio, e o dissipador ocupa quase metade dele. Sem dissipador bastam 12 mm (espaçadores de 10); o autor decidiu deixar o lugar dele.

## Resultados (ESTIMATIVA)

| Conferência | Resultado |
|---|---|
| Batidas entre peças | Nenhuma. O teste de controle, com a placa 5 mm fora do lugar, acusa a batida |
| Placa do celular até a hélice | 8,0 mm (7,7 mm com as medidas do anúncio, 130 × 183) |
| Bandeja até a hélice | 6,8 mm (6,4 mm com as medidas do anúncio) |
| Entre as hélices do mesmo lado | 8 mm (3 mm com as medidas do anúncio) |
| Hélice na imagem | 0,1% na grande-angular com a Kenko; nada na principal |
| Giro do berço da principal, de 0 a 25° | Sem batida. Pelo menos 3,5 mm até a placa de cima e 2,0 mm até a Kenko. Fora da imagem de pilotar, e nada do nariz na imagem da principal. Três testes de controle acusam quando devem |
| Massa | ~655 g com a bateria 6S de 1.200, ~458 g sem ela. O carbono entrou pelo volume (~95 g); com os 138 g que a loja dá para o frame com ferragens, chega a ~690 a 720 g |
| Equilíbrio | Centrado com a bateria 8,2 mm para trás |
| Flats das câmeras | ~114 mm na principal e ~102 mm na grande-angular |

## Calor

- Uma chapa de alumínio de 1 mm (64 × 42 mm, com abas de 34 mm até as colunas) espalha o calor do processador. Entre ela e a placa vai uma almofada térmica macia e isolante de 1 mm, apertada para 0,8 mm. Se a placa for mais alta ou mais baixa que o suposto, muda a espessura da almofada, não a chapa. Seis dos dissipadores de 14 × 14 × 6 mm já comprados vão em cima dela (PROPOSTA).
- **Câmara de vapor do celular:** é uma peça separada, encaixada na moldura pelo lado da tela (OBSERVADO na desmontagem da WekiHome: https://www.youtube.com/watch?v=DjcVDDrLwgM, aos 6 minutos). Medida na foto: ~90 × 45 mm, com uma parte comprida de ~30 mm de largura. Não passa nos 19 mm entre as colunas. Tirar inteira, sem dobrar, é HIPÓTESE.
- Para usar a câmara, a placa teria que ir por cima da placa de cima, numa caixa impressa que também segurasse a bateria. Não foi desenhado.

## A conferir

1. **Antes de comprar o frame:** comprimento, largura, espessura e furos da placa do celular; lado do processador e altura dos conectores.
2. Medidas do frame quando chegar: distância entre colunas, altura das colunas e folga até a hélice.
3. Se os flats de ~110 mm passam o sinal das câmeras. É mais do que os 40 mm previstos em 25/12.
4. Altura das cabeças dos parafusos dos braços sob o ESC (2 mm é HIPÓTESE; sobra 0,5 mm).
5. Temperatura do processador com a chapa e os dissipadores.
6. Tamanho real da câmera principal: o berço foi feito para 22 × 8 × 20 mm (a profundidade é HIPÓTESE).
7. Se as orelhas de TPU deixam a principal tremer com os motores ligados.
8. Se o pino do espaçador de cima (~6 mm) cabe no furo do de baixo depois de atravessar a chapa.

A lente fica ~28 mm à frente da placa de baixo, então o nariz é o ponto mais exposto numa batida.

## Queda (ESTIMATIVA, `scripts/spectre-queda.mjs`)

- Sobre um motor, no concreto: ~1,5 a 1,6 m até romper o braço.
- **Placa do celular:** com a chapa presa nas colunas, a força nela cai de ~360 para ~100 N numa queda de 1 m de cabeça para baixo, e de ~820 para ~400 N a 1,5 m. O resto vem da bateria pesando no meio da placa de cima.
- **A incluir na próxima revisão (PROPOSTA):** duas tiras de TPU de ~3 mm sobre as colunas do meio para apoiar a bateria (que precisa ir ~3 mm para a frente para alcançar a coluna) e afastá-la das cabeças dos parafusos, e anéis de metal de 2 mm dentro das orelhas impressas. Ainda não estão no modelo.

## Refazer

`geometry/build.py <pasta de saída>` gera o modelo e recusa a exportação se houver batida ou folga abaixo do mínimo. Com `--sem-dissipador`, usa espaçadores de 10 mm. Com `--principal 10`, mostra a câmera principal a 10° (o padrão é 25°). Vistas do estudo: `hardware/drone/spectre-apex5-camera-principal.png` (nariz atual) e `hardware/drone/spectre-apex5.png`, esta ainda com o nariz, o GPS e as duas antenas de antes de 26/12. **A ajustar:** as luvas da cauda, para as duas antenas iFlight Albatross de 90 mm.
