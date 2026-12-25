# Bancada de energia — cabo USB → plugue DC da FH8810

Roteiro da fase 1 do [roadmap](../docs/06-roadmap-testes.md). Criado em 22/12/2026, quando o
multímetro emprestado chegou. Pendência que ele resolve: [04-fh8810-lab](../docs/04-fh8810-lab.md#alimentação-e-experimento-de-bancada).

Copie os resultados para um registro baseado em `tests/modelo-registro-de-teste.md`.
Fotos e anotações brutas ficam em `local/` (fora do Git). Não fotografe a etiqueta, o QR ou o
número de série da câmera.

**Regras.** Do passo 0 ao 5, a placa da câmera fica **desligada e desconectada**. Ela só volta a
ser ligada no passo 6, se todos os anteriores passarem. Não abra o carregador nem outra fonte
ligada na tomada. Se algum passo falhar, pare e registre.

## 0. Conhecer o multímetro (sem nada do projeto)

1. Ponta **preta** no borne **COM**; ponta **vermelha** no borne de **V/Ω**. Nunca use os bornes
   de **A**, **mA** ou **10A** para medir tensão: isso faz curto pelo aparelho.
2. Escolha **tensão contínua** (V com uma reta, ou `V⎓`, `DCV`). Se a escala for manual, use 20 V.
3. Meça uma pilha AA: a vermelha no **+** e a preta no **−**. Uma pilha boa mostra ~1,5 V.
   Troque as pontas: aparece um **sinal de menos**. É assim que o aparelho mostra a polaridade invertida.
4. Escolha **continuidade** (símbolo de som ou diodo) e encoste uma ponta na outra: tem que apitar,
   ou mostrar perto de 0 Ω. Afastadas, mostra `OL` ou `1`.
5. Se o aparelho não ligar ou mostrar valores estranhos, ele pode estar com a bateria fraca ou o
   fusível queimado. Avise o dono antes de continuar.

## 1. Inspeção (cabo solto, longe da tomada)

- Fotografe as emendas (as fotos vão para `local/`).
- Procure pontas de fio de cobre soltas, solda trincada e trechos em que um fio encosta no outro.

## 2. Continuidade do cabo (cabo solto)

No **USB-A**, os dois contatos das pontas são o **VBUS** (+5 V) e o **GND**; os dois do meio são de
dados. No **plugue DC**, o contato de **dentro** fica no furo e o de **fora** é a capa.

| Medida | Esperado | Anotado |
|---|---|---|
| Contato de dentro do plugue ↔ VBUS do USB | apita | |
| Capa do plugue ↔ GND do USB | apita | |
| Contato de dentro ↔ capa do plugue | **não apita** (`OL`) | |
| VBUS ↔ GND do USB | **não apita** (`OL`) | |
| As mesmas medidas, mexendo o cabo nas emendas | não muda | |

O teste com o controle remoto em 15/12 indicou o centro no VBUS. Se a medida agora mostrar o
contrário, **pare**: isso muda o passo 5.

## 3. Isolar as emendas

- O ideal é **termo-retrátil**: um tubo em cada fio e um maior por cima dos dois. O tubo precisa
  entrar no fio **antes** da solda. Então, para colocá-lo, desfaça a emenda com o sugador de solda
  (ou corte e refaça).
- Ao refazer: deixe as duas emendas **desencontradas** (uns 2 cm uma da outra), para que não
  fiquem lado a lado, e deixe o fio sem tensão no ponto da solda.
- Fita isolante serve só como provisório: ela solta com o calor e com o tempo.
- **Depois de isolar, repita a tabela do passo 2.**

## 4. Tensão do cabo, sem carga (placa desconectada)

1. Carregador na tomada, cabo no carregador; o plugue DC fica solto no ar.
2. Multímetro em tensão contínua. Ponta **vermelha** dentro do furo do plugue, no contato de dentro;
   ponta **preta** na capa. Cuidado para a ponta não encostar nos dois ao mesmo tempo.
3. **Esperado: entre +4,75 e +5,25 V**, sem sinal de menos (a tolerância do USB é de 5 V ± 5%).
   - Com **sinal de menos**, o contato de dentro está no negativo: **pare**.
   - Fora da faixa: **pare**, e tente outro carregador ou outra porta.

## 5. Que polaridade a placa espera (placa desligada, sem cabo)

1. Multímetro em **resistência** (Ω) ou continuidade.
2. Ponta preta num ponto de **GND** conhecido da placa: a carcaça metálica do RJ45 ou o pad GND
   da UART.
3. Ponta vermelha no **pino central** do conector DC da placa e, depois, na **parte de fora** dele.
4. A parte que apita com o GND é o **negativo**. A outra deve chegar ao pad marcado **5V**, direto
   ou por um componente.
5. **Compatível** se a placa ligar a parte de fora ao GND e o passo 4 der +5 V no contato de dentro.
   Se for o contrário, **não ligue**.

Observação: com a placa desligada, o apito pode soar por um instante e parar, por causa dos
capacitores. Isso não é curto. Curto é o apito contínuo entre 5V e GND.

## 6. Ligar e medir sob carga (só se de 1 a 5 passaram)

1. Ligue o cabo na placa e o carregador na tomada. Confira o LED vermelho e a rede, como em 15/12.
2. Meça entre o pad **5V** e o **GND** da placa ligada. Anote o valor parado e o valor com o vídeo
   rodando. Se cair abaixo de ~4,75 V, o cabo fino ou as emendas podem estar perdendo tensão.
3. **Níveis da UART (só medir, não conectar nada):** tensão entre **TX0** e GND e entre **TX1** e
   GND, com a placa parada. Em repouso a linha fica em nível alto: ~3,3 V ou ~1,8 V (a placa tem
   a marcação **1V8**). Esse valor diz qual adaptador USB-serial pode ser ligado depois.
4. Na placa ligada, apoie a mão para a ponta não escorregar para o pino vizinho. Um curto ali pode
   queimar a placa.
5. Toque no cabo e nas emendas depois de uns 10 minutos: devem estar frios ou só mornos.

## Depois deste roteiro

- Atualizar [04-fh8810-lab](../docs/04-fh8810-lab.md) e a [matriz de testes](../docs/06-roadmap-testes.md)
  com o que foi **medido**, com data.
- Próxima pendência da câmera: a trava quebrada do conector FFC do sensor, antes de religar o sensor.
