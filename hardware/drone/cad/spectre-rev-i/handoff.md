# Spectre rev. I: base JeNo 3,5" adaptada às nossas peças

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 3/3,5"** v1.2.1, versão "3.5" multi plates" (braços separados).
- Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV.
- Projeto: https://github.com/WE-are-FPV/JeNo-3-3.5
- Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
- O DXF original fica em `inputs/`, sem alteração. As mudanças abaixo são nossas.

Decisão do autor em 19/12/2026: usar o JeNo como base e só modificar o necessário para caber as peças do Spectre. Estudo de CAD; nada foi cortado nem impresso.

## Mudanças em relação ao JeNo

1. **Corpo de 31 mm em vez de 20 mm.**
   - Motivo: a Cube e a MC800S ficam empilhadas sobre a placa do meio.
   - Espaçadores M3 de 31 mm.
   - As placas laterais da câmera foram alongadas 11 mm entre as linguetas de baixo e a furação da câmera. O corte fica em y = −12,715 do desenho, a única faixa só com retas.
2. **Espaçadores do meio** passam de y = −16,62 para −19,3, nas placas de baixo e de cima, com reforço de Ø8,2 mm em volta do furo.
   - Motivo: livrar a MC800S. O envelope de 38 × 38 é HIPÓTESE.
   - A placa do meio ganhou um recorte para a passagem deles.
3. **Placa do meio:** furação da pilha de 25,5 trocada por 26 × 26 (Cube G4).
4. **Cauda na placa de baixo** (y −61 a −96): reguladores de 5 V e 12 V e as antenas do EU2, como na rev. E.
5. **Berço impresso do EU2** sobre a placa de baixo, preso na furação 20 × 20 do JeNo.
   - O EU2 não tem furação de fixação (foto do anúncio vista pelo autor).
   - O berço segura a placa pelas bordas, aberto para o J3 na frente e para os u.FL atrás.
6. **Câmera:** sensor IMX415 na gaiola micro de 19 mm entre as placas laterais (20,1 mm), com adaptador impresso.
   - A inclinação fica fixa em 25°, a das placas freestyle do JeNo. O suporte de 0° a 50° das revisões anteriores sai.

Ficam como no JeNo: braços (4 mm), chave, contornos, recortes, placa de cima, rasgos da cinta e porcas de pressão. Os rebaixos e escareados do DXF não são modelados, então a massa estimada fica um pouco acima da real.

## Resultados (ESTIMATIVA; entrega `local/cad/spectre-rev-i-001`, 91 verificações aprovadas)

- **Motores:** a 80,67 mm do centro, braços a 53,83° da frente. O retângulo é de 130,2 × 95,2 mm.
- **Folga entre hélices vizinhas:** 5,72 mm medidos, a do JeNo. A decisão de 18/12 era ~6 mm. A verificação aceita de 5 a 7 mm, e essa diferença fica registrada aqui.
- **Bateria:** centro em y = +16 sobre a placa de cima, para centrar o CG (−0,1 mm do centro dos motores e 2,1 mm acima do plano das hélices). A posição será ajustada depois de pesar.
  - Ficam 4,0 mm até as hélices dianteiras e 1,0 mm até a câmera.
- **Massa estimada:**
  - estrutura de carbono e berço: ~53,9 g (rev. G: ~81,9 g);
  - espaçadores de alumínio: ~6,3 g;
  - total com eletrônica e LiPo de 850 mAh: ~254 g, sem fios e parafusos.
- **Folgas apertadas.** Todas vêm de envelopes que são HIPÓTESE:
  - espaçador do meio a 0,57 mm da MC800S;
  - EU2 a 0,585 mm dos espaçadores do meio e dos traseiros;
  - berço a 0,5 mm dos espaçadores, com recortes em volta deles;
  - câmera a 0,55 mm das placas laterais.
- **Câmera:** lente a ~78 mm à frente do centro dos motores e 39,7 mm de altura, acima do disco das hélices.
  - Com `node scripts/spectre-visao.mjs --lente 2.1 --incl 25 --y 77.98 --z 39.65 --R 80.67 --ang 53.83`, 0% de hélices e motores na imagem (2,1 e 2,8 mm, de 20° a 30°).
  - Campo de visão da lente de 2,8 mm a 21,3 mm das hélices, braços e placas.
- **Queda:** `node scripts/spectre-queda.mjs` usa o perfil real do braço (`perfil_braco.json`, gerado por `../perfil_braco_jeno.py` a partir do DXF).
  - O braço afina de ~11 mm junto às placas até 8 mm.
  - Na conta, rompe junto à borda da placa do meio com ~340 N na ponta.
  - Aguenta uma queda sobre um motor de ~2,3–2,4 m (rev. H: ~1,9 m).
  - Material e raios de giração são HIPÓTESE.

## Pendências

- Medir a MC800S, o EU2 e o sensor. Os envelopes são HIPÓTESE.
- Conferir a imagem com a lente de 2,1 mm (`scripts/spectre-visao.mjs`). O JeNo avisa que as pontas das hélices de 3,5" aparecem de leve.
- Pesar as peças e reajustar a posição da bateria.
