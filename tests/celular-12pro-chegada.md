# Xiaomi 12 Pro — ficha de chegada

Roteiro para o dia em que o celular chegar. Copie os resultados para um registro baseado em
`tests/modelo-registro-de-teste.md`. Fotos e saídas brutas ficam em `local/` (fora do Git).
**Não anotar nem fotografar o IMEI, a etiqueta ou o QR do aparelho em nada que vá para o repositório.**

## A. Com o celular inteiro (nada de abrir ainda)

1. **Conferência da compra.**
   - Versão global e sistema: HyperOS ou MIUI, e qual versão (Configurações → Sobre o telefone).
   - Contas Xiaomi e Google removidas.
   - IMEI regular, conferido pelo autor no site da Anatel (não registrar o número).
2. **Pedido de desbloqueio.** App Xiaomi Community, região Global, mesma conta → "Unlock bootloader" → "Apply". A cota abre à **meia-noite da China = 13h de Brasília**. Repetir nos dias seguintes se não sair.
3. **Depuração USB.**
   - Toque 7 vezes em "Versão do sistema" para liberar as opções de desenvolvedor.
   - Ative a "Depuração USB" e ligue o cabo no PC.
   - Aceite o aviso "Permitir depuração" na tela do celular.
4. **Leitura das câmeras** (só leitura):
   `powershell -ExecutionPolicy Bypass -File tests\celular-cameras.ps1`
   O script mostra, por câmera:
   - **distância focal e tamanho do sensor**, que dão o ângulo real;
   - **se o estabilizador pode ser desligado** (`availableOpticalStabilization` com 0);
   - **se o foco pode ser travado sem root**: `MANUAL_SENSOR` em `availableCapabilities` e `minimumFocusDistance` maior que 0 na câmera de filmar (na de pilotar, 0 confirma o foco fixo);
   - **se o celular informa a posição do estabilizador** (`availableOisDataModes` com 1; dado por quadro em `STATISTICS_OIS_SAMPLES`): ela se soma ao giroscópio na pós-edição, não o substitui;
   - **se o borrão pode ser limitado sem root**: `iso_exp_priority` em `availableRequestKeys`; confirmar gravando com a tecla `b` da estação (o `exp` tem de cair para o limite pedido);
   - **modos de fps** e **câmera lenta** (`availableHighSpeedVideoConfigurations`);
   - se a grande-angular aparece **sozinha** ou só **dentro da câmera principal** (`physicalIds`, `zoomRatioRange` abaixo de 1). A Xiaomi costuma esconder a grande-angular dos apps comuns: isso decide como o nosso app vai abrir a câmera.
5. **App de teste das câmeras** ([software/spectre-camera-teste](../software/spectre-camera-teste/README.md)):
   - `powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 instalar`;
   - no celular, toque em "Rodar todos os testes" e deixe ele parado por ~2 min;
   - `powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\celular.ps1 puxar`.
   - **Teleobjetiva:** ver no teste 5 se ela abre pelo número, se abre junto com a grande-angular e que lente responde em cada zoom. Se não aparecer, instalar a cópia com outro nome de pacote e repetir.
   - Ele testa 720p a 120 e a 60 fps, 4K a 60 com o estabilizador ligado e desligado, as duas câmeras juntas e separadas, e grava o giroscópio junto.
   - **Atraso pelo Wi-Fi:** celular e PC na mesma rede de 5 GHz. No PC, `powershell -ExecutionPolicy Bypass -File software\spectre-camera-teste\pc\receber.ps1 -Relogio`. No app, digitar o IP que o script mostrar e tocar "Wi-Fi: começar". Rodar 1 min de cada: 60 fps; 120 fps; 60 fps com exposição 2000 µs; e, se a grande-angular não aparecer, "pela lógica". Em cada um, deixar o receptor do PC dividir o atraso por etapa (Ctrl+C no fim salva o resumo em `local\logs`) e tirar ~10 prints do relógio com o vídeo ao lado, para a parte de decodificar e mostrar. Não copiar o IP para a ficha.
6. **Câmeras no app da Xiaomi**, para comparar:
   - 1 min com a **grande-angular** em 1080p a 60 fps;
   - 1 min com a **principal** em 4K a 60 fps.
   - Conferir foco, imagem e se há barulho de "tlec" ao chacoalhar de leve com a câmera fechada (estabilizador solto).
7. **Calor.** Tela no brilho mínimo, gravar 1080p a 60 fps na grande-angular e, ao mesmo tempo, rodar:
   `powershell -ExecutionPolicy Bypass -File tests\celular-cameras.ps1 -Calor 10`
   - Anotar se a gravação para sozinha ou se aparece aviso de temperatura.
   - Anotar a porcentagem da bateria antes e depois, sem carregar. Para comparar: num teste de terceiros, 4K a 60 fps gastou 12% em 30 min (~4,2 W).
   - É a referência para o dissipador e para a folha de grafite.
8. **Anti-rollback e slot**, só leitura, antes de qualquer gravação (e, se possível, antes de atualizar o sistema):
   - `C:\Tools\platform-tools\adb.exe reboot bootloader`;
   - `C:\Tools\platform-tools\fastboot.exe getvar anti` e `fastboot getvar current-slot`;
   - estado do bootloader, também só leitura (22/12/2026, pela leitura do ABL feita pelo Crabby): `fastboot getvar unlocked` (esperado `no`), `fastboot oem device-info` (esperado "Device unlocked: false", "Device critical unlocked: false", "Verity mode: true") e `fastboot flashing get_unlock_ability`;
   - partida automática, só leitura: anotar a linha "Charger screen enabled" do `oem device-info` (true = fica na tela de carga; false = liga direto ao entrar energia). Para não usar o `getvar all`, tentar `fastboot getvar off-mode-charge` (HIPÓTESE: o nome sozinho funciona);
   - log do UEFI, só leitura e com a tela ainda ligada: `fastboot oem uefilog` (**sem** `save`). A saída vai para `local\logs\`, porque pode ter número de série e IMEI. Ela mostra o painel escolhido, que é a referência para o teste sem tela;
   - `fastboot reboot`.
   - **Não rodar aqui** `oem off-mode-charge`, `oem enable-charger-screen`, `oem disable-charger-screen`, `oem uart-enable` nem `oem uefilog save`: funcionam com o bootloader travado, mas gravam configuração permanente (o último também reinicia).
   - **Não usar `getvar all`**: ele mostra o número de série.
   - Anotar o valor. Na ROM OS3.0.4.0.VLBMIXM, o índice dos firmwares é 1 (HIPÓTESE forte, [03-video](../docs/03-video.md#boot-proteções-e-desempenho-pela-rom-oficial-22122026)). **Regra:** nunca gravar firmware com índice menor que esse valor.
9. **Rádio (só quando o EU2 chegar).** Primeiro o botão "Rádio USB: verificar", que só lê e é o critério do S2: alta velocidade, saídas de 512 bytes. O modo `radio` do app **transmite**. Usar só com:
   - as duas antenas de 5,8 GHz ou cargas de 50 ohms no EU2;
   - o EU2 no regulador de 5 V;
   - um segundo rádio recebendo na bancada.

   Ver o [README do app](../software/spectre-camera-teste/README.md). Anotar o que o app mostra ao ligar: desconto de potência aplicado, falhas de envio e quadros de comando recebidos. Não copiar a chave para a ficha.
10. **Lente Kenko**, se já tiver chegado: encaixar na grande-angular, filmar uma parede com objetos nas bordas e medir o ângulo. Conferir também os cantos escuros e a nitidez.

## B. Desmontagem (só depois de A)

> **Antes de abrir ou desbloquear:** fazer toda a parte A dentro do prazo de devolução e da garantia, com vídeo da abertura da caixa. Abrir o celular e desbloquear o bootloader podem acabar com a devolução e a garantia. Só seguir para cá depois de decidir ficar com ele.


1. **Bateria primeiro.**
   - Desligue o celular e abra a tampa.
   - Antes de qualquer outra peça, **solte o conector da bateria**. Não fure nem dobre a bateria.
   - Guarde a bateria longe de metal e de calor.
2. **Fotos** com uma régua ao lado, de cima e de lado:
   - placa principal;
   - plaquinha do USB e o flat entre as duas;
   - câmeras.
3. **Conectores das câmeras.** Fotos com a lente **macro** (ou o zoom de outro celular), com a régua junto. Contar os contatos de cada um e medir largura e altura.
4. **Medidas da placa principal:** comprimento, largura, a parte mais alta de cada lado e em que lado fica o processador (lado com blindagem e pasta térmica).
   - Posição de cada furo de parafuso da placa e das tampinhas que seguram os conectores flat, com a régua na foto. A bandeja da rev. M do frame copia esses furos.
   - **Câmara de vapor:** ver se ela sai solta da moldura do meio ou se faz parte dela. Pelas fotos de uma desmontagem, parece fazer parte (HIPÓTESE). Não cortar a moldura.
5. **Medidas das câmeras:**
   - **qual é a grande-angular:** com o app de câmera aberto em 0,6x, tampar uma lente de cada vez com o dedo e ver qual escurece a imagem (nas fotos há duas pequenas, de ~11 × 11 e ~9 × 9 mm);
   - largura, altura e profundidade de cada módulo, **com e sem o ressalto da lente** (o CAD usa 22 × 20 × 8 mm na principal e 11 × 11 × 6 mm na grande-angular; as profundidades são HIPÓTESE);
   - distância do centro da lente até as bordas do módulo (o nariz centra a lente pela caixa do módulo);
   - comprimento do flat original até o conector.
6. **Pesos** (balança de cozinha, se tiver):
   - placa principal;
   - plaquinha do USB;
   - cada câmera;
   - a câmara de vapor, se sair inteira.
7. **Nada é ligado fora do celular** até a placa de energia do Spectre estar pronta e conferida com o multímetro.

## C. Com os resultados

- **LineageOS (SELECIONADO pelo autor, 21/12/2026):** só depois de A, com as medidas de atraso do HyperOS salvas, que servem de comparação. Depende do desbloqueio, que apaga o celular. Seguir o guia oficial do LineageOS para o zeus na hora de instalar. Depois, repetir o mesmo teste de atraso e comparar etapa por etapa.
- Rev. M do frame: nariz com as câmeras em pé, encaixe macio da câmera de filmar, encaixe da Kenko, placa de energia na frente da Cube, plaquinha do USB sobre o EU2.
- Identificação do conector das câmeras → amostras do prolongador genérico ou flat sob medida.
- Esquema da placa de energia (~4 V para o celular, 5 V para o EU2, liga automático).
- Notas da grande-angular decodificada (modos de fábrica e plano de 120 fps): `local/celular/firmware-zeus/LEIAME-modos.md`.
