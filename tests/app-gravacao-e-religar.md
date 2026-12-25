# Roteiro — gravação em pedaços, religar e foco (qualquer celular com o app)

Escrito em 23/12/2026. **Executado em parte no Motorola Edge 70 Fusion no mesmo dia:** teste 2 aprovado (27 s; vídeo salvo até 21,0 s e som até 26,9 s) e teste 4 aprovado em parte (a trava não procura foco; falta algo a mais de 5 m) e testes 7, 8 e 9 aprovados (no 9, 4 palmas nos vídeos prontos das duas câmeras, som e imagem no mesmo quadro) e teste 11 aprovado. No teste 14, gravar, parar, foco, cor, qualidade e volume aprovados; faltam voz, queda do Wi-Fi e calor. Os outros faltam. O Motorola serve para tudo, menos o rádio. Usar [o modelo de registro](modelo-registro-de-teste.md) para anotar.

| # | Fazer | Aprovado se |
|---|---|---|
| 1 | Botão "Filmar anotando o movimento" | Pedaços de 5 s por câmera; `juntar.mjs` emenda com o mesmo número de quadros; nenhum intervalo anormal nas trocas |
| 2 | Vídeo pelo Wi-Fi e gravar pela estação (tecla g) por 35 s; fechar o app à força (`adb shell am force-stop`) | Os pedaços já fechados abrem e juntam; só o último se perde |
| 3 | Vídeo pelo Wi-Fi e abrir o app de câmera do celular por cima, depois voltar | O vídeo volta sozinho, sem tocar em "começar" |
| 4 | Filmar perto e longe com `foco=auto`, `foco=longe` e `foco=3` | Com a trava, o foco não procura; o de longe sai nítido no fundo |
| 5 | Modo drone num celular **sem senha**: ligar, reiniciar o celular | O app abre e o vídeo chega sem ninguém tocar |
| 6 | Desligar o modo drone | A tela inicial de sempre volta |
| 7 | Gravar pela estação com uma frase saindo no alto-falante (`pc/voz.mjs --arquivo`) | O estado mostra `som=1` e `voz=1`; a frase aparece inteira em `*-som.wav` |
| 8 | `pos.mjs gerar … --som` com essa gravação | A frase cai no segundo certo, deitado e em pé |
| 9 | Bater palma em frente à câmera de filmar | No vídeo pronto, o som e a imagem da palma coincidem |
| 10 | Falar pela estação com o drone preso e as hélices girando | Dá para entender a voz a 5, 10 e 20 m |
| 11 | Gravando, mudar foco, qualidade e volume pela estação (`comandos.mjs`, teclas f, k, + e -) | A lente informada acompanha o pedido, nenhum quadro se perde na troca e a qualidade nova sai na gravação seguinte |
| 12 | Gravar 10 min em 4K, com o vídeo de pilotar ligado | O app não para nem esquenta a ponto de baixar a qualidade; ver `perdidos` na estação e as causas em `*-perdas.csv` |
| 13 | Na gravação longa, com calor de verdade, anotar as linhas "Calor:" de `resultado.txt` | Diminuir a filmagem segura a temperatura; o vídeo de pilotar não perde quadros |
| 14 | Na tela da estação (`receber.ps1`): gravar, mudar cada ajuste, falar, tirar o celular do Wi-Fi por 5 s e simular calor | Cada ajuste aparece confirmado; a voz sai no celular; o aviso vermelho aparece sem Wi-Fi e some na volta, com a gravação inteira; o aviso de calor aparece |
| 15 | Na tela da estação, com tudo aberto: parar e começar o vídeo, 30, 60 e 120 quadros, H.264 e H.265, e reiniciar o app gravando | Cada troca volta com imagem em poucos segundos; o que o celular não aceitar volta ao anterior com aviso; depois de reiniciar, o vídeo e a gravação voltam sem tocar no celular, e a gravação anterior abre inteira. **Aprovado no Motorola em 24/12/2026** (a grande-angular dele só dá 30 quadros) |

- O teste 5 troca a tela inicial do celular enquanto durar: no Motorola, só com o autor querendo.
- As gravações mostram o ambiente: ficam em `local/pos/`, fora do Git.
