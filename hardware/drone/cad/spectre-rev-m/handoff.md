# Spectre rev. M: 5" de 6S com a placa do Xiaomi 12 Pro (estudo)

**Créditos.** A estrutura de carbono é uma adaptação do **JeNo 5.1** v1.6.0. Autores: nochamo e Jérôme (Jéjé FPV), da WE are FPV. Projeto: https://github.com/WE-are-FPV/JeNo-5.1. Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Os arquivos originais ficam em `inputs/` sem alteração; as mudanças são nossas. Nariz, bandeja, apoios, berço, cauda e casco são desenho nosso.

**Estudo de CAD, não é desenho de corte.** A placa e as câmeras do celular foram medidas por fotos; o celular ainda não chegou. Não cortar nem imprimir antes de medir as peças.

## Pedidos e decisões do autor (21/12/2026)

- Classe 5" de 6S, com o JeNo 5.1 como base.
- Placa do celular dentro do corpo, protegida, sem perder o ar ("modo 1": espaçadores nas laterais).
- Bandeja para a placa: meta de fundo em fibra de vidro (FR4); **por ora em PETG** (21/12, escolha do autor: TPU amolece antes com o calor da placa do celular). Apoios da bandeja também em PETG.
- A placa fica montada de vez; manutenção pelo cabo USB.
- Dissipador fora do plano até o celular chegar.
- Nariz arredondado e mais fino, seguindo as curvas do JeNo; borda pequena na Kenko que não entre na imagem; cauda de TPU para as antenas.
- Nariz, bandeja e cauda no mesmo estilo, mas separados e abertos (sem capa fechada, por causa do calor). Sem escrita "SPECTRE". Passagem de ar só calculada, sem regra no CAD; a temperatura será testada.
- Cores: TPU azul-escuro, carbono preto.
- **Casca ADIADA (21/12):** fora da montagem principal (`COM_CASCO = False`); o desenho fica guardado no `build.py`. Sem casca, o GPS fica em cima da placa de cima, atrás. Ao religar, rever a casca com as orelhas novas dos velcros.
- Casca de fibra de vidro em gota lisa e baixa (estilo da foto de referência do autor), laminada sobre molde de papelão, com encaixe da bateria (a bateria apoia na placa de cima e sai por cima); faixa magenta só do lado esquerdo; guelras diagonais na saia; frente do corpo fechada com aberturas de ar; velcro no comprido preso na frente e atrás da bateria. Fabricar só depois do teste de calor com o molde.

## Diferenças em relação ao JeNo 5.1

- **Espaçadores do meio:** os 4 do JeNo, em (±15,3; ±26,6), cairiam dentro da placa do celular. Saem; entram 2 laterais em (±30; -3), em orelhas arredondadas nas placas de baixo e de cima. Os braços não dependem deles: cada braço tem 2 parafusos próprios pela placa de baixo, braço e placa do meio (conferido no STEP). Mais para trás não cabem (encostariam na placa do meio e nos braços).
- **Corpo de 35 mm** (JeNo: 30) para a placa do celular sobre a pilha da controladora: 1 mm de ar embaixo e ~3 mm em cima.
- **Placa de cima de 3 mm** (JeNo: 2). Com 6 espaçadores em vez de 8, o trecho livre mais longo vai de ~53 para ~66 mm. Na conta de viga com a bateria, 2,5 mm ainda ficava 9% mais tensionada e 36% mais flexível que o JeNo; com 3 mm fica abaixo do JeNo (ver `reviews/estimativas.json`).
- **Nariz de TPU** no lugar das placas de câmera do JeNo: contorno arredondado (círculo do aro da Kenko unido a um retângulo de cantos de 5 mm), câmera principal em cima, grande-angular com a Kenko 0,4x embaixo, as duas a 25°. Aro da Kenko com borda em pétalas (48 setores), cada uma com a altura que não entra no campo de 150° da grande-angular; o build confere com 72 raios saindo da borda do vidro e para se algum tocar. Quilha de 8 mm por baixo, pontes até os anéis dos espaçadores da frente (apertados pela placa de cima) e base sobre a placa de baixo. O corpo, sem os anéis, fica a 4,3 mm da placa de cima.
- **Bandeja de PETG** da placa do celular: moldura por baixo só fora da controladora, paredes de 1,2 mm com fendas, frente e trás abertas no meio para os cabos; orelhas com anel nos espaçadores laterais. Dois tubos de TPU por baixo definem a altura; a placa de cima aperta tudo. Nada pesa sobre os amortecedores da controladora.
- **Traseira:** berço do EU2 na furação traseira do JeNo, plaquinha do USB deitada sobre o EU2 com a entrada virada para trás, **cauda de TPU** nos espaçadores de trás, com as antenas para cima, para trás e abertas 35° para os lados.
- **Casca de fibra de vidro:** seções transversais a cada ~3 mm (parede reta até 0,7 mm acima da placa de cima, ombro arredondado e topo em arco grande, só retas e arcos), com largura e altura variando suavemente de frente para trás (gota). Parede de 0,8 mm (HIPÓTESE). Encaixe da bateria com 1,8 mm de folga, fechado por uma borrachinha colada na borda (no CAD, a 0,3 mm da bateria e 3 mm de fundo); 2 fendas de 22 x 3,5 mm para o velcro; abas nos parafusos de cima dos 6 espaçadores, 0,2 mm acima da placa de cima. Aberta por baixo da placa na frente e atrás. GPS num calço em cima.
- **Placa de cima e velcros:** orelhas novas para os 2 velcros de lado: na frente de 14 a 32 mm do centro (y de 2,5 a 24,5) e atrás de 14 a 28 mm (y de −36,5 a −14,5, mais para dentro por causa das hélices de trás), cada uma com fenda de 3 x 17 mm; parede da bandeja rebaixada até z = 32,8 embaixo do laço de trás; 4 fendas de 22 x 3 mm para o velcro no comprido (y 35,5–38,5 e 41,5–44,5 na frente; −46 a −49 e −52 a −55 atrás), com barrinhas de 3 mm entre elas; furo central da frente e os 2 rasgos de trás do JeNo fechados. As tiras estão desenhadas como passam (1,5 mm) e cortam a casca e a borracha na borda do encaixe.
- **Grade da frente do corpo** no nariz de TPU: 1,5 mm, de 10,5 mm até 0,2 mm abaixo da placa de cima, com 4 fendas e a passagem central dos flats.
- **Frente do corpo:** nossa placa de energia deitada na placa de baixo, entre a pilha e o nariz.

## Ajustes ao montar

- Os anéis e tubos estão desenhados 0,2 mm abaixo da placa de cima. No nariz (TPU), imprimir uns 0,3 mm mais altos para ficarem pré-apertados. Na bandeja e nos apoios (PETG, que não amassa), imprimir na medida e pôr uma arruela fina de borracha (~0,5 mm) em cima de cada anel.
- Velcros: confirmar a espessura real da tira (1,5 mm no CAD) e se o laço passa nas fendas de 3 mm da placa de cima antes de cortar o carbono.
- Furos da placa do celular na bandeja e tampinhas originais dos conectores: só com a placa na mão.
- Borda da Kenko: calculada com vidro de Ø22 mm (HIPÓTESE). Medir o vidro e refazer antes de imprimir.
- Casca: o molde de papelão serve primeiro para o teste de calor na bancada e, se aprovado, para laminar a fibra. Arruelas largas nos 4 parafusos do casco. Abrir as fendas e guelras com micro-retífica depois de curar (é fácil abrir mais; impossível fechar). Resina e fibra: luva, máscara e lugar ventilado.
- Borrachinha do encaixe: colar com cola de contato; ajustar a espessura na bancada para a bateria entrar justa sem forçar.
- As STL saem com tolerância de 0,05 mm: com 0,01 mm a malha das pétalas da borda ficava aberta.

## Pacote de orçamento (21/12/2026)

- `hardware/drone/fabricacao/spectre-rev-m/`, gerado por `hardware/drone/cad/fabricacao_jeno51.py` a partir da entrega `local/cad/spectre-rev-m-010c` (137 verificações aprovadas) e do STEP original do JeNo 5.1.
- Contorno de corte tirado da fatia de maior área, fora dos chanfros. Os escareados e rebaixos do modelo original são detectados e desenhados nas camadas `ESCAREADO` e `REBAIXO`; os da placa de cima (6 furos M3 até Ø6,0, face de cima) são nossos, como no JeNo.
- Furos M3 da placa de cima: Ø3,0 nos 4 que vêm do JeNo e Ø3,2 nos 2 laterais novos. As duas medidas servem para M3.
- Somente para orçamento: não cortar antes de medir a placa e as câmeras do celular.

## Medidas usadas

| Peça | Valor | Nível |
|---|---|---|
| Placa principal do celular | 46 × 68 × 3,5 mm, 22 g | Tamanho: ESTIMATIVA pelas fotos; espessura e massa: HIPÓTESE |
| Câmeras | principal 22 × 20 × 8; grande-angular 11 × 11 × 6 | Frente pelas fotos; profundidade HIPÓTESE |
| Kenko KCL-040W | Ø26 × 14,8 mm, 14 g | CATÁLOGO |
| Pilha SpeedyBee | ESC 45,6 × 44 × 8; FC 41,6 × 39,4 × 7,8; 18,3 mm | CATÁLOGO; amortecedor de 0,5 mm HIPÓTESE |
| Motor ECO II 2207 | Ø27,45; sino de 22 mm; 33,5 g | Ø da ECO original; altura HIPÓTESE |
| Hélice | Ø127 (5"; o padrão do JeNo 5.1 é 5,1" = Ø129,5), envelope de 6 mm | 5" escolhida pelo autor; espessura HIPÓTESE |
| Bateria 6S 1.100 | 75 × 35 × 39,5 mm, 211 g | CATÁLOGO (CNHL Black) |
| Placa de energia | 22 × 30 × 8 mm | RESERVA (nossa, a projetar) |
| Plaquinha do USB | 23 × 23 × 10 mm | RESERVA até medir |
| Fios, parafusos, receptor | 25 g | HIPÓTESE |
| Vidro da Kenko (para a borda) | Ø22 mm | HIPÓTESE |
| Casco de fibra de vidro | parede de 0,8 mm; 1,7 g/cm³ | HIPÓTESE (3 camadas de tecido fino, laminação à mão) |

Os resultados (massa, CG, posição da bateria, hélice na imagem, placa de cima comparada ao JeNo) estão em `reviews/estimativas.json` da entrega e em `docs/01-drone.md`.
