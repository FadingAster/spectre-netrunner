# Spectre — pós-edição no PC

Copia as gravações do celular, tira o tremor e entrega cada trecho deitado (16:9) e em pé (9:16). Roda no notebook, sem internet e sem dependências do Node.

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
- A controladora entra por CSV do Blackbox Explorer; o `.bbl` direto ainda não é lido.
- **Não testado:** dados reais da controladora; marca feita com um celular de verdade. A conta foi conferida com um celular falso e com os horários de uma gravação do Motorola.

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
| `lib/copiar.mjs` | Copia e confere, do celular ou de uma pasta. Não copia chaves do rádio |
| `lib/processo.mjs` | Acha as gravações, cria as cópias leves e gera os vídeos |
| `lib/camera.mjs` | Lê a ficha da câmera gravada pelo app |
| `lib/som.mjs` | Encaixa o som no vídeo pelo relógio da câmera, corrigindo a velocidade do microfone |
| `lib/juntar.mjs` | Emenda os pedaços gravados pelo app, sem recomprimir. Avisa se o último se perdeu |
| `lib/movimento.mjs` | Lê o giroscópio do app e o CSV do Blackbox da controladora |
| `lib/video.mjs`, `lib/fluxo.mjs` | Medem na imagem quanto a câmera girou de um quadro ao outro |
| `lib/compara.mjs` | Acerta relógio, posição e lente de cada giroscópio e escolhe: celular, controladora, média ou o melhor de cada segundo |
| `lib/gyroflow.mjs`, `lib/gcsv.mjs` | Entregam o movimento escolhido ao Gyroflow, que tira o tremor |

- **Precisa de:** FFmpeg em `C:\Tools` (ou no PATH) e Gyroflow 1.7.1 em `local/ferramentas/gyroflow-1.7.1/` (ou a variável `GYROFLOW`).
- **Testes:** `node --test software/spectre-pos/teste/pos.test.mjs`. Usam vídeo e giroscópios falsos, com o movimento conhecido.
- **Gravações reais** mostram o ambiente do autor: ficam só em `local/pos/`, fora do Git.
