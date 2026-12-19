# Spectre rev. H: frame mais leve e arredondado, capa em 3 partes (19/12/2026)

## Intenção

O autor quer aliviar o drone inteiro, arredondando o que der e abrindo furos onde não comprometa a resistência. A capa deve parecer uma carenagem única, mas pode ser montada com várias peças impressas, porque tem curvas demais para carbono. A bateria passa por uma janela no topo da capa. Os braços também podem ser cortados se a conta de queda aguentar.

## Objetivos

- Estrutura de carbono mais leve que os 81,9 g estimados da rev. G, sem piorar a estimativa de queda.
- Capa com cara de peça única: aro superior com janela para a bateria e duas laterais. A capota da cauda segue o mesmo visual.
- Massa da capa mais a capota sem passar dos 8,4 g da rev. G.

## Fora do escopo

- Curvar o carbono, que só aceita corte plano.
- Mudar a eletrônica, a posição da bateria, o recuo do "X", o nariz ou a cauda.
- LEDs.

## Seria um fracasso se…

- A queda sobre um motor ficar abaixo dos ~1,6 m estimados para a rev. G com 278 g.
- Alguma folga da rev. G piorar além do limite: hélices, câmera, eletrônica.
- Algum limite de verificação for afrouxado.

## Abordagens consideradas

- **Capa.** Escolhida pelo autor: três partes, aro superior e duas laterais. Descartada: duas metades unidas numa espinha central, porque cada metade pediria suporte para imprimir em TPU.
- **Frame.** Escolhida pelo autor: contorno arredondado e mais furos nas placas (A). Os braços só podem ser cortados se a queda aguentar.
- **Braços:** conta feita em 19/12 com `queda_h.mjs` (rascunho). Ele usa o modelo de `spectre-queda.mjs`, com viga de seção variável e carga no eixo do motor.

  | Variante (278 g) | Queda sobre um motor | Massa tirada por braço |
  |---|---|---|
  | Rev. G, reto com 14 mm | ~1,6 m | — |
  | Rasgo de 6 mm no meio | ~1,0 m: **reprovado** | 0,54 g |
  | Afinado de 14 para 9–10 mm até a ponta | ~1,8–1,9 m: **aprovado** | 0,26–0,32 g |

  O braço afinado continua rompendo na raiz, com a mesma força na ponta (693 N). Por isso a conta da junta e da aba não muda. Ele absorve mais energia porque flete mais.

## Desenho

1. **Braços.** Afinar de 14 mm na borda da aba (r = 51) até 9–10 mm no início da ponta do motor. O rasgo de abraçadeira dos fios fica no trecho afinado, com pelo menos 2 mm de carbono de cada lado; mover o rasgo ou escolher entre 9 e 10 mm para isso. Sem rasgo no meio.
2. **Placas inferior e de fixação.**
   - Cantos e contorno arredondados.
   - Mais recortes de cantos arredondados nos trechos pouco carregados.
   - Ficam intactos as abas sobre os braços, pelo menos 6 mm de material em volta dos furos M3 e os furos da Cube.
   - Nervuras de pelo menos 4 mm entre os recortes.
   - O EU2 e a Cube continuam apoiados.
3. **Placa superior.** Cantos arredondados. Recortes maiores só sob a área da bateria, para a placa continuar servindo de teto contra a chuva.
4. **Capa em 3 partes, de TPU com parede de ~1 mm (hipótese).**
   - **Aro superior:** cobre o vão entre a borda da placa superior e as paredes. Tem ombro arredondado caindo para fora e uma janela para a bateria com pelo menos 0,5 mm de folga. Encaixa por pressão na borda da placa superior, com perfil em C.
   - **Duas laterais:** curvas em planta, sem facetas, presas por presilhas nos espaçadores. A presilha do espaçador traseiro central fica numa das peças ou no aro, à escolha do construtor.
   - **Emendas:** as peças se sobrepõem, e as emendas ficam sob um friso. As fendas sobre o EU2 continuam, e a traseira e o fundo continuam abertos.
   - **Capota da cauda:** redesenhada com a mesma curva, mas sem fechar a saída de ar do EU2.
5. **Verificações.** Todas as da rev. G continuam, mais:
   - aro × bateria;
   - aro × placa superior, com contato intencional no encaixe;
   - laterais × aro;
   - nervuras e material em volta dos furos, conferidos no `build.py`, que recusa a geração se faltar material.

   O relatório de massa compara cada peça com a rev. G. O `spectre-queda.mjs` ganha a seção da rev. H.
6. **Documentação.** Atualizar `docs/01-drone.md`, `07-decisoes.md`, `index.html`, `CHANGELOG.md`, `hardware/README.md` e o registro do `AGENTS.md`. Commit local, sem push.

## Fica a critério do construtor

- O desenho exato das curvas e dos recortes.
- A espessura final da parede, entre 0,8 e 1,2 mm.
- O perfil de encaixe do aro.
- Em qual peça fica a presilha traseira.

## Riscos (HIPÓTESE)

- Braço afinado flete mais, o que pode baixar a frequência de ressonância do frame e afetar o filtro. Conferir no blackbox depois do primeiro voo.
- Encaixe do aro em TPU fino: validar com uma impressão.
- O envelope da MC800S continua hipótese.
