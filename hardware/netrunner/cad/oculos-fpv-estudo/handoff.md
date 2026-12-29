# Óculos FPV da NETRUNNER: estudo

**Estudo de CAD de 25/12/2026.** Nada foi comprado, medido nem impresso. As placas foram estimadas por foto. **Não imprimir tudo antes de medir a tela e as placas.**

Óculos com tela própria, ligado por HDMI ao computador que mostra o vídeo e alimentado por USB-C (5 V). O autor descartou o celular como tela.

**29/12/2026, CONFIRMADO** pelo autor: a casca fica quadrada, como neste estudo. Duas versões facetadas foram modeladas em 27/12 e descartadas.

## Como funciona

- **Uma tela de 5,5"** (1440 × 2560) deitada. Metade para cada olho, com uma parede no meio.
- **Duas lentes** de 34 mm com foco de 45 mm, presas pelas três abas.
- **Foco ajustável:** o porta-lentes desliza 10 mm e trava com um botão de cada lado. Pela conta, cobre de −3 a +2 graus.
- **Distância entre os olhos:** fixa em 64 mm (HIPÓTESE). O autor mede a dele e só o porta-lentes e a trava mudam (`DIP` em `geometry/build.py`). O ajuste fino é mover as imagens na página do vídeo.
- **Rosto:** máscara separada, curva, no contorno da espuma de reposição do DJI Goggles 2, que prende com velcro. Trocar de espuma é trocar só a máscara.
- **Duas telas depois:** a moldura opcional recebe dois painéis de 2,9" no lugar da tela única. Conferido só no CAD.

## Medidas usadas

| Peça | Valor | Nível |
|---|---|---|
| Tela | 128,49 × 70,94 × 1,35 mm; área ativa 120,96 × 68,04 | CATÁLOGO do LS055R1SX04. O anúncio vende o SX08: conferir |
| Painel de 2,9" | 54,24 × 59,02 × 1,51 mm; área ativa 51,84 × 51,84 | CATÁLOGO |
| Lentes | Ø34, foco 45 mm | CATÁLOGO do anúncio; abas e espessura ESTIMATIVA |
| Placa HDMI | ~65 × 56 a 62 mm (reserva de 62 × 66 × 11) | ESTIMATIVA por foto |
| Espuma do Goggles 2, aberta | 190 × 73 mm e 185 × 75 mm no mesmo anúncio | CATÁLOGO |
| Curva do rosto | raio de 82 mm | ESTIMATIVA pela foto da espuma instalada |
| Olho, testa e nariz | olho 18 mm atrás do meio da máscara | HIPÓTESE de rosto médio |

## Resultados no CAD (ESTIMATIVA)

- **Imagem:** ~65° de largura por 39° de altura, com ~1185 × 667 pontos em cada olho. Conta de lente fina, sem a distorção.
- **Tamanho:** ~164 × 116 × 95 mm, sem a espuma. O Goggles 2 tem 167,4 × 103,9 × 81,3 mm (ficha da DJI).
- **Massa:** ~400 g com cinta, dos quais ~260 g impressos em PETG maciço. O Goggles 2 pesa ~290 g. Tela, placas, espuma e cinta são HIPÓTESE.
- **Verificações:** 41 medidas da montagem aprovadas. O próprio gerador confere batidas nas três posições de foco, a entrada do porta-lentes, a visão livre e a moldura das duas telas.

Vistas do estudo: `hardware/netrunner/oculos-fpv-estudo.png`.

## Falta

- Medir a tela, as placas e o flat antes de imprimir corpo, bandeja e tampa.
- Imprimir primeiro a máscara (~24 g) e provar com a espuma no rosto.
- Medir o atraso da placa HDMI e o foco real das lentes.
- Fazer a página do vídeo com duas imagens, giro de 90° e correção da distorção das lentes.
- Conferir o calor das placas dentro da tampa.
- Medir o consumo em 5 V antes de ligar numa porta USB do computador.
- Prever uma tampa para as lentes: o sol passando por elas pode queimar a tela.
- Suportes de impressão e resistência das orelhas da cinta não foram avaliados.
