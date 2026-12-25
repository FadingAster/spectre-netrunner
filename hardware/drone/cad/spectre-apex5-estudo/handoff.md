# Spectre no frame pronto Apex 5": como a placa do celular cabe

**Estudo de CAD de 25/12/2026, para conferir encaixe.** O frame está no carrinho e não foi comprado; o celular ainda não chegou. **Não é desenho de corte.**

**Créditos.** O Apex é projeto da ImpulseRC. O frame do carrinho é uma cópia da Readytosky. As placas e os braços daqui são um envelope medido por fotos de anúncio, com a furação de 30,5 mm da controladora como régua (erro esperado de 1 a 2 mm). Bandeja, nariz, berço e cauda são desenho nosso.

## A ideia

- **A placa vai atravessada**, com os 68 mm na largura do drone. No comprido ela bate nas colunas do frame, que deixam 19 mm livres entre si.
- **A bandeja entra onde ficava a placa de cima.** Quatro orelhas de 2 mm ficam apertadas entre as colunas originais e espaçadores novos.
- **A placa de cima sobe 17 mm**, com 8 espaçadores M3 macho-fêmea de 15 mm rosqueados sobre os originais. A bateria continua apoiada no carbono.
- **Nada do frame é cortado nem furado.** Tirando os espaçadores e as peças impressas, ele volta ao original.

Por que 17 mm: a controladora e o ESC ocupam quase toda a altura original. A placa do celular precisa de um andar próprio, e o dissipador ocupa quase metade dele. Sem dissipador bastam 12 mm (espaçadores de 10); o autor decidiu deixar o lugar dele.

## Resultados (ESTIMATIVA)

| Conferência | Resultado |
|---|---|
| Batidas entre peças | Nenhuma. O teste de controle, com a placa 5 mm fora do lugar, acusa a batida |
| Placa do celular até a hélice | 8,0 mm (7,7 mm com as medidas do anúncio, 130 × 183) |
| Bandeja até a hélice | 6,8 mm (6,4 mm com as medidas do anúncio) |
| Entre as hélices do mesmo lado | 8 mm (3 mm com as medidas do anúncio) |
| Hélice na imagem | 0,1% na grande-angular com a Kenko; nada na principal |
| Massa | ~641 g com a bateria 6S de 1.200, ~444 g sem ela. O carbono entrou pelo volume (~95 g); com os 138 g que a loja dá para o frame com ferragens, chega a ~680 a 710 g |
| Equilíbrio | Centrado com a bateria 8,8 mm para trás |
| Flats das câmeras | ~109 mm na principal e ~100 mm na grande-angular |

## Calor

- Uma chapa de alumínio de 64 × 42 × 1 mm sobre almofada térmica espalha o calor do processador. Seis dos dissipadores de 14 × 14 × 6 mm já comprados vão em cima dela (PROPOSTA).
- **Câmara de vapor do celular:** é uma peça separada, encaixada na moldura pelo lado da tela (OBSERVADO na desmontagem da WekiHome: https://www.youtube.com/watch?v=DjcVDDrLwgM, aos 6 minutos). Medida na foto: ~90 × 45 mm, com uma parte comprida de ~30 mm de largura. Não passa nos 19 mm entre as colunas. Tirar inteira, sem dobrar, é HIPÓTESE.
- Para usar a câmara, a placa teria que ir por cima da placa de cima, numa caixa impressa que também segurasse a bateria. Não foi desenhado.

## A conferir

1. **Antes de comprar o frame:** comprimento, largura, espessura e furos da placa do celular; lado do processador e altura dos conectores.
2. Medidas do frame quando chegar: distância entre colunas, altura das colunas e folga até a hélice.
3. Se os flats de ~110 mm passam o sinal das câmeras. É mais do que os 40 mm perguntados ao fabricante em 25/12.
4. Altura das cabeças dos parafusos dos braços sob o ESC (2 mm é HIPÓTESE; sobra 0,5 mm).
5. Temperatura do processador com a chapa e os dissipadores.

A lente fica ~28 mm à frente da placa de baixo, então o nariz é o ponto mais exposto numa batida.

## Refazer

`geometry/build.py <pasta de saída>` gera o modelo e recusa a exportação se houver batida ou folga abaixo do mínimo. Com `--sem-dissipador`, usa espaçadores de 10 mm. Vistas do estudo: `hardware/drone/spectre-apex5.png`.
