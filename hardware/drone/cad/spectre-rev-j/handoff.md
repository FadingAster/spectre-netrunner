# Spectre rev. J: base JeNo 3,5" sem cauda, com mochila de TPU

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 3/3,5"** v1.2.1, versão "3.5" multi plates" (braços separados). Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV. Projeto: https://github.com/WE-are-FPV/JeNo-3-3.5. Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). O DXF original fica em `inputs/` sem alteração; as mudanças abaixo são nossas. A mochila segue a ideia dos suportes de TPU do JeNo, mas é desenho nosso, sem cópia dos arquivos dele.

Decisões do autor em 19/12/2026: tirar a cauda e prender as antenas num suporte de TPU nos espaçadores traseiros, como no JeNo. Estudo de CAD; nada foi cortado nem impresso.

## Diferenças em relação à rev. I

As mudanças 1, 2, 3, 5 e 6 sobre o JeNo continuam as da rev. I (`hardware/drone/cad/spectre-rev-i/handoff.md`). A mudança 4 agora é esta:

- **Sem cauda de carbono.** A placa de baixo volta ao contorno traseiro do JeNo.
- **Mochila de TPU** abraça os dois espaçadores traseiros acima do EU2:
  - um bolso para o regulador de 12 V, em pé, logo atrás dos espaçadores;
  - atrás dele, separado por uma parede de 1,2 mm, um bolso para o regulador de 5 V, também em pé;
  - duas luvas nos cantos de cima para as antenas do EU2 em "V" (45° para fora, 30° para trás);
  - janelas laterais e atrás para ventilar e tirar peso.
- **Regulador de 5 V também na mochila.** Embaixo da placa de cima ele ficava a 2,87 mm da hélice traseira (mínimo 3 mm). Girado, batia nos espaçadores.
- **GPS 4,5 mm para a frente** (y = −47,5), a ≥ 10 mm do regulador de 12 V.
- **MC800S:** 38 × 38 mm informado pelo autor; a altura de 10 mm continua HIPÓTESE.

## Resultados (ESTIMATIVA; entrega `local/cad/spectre-rev-j-001`, 107 verificações aprovadas)

- Mochila ~6,6 g; estrutura ~56,9 g (rev. I: ~53,9 g com a cauda de carbono).
- CG centrado (0,1 mm) com a bateria em y = +16, a mesma posição da rev. I. Continuam 4,0 mm até as hélices dianteiras e 1,0 mm até a câmera.
- Antenas a 7,0 mm das hélices, a 16 mm do GPS e a 5,3 mm do regulador de 12 V.
- Mochila a 5,8 mm das hélices traseiras, a 1,0 mm do EU2 e a 0,5 mm da placa de baixo.
- Regulador de 12 V a 10,8 mm do GPS; o de 5 V a 20 mm.
- EU2 com ~18 mm livres acima dele até a placa de cima.
- A traseira termina em y ≈ −81 mm. A cauda da rev. I ia até −96, e a placa do JeNo termina em −63,35.
- O regulador de 12 V apoia no fundo do bolso de propósito. Por isso não há verificação de folga entre ele e a mochila, e a folga lateral de 0,3 mm não é medida.

## Pendências

- Medir a MC800S (altura), o EU2 e os reguladores comprados. Os bolsos seguem os envelopes de catálogo.
- Medir a temperatura dos reguladores e do EU2 na bancada.
- Conferir no GPS a contagem de satélites com o vídeo ligado e desligado.
- Pesar as peças e reajustar a bateria.
- Estudar o regulador de 5 V no vão da frente (PROPOSTA, 19/12/2026), entre a Cube e os espaçadores dianteiros. Conferir a passagem do flat.

## Pacote de orçamento (19/12/2026)

- `hardware/drone/fabricacao/spectre-rev-j/`, gerado por `hardware/drone/cad/fabricacao.py` a partir da entrega `local/cad/spectre-rev-j-002` (107 verificações aprovadas).
- O reforço dos espaçadores do meio passou de Ø8,2 para Ø8,1 mm. Com 8,2 ele invadia 0,006 mm de dois furos de Ø1,6 vizinhos.
- Escareados no pacote: 6 M3 na placa superior, como no JeNo, e 4 M2 na furação da Cube, por baixo da placa do meio, porque os braços passam logo abaixo.
- Os rebaixos decorativos e de alívio do JeNo (0,5 e 1,2 mm) ficaram de fora para simplificar o corte.
- Das peças de carbono, as laterais da câmera são as que dependem da altura da MC800S.
