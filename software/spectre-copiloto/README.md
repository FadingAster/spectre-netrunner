# Copiloto por voz

Você fala "copiloto, marca" e a estação obedece e responde em voz alta, sem tirar a mão do controle. Tudo roda no computador da estação, sem internet. Nenhum som é gravado.

**Estado em 26/12/2026:** pronto e testado com voz sintética, estação de verdade e celular falso. **Falta provar com a voz do piloto**, com o celular de verdade e em voo.

## Usar

```powershell
cd software\spectre-camera-teste\pc
.\receber.ps1 -Copiloto                    # com o celular
.\receber.ps1 -Copiloto -Elrs simulado     # para treinar: drone inventado, dá para perguntar a bateria e a altura
```

No alto da tela aparece "Copiloto ouvindo". A **tecla O** cala (fecha o microfone) ou volta a ouvir. Sem `-Copiloto`, o microfone não é aberto por ele.

Diga o nome e o comando, juntos ou com uma pausa de até uns 3 segundos:

| Diga "copiloto…" | O que acontece |
|---|---|
| marca, marca isso, marca o momento | guarda o momento, como a tecla M |
| grava, começa a gravar | começa a filmagem; responde "gravando" só depois que o celular confirma |
| para de gravar | para a filmagem |
| foco longe, foco perto, foco automático | muda o foco da filmagem (perto é 3 m) |
| cor travada, cor automática | trava ou solta a cor |
| bateria, distância, altura, velocidade, sinal, tempo de voo, satélites | responde o número do drone |
| temperatura, espaço | responde o número do celular |

As perguntas recebem só o número, sem opinião. O copiloto não mexe no voo, não para o vídeo de pilotar e não reinicia o app. As frases ficam em `frases.json`.

## Instalar

Uma vez só, em Ubuntu 24.04: o do WSL, no Windows, ou um Linux comum. Baixa cerca de 100 MB, confere cada arquivo e ocupa 388 MB em `~/spectre-copiloto`.

```powershell
wsl -d Ubuntu-24.04 -- bash "/mnt/c/Drone Netrunner/software/spectre-copiloto/instalar.sh"
```

Para desinstalar, apague `~/spectre-copiloto`. No Linux direto, também precisa do `ffmpeg` (com o `ffplay`) e do `node` 18 ou mais novo.

| Peça | Programa | Licença |
|---|---|---|
| Ouvido (`ouvido.py`) | Vosk 0.3.45, modelo pequeno em português 0.3 | Apache 2.0 |
| Boca (`boca.py`) | Piper 1.9.2, voz faber | programa GPL-3, voz CC0 |

Nenhum dos dois vai neste repositório: o instalador baixa dos endereços originais.

## Como ele não confunde conversa com comando

1. Só vale uma frase inteira da lista, depois do nome.
2. A lista fechada faz o Vosk achar comando dentro de conversa ("meu copiloto grava tudo no caderno"). Por isso o mesmo trecho passa por uma segunda escuta, sem lista. Se ela ouvir mais de 4 letras além do comando, era conversa.
3. Enquanto ele responde, o ouvido recebe silêncio, para não obedecer à própria voz.

## O que foi medido (OBSERVADO em 26/12/2026)

Com falas do Piper em 4 variações de tom e velocidade. **Não é a voz de uma pessoa:** o acerto real pode ser menor.

| Situação | Comandos certos | Trocados por outro | Conversa que virou comando |
|---|---|---|---|
| Sem barulho | 117 de 120 | 0 | 0 de 56 |
| Chiado leve (15 dB) | 117 de 120 | 0 | 0 de 56 |
| Chiado forte (5 dB) | 112 de 120 | 0 | 0 de 56 |
| Zumbido de hélice (10 dB) | 117 de 120 | 0 | 0 de 56 |

- **Demora:** 1,1 a 1,4 s do fim da fala até a resposta, com a estação e o celular falso, no Windows e direto no Linux. Uma marca feita por voz cai uns 2 a 3 segundos depois do que você viu, contando o tempo de falar (estimativa); o corte do pós-voo já começa 8 s antes.
- **Peso:** perto de 16% de um núcleo do processador, enquanto alguém fala.
- **Voz baixa:** entendeu 38 de 40 com o som em 3% do máximo e 30 de 40 com 1%.
- **Microfone do notebook:** ele apaga sozinho o que sai do alto-falante. Ajuda no uso, mas impede testar tocando a frase no próprio notebook.
- **Mais difíceis:** "satélites", "cor automática" e "cor travada".

## Testar

```
node --test teste/ordens.test.mjs teste/copiloto.test.mjs    # sem som e sem instalar nada
node --test teste/voz.test.mjs teste/ponta.test.mjs          # ouvido e boca de verdade, sem microfone nem alto-falante
```
