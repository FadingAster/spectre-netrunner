# 09 — Sistema embarcado do Spectre (Xiaomi 12 Pro) e ligação com a NETRUNNER

**Estado em 22/12/2026:** o Xiaomi 12 Pro foi comprado e ainda não chegou. Tudo aqui saiu de leitura offline da ROM oficial global (`OS3.0.4.0.VLBMIXM`), de arquivos públicos e de testes no PC. **Nada rodou no aparelho.** Os detalhes de câmera, codificador e ROM estão em [03-video.md](03-video.md); este documento junta a arquitetura e o que falta provar.

**Divisão do trabalho (informada pelo autor, 22/12/2026):** a investigação do bootloader fica com outro agente (Crabby). Aqui ficam o sistema do drone e o caminho do vídeo. As respostas dele e as perguntas que continuam abertas estão em [Respostas do Crabby](#respostas-do-crabby-sobre-o-bootloader-22-12-2026).

Níveis: OBSERVADO (no arquivo da ROM ou num teste do PC), ESTIMATIVA (conta), HIPÓTESE (a provar no aparelho), PROPOSTA (plano), PENDENTE.

## Decisão de arquitetura: reaproveitar o Android

**PROPOSTA (22/12/2026).** O celular roda o Android de fábrica, com o kernel, os drivers e os serviços do fabricante. O que é nosso é um app comum. Não se escreve sistema operacional.

- **Por quê:** a câmera depende do CamX/CHI da Qualcomm, dos arquivos de cada sensor e do ajuste de imagem, que só existem como binários do fabricante. O codificador depende do firmware do VPU e do Codec2. No Linux oficial, as câmeras do SM8450 [ainda não funcionam](03-video.md#estudo-placa-e-câmeras-de-um-xiaomi-12-no-lugar-da-mc800s-20-12-2026); em versões não oficiais as câmeras e o compressor já funcionam em aparelhos parecidos, mas não foi encontrado um porte do 12 Pro com os dois (26/12/2026). Trocar o Android seria perder o ISP, que é a parte difícil.
- **O controle de voo não passa pelo celular.** O controle é SpeedyBee F405 V4 + ELRS ([01-drone.md](01-drone.md)), ligado direto à NETRUNNER. Se o celular travar, cai o vídeo e o drone continua sendo controlado, com pouso à vista (VLOS).

**Três níveis de mudança, só se a medição pedir o próximo:**

| Nível | O que muda no celular | O que destrava | Depende de |
|---|---|---|---|
| 0 | Nada: app comum + ajustes pelo ADB (sem root) | Vídeo, gravação, comandos, EU2 pelo devourer, medições | Celular chegar |
| 1 | Root pelo Magisk no `boot` (o ramdisk genérico fica nele). Testável antes por `fastboot boot`, sem gravar partição | Arquivos de câmera sobrepostos (modo de 120/240 fps, estabilizador), `core_ctl` e frequência mínima, DTBO sem a verificação de ESD da tela | Desbloqueio (Crabby) |
| 2 | Kernel ou módulo nosso | Driver de rádio no kernel, ajustes de agendamento | Só se um gargalo **medido** exigir; código do kernel da Xiaomi a conferir |

## Kernel e drivers (OBSERVADO na ROM, 22/12/2026)

O kernel do `boot` traz a própria configuração embutida (extraída offline; cópia fora do Git). Linux **5.10.236**, GKI `android12-5.10`. Os módulos do fabricante foram compilados como 5.10.160 e carregam pela interface estável do GKI.

| Opção | Valor | Consequência |
|---|---|---|
| Preempção | `PREEMPT=y`, sem RT | Bom para tempo real "brando". Sem root, o app só usa prioridade alta comum (`THREAD_PRIORITY_URGENT_DISPLAY`), não SCHED_FIFO |
| Relógio | `HZ=250`, `HIGH_RES_TIMERS=y` | Esperas curtas têm boa precisão, mas o caminho do vídeo deve andar por evento (retorno do codificador), não por espera fixa |
| `UCLAMP_TASK` | sim | Com root, dá para pedir frequência mínima por linha de execução, além do `core_ctl` |
| Assinatura de módulos | `MODULE_SIG` desligado; `MODVERSIONS` e `TRIM_UNUSED_KSYMS` ligados | **HIPÓTESE:** com root, um módulo nosso carrega sem assinatura, mas só pode usar os símbolos que o GKI exporta, com as mesmas versões |
| Wi-Fi do sistema | `cfg80211` e `mac80211` como módulos do fabricante; driver QCA6490 | Modo monitor não aparece na configuração do Wi-Fi interno |
| Realtek | nenhum driver | O EU2 (RTL8812EU) só pelo **devourer**, em espaço de usuário |
| USB host | DWC3 em OTG, `TYPEC`, troca de papel | O celular vira host pelo USB-C |
| `USB_ACM` | embutido | Controladora de voo pelo USB apareceria no kernel, mas app não abre `/dev`: usar a API USB do Android, sem driver |
| `USB_SERIAL` (CP210x, CH340, FTDI) | desligado | Adaptador serial também só pela API USB, em espaço de usuário |
| `TUN` | sim | Túnel de rede do WFB-ng possível com root; sem root, o app manda UDP direto |

**Decisão para o rádio:** devourer em espaço de usuário (nível 0). Um driver de kernel para o RTL8812EU exigiria root, compilar contra o código do GKI da Xiaomi e caber nos símbolos exportados, sem ganho de atraso esperado: o tempo grande é o do ar, não o do driver (ESTIMATIVA, ver o orçamento abaixo).

## Caminho do vídeo de pilotar

```mermaid
flowchart LR
  S[Sensor S5KJN1] -->|CSI| IFE[IFE: linha a linha] --> MEM[(Memória)] --> IPE[IPE/BPS: quadro inteiro]
  IPE -->|Surface, sem cópia| ENC[Codec2 c2.qti.avc/hevc]
  ENC --> APP[App do Spectre: RTP + FEC]
  APP -->|libusb| EU2[EU2 / devourer] -.->|5 GHz, WFB-ng| RX[EU2 da NETRUNNER]
  RX --> DEC[Decodificador] --> TELA[Tela]
```

- **Câmera (CamX/CHI):** o app abre a grande-angular sozinha, com estabilização eletrônica desligada e ruído e nitidez no modo rápido. Pontos que somam atraso e já têm medição pronta no app: lotes na sessão de alta velocidade, profundidade do pipeline, caminho de "app de terceiros" da Xiaomi. Detalhes em [03-video.md](03-video.md#mapa-de-gargalos-do-12-pro-antes-da-chegada-22-12-2026).
- **Codificador:** sem quadros B, intra-refresh no lugar do quadro-chave grande, CBR, dicas de baixo atraso. Os nomes certos dos parâmetros de fornecedor só saem do aparelho (passo 0b do app).
- **Rádio:** WFB-ng com FEC, fechando o bloco no fim de cada quadro.

## Orçamento de atraso: 30 ms e 15 ms

**ESTIMATIVA, nada medido.** Modelo em [`scripts/spectre-atraso.mjs`](../scripts/spectre-atraso.mjs) (`node scripts/spectre-atraso.mjs`), que diz de onde sai cada número. Atraso de um acontecimento no **centro da imagem**, da luz na lente à luz na tela. Inclui a espera pelo próximo quadro (metade do período), que medições por LED também pegam.

| Etapa | 60 fps de fábrica, PC comum | 120 fps em lotes de 4 | **Meta de 30 ms** | Investigação de 15 ms |
|---|---:|---:|---:|---:|
| Espera pelo quadro + leitura até o fim | 15,3 | 7,7 | 7,7 | 3,9 |
| Espera do lote | — | 12,5 | — | — |
| ISP e câmera do Android | 36,3 | 11,3 | 6,2 | 3,6 |
| Compressor | 4,0 | 3,0 | 2,5 | 2,4 (compressor + ar + decodificador, 4 fatias) |
| Fechar o bloco de FEC | 20,0 | 0,3 | 0,3 | 0,2 |
| Ar (12 Mbps, FEC 8/12, ~45 Mbps úteis) | 6,7 | 3,3 | 3,3 | (acima) |
| Recepção + decodificador | 6,0 | 4,0 | 2,7 | 0,5 |
| Tela e painel | 38,3 (60 Hz, sincronismo, compositor) | 38,3 | 5,5 (144 Hz sem sincronismo) | 2,6 (240 Hz) |
| **Total** | **~127** | **~81** | **~28** | **~13** |

**Conclusões (ESTIMATIVA):**

- **30 ms é plausível no papel**, com quatro condições: 120 fps **sem lotes**; ISP em até ~6 ms; tela da NETRUNNER de 144 Hz ou mais, sem sincronismo vertical nem compositor; decodificador de hardware em modo de baixo atraso. Nenhuma está provada.
- **12 Pro sem mexer no bootloader (ESTIMATIVA de 26/12/2026):** grande-angular a 60 fps, app atual, EU2 e a página no notebook de 60 Hz: **~80 ms, entre ~60 e ~110**. O valor do meio é a coluna de 60 fps com o FEC fechado no quadro e a tela medida neste notebook (~13 ms com o decodificador, mais ~5 do painel). O pior caso soma os ~91 ms do Motorola até o PC com ar simulado. O melhor supõe câmera e ISP em ~12 ms, não 36. Não foi encontrada medida pública de atraso de vídeo do 12 Pro. Referência da mesma família de processador, em placa para drones e com sistema próprio: a [ModalAI](https://docs.modalai.com/camera-video/low-latency-video-streaming/) publica 26 a 27 ms do começo da leitura do sensor em 4K ao quadro de 720p comprimido.
- **A estação pesa tanto quanto o celular.** Uma tela de 60 Hz com sincronismo e compositor gasta ~33 ms sozinha, mais que a meta inteira. A escolha do monitor e do jeito de mostrar o vídeo no Linux da maleta faz parte da meta.
- **Lotes matam a meta:** se a 120 fps a câmera só entregar de 4 em 4 (HIPÓTESE da ROM), são ~12 ms a mais em média. O app já mede isso (`semlote` para comparar).
- **15 ms é HIPÓTESE improvável com o Android de fábrica.** Exige ao mesmo tempo: modo de 240 fps no sensor (não existe na ROM; nível 1), ISP de meio quadro, compressor e decodificador por **fatias** com saída parcial (não há prova de que o Codec2 da Qualcomm entregue fatias separadas) e tela de 240 Hz. Mesmo com o celular perfeito, a 120 fps só a espera pelo quadro e a leitura já levam ~8 ms. Fica como investigação, depois de medir o caminho de 30 ms.
- **Fechar o bloco de FEC só custa quando há perda (OBSERVADO no PC, 22/12/2026):** os pacotes de dados saem e são entregues na hora; esperar o bloco fechar só atrasa o quadro cujo pacote se perdeu e precisa da paridade para ser reconstruído. No teste do PC com o código do WFB-ng (`radio/teste/wfb-teste.sh`, vídeo de 720p60 a 12 Mbps), com 5% de perda sorteada: fechando por tempo-limite de 20 ms (como o PixelPilot), 95% dos quadros chegaram em até ~18 ms; fechando no último pacote de cada quadro, em até ~0,9 ms, com 5,5% a mais de bytes no ar. Sem perda, os dois jeitos dão ~0,5 ms. Então os 20 ms da coluna de fábrica são o pior caso com perda, e os 0,3 ms das outras colunas valem com o fechamento no quadro, que é o que o rádio do app faz.
- **O ar não é o gargalo em MCS 7:** ~3 ms por quadro em 20 MHz. Em MCS 3, o padrão de bancada, passa disso e pode encher ([ar simulado](#wfb-ng-com-ar-simulado-sem-a-placa-de-rádio-23-12-2026)). Os 40 MHz tirariam ~1 ms ([03-video.md](03-video.md#20-ou-40-mhz-no-rádio-eu2-ou-rtl8812au-22-12-2026)).

### Como medir com resolução de 1 ms

- **Hoje:** o app divide o atraso do sensor até o PC por etapa (horários de cada quadro, testado no PC), e o relógio na tela dá o total. **Limite:** um monitor de 60 Hz só mostra o relógio de ~17 em ~17 ms, então esse método não distingue 15 de 30 ms com folga.
- **PROPOSTA:** medidor de LED. O ESP32-S3 da NETRUNNER (comprado, ainda não chegou) pisca um LED na frente da câmera e lê um fototransistor colado na tela da estação; a diferença sai em microssegundos, centenas de vezes por minuto. São um LED, um fototransistor e dois resistores, **não comprados**. Ligar ao S3 só depois de conferir os níveis de 3,3 V.

## Receptor: tela própria no lugar do ffplay (23/12/2026)

**O padrão do `receber.ps1` é uma página no Edge** (`pc/visor.html`), que decodifica com o WebCodecs do navegador e desenha na hora. É tão rápida quanto o programa próprio, não precisa compilar nada e não esbarra no bloqueio do Windows descrito abaixo. O receptor só atende a página no próprio PC (127.0.0.1) e recusa pedidos de outros sites.

O `pc/visor/visor.c` (C, libavcodec e SDL2) recebe cada quadro inteiro do `receber.mjs`, decodifica na hora e mostra sem fila nem sincronismo vertical. Compila para Windows e para o Linux, que é o sistema previsto na maleta.

**OBSERVADO neste notebook (60 Hz, i7-9850H, decodificação pelo processador), vídeo sintético de 720p a 120 fps pela rede local do próprio PC.** Do último pacote do quadro até o Windows trocar a imagem, média de 23 trocas por rodada, medida pela duplicação de tela do Windows (`pc/visor/medidor.c`, `teste/tela-atraso.mjs`):

| Programa, em H.264 | Rodadas | Média |
|---|---:|---:|
| ffplay, como estava no `receber.ps1` | 1 | 130 ms |
| **Página no Edge** (H.264) | 15 | 13 a 21 ms em 12 rodadas; 27, 62 e 110 ms nas outras |
| Página no Edge, em H.265 | 1 | 13,5 ms |
| Visor em janela, OpenGL | 2 | 12 e 13 ms |
| Visor em janela, Direct3D 9 | 1 | 13 ms |
| Visor em janela, Direct3D 11 | 2 | 16 e 17 ms |
| Visor em tela cheia, Direct3D 11 | 2 | 16 e 17 ms |

- Desses ~12 ms, decodificar leva ~2 e desenhar, menos de 1. O resto é a espera da tela de 60 Hz.
- **Rodadas anteriores no mesmo dia, menos precisas:** o vídeo andava no ritmo exato da tela, e a mediana variava entre 6 e 18 ms no visor e entre 152 e 173 ms no ffplay. Não usar.
- **H.265:** nessas rodadas anteriores o visor ficou na mesma faixa do H.264 (6 a 15 ms), com ~2 ms para decodificar. Com a régua corrigida só o ffplay foi medido (123 ms). No compressor do Motorola os dois também empataram ([abaixo](#h-264-contra-h-265-no-motorola-23-12-2026)).
- **Página no Edge com o Motorola, ao vivo (OBSERVADO, 23/12/2026):** 720p a 120 fps, com LTR, seis rodadas de 5 a 9 s, duas delas com 2% de perda. Todos os quadros entregues foram mostrados (3.820 de 3.820). Decodificar levou 1,0 a 1,3 ms em H.264 e **3,8 a 7,4 ms em H.265**.
- **Engasgos na página (OBSERVADO):** o Edge decodifica pela placa de vídeo, que divide a vez com os outros programas. Na maioria das rodadas a decodificação leva ~1 ms, mas às vezes passa de 80 ms, também no meio do vídeo; com o PC carregado piora, nos dois formatos. Decodificar pelo processador (`prefer-software`) levou 27 a 28 ms até a tela em duas rodadas. A página serve para testar no notebook, com os outros programas fechados. **Para pilotar, o caminho continua sendo o visor no Linux da maleta**, ainda não medido lá.
- **WSL no lugar do Windows:** testado e descartado. A janela do WSL passa por uma camada a mais do Windows e não deu medida válida.
- **Tela da estação refeita (OBSERVADO em 24/12/2026, mesmo método, H.264, sem celular):** só o vídeo, média de 14,2 ms; vídeo inteiro, 13,1 ms; painel, 13,3 ms; com o drone simulado, 13,8 a 15,0 ms em 3 rodadas. A diferença está dentro da variação entre rodadas. Na troca do painel para o vídeo inteiro, que acontece ao armar, o vídeo atrasa uma vez: 55 e 78 ms, ~0,2 s depois da troca, nas 2 rodadas com o instante marcado; numa terceira, sem marcar o instante, 107 ms. Nenhum outro acima de 40 ms nas 2 rodadas.
- **Tela nova com o Motorola (OBSERVADO em 24/12/2026, pelo Wi-Fi):** foco, cor e volume confirmados pelo celular em ~0,25 s; gravar em 1,3 s; voz marcada "no ar" em ~2 s (falta ouvir). Com o Wi-Fi do celular desligado por 10 s durante a gravação, a moldura apareceu em 0,3 s e o aviso em ~1,4 s; ao religar, contato em 6,7 s e imagem logo depois. A gravação não parou: 4 pedaços, 914 quadros, todos abrem; a estação marcou 4 quadros perdidos.
- **Atraso somado hoje (ESTIMATIVA):** ~77 ms da câmera do Motorola até o PC, mais ~13 ms até a tela, sem engasgo: **~90 ms**. São duas medições separadas, não uma de ponta a ponta.
- **Tela cheia em OpenGL travava (OBSERVADO):** a janela do tamanho exato da tela parava de desenhar por segundos, também sem o medidor. O visor passou a usar uma janela sem borda, uma linha maior que a tela. **Compila, mas não foi testado:** ver o bloqueio abaixo.
- **Bloqueio do Windows (OBSERVADO, 23/12/2026):** o Controle de Aplicativo Inteligente bloqueou a última compilação do `visor.exe`, que não tem assinatura; as anteriores ele deixou abrir. Quem pede o visor com `-Visor` e é bloqueado recebe um aviso e o ffplay. Assinatura própria não resolve: a Microsoft [só aceita certificado de autoridade reconhecida](https://learn.microsoft.com/windows/apps/develop/smart-app-control/code-signing-for-smart-app-control). A proteção continua ligada: no Windows, a página no Edge; o visor fica para o Linux da maleta, onde esse bloqueio não existe (**PROPOSTA**).
- **Limites da régua:** serve para comparar programas. O valor absoluto pode estar até ~17 ms abaixo do real, porque a imagem montada ainda espera a varredura da tela, e não inclui o painel acender. O número final é o do medidor de LED.
- **Consequência:** medidas de atraso total feitas com o ffplay e o relógio teriam mais de 100 ms que não são do celular.
- **Com `-Ltr`, só quadros bons vão à tela:** a imagem congela até a recuperação (~40 ms no Motorola) em vez de aparecer estragada. Sem imagem nova por mais de 0,25 s, o visor põe uma **moldura vermelha**: o que está na tela é velho.
- **Tela da estação (23/12/2026):** a mesma página passou a mostrar os números do celular e a comandar a filmagem (`pc/estacao.mjs`, `pc/tela.js`). Só atende o próprio PC e recusa comando vindo de outro site.
  - **Não atrasa a imagem (OBSERVADO neste notebook, vídeo sintético em H.264, uma rodada de 23 trocas de cada):** mediana de 13,1 ms só com o vídeo, 12,5 ms com a tela e 12,6 ms com todos os ajustes abertos. A diferença é menor que a variação entre rodadas.
  - **Com o Motorola, pelo Wi-Fi (OBSERVADO):** 720p a 30 fps, 0% de perda, ~116 a 123 ms da câmera até desenhar. Volume e qualidade confirmados em 39 a 50 ms; gravar, em 1,3 s; parar, em 0,5 s. Uma gravação de 5 s em 4K a 30 fps, sem quadro perdido.
  - **PENDENTE:** pela tela, com o celular: voz, queda do Wi-Fi durante a gravação e calor simulado. Depois, o 12 Pro e o Linux da maleta.
- **PENDENTE:** testar com o 12 Pro; medir a página em tela cheia (F11); compilar e medir no computador da maleta com o monitor escolhido; juntar faixas (não suportado).

## Gravação e canal de comandos com a NETRUNNER

**Decisão já registrada (21/12/2026, [02-netrunner.md](02-netrunner.md)):** o celular grava o vídeo bom na memória; o botão de gravar fica no Xbox; o comando sobe pelo enlace de vídeo, não pelo ELRS; se o vídeo cair, a gravação continua.

**Feito (22/12/2026, testado no PC, não no aparelho):** protocolo **SPC1**, texto em UDP, porta 5604 no teste pelo Wi-Fi.

| Sentido | Mensagem | Quando |
|---|---|---|
| Estação → celular | `SPC1 C <seq> gravar=<0\|1>` | No botão; reenviado a cada 100 ms até a resposta |
| Celular → estação | `SPC1 A <seq> gravar=<0\|1> ok` ou `erro:<motivo>` | Ao chegar ao estado pedido |
| Estação → celular | `SPC1 J <seq> foco= quali= cor= borrao= filma= vol= piloto= fps= formato= reiniciar=` (só os que mudam) | Ao ajustar; reenviado a cada 100 ms até a resposta |
| Celular → estação | `SPC1 R <seq> ok` ou `erro:<ajuste>`, e o que está valendo | Depois de aplicar |
| Celular → estação | `SPC1 E <n> gravar=<0\|1> calor= foco= quali= cor= borrao= filma= chao= video= lente= exp= iso= branco= cor_travada= perdidos= seg= salvos= falha= livre_gb= termico= folga= som= voz= vol= bat_c= bat_mv= piloto= fps= formato= trocando= piloto_falha=` | A cada 500 ms |
| Estação → celular | `SPV1` (binário): fluxo, número, quadro Opus atual e cópia do anterior | A cada 20 ms, só enquanto alguém fala |

- **O comando é o estado desejado,** não um evento: reenvios não começam duas gravações, e perda de pacote só atrasa. A estação só acende "● GRAVANDO" quando o **estado vindo do celular** diz que grava.
- **No app** (modo Wi-Fi): `gravar=1` abre a câmera de filmar (IMX707) no melhor vídeo que ela sustenta, até 4K a 60 fps, e grava, com o giroscópio, enquanto a de pilotar transmite. Se o sistema não deixar as duas câmeras juntas, o erro volta para a estação (o teste 4 do app mede isso antes).
- **Gravação em pedaços (23/12/2026, OBSERVADO no PC e num Motorola; falta o 12 Pro e um corte de energia de verdade):** um MP4 só abre depois de fechado, então uma queda de energia levaria o voo inteiro. Agora são arquivos de ~10 s: o compressor não para, a troca é num quadro-chave e o anterior é fechado e enviado à memória (`fsync`) noutra linha de execução. Quadros, giroscópio e dados da câmera também são guardados durante a gravação, a cada 2 s. Código em `Pedacos.java`, `GravadorPedacos.java` e `Seguro.java`; teste em `teste/pedacos-teste.sh`. No PC, `software/spectre-pos/lib/juntar.mjs` emenda sem recomprimir.
- **Foco da câmera de filmar (23/12/2026, OBSERVADO num Motorola; falta o 12 Pro):** travado longe por padrão, sem root, se a câmera aceitar controle manual (`Foco.java`). Opção `foco=auto`, `foco=longe` ou `foco=<metros>`. O foco usado fica no `*-camera.txt`.
  - A trava funciona: o automático levou ~0,8 s para acertar no começo e ~0,6 s depois que uma mão saiu da frente; travado, a imagem não procurou foco.
  - Nitidez medida numa cadeira a uns 3 m (distância estimada; maior é melhor): automático 132, `foco=3` 98, `foco=longe` 79. Numa estante mais ao fundo: 165, 169 e 139. "Longe" perde detalhe em cena próxima.
  - Não testado além de ~5 m, que é o caso do voo. O padrão continua "longe" até haver esse teste.
- **Troca da câmera que filma (29/12/2026, OBSERVADO só num Android virtual; falta o 12 Pro):** `filma=frente` ou `filma=chao`, tecla T na estação. "Chão" é a teleobjetiva, achada pelo ângulo mais fechado (`Lentes.java`); a opção `chao=<número>` manda na escolha.
  - Gravando, o app fecha o arquivo e abre outro na câmera nova. O vídeo de pilotar seguiu durante a troca: maior intervalo entre pacotes de 233 ms, contra 399 ms sem trocar.
  - Se a outra câmera não abre, ele volta à que estava e continua gravando (provado com um defeito posto de propósito).
  - No virtual, a troca deixou 3 a 6 s sem filmar. Num celular de verdade deve ser menos (**HIPÓTESE**: ~2 s, pelos 1,3 s de abrir e 0,5 s de fechar medidos no Motorola).
  - **No 12 Pro, falta saber** se a teleobjetiva abre pelo número. O teste 5 do app responde: tenta o número, tenta junto com a de pilotar e anota que lente o sistema usa em cada zoom. Se ela não aparecer, `PACOTE=org.codeaurora.snapcam bash build.sh` gera uma cópia do app com um nome que está na lista do aparelho.
- **Ajustes pela estação (23/12/2026, OBSERVADO num Motorola pelo Wi-Fi; falta o 12 Pro e o rádio):** foco, qualidade e volume mudam sem tocar na tela (`Ajustes.java`, `pc/ajustes.mjs`).
  - O celular respondeu em 8 a 18 ms. Pedindo longe, 1 m e 3 m durante a gravação, a câmera informou 8,6 m, 1,0 m e 2,9 m. Em 8 trocas de foco, nenhum quadro se perdeu na hora da troca.
  - A qualidade vale na próxima gravação: de 1080p para 4K a 30 fps, confirmado.
  - Cada pedido tem um número e é aplicado uma vez só; um pedido com qualquer valor errado é recusado inteiro. Testado no PC com 30% de perda nos dois sentidos.
  - Quando o modo drone volta sozinho de uma queda, vale o último ajuste da estação, e não o texto antigo da tela. Essa regra foi testada só no PC.
- **Vídeo de pilotar pela estação (24/12/2026, OBSERVADO num Motorola pelo Wi-Fi; falta o 12 Pro e o rádio):** começar e parar, quadros por segundo, formato e reiniciar o app, sem tocar na tela do celular (`Piloto.java`).
  - `piloto=0|1`, `fps=30|60|120`, `formato=h264|h265`. Com o vídeo parado, os comandos e o rádio continuam ligados, para a ordem de ligar poder chegar. Ao abrir, o app sempre começa com o vídeo ligado.
  - Uma troca só vale depois de sair imagem. Se a câmera não aceitar, o app volta ao que funcionava e avisa em `piloto_falha`.
  - `reiniciar=<número>` reinicia o app uma vez por número, mesmo com o pedido repetido. O app fecha a gravação, volta sozinho com o vídeo e, se gravava, volta a gravar.
  - Cada vídeo novo recomeça a contagem dos quadros. O receptor passou a perceber isso pela identificação do fluxo RTP; antes, descartava os quadros novos como velhos e a imagem ficava congelada. No PC, trocando entre H.264 e H.265, a imagem nova apareceu em 32 a 397 ms (vídeo sintético, sem câmera).
  - **No Motorola Edge 70 Fusion, clicando na tela da estação:** câmera principal, com LTR, 117 a 118 quadros por segundo na tela a 120 fps, em H.264 e H.265; trocar levou de 0,3 a 1,8 s. Parar cortou a imagem e manteve o contato; ligar trouxe a imagem em 0,7 s. Reiniciar o app levou ~2 s até a imagem voltar.
  - **Limite do Motorola:** a grande-angular dele só entrega 30 quadros por segundo. Pedindo 60, chegam 30, e a tela marca 60 (o pedido). Pedindo 120, a câmera recusa e o app volta ao que estava, como previsto.
  - **Defeito achado e corrigido no teste:** ao reiniciar gravando, o app não voltava a gravar, porque pedia antes de montar a lista de câmeras. Isso também afetaria a volta depois de uma queda. Agora monta a lista antes e, se falhar, insiste. Repetido no Motorola: o pedaço anterior abre inteiro e a gravação volta sozinha.
  - **Calor de verdade:** durante esse teste, com 4K, vídeo de pilotar e cabo ligado, o Android chegou ao nível 3 e o app baixou a filmagem de 4K para 1080p, sem cortar o vídeo de pilotar.
  - Trocar entre Wi-Fi e rádio **não** é feito de longe: ligar a transmissão sem conferir a antena pode danificar a placa.
- **Cor e borrão da câmera de filmar (23/12/2026, testado num Motorola; falta o 12 Pro):**
  - Decisão do autor: ficam as duas opções de cor. De fábrica, automática; pela estação, trava com o drone já no lugar e mede de novo ao mudar de ambiente. O brilho é sempre automático.
  - Cor: a câmera travou em ~0,7 s, soltou e travou de novo por comando. Com um objeto vermelho passando na frente, os ganhos de vermelho e azul variaram 10,5% e 8,4% no automático (uma parede amarela ficou esverdeada) e 0% com a cor travada.
  - Borrão: o tempo máximo de exposição usa `iso_exp_priority`, da Qualcomm, só quando a cena é escura; no sol volta ao automático (`Luz.java`, testado no PC com câmera simulada). **No Motorola não funciona:** o sistema conhece o ajuste, mas não o oferece aos aplicativos, e a câmera ignorou os 4 pedidos. O nome também aparece no sistema do 12 Pro; se ele também ignorar, a saída é um brilho automático próprio.
- **Endereço do celular no Wi-Fi (23/12/2026, OBSERVADO):** o do Motorola mudou duas vezes na mesma noite, e a estação recebia o estado sem conseguir comandar. Agora ela segue o endereço de onde o estado chega. Pelo rádio isso não existe.
- **Quadros perdidos na filmagem (23/12/2026, OBSERVADO num Motorola):** algumas gravações perderam de 1 a 4 quadros em 15 a 60 s. A falha está no sistema de câmera do aparelho; o que a provoca não foi achado. Quem deixou de entregar foi a câmera: tudo o que ela entregou foi gravado, menos o último quadro ao parar.
  - **Não é a troca de arquivo.** Na gravação que levantou a suspeita, 2 dos 4 quadros faltaram antes da troca. Em duas gravações de ~1 min feitas para isso, 10 trocas não perderam nenhum.
  - **Também não basta a barra de volume do Android na tela.** Naquela gravação o botão de volume foi apertado 0,04 s antes da primeira falta, mas, repetindo 13 vezes, só houve perda em uma.
  - **Nem o processador ocupado.** Com 8 tarefas pesadas por 1,5 s, 5 vezes numa gravação, não faltou nada nessas horas. Os 3 quadros que faltaram foram aos 28 s, com o celular parado, frio e sem nada provocado.
  - Nessa falha, o registro do próprio sistema de câmera acusou os mesmos quadros ("Frame drop was detected"). A numeração dos pedidos não pulou, o sensor manteve o ritmo e o compressor tinha só 3 ou 4 quadros na fila. Em outras 3 gravações, as duas câmeras perderam quadro quase juntas.
  - **Mudança do Wi-Fi derruba quadros (24/12/2026, OBSERVADO no mesmo Motorola):** três gravações de ~52 s em 4K a 30, desligando e ligando o Wi-Fi 4 vezes em cada uma, perderam 76, 50 e 70 quadros. Quase todas as faltas vieram até 2 s depois de desligar ou de 3 a 8 s depois de ligar. Na de 50, o vídeo de pilotar estava parado: não é o nosso envio. Nas reconexões, o Android pode ter aberto um aviso de depuração por Wi-Fi por cima do app, e não foi separado quanto se deve a ele. Não explica as faltas antigas, sem mudança de rede. No voo o vídeo sai pelo EU2: deixar o Wi-Fi do celular desligado antes de decolar. Falta repetir no 12 Pro e com o rádio USB caindo e voltando.
  - Repetir no 12 Pro, que tem outro sistema de câmera.
  - O app passou a anotar cada perda em `*-perdas.csv` (o pedido chegou à câmera? o compressor estava cheio? estava quente?) e a mandar `perdidos=` no estado. No PC, `pos.mjs listar` mostra em que segundo faltou.
- **Calor (23/12/2026, OBSERVADO num Motorola):** depois de duas gravações de ~1 min em 4K a 30 fps, quase seguidas, com o vídeo de pilotar ligado, o Android informou nível térmico 3 (de 0 a 6). Voltou a 0 em poucos minutos. Falta medir no 12 Pro, em gravação longa.
- **Proteção contra calor (23/12/2026, provada num Motorola com calor simulado pelo Android; falta calor de verdade e o 12 Pro):** decisão do autor: diminuir antes de parar, pousar só em último caso e nunca mexer nos quadros por segundo do vídeo de pilotar (`Calor.java`).
  - Escada: filmagem 4K a 60 → 4K a 30 → 1080p; depois, metade da taxa de bits do vídeo de pilotar; no nível térmico 4, a filmagem para; no nível 5, a estação manda pousar, porque o Android está perto de desligar. Um degrau a cada 45 s (10 s no nível 4), e só depois de 5 s seguidos no nível 3.
  - A filmagem só volta à qualidade pedida na gravação seguinte, com o celular frio há 1 min. Se ela parou pelo calor, volta sozinha em 1080p.
  - Medido: a troca de 4K para 1080p deixou 0,73 s sem filmar. O vídeo de pilotar ficou em 30 fps em todas as etapas, sem perder quadro nas trocas, e caiu de ~5,8 para 3,5 Mbps no degrau dele.
  - **Filmar em 4K atrasa o vídeo de pilotar:** da câmera ao fim do compressor, 116 ms com 4K, 98 ms com 1080p. A diferença está no compressor, dividido entre os dois vídeos. Medir no 12 Pro.
  - Os limites são o ponto de partida; ajustar com a gravação longa. O app anota cada mudança de nível em `resultado.txt`.
- **Alto-falante e nitidez (23/12/2026, OBSERVADO num Motorola):** apitos fortes de 1.800 Hz tiraram de 30% a 50% da nitidez enquanto tocavam, nas três gravações. Uma frase falada não mostrou perda mensurável. Causa provável: a lente vibra com o som (HIPÓTESE; o giroscópio não acusou). No drone, prender o alto-falante longe da câmera de filmar e não usar apito ou sirene durante a filmagem.
- **Som da filmagem (23/12/2026, OBSERVADO num Motorola):** o microfone vai para um arquivo separado, com a hora de captação no relógio da câmera, para uma falha do som não derrubar o vídeo. O PC junta se for pedido. No voo, espere quase só barulho de hélice (HIPÓTESE).
- **Voz da estação no alto-falante (23/12/2026, OBSERVADO num Motorola pelo Wi-Fi):** Opus a 24 kbps no canal dos comandos, sem porta nova. Do envio no PC ao som captado pelo microfone do celular: 0,16 s (erro de até ±0,04 s). Com 15% de perda simulada no PC, perto de 2% dos quadros precisaram ser disfarçados. Pelo rádio ainda não foi testada: seriam ~50 pacotes por segundo no sentido da subida, dobrados pelo FEC, disputando o ar com o vídeo. Volume contra as hélices: não medido.
- **App morto à força aos 27 s de gravação (23/12/2026, OBSERVADO num Motorola):** salvaram-se 21,0 s de vídeo e 26,9 s de som. Um corte de energia pode levar mais, porque o sistema não termina de gravar o que estava na memória.
- **Se a gravação morrer sozinha** (disco cheio, compressor, câmera parada por 3 s), o estado traz `falha=<motivo>` e a estação mostra "NÃO ESTÁ GRAVANDO".
- **Na estação:** a [tela do receptor](#receptor-tela-própria-no-lugar-do-ffplay-23-12-2026), ou só os comandos no terminal, com `software/spectre-camera-teste/pc/comandos.mjs` (nos dois, G grava e V fala). Na maleta, o botão virá do Xbox pelo ESP32-S3.
- **Testes no PC (OBSERVADO, 22/12/2026):** `bash software/spectre-camera-teste/teste/comandos-teste.sh`. Com 30% de pacotes perdidos nos dois sentidos, ligar e desligar chegaram em ~0,5–1 s e a gravação mudou exatamente 2 vezes; liga e desliga em seguida terminaram em "parado"; erro de câmera voltou com o motivo, sem novas tentativas. A estação em Node passou contra o celular falso em Java. O teste pegou um defeito do primeiro desenho (confirmar o pedido novo com o resultado do anterior), já corrigido.
- **No drone (feito em 23/12/2026, testado no PC com rádio falso):** o SPC1 vai em dois fluxos do WFB-ng, um em cada sentido (ver a seção seguinte). O app manda as respostas para um endereço fixo nesse modo, porque o comando chega do decifrador local e não da estação. **HIPÓTESE:** o EU2, pelo devourer, transmite o vídeo e recebe os comandos ao mesmo tempo no celular. O PixelPilot faz isso na estação (transmite e recebe pelo mesmo adaptador), mas ninguém aqui testou com o EU2.

## Recuperação de perdas por LTR (funcionou num Motorola em 23/12/2026)

**Feito e provado num Motorola Edge 70 Fusion; falta repetir no 12 Pro.** Quando um quadro se perde, os seguintes saem estragados até chegar um quadro-chave, que é grande e lento no rádio. Com LTR, o compressor guarda quadros de referência e recomeça do último que a estação confirmou.

- **No vídeo:** cada pacote RTP leva, numa extensão do cabeçalho (12 bytes), o número do quadro e o do quadro em que ele se apoia. O app descobre isso lendo o cabeçalho H.264 ou H.265 que o compressor gerou, e não confiando no pedido.
- **Para onde a câmera aponta (29/12/2026):** a mesma extensão leva um segundo elemento (id 2, 11 bytes), só no primeiro pacote de cada quadro e com ou sem LTR: a orientação do aparelho, a distância focal e o lado do sensor. A distância focal é a declarada pelo sistema (no Motorola, uns 3% de diferença para a medida): conferir em cada celular. Serve aos [pontos na imagem](../software/spectre-camera-teste/README.md). A estação nova aceita um app antigo; o app novo precisa da estação nova, porque a antiga, sem o LTR, não espera a extensão.
- **No SPC1, estação → celular:** `SPC1 V <seq> visto=<n> bom=<0|1> mapa=<hex>`. Diz o último quadro encerrado, se a imagem está boa e quais dos últimos 64 ficaram bons. Vai na hora em que a imagem quebra ou volta, a cada 20 ms enquanto quebrada e a cada 100 ms quando boa. Com `chave=1`, a estação avisa que não tem nenhum quadro (acabou de ligar ou reiniciou), e o app manda um quadro-chave.
- **Estação reiniciada em voo, defeito corrigido em 23/12/2026:** o app recomeçava de um quadro confirmado pela estação anterior, que a nova não tinha, e a imagem não voltava mais (476 de 476 quadros estragados no teste). Com o `chave=1`, voltou em 39 ms. É o caso `reinicia` do teste. **Provado só no PC.**
- **Regras no app** (`Ltr.java`): o quadro confirmado mais novo nunca é sobrescrito; sem confirmado, pede quadro-chave; se o compressor ignorar o pedido duas vezes, usa só quadro-chave.
- **Teste no PC (OBSERVADO, 23/12/2026):** `teste/ltr-teste.sh`, 1.080 quadros a 120 fps, 15 ms de atraso no retorno e perda nos dois sentidos. O compressor é **falso** e obedece ao LTR 2 quadros depois do pedido.

| Caso | Quebras | Recuperou por LTR / quadro-chave | Quadros estragados |
|---|---|---|---|
| Sem perda | 0 | 0 / 0 | 0 |
| 2% dos pacotes perdidos | 31 | 31 / 0, em 41 ms na média | 175 (16%) |
| 10% perdidos | 53 | 49 / 3 | 763 (71%) |
| 2%, compressor que ignora o LTR | 21 | 0 / 21, em 100 ms na média | 265 (25%) |
| 2%, sem retorno (controle) | 1 | não volta | 1.076 (99,6%) |

  Todo quadro que o receptor chamou de bom decodificou no ffmpeg idêntico ao original.
- **No Motorola Edge 70 Fusion (OBSERVADO, 23/12/2026):** SM7635, Android 17, `c2.qti.avc.encoder`, 720p a 120 fps e 2% dos pacotes descartados de propósito no receptor.
  - Duas rodadas de ~6 s: 63 de 63 e 54 de 55 quebras recuperadas por LTR (a última ainda estava aberta no fim da rodada), nenhum quadro-chave, ~40 ms na média.
  - O receptor guardou também o vídeo antes da perda. Dos 472 quadros chamados de bons, o ffmpeg mostrou 403, todos **idênticos** ao original, inclusive 36 logo após uma perda. O codificador obedeceu e se apoiou só no quadro pedido.
  - **Quadros que sumiam, resolvido com vídeo real (23/12/2026):** os outros 69 o ffmpeg decodificou sem erro, mas não mostrou. O número do quadro (`frame_num`) desse codificador tem só 4 bits, e a ordem de exibição sai dele; depois de um buraco grande, o decodificador acha que o quadro novo é mais velho que o último mostrado. `pc/ordem.mjs` renumera os quadros entregues, e o buraco deixa de existir para o decodificador. A primeira versão mexia no contador errado: passava no teste do PC e não resolvia no Motorola (421 de 565 mostrados).
  - **Repetição no Motorola com a correção:** três rodadas de ~8 s, 2% dos pacotes descartados. Quadros bons mostrados: **565 de 565, 522 de 522 e 543 de 543**, todos idênticos ao original (nas duas primeiras, a correção foi aplicada ao vídeo gravado; na terceira, ao vivo). 266 de 268 quebras recuperadas por LTR, nenhum quadro-chave, 41 a 47 ms na média; as outras duas ainda estavam abertas no fim da rodada.
  - **Limite:** nessas rodadas, 41% a 45% dos quadros ficaram estragados e não iriam à tela. É perda sorteada sem nenhuma correção de erros. No rádio, o FEC do WFB-ng deve recuperar a maior parte antes; medir com o EU2.
- **Limite na largada (OBSERVADO no PC):** antes de existir um quadro guardado, cada perda exige um quadro-chave. Com 10% de perda desde o primeiro pacote, isso às vezes se arrasta por segundos. Os testes com perda agora começam a perder 1 s depois.
- **H.265 (23/12/2026):**
  - **No Motorola (OBSERVADO):** o `c2.qti.hevc.encoder` anuncia as mesmas chaves e obedeceu a todos os 23 pedidos de guardar e 6 de usar. Três rodadas de ~7 s com 2% dos pacotes descartados: 250 de 253 quebras recuperadas por LTR, nenhum quadro-chave, 40 a 46 ms na média; as outras três estavam abertas no fim da rodada. Quadros bons: **1.327 de 1.327 mostrados e idênticos** ao original.
  - **Diferenças para o H.264:** o quadro guardado só aparece no cabeçalho do quadro seguinte, e a posição não vem escrita; o `H265.java` a deduz. Não precisou da correção de numeração (`ordem.mjs`). Esse compressor divide cada quadro em 2 fatias por conta própria.
  - **No PC:** o leitor acertou os 712 quadros de um vídeo real do Motorola, comparado com o ffmpeg, e vídeos do x265 e do compressor da Intel. O `ltr-teste.sh` repete os casos de perda em H.265 com um compressor falso (`teste/FalsoHevc.java`).
- **Não é ideia só nossa (consultado em 23/12/2026):** o [Sunshine](https://github.com/LizardByte/Sunshine) e o [Moonlight](https://github.com/moonlight-stream/moonlight-common-c), de jogo por streaming (GPL-3.0), também recuperam perdas invalidando a referência em vez de pedir quadro-chave, e há um [rascunho do IETF](https://www.ietf.org/archive/id/draft-ietf-avtcore-frame-acknowledgement-01.html) que padroniza a confirmação de quadros para LTR. Servem de referência; nenhum código deles foi copiado. Não achamos projeto aberto que faça isso com um celular Android como câmera.
- **Falta provar no 12 Pro:** o mesmo teste, nos dois formatos, porque o codificador e o driver são outros.
- **Fatias:** `fatias=N` e `decl=60` existem no app como opções de comparação; limites em [03-video.md](03-video.md). A entrega de cada fatia antes do quadro terminar não foi implementada.

## Faixas independentes (protótipo de 23/12/2026: piorou o atraso no Motorola)

**Funciona, mas não compensou no Motorola; fica desligado** (opção `faixas=2`). Era o caminho que não depende do firmware para chegar perto da "fatia antes do quadro terminar": em vez de pedir pedaços a um compressor, a imagem é cortada antes e cada pedaço vai para um compressor próprio.

- **Corte** (`Cortador.java`): câmera → textura → placa de vídeo → um compressor por faixa, a de cima primeiro. 720 linhas viram 368 + 352, em linhas inteiras de blocos de 16. A taxa de bits é dividida pela altura.
- **Envio:** mesma porta UDP; o tipo de carga do RTP (96 + faixa) diz de qual faixa é cada pacote. Numeração, LTR e retorno (`faixa=` no `SPC1 V`) são separados.
- **Rádio:** o código não muda. O bloco de FEC já fecha no último pacote de cada unidade, então passa a fechar uma vez por faixa. **ESTIMATIVA:** mais pacotes de correção por quadro; medir antes de usar no enlace.
- **Teste no PC (OBSERVADO, 23/12/2026):** `teste/faixas-teste.sh`. As duas metades de um vídeo do x264, remontadas, ficaram idênticas ao original. Com compressor **falso** e 5% de perda só na faixa de baixo, a de cima não teve nenhum quadro estragado (0 de 1.080) e a de baixo se recuperou por LTR. Com 2% de perda nas duas, depois do primeiro segundo, nenhuma recuperação precisou de quadro-chave.
- **Na partida:** enquanto a estação não confirmou nenhum quadro, uma perda custa quadro-chave. Vale também sem faixas.
- **No Motorola Edge 70 Fusion (OBSERVADO, 23/12/2026):** câmera principal, 720p, 120 fps pedidos, rodadas de 7 s na ordem sem, com, com, sem. Atraso mediano do fim da leitura do sensor até sair do compressor:

| Rodada | Quadros por segundo | 1ª faixa | Quadro inteiro |
|---|---|---|---|
| Sem faixas (1 e 4) | 118,8 / 118,8 | — | 54,2 / 54,0 ms |
| Duas faixas (2 e 3) | 54,0 / 57,4 | 58,6 / 59,2 ms | 61,9 / 62,7 ms |

  - A primeira faixa sai ~3 ms antes da segunda, mas ~5 ms **depois** do quadro inteiro sem faixas. A 30 fps, com o aparelho quente, deu o mesmo sentido (49,3 contra 43,8 ms).
  - Mais da metade dos quadros se perde: a 120 fps a câmera entrega em lotes de 4, e a textura não segura o lote inteiro (**HIPÓTESE** para a causa).
  - O corte ocupa ~2,3 ms do processador. A emenda não aparece, e a imagem sai na posição certa.
- **No 12 Pro:** só vale repetir se a câmera dele entregar 120 fps sem lotes; não é prioridade.

## H.264 contra H.265 no Motorola (23/12/2026)

**OBSERVADO** no Edge 70 Fusion, 720p a 120 fps, 12 Mbps, câmera principal, três rodadas de ~7 s de cada, alternadas. Atraso mediano do fim da leitura do sensor até sair do compressor:

| Formato | Rodadas | Média |
|---|---|---|
| H.264 | 54,3 · 54,5 · 57,8 ms | 55,5 ms |
| H.265 | 58,0 · 58,2 · 55,3 ms | 57,2 ms |

- A diferença (~2 ms) é menor que a variação entre rodadas do mesmo formato (~3 ms). **O H.265 não mostrou atraso maior de forma clara.** A imagem dos dois na mesma taxa não foi comparada.
- **Feito depois, no mesmo dia:** o LTR também funciona em H.265 ([acima](#recuperação-de-perdas-por-ltr-funcionou-num-motorola-em-23-12-2026)). Neste notebook, decodificar H.265 custa 3 a 6 ms a mais. **PROPOSTA:** decidir o formato no 12 Pro, comparando também a imagem na mesma taxa.

**Defeito de relógio corrigido no app:** o Android entregava ao compressor o horário do quadro num relógio que para enquanto o celular dorme, e o app comparava com um que não para. Depois da primeira soneca, o atraso saía errado pelo tempo dormido (~2 h no teste). As medidas anteriores não foram afetadas: sem soneca, os dois são iguais, e os ~54 ms se repetiram depois da correção. O app agora pede o horário do sensor e avisa se o atraso for impossível.

## Outros ajustes medidos no Motorola (23/12/2026)

**OBSERVADO** no Edge 70 Fusion, 720p, câmera principal, uma rodada de 4 a 5 s de cada. Atraso mediano do fim da leitura do sensor até sair do compressor; a base variou de 54 a 57 ms entre rodadas.

| Ajuste | Quadros por segundo | Atraso | Conclusão |
|---|---|---|---|
| Base (`cam=0`, 120 fps) | 119 | 56,5 ms | — |
| `v:operating-rate=240` | 119 | 57,0 ms | sem efeito |
| `preview` | 119 | 57,1 ms | sem efeito |
| `fatias=4` com entrega antecipada | 119 | 57,4 ms | 1 fatia só: ignorado a 120 fps |
| `fatias=4 decl=60` com entrega antecipada | 119 | 58,1 ms | 4 fatias por quadro, mas entregues juntas |
| 240 fps | 240 | 84,0 ms | pior: lotes de 8 |
| `semlote` | 15 | 48,7 ms | a câmera caiu para 15 fps |

- **Entrega de cada fatia antes do quadro:** a biblioteca do Motorola anuncia `vendor.qti-ext-enc-slice.delivery-mode`, mas o **driver recusa** (`Failed to set Slice Delivery Mode` no log). Não há como ligar por um app.
- **`decl=60` funciona:** com ele, o compressor divide em 4 fatias mesmo recebendo 120 fps. Serve para uma perda estragar só parte do quadro, não para reduzir atraso.
- **Os lotes custam caro:** a 120 fps, o quadro mais novo do lote sai em ~43 ms e o mais velho em ~70 ms. **HIPÓTESE:** uma câmera que entregue um quadro por vez economiza boa parte disso. É o primeiro ponto a medir no 12 Pro.
- **Por que o `semlote` falhou no Motorola (24/12/2026, registro de 23/12 relido):**
  - **OBSERVADO:** a câmera entregou um quadro por vez, mas num modo lento do sensor: 63,5 ms só para ler cada quadro, o que limita a ~15 fps. Na sessão de alta velocidade, a mesma leitura leva ~6 ms. A exposição ficou em 7,8 ms, então o pedido de 120 fps chegou à câmera.
  - **HIPÓTESE:** nesse aparelho, o modo de 120 fps do sensor só é escolhido na sessão de alta velocidade; na normal, a câmera caiu num modo de resolução cheia. A 60 fps a sessão normal funciona, sem lotes, mesmo com o Android anunciando só até 30.
- **No 12 Pro (24/12/2026, leitura offline da `com.qti.chi.override.so`; nada testado em aparelho):**
  - **OBSERVADO:** o lote só é ligado na sessão de alta velocidade e num modo próprio do fabricante (`0xF080`). Nas outras, a biblioteca fixa 1 quadro por vez. A função que reconhece o modo rápido do sensor olha só os fps pedidos (90 ou mais), não o tipo da sessão.
  - **HIPÓTESE:** o `semlote` tem chance real de dar 120 fps um a um na câmera principal. O ganho esperado é de ~12 ms em média (ESTIMATIVA, `scripts/spectre-atraso.mjs`). Não vale para a grande-angular, que não tem modo de 120 fps de fábrica.
  - **PROPOSTA, segunda tentativa:** sessão de alta velocidade com faixa variável (`[60, 120]`). O Android da ROM monta então pedidos de 1 quadro, e não de 4 (OBSERVADO no código). Se a câmera mantém os 120 fps assim, não se sabe. O app ainda não tem essa opção.
- **Falta para uso real:** o receptor juntar as faixas numa imagem só. Hoje abre uma janela para cada.

## Rádio WFB-ng no celular (código pronto em 23/12/2026, sem aparelho)

**Feito, só no PC.** Nada foi transmitido: o celular e o EU2 não chegaram, e o rádio só deve ligar com as antenas de 5,8 GHz ou cargas de 50 ohms e dentro das regras da faixa.

- **Como funciona:** o app abre o EU2 pelo USB do Android e passa o acesso à biblioteca nativa `libspectreradio.so`. Ela usa o **devourer** (driver Realtek em espaço de usuário, sobre a libusb) e o **WFB-ng** (correção de erros e cifra) do PixelPilot. Não precisa de root nem de driver no kernel (nível 0).
- **Fluxos:**

| Fluxo | Entrada no celular | Porta de rádio | Correção de erros |
|---|---|---|---|
| Vídeo de pilotar (RTP) | 127.0.0.1:5600 | 0x00 (a do WFB-ng) | 8/12, bloco fechado no fim de cada quadro |
| Estado e respostas SPC1 | 127.0.0.1:5605 | 0x30 | 1/2 |
| Comandos SPC1 e voz (estação → celular) | saem em 127.0.0.1:5604 | 0xB0 | 1/2 |

  As portas 0x30 e 0xB0 são escolha nossa. Não colidem com as do WFB-ng: mavlink 0x10/0x90 e túnel 0x20/0xA0.
- **Padrões de bancada (não de voo):**
  - canal 149 (5745 MHz), 20 MHz, MCS 3: 26 Mbps no ar, porque o MCS 1 (13 Mbps) não comporta 8 Mbps de vídeo com 12/8 de correção. A 120 fps com 12 Mbps o MCS 3 também não basta ([ar simulado](#wfb-ng-com-ar-simulado-sem-a-placa-de-rádio-23-12-2026));
  - potência com o **maior desconto** que o chip aceita sobre a tabela calibrada.

  A escolha final de canal e potência depende da regra da faixa e do teste de alcance. O código não decide o que é permitido.
- **Chaves:** `radio/chaves.sh` gera o par em `local/radio/`, fora do Git. A do drone vai ao celular por `adb push`, e o app a move para a pasta interna.
- **Testes no PC (OBSERVADO, 23/12/2026):**
  - `radio/teste/wfb-teste.sh`: vídeo real (H.264) passou idêntico sem perda; com 5% de perda, 360/360 quadros inteiros.
  - `radio/teste/enlace-teste.sh`: o mesmo código do celular, com um rádio falso no lugar do EU2. Vídeo sintético 4800/4800 pacotes sem perda; com 5% de perda, 4799/4800 e nenhum corrompido. O SPC1 passou pelo rádio nos dois sentidos: o `Comandos.java` de verdade e a estação em Node ligaram e desligaram a gravação em ~0,4–0,5 s, e a gravação mudou exatamente 2 vezes.
  - A biblioteca compila para arm64 com o NDK r29 e entra no APK.
- **Na estação (PROPOSTA, comandos do WFB-ng):** `wfb_rx -p 0` para o vídeo, `wfb_rx -p 48` (0x30) para o estado e `wfb_tx -p 176 -k 1 -n 2` (0xB0) para os comandos, todos com `gs.key` e `-i 7669206`. O `pc/comandos.mjs` já aceita respostas que cheguem de qualquer porta local.
- **Binários de terceiros:** a libusb, a libsodium e a libpcap entram como binários prontos do PixelPilot. **PROPOSTA:** compilá-las do código-fonte antes do voo. O devourer é GPL-2.0, e PixelPilot e WFB-ng são GPL-3.0. O código de terceiros e os binários **não vão para o Git** (`.gitignore`): o repositório tem só o nosso código e o script que baixa o deles em commits fixados. Se um APK com o rádio for distribuído, valem as regras da GPL.
- **Falta (S2, com o aparelho):**
  - o EU2 aparecer em USB 2.0 de alta velocidade;
  - o devourer subir o chip no celular;
  - transmitir e receber ao mesmo tempo;
  - consumo e temperatura do EU2;
  - vídeo chegando a outro rádio na bancada.

## WFB-ng com ar simulado, sem a placa de rádio (23/12/2026)

**Rodou no Motorola, com a câmera ao vivo.** O vídeo passa pelo WFB-ng de verdade do app (correção de erros, cifra e canais) e chega ao notebook pelo Wi-Fi comum. No WSL, uma estação com o WFB-ng de verdade recebe os pacotes depois de um **ar simulado**, que finge distância, obstáculos, movimento e o tempo que cada pacote ocuparia. O retorno do LTR volta pelo mesmo ar. Nada é transmitido pelo EU2.

**É conta, não medição.** Serve para comparar situações e achar erros de projeto antes de o rádio chegar. **Não garante alcance.**

Código: `radio/estacao/` (`ar.h` tem as contas), `radio/radio_udp.cpp` (a "placa falsa" do app) e `pc/ar.mjs`. Como usar: [README do app](../software/spectre-camera-teste/README.md).

### Resultados no Motorola

Uma rodada por linha, 720p em H.264 com LTR, canal de 20 MHz, correção 8/12, 5 m/s. Cada coluna mostra os quadros que chegaram bons.

| Vídeo | Velocidade do rádio | 50 m | 200 m | 400 m | 100 m, parede | Ar ocupado | Até o PC |
|---|---|---:|---:|---:|---:|---:|---:|
| 60 fps, 8 Mbps | MCS 3 | 99% | 100% | 62% | 32% | ~62% | 91 ms |
| 60 fps, 4 Mbps | MCS 1 | 100% | — | **100%** | **94%** | ~57% | 87 ms |
| 120 fps, 12 Mbps | MCS 3 | **72%** | — | — | — | **100%** | **112 ms** |
| 120 fps, 8 Mbps | MCS 3 | 100% | 100% | 85% | — | ~58% | 84 ms |
| 120 fps, 12 Mbps | MCS 4 | 100% | 95% | 1% | — | ~79% | 90 ms |
| 120 fps, 12 Mbps | MCS 5 | 100% | 45% | 0% | — | ~58% | 85 ms |

- **120 fps a 12 Mbps não cabe em MCS 3.** Mesmo a 50 m, a fila enche, soma ~30 ms e descarta pacotes. Era o padrão do app. Pelo WFB-ng, o app agora usa 8 Mbps se nada for escolhido.
- **As poucas falhas a 50 m em 60 fps não vieram do ar simulado**, que ali não perdeu nada: sumiram antes de chegar à estação, provavelmente no Wi-Fi comum.
- **O orçamento de atraso acima supõe ~45 Mbps úteis no ar**, perto do MCS 7. Em MCS 3 cabem menos de 20. O atraso do ar e o alcance não podem ser os melhores ao mesmo tempo: a escolha é por voo.
- **Vídeo mais leve com rádio mais lento vai mais longe.** Com 4 Mbps em MCS 1, os 400 m ficaram perfeitos.
- **Uma árvore a 100 m (20 dB) parou a imagem** em 60 fps e MCS 3. Ao sair de trás dela, a imagem voltou sozinha.
- **Atraso a mais:** a 60 fps e MCS 3, o total até o PC subiu de ~81 ms (Wi-Fi direto) para ~91 ms. Pela conta, ~8 desses ~10 ms são o tempo no ar simulado (17 pacotes de 0,47 ms no quadro médio). O resto, 1 a 2 ms, junta o WFB-ng no celular, os pacotes extras no Wi-Fi e a passagem pelo WSL; não foi separado (**ESTIMATIVA**). No rádio de verdade o Wi-Fi comum (~4 ms) sai da conta e entra o USB do EU2, ainda não medido.
- **A correção de erros e o LTR se completam:** a primeira conserta perdas soltas sem atraso. As perdas em rajada passam por ela, e o LTR refaz a imagem.

### Quanto disso é sorte

Cada linha acima é uma rodada só. Repetindo a conta do ar 40 vezes por caso (`radio/teste/ar_sorte.cpp`), sem celular, estes são os quadros que chegam inteiros depois da correção de erros e **antes do efeito do LTR** (mediana, e entre parênteses os 10% piores):

| Caso | 300 m | 400 m | 600 m | 100 m, parede | 100 m, árvore |
|---|---:|---:|---:|---:|---:|
| 60 fps, 8 Mbps, MCS 3 | 99,7% (98,7) | 92% (83) | 25% (12) | 69% (41) | 2% (0) |
| 120 fps, 8 Mbps, MCS 3 | 99,8% (99,4) | 95% (92) | 43% (26) | 79% (59) | 6% (1) |
| 60 fps, 4 Mbps, MCS 1 | 100% (100) | 100% (100) | 99,7% (98,7) | 99% (93) | 43% (22) |
| 120 fps, 12 Mbps, MCS 4 | 73% (63) | 19% (11) | 0% (0) | 24% (11) | 0% (0) |

- **Em MCS 3, 60 e 120 fps têm quase o mesmo alcance.** A diferença de 62% para 85% a 400 m, na tabela anterior, foi em boa parte sorte.
- **Cada quebra custa mais que o quadro perdido:** até o LTR refazer a imagem, estragam-se 5 a 6 quadros (~50 a 80 ms). Por isso 92% de quadros inteiros podem virar bem menos de quadros bons na tela.
- **A potência suposta decide o alcance.** A 400 m, em 120 fps e MCS 3: 14 dBm dão 4% de quadros inteiros, 17 dBm dão 56%, 20 dBm dão 95% e 23 dBm dão 99,9%. O MCS 3 muda de bom para inútil em ~6 dB, o dobro da distância. Os metros da tabela só valem depois de medir o sinal real do EU2.
- **O atraso está no celular, não no rádio.** A 120 fps e 8 Mbps, ~70 dos 84 ms até o PC são câmera e compressor, e ~11 ms são Wi-Fi e ar. Só o compressor do Motorola leva ~41 ms a 120 fps, contra ~20 a 60 fps, e por isso dobrar os quadros só tirou ~7 ms. A 120 fps, o Android informa as etapas em um a cada 4 quadros; o total é medido em todos.

### De onde vem cada número

| Item | Valor | Origem |
|---|---|---|
| Potência | 20 dBm | **HIPÓTESE.** Não é a potência autorizada nem a medida do EU2 |
| Antenas | 4 dBi somando as duas pontas, menos 3 dB de perdas | **ESTIMATIVA** |
| Sinal mínimo | −88 dBm (MCS 0) a −70 dBm (MCS 7) | Pontas: placa irmã BL-M8812CU2, [trecho visto na busca](https://fcc.report/FCC-ID/2AL6KBL-M8812CU2/6541031.pdf), sem abrir o documento. Os do meio são **ESTIMATIVA** |
| Parede de tijolo | 12 dB | **ESTIMATIVA**, faixa de 8 a 15 na [tabela consultada](https://applied-ee.github.io/ee-notebook/docs/radio-rf/propagation/weather-materials-and-environment) |
| Árvore | 20 dB | **ESTIMATIVA**, faixa de 15 a 30, mesma tabela |
| Concreto armado | 25 dB | **ESTIMATIVA**, faixa de 20 a 30, mesma tabela |
| Tempo no ar | duração do pacote em 802.11n mais 30 µs | Conta da norma; os 30 µs dão ~46 Mbps em MCS 7, perto dos 47 a 51 que o devourer publica |
| Fila | 50 ms | **HIPÓTESE.** A fila real do EU2 não foi medida |

**O que ele não simula:** outras redes no mesmo canal, reflexão no chão, direção das antenas, o corpo do drone na frente da antena, dois rádios na estação, o USB e o aquecimento do EU2.

**Teste no PC (OBSERVADO):** `radio/teste/ar-teste.sh` passa o vídeo falso por esse caminho inteiro em cinco situações (perto, longe, bloqueio, árvore e ar cheio). Todo quadro dado como bom saiu idêntico ao original. Depois de um bloqueio total de 2 s, a imagem voltou em menos de 0,1 s.

## Telemetria

**PROPOSTA (22/12/2026):** dois caminhos separados, cada um com o que já tem.

- **Voo** (bateria do drone, GPS, atitude, sinal): controladora → ELRS → NETRUNNER, pela telemetria do próprio ELRS. Não depende do celular. É daí que sai o radar da tela de 3,5″.
  - **Lado do notebook programado (24/12/2026, só com dados simulados):** `pc/crsf.mjs` lê os pacotes no formato público do ELRS ([CRSF](https://github.com/tbs-fpv/tbs-crsf-spec)), conferido com pacotes dos testes do Betaflight 4.5. `pc/voo.mjs` calcula tensão por célula, distância e direção a partir de onde armou, para onde anda e tempo de voo.
  - Avisos: bateria abaixo de 3,5 V por célula por 3 s (volte) e de 3,3 V (pouse), que são os limites de fábrica do Betaflight; controle sem sinal; controle abaixo de 50%, valor de partida. Sem ter visto o drone parado antes de armar, a distância não aparece.
  - **Versões do Betaflight (26/12/2026, lido no código publicado; testado só com dados simulados):** o leitor entende da 4.5.5 à 2026.12.2. Da 2025.12 em diante, o modo de um drone desarmado termina em `*`, `!` ou `?`. Da 2026.6 em diante, a altura do pacote de GPS é a do mar. A estação usa a do barômetro ou, sem ele, desconta a do ponto de decolagem.
  - **ArduPilot (4.7.3, lido no código):** os pacotes são os mesmos, e bateria, posição e altura aparecem. Para a estação saber se os motores estão ligados, é preciso somar 4096 em `RC_OPTIONS`. Os nomes dos modos aparecem como o ArduPilot os manda, e o Diário só aceita a caixa-preta do Betaflight.
  - **Direção do drone (29/12/2026, lida no código publicado do Betaflight; testada só com dados simulados):** o pacote de atitude (0x1E) traz para onde o nariz aponta. Precisa da bússola calibrada e da correção `mag_declination`, que vem em zero.
  - **HIPÓTESE:** o rádio para de mandar o pacote de sinal quando perde o drone. A tela trata 1,5 s sem ele como sem sinal. Falta conferir na placa, junto com a entrada pela serial USB.
- **Celular** (gravação, temperatura, folga térmica, espaço livre): pelo SPC1.
- O Linux da maleta junta os dois na tela do vídeo.
- **Diário de voo (26/12/2026, só com dados simulados):** a estação guarda sozinha cada voo, e a ficha é preenchida depois do pouso. Junta o vídeo do celular e a caixa-preta da controladora, copiados por cabo. "Rever o voo" toca o vídeo junto com o mapa e a altura; o encaixe usa o relógio da câmera, anotado pela estação durante o voo. [Como usar](../software/spectre-diario/README.md).
- **Adiado:** OSD da Betaflight pelo vídeo (MSP), que exigiria ligar a controladora ao celular por um hub USB e um adaptador serial. Fica para depois de o básico voar.

## USB e alimentação do EU2

- O EU2 é o **único** aparelho no USB do celular. O botão "Verificar o rádio USB" do app confere se ele aparece em USB 2.0 de alta velocidade (saídas de 512 bytes).
- **Alimentação (PROPOSTA, a medir):** o EU2 sai do regulador de 5 V do drone, não do celular ([03-video.md](03-video.md#ligação-do-eu2-no-celular-proposta-22-12-2026)). **Cuidado:** em modo host o celular também põe 5 V no VBUS. Dois 5 V ligados juntos brigam. **PROPOSTA:** o VBUS do celular não vai ao 5 V do regulador; só D+, D−, GND e o resistor que avisa "sou acessório" no CC. **HIPÓTESE:** o celular aceita ser host assim. Medir antes de ligar o rádio.
- **OBSERVADO na ROM:** o firmware de energia desliga o OTG quando o conector USB esquenta (`Anti_Burn_Detect`). Manter o conector longe do dissipador.

## Energia e temperatura

- **Alimentação do celular (HIPÓTESE da ROM):** pela plaquinha de proteção da bateria, que fica, porque o medidor de carga e a autenticação da bateria estão nela. **No bootloader (leitura do ABL pelo Crabby, 22/12/2026):** basta o protocolo de carga ler a tensão acima do limite (~3,2 V no caminho antigo) ou não achar bateria, e as duas coisas deixam ligar. O regulador de ~4 V passa nessa etapa. A autenticação da bateria é outra camada, no Android e no ADSP, e continua sendo **o risco** (HIPÓTESE). A queda de tensão nos picos corta CPU e GPU (BCL): o regulador de ~4 V precisa segurar os picos. Consumo: **não medido**. Medir no aparelho inteiro, com o app, e depois na bancada.
- **Temperatura:** o perfil térmico da Xiaomi é escolhido pelo app em primeiro plano, e os limites são criptografados. **29/12/2026, OBSERVADO na ROM:** nos perfis de câmera e de 4K, o corte dos núcleos rápidos começa em 37 °C e aumenta até 48 °C; os avisos do sistema vão de 45 a 53 °C. A temperatura usada é uma conta com vários sensores da placa, feita para o celular fechado: sem a carcaça, pode errar. Qual perfil vale para o nosso app, falta ver. O app manda `termico` e `folga` à estação a cada 500 ms.
- **PROPOSTA de prioridade quando esquentar:** primeiro a gravação cai (4K60 → 4K30 → para) e só depois o vídeo de pilotar (120 → 60 fps). Não implementado; definir os limites depois de medir.

## Operação sem tela

- **Partida do sistema sem o painel:** estudo da ROM em 22/12/2026 (fora do Git). **HIPÓTESE:** o sistema sobe com um painel de referência e uma DSI vazia, com risco de ciclo de "recuperação" da tela pela verificação de ESD. Correção possível só com root (nível 1). Confirmar pelo log com o aparelho desmontado.
  - **Reforçado pela leitura do ABL feita pelo Crabby (22/12/2026):** sem painel, o UEFI não trava. Com o pino LCD_ID solto, escolhe o painel de referência; se a tela não responder, entra no modo de desenho por software (1080 × 1920). Nos dois casos, o parâmetro da tela que vai para o kernel sai vazio: o ABL o zera quando o painel não foi dado como válido ou quando a partida da tela falhou. O kernel fica com o painel padrão da árvore (o de referência). O risco que sobra é o do kernel (verificação de ESD em ciclo).
- **Câmera sem tela:** o Android só libera a câmera a um app em primeiro plano ou a um serviço em primeiro plano do tipo câmera. **PROPOSTA, sem root:**
  1. o app do drone como tela inicial (launcher), ligado pelo ADB só no drone, para estar sempre na frente depois da partida;
  2. tela "ligada" pelo app (manter acesa), sem bloqueio de tela, tempo de desligar no máximo;
  3. serviço em primeiro plano do tipo câmera como reserva;
  4. o app se reabre se a câmera ou o USB cair.
  **Programado em 23/12/2026; compila e as decisões passaram no PC. Em 26/12/2026, abrir e começar o vídeo sozinho funcionou num Android virtual; num celular, ainda não rodou:**
  - **Modo drone (1 e 2):** botão no app, desligado de fábrica. O app vira a tela inicial, o Android o abre ao ligar e o reabre se cair, e o vídeo começa em 5 s com os últimos ajustes. **Com `radio` nos ajustes, ele transmite sozinho ao ligar: antenas sempre no lugar.** Exige celular sem senha de bloqueio.
  - **Religar (4):** `Vigia.java`. Dois segundos sem quadro novo, ou aviso de queda da câmera, do compressor ou do rádio, e o app religa o vídeo, com esperas crescentes. Depois de 6 tentativas seguidas, no modo drone, reinicia o app. A gravação tem um vigia próprio e não derruba o vídeo de pilotar. Se o app cair gravando, volta a gravar se faz menos de 1 min.
  - **Permissão do rádio USB:** o app se oferece para abrir quando o EU2 é ligado. **HIPÓTESE:** marcando "sempre" uma vez, com a tela, a permissão fica e não é pedida de novo.
  - O item 3 (serviço em primeiro plano) continua só como reserva.
- **Ligar quando entra energia:** pela leitura do ABL feita pelo Crabby, `oem off-mode-charge` **funciona com o bootloader travado** e grava a escolha na configuração permanente do bootloader. Então a partida automática **não depende do desbloqueio** (nível 0). **`0` = liga direto quando entra energia; `1` = fica na tela de carga, sem subir o Android.** O `oem device-info` mostra o valor atual como "Charger screen enabled" (true = 1, false = 0). **PROPOSTA:** usar só na fase S4, com o aparelho já na bancada, depois de anotar esse valor (para desfazer com o mesmo comando e o valor anotado) e com autorização do autor. PENDENTE FÍSICO.
- **Não usar:** `oem uart-enable` (grava configuração permanente e reinicia; não há UART acessível no plano), `oem enable/disable-charger-screen` (mesma configuração do `off-mode-charge`) e `oem uefilog save` (grava os logs numa partição de log do UEFI). O `oem uefilog` **sem** `save` só lê e manda os logs pelo USB.

## Falhas e o que acontece

| Falha | Efeito | Resposta |
|---|---|---|
| Celular trava, reinicia ou fica sem energia | Sem vídeo; perde os últimos ~10 s da gravação | Controle segue pelo ELRS; pouso à vista |
| Enlace de vídeo cai | Sem vídeo e sem estado do celular | Gravação continua; a estação mostra "SEM ESTADO" |
| Câmera de filmar não abre junto com a de pilotar | Sem gravação | Erro volta à estação; o vídeo de pilotar continua |
| Celular esquenta | Sistema reduz frequência | Gravação cai antes do vídeo de pilotar (PROPOSTA) |
| EU2 some do USB, câmera ou compressor cai | Sem vídeo por alguns segundos | App religa sozinho (programado, falta provar no celular) |
| Memória do celular quase cheia (300 MB) | Gravação para, com o último pedaço salvo | Estação mostra "NÃO ESTÁ GRAVANDO: sem_espaco"; o vídeo continua |

## Roteiro do sistema do celular

| Fase | Entrega | Critério | Estado |
|---|---|---|---|
| S0 | Leitura offline, modelo de atraso, app de teste, canal de comandos | Compila; testes do PC aprovados | **Feito (22/12/2026)**, sem aparelho |
| S1 | Aparelho inteiro, sem desbloqueio | Inventário (passos 0, 0b, 0c); atraso pelo Wi-Fi por etapa; lotes; duas câmeras juntas; gravação por comando; temperatura em 10 min | PENDENTE: [ficha de chegada](../tests/celular-12pro-chegada.md) |
| S2 | EU2 pelo devourer | Rádio aparece em alta velocidade; vídeo chega a outro EU2 na bancada, com antenas | Código pronto e testado no PC com rádio falso (23/12/2026); falta o aparelho, o EU2 e as antenas |
| S3 | Medidor de LED | Atraso total com resolução de 1 ms | PENDENTE: S3 e peças |
| S4 | Aparelho desmontado, sem tela, na bancada | Partida sem tela e automática, alimentação pelo regulador, temperatura com dissipador | PENDENTE: bancada de energia segura. Lado do bootloader respondido pelo Crabby (22/12/2026) |
| S5 | Root (nível 1) | Modo de 120 fps sem recorte; estabilizador; frequência fixa. Primeiro por `fastboot boot` (imagem temporária, sem gravar) | PENDENTE: desbloqueio, que apaga o celular; só depois de S1 |
| S6 | Integração na NETRUNNER | Vídeo, SPC1 e telemetria do ELRS na tela da maleta | PENDENTE |

## Respostas do Crabby sobre o bootloader (22/12/2026)

O autor repassou as respostas do Crabby às perguntas desta frente. Ele leu o código do ABL da ROM; **ninguém conferiu no aparelho ainda** (PENDENTE FÍSICO). Os detalhes de endereço e função ficam fora do Git.

| Pergunta | Resposta do Crabby | Consequência aqui |
|---|---|---|
| Estado esperado | Bootloader **travado**: `getvar unlocked` = `no`; `oem device-info` com "unlocked: false" e "Verity mode: true"; no Android, estado de boot verificado "green" | Conferir na chegada, só lendo ([ficha](../tests/celular-12pro-chegada.md)) |
| Desbloqueio | Caminho oficial (Mi Unlock + conta Mi, depois `flashing unlock`). Apaga os dados do usuário. A permissão de desbloqueio vem de um byte da partição de proteção contra roubo; conferir com `flashing get_unlock_ability` | S1 inteira antes do desbloqueio, como já planejado |
| Anti-rollback | Índice 1 nas imagens da Xiaomi, esperado `getvar anti` = 1 | Igual à leitura da ROM de 22/12/2026 |
| Comandos `oem` travado | `device-info` só lê. `off-mode-charge`, `enable/disable-charger-screen` e `uart-enable` funcionam travados e **gravam configuração permanente** (o `uart-enable` reinicia). `off-mode-charge 0` liga direto; `1` fica na tela de carga. `uefilog` sem `save` só lê; com `save` grava | Partida automática possível no nível 0; ver [Operação sem tela](#operação-sem-tela) |
| Bateria no bootloader | Passa com tensão acima do limite (~3,2 V) ou sem bateria detectada; sem o protocolo de carga, também passa | O regulador de ~4 V basta para o bootloader; a autenticação no Android continua em aberto |
| Tela | Pino LCD_ID solto → painel de referência; sem resposta da tela → desenho por software, sem travar; parâmetro da tela vazio para o kernel | O risco fica no kernel (ESD), não no bootloader |
| `fastboot boot` | Só destravado; carrega a imagem sem gravar partição. A linha de comando do cabeçalho da imagem vem primeiro e o ABL acrescenta a dele depois. Sem painel, o parâmetro da tela do ABL sai vazio e não é acrescentado | Root e ajustes testados primeiro em imagem temporária; a correção da tela pela linha de comando funciona sem gravar (abaixo) |
| Verificação do vendor/odm | Destravado, o ABL segue a partida mesmo se a verificação falhar (estado "orange") | Sobrepor arquivos de câmera pelo Magisk não trava a partida |

**Respostas às três perguntas seguintes (Crabby, 22/12/2026; OBSERVADO no código do ABL e do UEFI, nada executado):**

1. **Tela pela linha de comando, sem gravar partição:** o `boot` da ROM tem linha de comando vazia. Numa imagem temporária com `msm_drm.dsi_display0=<painel simulado>:` no cabeçalho, carregada por `fastboot boot`, esse parâmetro é o **único** quando não há painel, porque o do ABL sai vazio. **Atenção:** com a tela ainda ligada, o ABL acrescenta o painel real depois, e o último costuma valer (HIPÓTESE forte). Então o teste faz sentido só com o aparelho desmontado. O nome do nó simulado ainda precisa ser conferido na árvore do aparelho. PENDENTE FÍSICO.
2. **`off-mode-charge`:** `0` liga direto; `1` fica na tela de carga. O valor atual aparece no `oem device-info` como "Charger screen enabled". Desfazer = voltar ao valor anotado.
3. **`uefilog`:** sem `save`, só lê e manda os logs pelo USB. Com `save`, grava numa partição de log do UEFI: não usar. Os logs podem trazer número de série e IMEI: ficam só em `local/logs/`, revisados antes de qualquer cópia.
