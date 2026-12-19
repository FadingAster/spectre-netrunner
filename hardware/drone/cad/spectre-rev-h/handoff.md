# Spectre rev. H: frame arredondado e capa de TPU em 2 metades (estudo parado)

**Estado (19/12/2026): estudo parado.** O autor adiou a capa e decidiu usar o JeNo 3,5" como base, na [rev. I](../spectre-rev-i/handoff.md). Esta receita fica como registro do que foi tentado:

- Placas arredondadas com furos de alívio gerados por regra (distância das bordas, dos furos e da aba protegida a partir de r = 17 mm).
- Braço afinado de 14 para 11 mm entre a aba e o motor. A conta de queda (`scripts/spectre-queda.mjs`) mantém a ruptura na raiz, com ~1,9 m sobre um motor.
- Capa de TPU em 2 metades, com ombro sobre a placa superior, janela para a bateria e janela para o GPS.
- Capota em arco na cauda.
- Estimativas de massa: estrutura ~78,6 g, capa ~7,7 g.

O texto abaixo vem da rev. G, que serviu de ponto de partida, e não foi atualizado para a rev. H.

---

# (Rev. G) Spectre: capa modular contra chuvisco com visual cyberpunk

Estudo de encaixe, não desenho de fabricação. Gerado com o plugin Physical Engineering
(build123d) a partir de `geometry/build.py`. Base: rev. A (envelopes), mantida em
`../spectre-rev-a/` para comparação.

## Convenção

- x lateral (direita +), y longitudinal (frente +), z para cima, em mm.
- Origem no centro do frame, face inferior da placa inferior.
- Motores: fd = frente-direita (55°), td = trás-direita (125°), te = trás-esquerda (235°),
  fe = frente-esquerda (305°), ângulos a partir da frente no sentido horário.

## O que mudou em relação à rev. F

- Capa removível em TPU (~6,2 g estimados), usada só com tempo duvidoso:
  - paredes laterais facetadas de 1,2 mm em volta da pilha, com "bochechas" diagonais na frente,
    ao lado do nariz, e três fendas inclinadas de cada lado sobre o EU2;
  - aberta embaixo e atrás, para o EU2 ventilar;
  - presa por presilhas em C que encaixam por pressão nos 3 espaçadores, na faixa entre o topo
    da MC800S e a placa superior. Tira e põe sem desmontar.
- Capota da cauda em TPU (~2,3 g): teto em duas águas com aleta central e saias laterais sobre os
  reguladores, presa pelas mesmas abraçadeiras dos reguladores (rasgos no teto).
- Contorno da capa limitado pela folga de 3 mm até as hélices: mais larga no meio (±22,5 mm),
  estreita na frente e atrás (±20 mm).
- A capa fica fora do total da estrutura e do CG de voo normal; o CG com capa está em
  reviews/massa_estimada.json.
- Com a MC800S no envelope de 38 mm (hipótese), as presilhas ficam acima dela. Rever com a placa medida.

## O que mudou na rev. F em relação à rev. E

- O "X" (braços, motores, hélices, batente central e abas da junta) recua **9 mm** em relação ao
  corpo. Placas, pilha, nariz, bateria, EU2, GPS e cauda não mudam. Na rev. E, o CG estimado ficava
  ~5,7 mm atrás do centro dos motores. Na rev. F, fica a ~0,3 mm, à frente (ver
  reviews/massa_estimada.json, com massas de catálogo e hipóteses).
- Os 2 espaçadores traseiros laterais (±14; −22,5) ficariam sobre a raiz dos braços traseiros (e seus
  calços sobre o batente e as linguetas). Viram **1 espaçador central** em (0; −22,5), único ponto
  livre entre a MC800S e o EU2. A placa superior fica com 3 apoios.
- Os 2 furos M2 dianteiros da Cube saem do batente e caem no vão entre as placas: bucha M2 de 4 mm.
- O recuo é um parâmetro (X_RECUO em geometry/build.py). Ajustar depois de pesar MC800S, EU2 com
  dissipador, câmera com lente e hélices.

## O que mudou na rev. E em relação à rev. D

- Cauda da placa inferior (mesma peça de carbono de 2 mm; o autor preferiu junto a uma bandeja
  impressa separada): 44 × 33 mm atrás do corpo, na faixa central que as hélices traseiras não
  alcançam. ~3,3 g a mais na placa inferior (estimativa).
- Regulador de 5 V do EU2 deitado na cauda (envelope Matek BEC12S-PRO, 35 × 24 × 5,5 mm) e o
  buck-boost de 12 V da MC800S por cima (envelope Pololu S13V25F12, 23 × 23 × 10 mm), com 2 mm de ar.
  Os equivalentes comprados podem ter outro tamanho: refazer as folgas com a peça recebida.
- Janela de 26 × 14 mm sob os reguladores, para ar e massa. Quatro rasgos de abraçadeira.
- Antenas do EU2 (dipolos de 5,8 GHz, envelope Ø5 × 40 mm, hipótese) presas na cauda por
  abraçadeira e termorretrátil, em "V" a 90° entre si, 45° da vertical para fora e 30° para trás.

## O que mudou na rev. D em relação à rev. C

- Suporte de câmera no padrão FPV "micro": gaiola de 19 mm entre duas laterais, pivô M2 e rasgo
  em arco para 0–50°. Referência a 30°, frente da lente em y = 60 e z = 32 mm.
- Lente grande-angular M12 de 2,1 mm como referência (proposta); ver scripts/spectre-visao.mjs.
- Base do nariz presa sob os espaçadores dianteiros (que passam a 23 mm) e no calço dianteiro.
- Dois pares de rasgos de abraçadeira por braço (62 e 68 mm do centro) para os fios do motor.

## O que mudou na rev. C em relação à rev. B (achados de scripts/spectre-queda.mjs)

- Placa de fixação de 2,5 mm (era 2 mm); 3 mm foi testado e sobrava.
- Batente central de carbono de 4 mm entre as placas, com entalhes para uma lingueta de 8 × 5 mm
  na raiz de cada braço (folga de 0,15 mm): trava o giro do braço numa batida lateral.
- Parafuso externo da junta de 39 para 43 mm do centro.
- Parafusos M2 da Cube atravessam placa de fixação, batente e placa inferior.

## O que mudou na rev. B em relação à rev. A

- Junta braço-corpo: cada braço entra até 22 mm do centro e é apertado por 2 parafusos M3
  (a 27 e 39 mm) entre a placa inferior e a placa de fixação, que ganham abas de 16 mm.
- Ponta do braço: 4 furos M2 de 9 × 9 mm (catálogo do motor) e furo central de 5 mm.
- Folga de ~6 mm entre hélices vizinhas: motores a 83,3 mm do centro (rev. A: 80,7 mm, 3 mm).
- Pilha: 4 espaçadores M3 de 25 mm fora da MC800S; 6 calços de 4 mm entre as placas (4 sob os
  espaçadores, 2 no eixo). O EU2 recuou 5 mm e fica 3 mm acima da placa de fixação.
- Cube: furos M2 de 26 × 26 mm na placa de fixação.
- Placa superior: rasgos para 2 cintas e recortes de alívio.
- Recortes de alívio nas placas; o recorte traseiro da placa inferior fica sob o EU2.

## Decisões do autor usadas (18/12/2026)

- Wide X sem aros; braço preso entre placas, de 4 mm.
- M3 na estrutura, M2 nos motores e na Cube (recomendação aceita).
- Sensor IMX415 separado por flat; bateria em cima, projeto otimizado para a LiPo.

## O que falta

- Medidas reais da MC800S, do sensor, da lente e do EU2 com dissipador; fixação da MC800S.
- Interface do nariz (parafusos e flat) e faixa de inclinação da câmera.
- Canais e presilhas para os fios dos motores; rota das antenas e do flat.
- Capa modular contra chuvisco.
- Medidas reais dos reguladores e das antenas compradas; rota dos fios de energia até a cauda.
- Rigidez da cauda em balanço (~32 mm atrás do corpo) numa queda de traseira.
- Cálculo de resistência dos braços em queda, além do empuxo.

## Notas de verificação

- O CG de reviews/massa_estimada.json é estimativa: estrutura por volume × densidade e demais itens
  com massas de catálogo ou hipóteses listadas em geometry/build.py (MASSAS). Fios, parafusos e
  cintas ficam fora.
- Folgas dos furos M2 dianteiros da Cube até os braços (~3,6 mm, pela conta) não têm verificação
  separada no builder, porque furos não são nós.

- A base do nariz fica presa sob os espaçadores dianteiros: o contato é intencional e não entra
  nas folgas. A folga entre as laterais do nariz e esses espaçadores é de 1,0 mm pelo desenho
  (laterais começam em y = 26 mm; espaçador termina em y = 25 mm); a peça do nariz é um sólido só,
  então essa folga não tem medição separada no builder.
- O regulador de 5 V fica apoiado na cauda (contato intencional, fora das folgas). A folga
  antena–cauda (0,2–2 mm) confere que a antena sai da abraçadeira sem atravessar a placa.
- A folga regulador–GPS (mínimo de 10 mm) é uma meta de projeto para reduzir ruído no GPS,
  não um requisito de fabricante.
