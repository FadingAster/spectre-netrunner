# Spectre — pós-edição no PC

Copia as gravações do celular, tira o tremor e entrega cada trecho deitado (16:9) e em pé (9:16). Roda no notebook, sem internet e sem dependências do Node.

## Pela tela (29/12/2026)

Na [janela do Spectre](../README.md), a parte **Gravações**. Sozinha: `node software\spectre-pos\gravacoes.mjs`.

1. Ligue o celular pelo cabo, dê um nome ao evento e clique em **Copiar**. O que já foi para outro evento não vem de novo. Nada é apagado do celular.
2. Assista à cópia leve e marque o trecho: tecla **I** onde começa, **O** onde termina. Ou clique num momento marcado no voo. Espaço toca e para, as setas pulam 5 s, vírgula e ponto andam um quadro.
3. Escolha quanto tirar de tremor e onde cortar o vídeo em pé (as linhas na imagem mostram o corte) e clique em **Gerar**. O original nunca é cortado.

Os trabalhos entram numa fila, um por vez, num programa separado e de prioridade baixa. Se os motores ligarem, o trabalho para, limpa o que fez pela metade e recomeça depois do pouso.

### Onde aparece (29/12/2026)

O botão **Procurar pessoas, bichos e veículos** olha uma imagem por segundo da gravação original e mostra em que momentos cada um aparece: uma faixa na régua e um recorte de cada. Clicando no recorte, o vídeo pula para lá, com uma moldura em volta, e o trecho já fica escolhido. Tudo neste computador, sem internet.

- **Instalar uma vez**, no Ubuntu do WSL: `bash software/spectre-pos/achar/instalar.sh` (baixa ~142 MB).
- **Demora:** em 4K, de 4 a 6 vezes a duração do vídeo; 5 minutos gravados levam de 20 a 30. Se os motores ligarem, para e depois continua de onde estava.
- **Erra às vezes.** Num vídeo aéreo de 4K, conferido a olho: das 41 marcas de pessoa, 40 certas; das 72 de carro, todas. Com o programa já pronto, em outra imagem: 18 de 18 pessoas e 53 de 53 carros. Bicho visto de longe confunde mais: numa praia, achou uma gaivota e chamou de pássaro uma pessoa com prancha. E não acha todo mundo: quem está muito longe passa. Não diz quem é a pessoa.
- **Imagem ruim engana.** Numa gravação do Motorola dentro de casa, tremida e com a luz estourada, as três marcas estavam erradas: um reflexo virou pássaro e dois borrões viraram carro. O recorte serve para ver isso num olhar.
- Quem aparece por menos de um segundo pode ficar entre duas imagens.

## Por comando

```
node software\spectre-pos\pos.mjs copiar festa-01
node software\spectre-pos\pos.mjs gerar  festa-01 filmar-01 --trecho 0:35-0:50
```

1. **`copiar`** traz tudo do celular pelo cabo, confere cada arquivo (SHA-256) e cria cópias leves. Se parar no meio, rode de novo. Nada é apagado do celular. Com `--de <pasta>`, copia de uma pasta.
2. Abra as cópias leves e anote os segundos de que gostou.
3. **`gerar`** processa em qualidade total só o trecho pedido. Opções: `--centro 0.3` (posição do corte em pé), `--suave 0.5`, `--som` (põe o som gravado pelo celular), `--controladora voo.csv` (compara os dois giroscópios).

**Momentos marcados (26/12/2026):** se você apertou M na [tela da estação](../spectre-camera-teste/README.md), `copiar` e `listar` mostram os segundos marcados de cada gravação, e `gerar festa-01 --marcas` faz um vídeo para cada um, de 8 s antes até 4 s depois. Marcas próximas viram um vídeo só.

`listar` mostra as gravações e em que segundo faltou quadro. Os vídeos ficam em `local/pos/<evento>/`: `original`, `leve`, `trabalho` e `pronto`.

## Limites

- Nunca entrega mais tremido do que foi gravado. Se a câmera passou rente a algo, o giroscópio não corrige o deslocamento: o programa avisa e entrega o trecho como veio.
- Borrão de movimento não sai na edição; depende de mais luz ou de exposição mais curta.
- O som só existe nas gravações feitas com o app de 23/12/2026 em diante. Sem `--som`, o vídeo sai mudo.
- A tela ainda não usa o arquivo da controladora; isso é só por comando. Ela entra por CSV do Blackbox Explorer; o `.bbl` direto ainda não é lido.
- **Não testado:** procurar num vídeo do próprio Spectre; copiar pela tela com um celular de verdade (nos testes, uma pasta faz o papel dele; por comando, já foi feito com o Motorola); dados reais da controladora; marca feita com um celular de verdade. A conta foi conferida com um celular falso e com os horários de uma gravação do Motorola.

## Medido em 23/12/2026

Gravação do Motorola em 4K a 30 fps, celular na mão, neste notebook. Copiar pelo cabo: 171 arquivos (485 MB) conferidos. Som de uma gravação do app: no lugar certo. Em 4 palmas em frente às duas câmeras, o som começa no mesmo quadro em que as mãos se encostam (precisão de um quadro, ~33 ms).

| Trecho | Resultado | Tempo |
|---|---|---|
| Câmera principal, 6–12 s | 34% menos tremor | 76 s |
| Câmera principal, 9–12 s | 49% menos tremor | 56 s, com outro trecho ao mesmo tempo |
| Câmera de pilotar, 6–9 s, rente ao notebook | a correção pioraria; entregue como gravado | 33 s, idem |

## Por dentro

| Arquivo | O que faz |
|---|---|
| `pos.mjs` | Linha de comando |
| `gravacoes.mjs`, `servidor.mjs`, `pagina.*` | A tela das Gravações; só atende neste computador |
| `trabalho.mjs`, `lib/fila.mjs` | O trabalho pesado, à parte, e a fila que o para com os motores ligados |
| `lib/gravacoes.mjs` | Lê o que há em cada evento: duração, faltas, momentos marcados e vídeos prontos |
| `lib/achados.mjs`, `achar/` | Onde aparecem pessoas, bichos e veículos. A imagem é olhada inteira e em pedaços, porque do alto tudo é pequeno |
| `lib/copiar.mjs` | Copia e confere, do celular ou de uma pasta. Não copia chaves do rádio |
| `lib/processo.mjs` | Acha as gravações, cria as cópias leves e gera os vídeos |
| `lib/camera.mjs` | Lê a ficha da câmera gravada pelo app |
| `lib/som.mjs` | Encaixa o som no vídeo pelo relógio da câmera, corrigindo a velocidade do microfone |
| `lib/juntar.mjs` | Emenda os pedaços gravados pelo app, sem recomprimir. Avisa se o último se perdeu |
| `lib/movimento.mjs` | Lê o giroscópio do app e o CSV do Blackbox da controladora |
| `lib/video.mjs`, `lib/fluxo.mjs` | Medem na imagem quanto a câmera girou de um quadro ao outro |
| `lib/compara.mjs` | Acerta relógio, posição e lente de cada giroscópio e escolhe: celular, controladora, média ou o melhor de cada segundo |
| `lib/gyroflow.mjs`, `lib/gcsv.mjs` | Entregam o movimento escolhido ao Gyroflow, que tira o tremor |

- **Precisa de:** FFmpeg em `C:\Tools` (ou no PATH) e Gyroflow 1.7.1 em `local/ferramentas/gyroflow-1.7.1/` (ou a variável `GYROFLOW`). Para "Onde aparece", Ubuntu-24.04 no WSL (ou um Linux com Python 3.12).
- **Reconhecimento:** [RF-DETR](https://github.com/roboflow/rf-detr) small, da Roboflow (Apache-2.0), [convertido](https://huggingface.co/onnx-community/rfdetr_small-ONNX) pela onnx-community, no [ONNX Runtime](https://github.com/microsoft/onnxruntime) da Microsoft (MIT). Comparado em 29/12/2026 com o RF-DETR medium, que achou quase o mesmo em mais do dobro do tempo, e com o YOLOX, que achou menos. O vídeo de teste é de Galveston, por Third Coast Drone (CC BY 3.0, Wikimedia Commons); não está no repositório.
- **Testes:** `node --test` em `software/spectre-pos/teste/`. Usam vídeo e giroscópios falsos, com o movimento conhecido, e o Edge escondido para a página. Em "Onde aparece", um reconhecedor falso acha quadrados coloridos; outro teste abre o de verdade, se estiver instalado.
- **Programas abertos olhados antes de fazer a tela (29/12/2026):** [postflight](https://github.com/Okhr/postflight) (Apache-2.0) faz quase o mesmo para câmeras da DJI, mas precisa de Docker e não conhece os nossos dois giroscópios nem a trava dos motores; [LosslessCut](https://github.com/mifi/lossless-cut) (GPL-2.0) escolhe trechos muito bem, mas abriria outra janela. Ficaram as ideias, nenhum código.
- **Gravações reais** mostram o ambiente do autor: ficam só em `local/pos/`, fora do Git.
