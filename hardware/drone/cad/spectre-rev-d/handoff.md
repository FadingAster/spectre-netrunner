# Spectre rev. D: nariz no padrão FPV e passagem dos fios

Estudo de encaixe, não desenho de fabricação. Gerado com o plugin Physical Engineering
(build123d) a partir de `geometry/build.py`. Base: rev. A (envelopes), mantida em
`../spectre-rev-a/` para comparação.

## Convenção

- x lateral (direita +), y longitudinal (frente +), z para cima, em mm.
- Origem no centro do frame, face inferior da placa inferior.
- Motores: fd = frente-direita (55°), td = trás-direita (125°), te = trás-esquerda (235°),
  fe = frente-esquerda (305°), ângulos a partir da frente no sentido horário.

## O que mudou em relação à rev. C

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
- Espaço do regulador do vídeo e da capa modular contra chuvisco.
- Cálculo de resistência dos braços em queda, além do empuxo.

## Notas de verificação

- A base do nariz fica presa sob os espaçadores dianteiros: o contato é intencional e não entra
  nas folgas. A folga entre as laterais do nariz e esses espaçadores é de 1,0 mm pelo desenho
  (laterais começam em y = 26 mm; espaçador termina em y = 25 mm); a peça do nariz é um sólido só,
  então essa folga não tem medição separada no builder.
