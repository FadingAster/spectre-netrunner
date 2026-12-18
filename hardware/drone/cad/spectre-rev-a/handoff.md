# Spectre rev. A: envelopes do Wide X sem aros

Estudo de encaixe, não desenho de fabricação. Gerado com o plugin Physical Engineering
(build123d) a partir de `geometry/build.py`. Cada cota traz seu nível de evidência no
próprio gerador: CATÁLOGO, DECISÃO do autor, HIPÓTESE ou ESTIMATIVA.

## Convenção

- x lateral (direita +), y longitudinal (frente +), z para cima, em mm.
- Origem no centro do frame, face inferior da placa inferior.
- Motores: fd = frente-direita (55°), td = trás-direita (125°), te = trás-esquerda (235°),
  fe = frente-esquerda (305°), ângulos a partir da frente no sentido horário.

## Decisões do autor usadas (18/12/2026)

- Geometria Wide X, braços substituíveis presos entre placas.
- Aros retirados do Spectre por causa da massa; o gerador mantém `AROS = False` para reavaliar.
- Sensor IMX415 separado da placa do processador, ligado por flat.
- Baia da bateria de 37 × 65 × 37 mm.

## O que falta medir ou decidir

- Dimensões reais da MC800S, do sensor, da lente e do EU2 com dissipador.
- Furação e parafusos da junta dos braços, alívios das placas e espessuras de carbono.
- Rota do flat, das antenas e dos fios dos motores; regulador do vídeo.
- Campo de visão real da lente montada (o volume usado é uma pirâmide retilínea).
