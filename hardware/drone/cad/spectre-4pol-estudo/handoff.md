# Spectre de 4": estudo com a placa do Xiaomi 12 Pro na bandeja

> **Histórico desde 25/12/2026:** o Spectre voltou para 5", com frame pronto. Ver `docs/01-drone.md`.

**Estudo de CAD de 24/12/2026.** No mesmo dia o autor escolheu o **4" com bateria 6S de 850 mAh** no lugar do 5" (rev. M). O tamanho e o formato da bateria estão decididos; as demais peças são candidatas. **Não é desenho de corte:** a placa e as câmeras do celular foram medidas por fotos.

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 3/3,5"** v1.2.1, versão "3.5" multi plates". Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV. Projeto: https://github.com/WE-are-FPV/JeNo-3-3.5. Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). O DXF original fica em `inputs/` sem alteração; as mudanças são nossas. Bandeja, nariz, berço e suporte traseiro são desenho nosso. Não existe JeNo de 4" publicado pelos autores.

## Diferenças em relação à rev. L (3,5" de 4S)

- **Braços** 14 mm mais longos que os do JeNo 3,5" (motor a 94,67 mm do centro; diagonal de 189 mm) e de 5 mm (eram 4). Os furos dos motores são os do JeNo: rasgos que servem para furações de ~9 a 12 mm.
- **Controladora** AIO de 6S, 33 × 33 × 8 mm, na furação original de 25,5 mm da placa do meio, que volta a ser a do JeNo.
- **Bandeja de PETG** da placa do celular (rev. M), ~49 × 71 mm mais as orelhas, presa nos espaçadores laterais com dois apoios. Sem dissipador: ficam 3,5 mm de ar sobre a placa até o celular ser medido.
- **Nariz da rev. M** (principal em cima, grande-angular com a Kenko 0,4x embaixo, 25°), sem a grade da frente. Espaçadores da frente em (±13; 44,5).
- **Placa de baixo** alongada até a ponta do nariz, para a lente não ficar exposta. **Placa de cima** de 2,5 mm (HIPÓTESE; falta a conta da viga).
- **Bateria deitada** sobre a placa de cima (escolha do autor, 24/12): 46 mm de largura e 31 de altura. O corpo não cresceu; só a placa de cima ganhou quatro abas.
- **Três velcros** de 15 mm, como na rev. M: um no comprido e dois de lado, cada um com laço numa barrinha de carbono da placa de cima. Os rasgos do JeNo que caíam embaixo das abas foram fechados.
- **Cauda de TPU pequena e lisa, em gota** (pedido do autor, 24/12), no lugar da caixa da rev. L: leva a plaquinha do USB em pé, com a tomada para cima, e as duas antenas num V de 90°. Sem guelras: a ventilação fica para a capa, adiada. Imprime em pé, sem suportes.
- **Placa de energia na frente**, deitada embaixo das câmeras sobre espuma adesiva de ~3 mm. Para caber entre os espaçadores, a reserva passou a 16 × 30 × 8 mm (era 35 × 8 × 24 em pé). Era ela que deixava a traseira grande.

## Medidas usadas

| Peça | Valor | Nível |
|---|---|---|
| Motor F2203.5 2850KV | Corpo Ø26,8 × 14,65 mm + eixo M5 de 11,8 mm; 4 × M2 em Ø12 mm; 19,7 g com fio | CATÁLOGO (desenho do fabricante) |
| Hélice | Ø102 mm; envelope de 9 mm de altura; furo de 5 mm | HIPÓTESE; modelo a escolher |
| Controladora | 33 × 33 × 8 mm; 13,6 g; 25,5 × 25,5 | CATÁLOGO (SpeedyBee F405 AIO) |
| Bateria 6S 850 | Deitada: envelope de 46 × 65 × 31 mm; 150 g | CATÁLOGO, pelo maior de cada lado: Tattu R-Line V5 (60 × 30 × 45, 145 g), Ovonic (59,8 × 30,7 × 45,7, 146 g) e GNB (65 × 30 × 45, 150 g) |
| Placa do celular | 46 × 68 × 3,5 mm; 22 g | ESTIMATIVA por fotos (erro de ~2 mm); espessura e massa HIPÓTESE |
| Receptor, fios, parafusos e cintas | 25 g | HIPÓTESE |

## Resultados (ESTIMATIVA)

- **Massa:** ~446 g com a bateria, ~296 g sem ela; estrutura e impressos ~91 g.
- **Equilíbrio:** com a bateria toda para trás (y = −0,8), o CG fica ~1,4 mm à frente do centro dos motores. O GPS impede de recuar mais; acertar com as peças pesadas. Em altura, o CG desceu de 29,5 para 26,8 mm com a bateria deitada.
- **Força/peso:** ~9,7 pela ficha do motor (1.069 g, 28 A e 654 W por motor com hélice 4023 a 23,4 V; valores lidos por resumo da página, coerentes entre si). Com a bateria cedendo: **~7,5 cheia, ~7 no meio e ~6 no fim** do voo (a resistência da bateria é HIPÓTESE). Os quatro motores puxam ~112 A no máximo, ~132C numa bateria de 850: escolher uma de 150C.
- **Braço** (método de `scripts/spectre-queda.mjs`, rev. I/K; valores conservadores, para comparar):

| Braço | Queda sobre um motor até romper | Flexão a 1.069 g | Vibração própria | Massa por braço (conta simplificada) |
|---|---|---|---|---|
| 3,5" da rev. K, 4 mm, 272 g | ~2,5 m | 0,20 mm | ~229 Hz | ~4,8 g |
| 4", 4 mm | ~2,5 m | 0,36 mm | ~169 Hz | ~5,4 g |
| **4", 5 mm** | **~3,1 m** | **0,19 mm** | **~237 Hz** | **~6,7 g** |
| 4", 6 mm | ~3,6 m | 0,11 mm | ~311 Hz | ~8,1 g |

  5 mm é a PROPOSTA: iguala a rigidez do 3,5" e resiste mais. 6 mm custa ~6 g a mais no total. No CAD, com furos e contorno reais, o braço de 5 mm dá 7,6 g.
- **Imagem de pilotar:** hélice em 0,2% a 1,6% da imagem, só no canto (5" da rev. M pelo mesmo cálculo: 2,3%).
- **3,5" com a mesma bandeja:** precisaria de ~173 mm de diagonal para manter 3 mm entre a bandeja e as hélices, vistas de cima; nos 168 mm da rev. L sobraria 0,8 mm. O 4" precisa de 186 mm pela mesma conta e ficou com 189 mm.

## Falta

- Confirmar o motor (alternativa: DeepSpace Aether 2006 2550KV, mesma furação, 1.119 g com hélice de 3,6"); modelo da hélice; modelo e lugar do receptor.
- Conta da viga da placa de cima, agora com as abas dos velcros.
- Projeto da placa de energia em 16 × 30 mm: tamanho e calor ainda não verificados.
- Fixação da placa do celular pelos furos dela, medidas, peso e calor: só com o aparelho aberto.
- Nenhuma peça foi comprada e nada foi pesado ou testado.
