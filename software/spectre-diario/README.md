# Spectre — Diário de voo

Junta num lugar só o que cada voo deixou: caminho, altura, velocidade, bateria, sinal, vídeo, caixa-preta e quem pilotou. Roda no notebook, sem internet e sem dependências do Node.

```
powershell -ExecutionPolicy Bypass -File software\spectre-diario\diario.ps1
```

Na janela única (`software\spectre.ps1`), o Diário é uma das partes. Com `-Simulados`, mostra os voos inventados pela estação (`receber.ps1 -Elrs simulado`). Na tela da estação, a tecla **D** abre o Diário, só com os motores desligados.

## Como funciona

1. **No voo, ninguém faz nada.** A estação começa a guardar quando os motores ligam e termina quando eles desligam. Rearmar em até 15 s conta como o mesmo voo. Com 10 min sem sinal do drone, o voo é encerrado assim mesmo, e o motivo aparece no registro.
2. **Depois do pouso, a ficha.** Quem pilotou é obrigatório. O tipo de voo já vem escolhido, e dá para trocar. Quem observou, lugar, problema, conserto e observações são opcionais.
3. **Em casa, os arquivos.** O Diário sugere a gravação do celular que combina com o voo, entre as copiadas pelo [pós-voo](../spectre-pos/README.md), e guarda a caixa-preta da controladora junto.
4. **Os momentos marcados.** Apertou M na estação durante o voo? Eles aparecem no mapa, e clicar em um mostra altura, velocidade, bateria e sinal daquela hora.
5. **O papel.** "Gerar PDF" faz uma folha A4 com os campos do [modelo da ANAC](https://www.gov.br/anac/pt-br/assuntos/regulados/aviacao-geral/drones/pilotos). O que a ANAC exige está em [docs/06](../../docs/06-roadmap-testes.md#registro-de-voo-e-regras-da-anac-26-12-2026).
6. **Rever o voo.** O botão abre o vídeo ao lado do mapa, com a altura embaixo. Clicar ou arrastar na altura, ou clicar no caminho, leva tudo para aquele instante. Um momento marcado começa 8 s antes.

| Tecla | O que faz |
|---|---|
| Espaço | Toca e para |
| ← e → | Volta e avança 5 s |
| Esc | Volta para a ficha |

A página toca a cópia leve que o pós-voo cria ao copiar do celular. O vídeo entra no instante certo porque a estação anota, a cada 10 s de voo, que horas eram no relógio da câmera. Sem essa anotação, ele é encaixado pela duração da filmagem, e a página avisa que pode estar alguns segundos fora.

Cada voo é uma pasta em `local/voos/`, que não vai para o Git: `voo.jsonl` (o que a estação viu), `ficha.json`, `caixa-preta/` e `registro.pdf`. Os momentos marcados ficam juntos em `local/voos/marcas.jsonl`. O arquivo do voo só cresce e é gravado a cada 2 s: se o notebook desligar no meio, perde-se o fim, não o voo.

## Privacidade

- O endereço só abre neste computador, e o programa recusa pedidos de outros sites.
- **O mapa de ruas vem desligado.** Ligado, ele busca as imagens no OpenStreetMap e, com isso, revela a região do voo. Sem ele, o caminho aparece sobre uma grade em metros.

## Limites

- **Só foi testado com voo simulado.** Nenhum drone voou, e a entrada do ELRS pela serial ainda não existe na estação.
- A estação só guarda o que chega pelo rádio de controle, no ritmo dele. Movimento dos comandos, motores e giroscópio só existem na caixa-preta.
- A caixa-preta fica guardada e é conferida pelo cabeçalho, mas os gráficos dela se veem no Blackbox Explorer.
- **HIPÓTESE:** a controladora grava a hora certa no arquivo. Isso depende do GPS. Com a hora de outro voo, o Diário pergunta antes de juntar; sem hora no arquivo, aceita sem conferir.
- **Rever o voo** foi testado com voo simulado, celular falso e uma gravação de bancada do Motorola. Falta um voo com o celular de verdade filmando. O vídeo toca sem som.
- As horas são as do relógio do notebook.
- "Confirmo que o que escrevi está certo" guarda nome e hora. Não é assinatura digital com valor legal.

## Testes

Em `software/spectre-diario`: `node --test teste/diario.test.mjs teste/marcas.test.mjs teste/rever.test.mjs`. Com o Edge escondido: `node --test teste/pagina.test.mjs`, `teste/rever-pagina.test.mjs` e `teste/rever-ponta.test.mjs`; os dois últimos também usam o FFmpeg.
