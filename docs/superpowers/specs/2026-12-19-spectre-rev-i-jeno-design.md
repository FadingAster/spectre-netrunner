# Spectre rev. I: base JeNo 3,5" com as mudanças mínimas para as nossas peças (19/12/2026)

## Intenção

Decisão do autor em 19/12/2026: usar o JeNo 3,5" como base e só modificar o necessário para caber as nossas peças. A rev. H (capa em 2 metades e alívios) fica parada, sem commit.

**Origem:** JeNo 3/3,5", v1.2.1, versão "3.5" multi plates" (braços separados). Projeto da WE are FPV, de nochamo e Jérôme (Jéjé FPV): https://github.com/WE-are-FPV/JeNo-3-3.5, licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). A adaptação dá crédito, aponta a licença e lista as mudanças.

## Medidas da base (DXF oficial, CONFIRMADO por leitura do arquivo)

- **Placa de baixo:** 2 mm, 50,4 × 126,7 mm.
  - Furos Ø4,3 mm para as porcas de pressão dos braços em (±20,23; −12,02) e (±20,23; 17,56).
  - Espaçadores M3 em (±6,6; 34,32), (±13,83; −16,62) e (±8,62; −57,47).
  - Furo central M3 em (0; 2,77).
- **Placa do meio:** 2 mm, 48,5 × 42,8 mm, centrada em y = 2,77. Furação de 25,5 e de 20 mm para a pilha.
- **Chave central:** 3 mm.
- **Braços:** 4 mm, 14,9 × 92,9 mm (3,5").
- **Placa de cima:** 2 mm, com rasgos para a cinta da bateria.
- **Placas laterais da câmera:** 2,5 mm, inclinadas a 25°.
- **Geometria dos motores (ESTIMATIVA):** eixos em (±65,15; 50,3) e (±65,15; −44,8), ou seja, 130,3 × 95,1 mm e diagonal de ~161 mm. A versão peça única confirma o retângulo de 130,3 × 95,2 mm. Com as hélices de 3,5" (Ø89,5), ficam ~5,6 mm entre elas.

## Mudanças, e só estas

1. **Espaçadores do corpo de 20 para 31 mm,** para a Cube e a MC800S empilhadas. As placas laterais da câmera ficam 11 mm mais altas. *(Correção de 19/12/2026: o rascunho dizia 25 mm; a pilha Cube + MC800S pede 31 mm.)*
2. **Espaçadores do meio recuados de y = −16,62 para y = −19,3,** nas placas de baixo e de cima, para livrar a MC800S. O envelope dela (38 × 38) é HIPÓTESE.
3. **Furação de 26 × 26 na placa do meio** para a Cube, no lugar da de 25,5.
4. **Cauda na placa de baixo** para os reguladores e as antenas, como na rev. E: rasgos de abraçadeira e janela.
5. **Berço impresso para o EU2** sobre a placa de baixo, atrás, entre os espaçadores.
   - A placa não tem furação de fixação: o autor viu um furo só, na foto do anúncio.
   - O berço segura a placa pelas bordas.
   - Os u.FL ficam para trás e o J3 para a frente.
6. **Câmera:** gaiola micro de 19 mm entre as placas laterais, na inclinação fixa de 25° das placas do JeNo.

Fica como no JeNo: braços, chave, contornos, recortes, chanfros, placa de cima, rasgos da cinta e furos M3. A bateria vai em cima, e a posição dela acerta o CG.

## Critérios

- Verificações do plugin: folgas das hélices e da câmera, eletrônica, bateria, campo de visão e curso da câmera.
- Conta de queda (`spectre-queda.mjs`) para o braço de 4 mm do JeNo.
- Nenhum limite afrouxado.

## Fica a critério do construtor

- Como importar o DXF (camada "cut" com furos passantes; rebaixos opcionais).
- O desenho do berço do EU2 e o recuo exato dos espaçadores.
- O contorno da cauda.

## Riscos

- Envelopes da MC800S e do EU2 ainda são HIPÓTESE: medir quando chegarem.
- O JeNo avisa que as pontas das hélices de 3,5" aparecem de leve na imagem. Conferir com a lente de 2,1 mm (`spectre-visao.mjs`).
- O CG pode ir para trás por causa da cauda. Compensar com a posição da bateria e conferir no relatório de massa.
