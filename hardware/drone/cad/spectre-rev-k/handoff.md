# Spectre rev. K: bloco da MC800S no nariz, corpo baixo e braços 2,5 mm mais longos

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 3/3,5"** v1.2.1, versão "3.5" multi plates". Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV. Projeto: https://github.com/WE-are-FPV/JeNo-3-3.5. Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). O DXF original fica em `inputs/` sem alteração; as mudanças são nossas. O nariz e o suporte traseiro são desenho nosso.

Pedido do autor em 19/12/2026. Estudo de CAD; nada foi cortado nem impresso.

## Por que mudou

A foto do anúncio da MC800S mostrou que a placa do sensor também tem 38 × 38 mm. A frente da rev. J esperava um sensor de 19 mm e não serve. O autor procurou alternativas: a RunCam WiFiLink 2 estava mais cara, e não achou sensor ou placa OpenIPC menor. A MC800S foi mantida.

## Diferenças em relação à rev. J

- **Braços 2,5 mm mais longos**, esticados no trecho reto de 8 mm (r = 60). Motor a 83,17 mm do centro.
- **MC800S em bloco** (sensor e processador com espaçadores) num nariz de TPU, a 25°. A grade passa 1,5 mm da ponta da lente.
- **Saem as duas placas laterais da câmera.** A placa inferior ganha 2 furos M3 em (±11,5; 43,5) para o nariz.
- **Corpo de 20 mm**, como no JeNo, porque a MC800S saiu de cima da Cube.
- **Suporte traseiro de TPU** no lugar da mochila: regulador de 5 V na frente, 12 V atrás, topo em rampa, luvas das antenas e "SPECTRE" em relevo.
- **GPS** girado, em y = −48,5. **Bateria** em y = −1,3, quase no centro.

## Medidas da MC800S

| Medida | Valor | Nível |
|---|---|---|
| Placas | 38 × 38 mm | Informado pelo autor |
| Espaçador entre as placas | 12 mm (10 a 13) | ESTIMATIVA pela foto |
| Conectores de trás | 5 mm | ESTIMATIVA pela foto |
| Furação | 34 × 34 mm | ESTIMATIVA pela foto |
| Lente | Ø14 × 23 mm | ESTIMATIVA pela foto |
| Massa do bloco com a lente | 32 g (27 a 38) | ESTIMATIVA por soma das partes. A primeira versão usava 19 g, baixo demais |

## Resultados (ESTIMATIVA; entrega `local/cad/spectre-rev-k-001`, 111 verificações aprovadas)

- Estrutura ~57,5 g; total ~271 g com a LiPo de 850 mAh, sem fios nem parafusos (rev. J: ~257 g).
- CG no centro dos motores e 2,2 mm abaixo do plano das hélices.
- Ponta da lente 7,4 mm atrás da linha da frente das hélices. A grade fica ~6 mm atrás dela.
- Bloco da câmera a 3,4 mm das hélices dianteiras (mínimo 3). É a folga mais importante do desenho.
- Hélices vizinhas a 8,7 mm (rev. J: 5,7).
- Envelope de 37 mm de largura, que cobre a Li-ion, a 5,5 mm das hélices: os dois packs passam.
- Se o bloco pesar de 27 a 38 g, a bateria vai de y ≈ +2 a −5 para manter o CG. Há espaço: sobram 8,7 mm até o GPS e 10,8 mm até o bloco.
- Lentes de 2,8 e de 2,1 mm com 0% de hélices na imagem (`spectre-visao.mjs --incl 25 --y 86.4 --z 39.9 --R 83.17 --ang 53.83`).
- Braço: ~2,4 a 2,5 m de queda sobre um motor (`spectre-queda.mjs`), na mesma faixa da rev. I.

## Pendências

- Medir a MC800S: furação, espaçador, conectores e lente. Só o nariz (impresso) depende dessas medidas; a largura de 38 mm afeta a folga com as hélices.
- Com a MC800S na mão, medir a altura dos componentes entre as placas e testar espaçadores mais curtos, de nylon (PROPOSTA): encurta e alivia o nariz sem trocar o flat.
- Conferir a furação de 26 × 26 mm da Cube antes de cortar o carbono.
- Testar o nariz em TPU: se o bloco balançar e tremer a imagem, engrossar as hastes ou usar TPU mais duro.
- Medir a temperatura dos reguladores, do EU2 e da MC800S na bancada.
- Pesar as peças e reajustar a bateria.
