# Frame de drone 5" (Spectre rev. M): pedido de orçamento

**Somente para orçamento. Não cortar nem imprimir ainda:** faltam as medidas das peças reais (placa do celular e câmeras), e os desenhos podem mudar.

## Corte CNC em fibra de carbono (8 peças)

| Peça | Quantidade | Espessura | Tamanho (mm) | Escareado ou rebaixo | Arquivo em `dxf/` |
|---|---:|---:|---|---|---|
| Placa de baixo (modificada) | 1 | 2,5 mm | 72,3 × 158,5 | não | `placa_baixo_2p5mm_x1.dxf` |
| Placa de cima (modificada) | 1 | 3,0 mm | 69,0 × 134,1 | 6 furos M3 escareados até Ø6,0, face de cima | `placa_cima_3mm_x1.dxf` |
| Placa do meio (JeNo 5.1 original) | 1 | 2,5 mm | 71,6 × 57,1 | 4 furos M3 até Ø6,8 e 4 furos M2 até Ø4,4, face de cima | `placa_meio_2p5mm_x1.dxf` |
| Chave central (JeNo 5.1 original) | 1 | 6,0 mm | 16,9 × 10,2 | não (chanfro de 1 mm nas bordas) | `chave_6mm_x1.dxf` |
| Braço (JeNo 5.1 original) | 4 | 6,0 mm | 21,5 × 132,0 | rebaixo da porca de pressão: Ø6,4 × 2,5 mm e Ø4,3 até 4 mm (chanfro de 1 mm nos dois lados) | `braco_6mm_x4.dxf` |

- Material: placa de fibra de carbono 3K, acabamento fosco ou acetinado.
- Medidas em milímetros. Tolerância desejada: ±0,1 mm. Menor raio interno nos desenhos: 0,5 mm.
- Camadas do DXF:
  - `CORTE`: contornos e furos passantes;
  - `ESCAREADO`: diâmetro final do escareado a 90°;
  - `REBAIXO`: os dois diâmetros do rebaixo da porca de pressão, só nos braços.
- Os rebaixos decorativos de 0,5 mm do desenho original do JeNo não são necessários.
- Cotar:
  1. um jogo completo;
  2. à parte, um jogo com mais 4 braços de reserva;
  3. se mudar o preço, o mesmo sem escareados, chanfros e rebaixos.

## Impressão 3D (6 peças)

| Peça | Quantidade | Material | Tamanho (mm) | Arquivo em `stl/` |
|---|---:|---|---|---|
| Nariz das câmeras | 1 | TPU 95A, azul-escuro | 41,4 × 45,1 × 57,9 | `nariz.stl` |
| Cauda das antenas | 1 | TPU 95A, azul-escuro | 38,6 × 22,4 × 13,7 | `cauda.stl` |
| Bandeja da placa do celular | 1 | PETG | 68,4 × 71,0 × 7,4 | `bandeja.stl` |
| Tubo de apoio da bandeja | 2 | PETG | 8,4 × 8,4 × 27,4 | `apoio_bandeja_1.stl` |
| Berço do rádio de vídeo | 1 | PETG | 35,0 × 35,0 × 4,0 | `berco_eu2.stl` |

O tubo de apoio é um arquivo só, para imprimir 2 vezes.

## Outros arquivos

- `desenhos-1-para-1.pdf`: folha de pedido e desenhos em tamanho real (A4, imprimir a 100%).
- `dxf/todas_as_pecas.dxf`: o jogo completo de carbono num só arquivo, com os nomes na camada `TEXTO`.
- `dxf/por_espessura/`: um arquivo por espessura, já com todas as cópias (quantidade 1 no site), só com as linhas de corte. Para sites de cotação automática:
  - `espessura_6mm_5_pecas.dxf`: 4 braços e a chave;
  - `espessura_3mm_1_pecas.dxf`: placa de cima;
  - `espessura_2p5mm_2_pecas.dxf`: placa de baixo e placa do meio.
  - Escareados e rebaixos não estão nesses arquivos: pedir à parte, conforme a tabela acima.
- `step/`: as peças de carbono em 3D.
  - Placa do meio e braços: os escareados e rebaixos estão no modelo.
  - Placa de cima: os escareados estão só no DXF e no PDF.

## Crédito e licença

As peças de carbono vêm do **JeNo 5.1** v1.6.0, de nochamo e Jérôme (Jéjé FPV), da WE are FPV: https://github.com/WE-are-FPV/JeNo-5.1.

- A placa de baixo e a de cima foram modificadas.
- A placa do meio, a chave e os braços não mudaram.

Licença CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
