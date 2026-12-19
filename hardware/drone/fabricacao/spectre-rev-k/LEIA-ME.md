# Frame de drone 3,5" (Spectre rev. K): pedido de orçamento

**Somente para orçamento. Não cortar ainda:** falta conferir medidas das peças reais, e os desenhos podem mudar.

## Corte CNC em fibra de carbono (8 peças)

| Peça | Quantidade | Espessura | Tamanho (mm) | Escareado | Arquivo em `dxf/` |
|---|---:|---:|---|---|---|
| Placa inferior | 1 | 2,0 mm | 52,4 × 126,7 | não | `placa_inferior_2mm_x1.dxf` |
| Placa do meio | 1 | 2,0 mm | 49,4 × 42,8 | 4 furos M2, face de baixo | `placa_meio_2mm_x1.dxf` |
| Placa superior | 1 | 2,0 mm | 35,8 × 103,6 | 6 furos M3, face de cima | `placa_superior_2mm_x1.dxf` |
| Chave central | 1 | 3,0 mm | 15,5 × 14,6 | não | `chave_3mm_x1.dxf` |
| Braço | 4 | 4,0 mm | 14,9 × 96,2 | não | `braco_4mm_x4.dxf` |

- Material: placa de fibra de carbono 3K, acabamento fosco ou acetinado.
- Medidas em milímetros. Tolerância desejada: ±0,1 mm.
- Camadas do DXF: `CORTE` (contornos e furos) e `ESCAREADO` (diâmetro final do escareado a 90°).
- Cotar um jogo completo e, à parte, um jogo com mais 4 braços de reserva.

## Impressão 3D (3 peças)

| Peça | Quantidade | Material | Arquivo em `stl/` |
|---|---:|---|---|
| Nariz da câmera | 1 | TPU | `nariz.stl` |
| Suporte traseiro dos reguladores e antenas | 1 | TPU | `suporte_traseiro.stl` |
| Berço do rádio de vídeo | 1 | PETG | `berco_eu2.stl` |

## Outros arquivos

- `desenhos-1-para-1.pdf`: folha de pedido e desenhos em tamanho real (A4, imprimir a 100%).
- `dxf/todas_as_pecas.dxf`: o jogo completo num só arquivo, com os nomes na camada `TEXTO`.
- `step/`: as mesmas peças em 3D. Os escareados aparecem só no DXF e no PDF.

## Crédito e licença

As peças de carbono são uma adaptação, com modificações, do **JeNo 3/3,5"** v1.2.1, de nochamo e Jérôme (Jéjé FPV), da WE are FPV: https://github.com/WE-are-FPV/JeNo-3-3.5. Licença CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
