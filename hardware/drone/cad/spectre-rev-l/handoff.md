# Spectre rev. L: frame adaptado à placa do Xiaomi 12 Pro (estudo)

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 3/3,5"** v1.2.1, versão "3.5" multi plates". Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV. Projeto: https://github.com/WE-are-FPV/JeNo-3-3.5. Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). O DXF original fica em `inputs/` sem alteração; as mudanças são nossas. O nariz e o suporte traseiro são desenho nosso.

Pedido do autor em 20/12/2026: adaptar o frame à placa do celular e reservar espaço para o que vem com ela. **Estudo de CAD, só para reservar espaço.** O celular ainda não foi comprado, e as medidas da placa e das câmeras saíram de fotos. Não cortar nem imprimir antes de medir as peças.

## Pedidos do autor nesta revisão

- Placa do celular **bem ventilada por baixo**.
- **Seguir o desenho**: as mudanças nas placas acompanham as curvas do JeNo.
- Gosta das placas com **bastante carbono**. Por isso não há janelas grandes nas placas, e a ventilação vem pelas laterais.
- **Folha de grafite** ("manta") sobre o processador: a avaliar.

## Diferenças em relação à rev. K

- **Placa do celular** (~46 × 68 × 3,5 mm) deitada entre a Cube e a placa de cima, centrada entre as hélices da frente e de trás.
  - Dissipador de 36 × 50 × 3,5 mm por cima dela.
  - 1 mm de ar sobre a Cube. Cerca de 65% da parte de baixo da placa não tem nada embaixo, e o ar passa pelas laterais abertas.
- **Espaçadores do meio nas laterais**, em (±27,5; 2,77): os do JeNo cairiam dentro da placa do celular.
  - As placas de baixo e de cima ganham orelhas arredondadas, no estilo dos lóbulos do JeNo.
  - As emendas têm raio de 2 mm.
- **Espaçadores da frente adiantados** para (±10; 43,5). A placa de cima ganha uma frente arredondada nova, que fecha o recorte em "V" e os encaixes de cinta da frente. Ficam fechados 4 furos do JeNo.
- **Corpo de 25 mm** (espaçador comum de 25 mm), 5 mm mais alto que a rev. K.
- **Braços +1 mm** (total de +3,5 mm sobre o JeNo; motor a 84,17 mm do centro). Isso dá folga aos cantos da placa do celular, cuja medida tem erro de ~2 mm.
- **Nariz de TPU novo:**
  - moldura arredondada de 40 × 26 × 11 mm a 25°;
  - bolsos abertos atrás para a câmera principal (~22 × 20 mm) e para a grande-angular (~11 × 11 mm);
  - janelas no formato do campo de visão;
  - duas mãos-francesas e base com porcas M3 em (±11,5; 51).
- **Suporte traseiro:** o bolso da frente fica para a nossa placa de energia, que substitui os dois reguladores da MC800S (reserva de 35 × 8 × 24 mm). O de trás fica para a plaquinha do USB do celular (reserva de 23 × 10 × 23 mm).
- **Bateria** em y = +12,2 para centrar o CG. Sem o bloco de 32 g da MC800S no nariz, ela vai para a frente.

## Medidas usadas

| Peça | Valor | Nível |
|---|---|---|
| Placa principal | 46 × 68 mm | ESTIMATIVA pelas fotos (erro ~2 mm) |
| Espessura com blindagens | 3,5 mm | HIPÓTESE |
| Massa da placa | 22 g (15 a 30) | HIPÓTESE |
| Câmera principal | 22 × 20 mm, 8 mm de profundidade | Frente pelas fotos; profundidade HIPÓTESE |
| Grande-angular | 11 × 11 mm, 6 mm de profundidade | Frente pelas fotos; profundidade HIPÓTESE |
| Campo da grande-angular | ~103° × 71° em vídeo 16:9 | ESTIMATIVA a partir dos 115° na diagonal da Xiaomi |
| Dissipador | 36 × 50 × 3,5 mm, 8 g | HIPÓTESE |
| Placa de energia | 35 × 8 × 24 mm, 7 g | RESERVA (placa ainda não desenhada) |
| Plaquinha do USB | 23 × 10 × 23 mm, 3 g | RESERVA |
| Cube | 8 mm de altura | HIPÓTESE (como na rev. K) |

## Resultados (ESTIMATIVA; entrega `local/cad/spectre-rev-l-001`, 134 verificações aprovadas)

- Estrutura de ~62 g; total de ~285 g com a LiPo de 850 mAh, sem fios nem parafusos (rev. K: ~271 g).
- CG no centro dos motores e 1,6 mm abaixo do plano das hélices, com a bateria em y = +12,2.
- **Placa do celular a 4,1 mm das hélices** (mínimo 3). É a folga que mais depende da medida real.
- Placa do celular a 2 mm dos espaçadores do meio e a 4,2 mm dos da frente; dissipador a 1 mm da placa de cima.
- Nariz a 3,9 mm das hélices; hélices vizinhas a 9,9 mm (rev. K: 8,7).
- Grande-angular com 0% de hélices na imagem: `node scripts/spectre-visao.mjs --lente ga12pro --incl 25 --x 13 --y 70.3 --z 20.5 --R 84.17 --ang 53.83`. No CAD, o campo de visão passa a 2,7 mm da hélice mais próxima e a 2,5 mm do nariz. Com o nariz 8 mm mais atrás, as hélices cobriam ~1% da imagem.
- Placas de carbono: inferior de ~10,3 g e superior de ~8,9 g (rev. K: ~9,1 e ~6,7 g), por causa das orelhas e da frente nova.

## O que não foi feito

- Pacote de fabricação: não faz sentido antes de medir o celular.
- Conta de queda (`spectre-queda.mjs`) com o braço 1 mm mais longo: não refeita, porque a diferença é pequena.
- Campo de visão da câmera principal: a janela foi aberta para ~90° × 70° (HIPÓTESE), sem verificação de hélices na imagem gravada.
- Flats, fixação da placa do celular, retenção das câmeras e folha de grafite: não modelados.

## Pendências

- Medir a placa (contorno, recortes, altura dos componentes dos dois lados, lado do processador, conectores) e as duas câmeras. Refazer as caixas com as medidas reais.
- Escolher o lado do dissipador. Se o processador ficar virado para baixo, o dissipador vai para baixo da placa, e o vão sobre a Cube muda.
- Definir a fixação da placa: calços de TPU nos espaçadores ou na placa do meio.
- Desenhar a placa de energia (esquema primeiro) e reajustar o bolso do suporte traseiro.
- Medir a temperatura da placa filmando. Testar dissipador com e sem a folha de grafite.
- Pesar as peças e reajustar a posição da bateria.
