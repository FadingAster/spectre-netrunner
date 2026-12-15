# FH8810-Lab — Dossiê integral da câmera recuperada

> Transferência de contexto ao Codex • 15/12/2026.
> **Escopo atual:** suspender site/GitHub Pages. Priorizar a câmera e o desenvolvimento do drone. O repositório Git deve servir como documentação e código, não como objetivo de apresentação.
> Este dossiê reproduz as descobertas registradas até a descoberta da porta 23. Não pressupõe progresso posterior feito no VS Code.

## Objetivo e estado

Câmera IP Wi-Fi PTZ genérica reaproveitada gratuitamente. O objetivo atual é aprender engenharia reversa, APIs, Linux embarcado, firmware, sensores e processamento de vídeo. Não é o transmissor definitivo do drone. Não há vídeo testado, porque o sensor está desconectado. Não há shell confirmado nem backup de flash concluído até este snapshot.

## Hardware

| Item | Informação | Confiança |
|---|---|---|
| Placa principal | YYF100 V1.1 | Leitura visual reportada; V1.3 era hipótese anterior, corrigida |
| SoC | Fullhan FH8810, U4 | Identificado nas fotos |
| CPU / RAM | ARM1176JZF-S, 64 MB DDR2 integrada | Informação de pesquisa anterior, revalidar datasheet |
| Encoder | H.264 por hardware; JPEG citado em datasheet | H.264 confirmado pela API; JPEG não testado |
| Placa óptica | B1731 / LT0135 V1.0 | Marcações reportadas; não são modelo do sensor |
| Sensor | CMOS, modelo e interface desconhecidos | Visível; identificação pendente |
| Memória flash | U5, provável SPI NOR | Modelo e capacidade ainda desconhecidos |
| Ethernet | RJ45, provável IP101GR PHY e LH16111SN magnéticos | Rede testada; CIs a confirmar |
| Wi-Fi | Módulo separado na placa e duas antenas | Chipset ainda desconhecido |
| UART | TX0/RX0, TX1/RX1, GND; marcações 5V e 1V8 | Serigrafia reportada; níveis UART não medidos |
| microSD | Slot presente | Armazenamento não testado |
| Periféricos | Motores pan/tilt, alto-falante, IR, lente e filtro IR-CUT, flex, conectores | Reaproveitáveis, funcionamento individual não testado |

A trava do conector FFC/FPC do sensor quebrou nas extremidades. Guardada separadamente; não colar nem forçar. Avaliar substituição/reparo apropriado antes de restaurar imagem.

## Alimentação e experimento de bancada

Fonte original não localizada. Placas/câmeras semelhantes e serigrafia indicavam 5 V; entrada nominal e polaridade do conector ainda não verificadas instrumentalmente. Foram encontradas fontes de 9 V/1 A, 12 V/3 A, 12 V/2 A e 6 V/450 mA. Apenas o plugue da fonte de 6 V encaixou; sua fonte NÃO foi usada para energizar a placa.

O usuário fabricou um cabo USB-A para plugue DC usando carregador USB 5 V/3 A e pedaço do cabo da fonte de 6 V. Um controle de ar-condicionado alimentado por pilhas, com interrupção de um contato por papel, serviu como teste de continuidade improvisado dos cabos desconectados. O teste indicou fio tracejado do plugue = centro, fio inscrito = contato externo. No cabo USB, rosa e branco foram associados respectivamente ao VBUS e GND pela orientação dos contatos adotada durante o teste. Não foi feita medição independente de tensão. A primeira solda do usuário permitiu o funcionamento da placa: LED vermelho constante, Ethernet, ping e HTTP. Isso não certifica a qualidade do cabo nem a alimentação nominal.

**Pendência de segurança:** emendas sem isolamento adequado, cabo fino e ausência de multímetro. Não repetir energização antes de corrigir essas condições e verificar alimentação. Não conectar UART sem identificar nível lógico. Não abrir fontes de rede elétrica. Não afirmar que o cabo está seguro só porque funcionou.

## Rede e firmware

- Notebook Windows com WSL; sem Ethernet física. Placa conectada ao roteador por RJ45; notebook acessa via Wi-Fi. PC principal desligado durante limpeza.
- Roteador apresentou dispositivo Ethernet, confirmado funcional pela interface HD-IPC. Use `CAMERA_IP` nos scripts e forneça o IP real apenas na conversa privada do Codex ou variável local ignorada pelo Git. Confirme na lista DHCP se o endereço foi alterado. Não publique IPs locais ou credenciais.
- Ping: 4 enviados, 4 recebidos, 0% perda; mínimo 3 ms, máximo 8 ms, média informada 4 ms, TTL 64 (compatível com Linux, não prova do OS). Isso mede rede, não latência de vídeo.
- Acesso administrativo web confirmado com credenciais padrão conhecidas pelo usuário; não incluí-las no site, logs públicos ou Git.
- Firmware HD-IPC `v170825.1030`, provável data 25/08/2017 10:30 pelo formato, não confirmada. Interface copyright 2015–2017. Ecossistema LiveYes provável.
- Sensor, motores, alto-falante, IR desconectados; antenas mantidas conectadas no teste. Firmware inicializa sem sensor.

### Portas TCP observadas

| Porta | Conexão | Interpretação |
|---:|---|---|
| 22 | Não | SSH não observado |
| 23 | Sim | Telnet provável; handshake e autenticação ainda não testados |
| 80 | Sim | HTTP confirmado |
| 443 | Sim | HTTPS possível; protocolo não testado |
| 554 | Não | RTSP nessa porta não observado; não prova ausência de RTSP |
| 8000 | Não | Serviço não observado |
| 8080 | Não | Serviço não observado |
| 8899 | Não | Serviço não observado; ONVIF ainda não descartado |

Manter a câmera em rede local isolada, sem exposição à internet; firmware antigo, Telnet provável e consultas sem autenticação são riscos.

## API PSIA/YG descoberta pelo DevTools

A aba Network, filtro Fetch/XHR, revelou `capabilities`, `VideoAudio.xml`, `0`, `Network.xml`, `interfacesByuserIP` e `PPPoE` (404 observado). Os nomes não confirmam métodos ou URLs completos além dos testados.

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/PSIA/YG/videoSetting/0` | 200 OK, configuração Main Stream |
| GET | `/PSIA/YG/videoSetting/0/capabilities` | 200 OK, capacidades |
| GET | `/PSIA/YG/videoSetting/1` | 200 OK, configuração Substream |
| GET | `/PSIA/YG/videoSetting/1/capabilities` | 200 OK, capacidades |

Consultas via `curl.exe` retornaram XML sem credenciais explícitas. Cabeçalhos observados: `HTTP/1.1 200 OK`, `Connection: keep-alive`, `X-Frame-Options: SAMEORIGIN`. Não foi testado se escritas exigem autenticação. Não confundir API com shell.

### Estado e limites declarados

| Parâmetro | Main (0) | Sub (1) |
|---|---:|---:|
| Resolução atual | 1280×720 | 640×360 |
| Resoluções declaradas | 1280×720, 720×576 (listas pareadas, a confirmar) | 720×576, 720×480, 640×480, 640×360, 528×384, 352×288, 352×240 (listas pareadas, a confirmar) |
| FPS atual | 15 | 15 |
| FPS permitido | 1–30 | 1–30 |
| Bitrate atual (Kbps) | 800 | 350 |
| Bitrate permitido (Kbps) | 256–8192 | 32–2048 |
| Controle | CBR/VBR | CBR/VBR |
| Qualidade atual e faixa | 5; 0–5 | 5; 0–5 |
| GOP atual e faixa | 50; 1–400 | 50; 1–400 |
| Codec | H.264 apenas | H.264 apenas |

Capacidade declarada, não medição. Perfil experimental proposto: 720p/30 FPS, CBR 2500 Kbps, GOP 10; não foi aplicado. H.265 não listado pelo encoder; transcodificar em terra não reduz banda já transmitida.

### Respostas XML originais (reformatadas, valores preservados)

Main configuração:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth>1280</videoResolutionWidth>
  <videoResolutionHeight>720</videoResolutionHeight>
  <VideoQualityControlType>CBR</VideoQualityControlType>
  <fixedQuality>5</fixedQuality>
  <maxFrameRate>15</maxFrameRate>
  <constantBitRate>800</constantBitRate>
  <videoCodecType>H.264</videoCodecType>
  <GovLength>50</GovLength>
</VideoSetting>
```
Main capacidades:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth opt="1280,720">1280</videoResolutionWidth>
  <videoResolutionHeight opt="720,576">720</videoResolutionHeight>
  <VideoQualityControlType opt="CBR,VBR">CBR</VideoQualityControlType>
  <fixedQuality opt="0,1,2,3,4,5">5</fixedQuality>
  <maxFrameRate min="1" max="30">15</maxFrameRate>
  <constantBitRate min="256" max="8192">800</constantBitRate>
  <videoCodecType opt="H.264">H.264</videoCodecType>
  <GovLength min="1" max="400">50</GovLength>
</VideoSetting>
```
Sub configuração:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth>640</videoResolutionWidth>
  <videoResolutionHeight>360</videoResolutionHeight>
  <VideoQualityControlType>CBR</VideoQualityControlType>
  <fixedQuality>5</fixedQuality>
  <maxFrameRate>15</maxFrameRate>
  <constantBitRate>350</constantBitRate>
  <videoCodecType>H.264</videoCodecType>
  <GovLength>50</GovLength>
</VideoSetting>
```
Sub capacidades:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<VideoSetting version="1.0" xmlns="urn:psialliance-org">
  <videoResolutionWidth opt="720,720,640,640,528,352,352">640</videoResolutionWidth>
  <videoResolutionHeight opt="576,480,480,360,384,288,240">360</videoResolutionHeight>
  <VideoQualityControlType opt="CBR,VBR">CBR</VideoQualityControlType>
  <fixedQuality opt="0,1,2,3,4,5">5</fixedQuality>
  <maxFrameRate min="1" max="30">15</maxFrameRate>
  <constantBitRate min="32" max="2048">350</constantBitRate>
  <videoCodecType opt="H.264">H.264</videoCodecType>
  <GovLength min="1" max="400">50</GovLength>
</VideoSetting>
```

## Continuação técnica

Após adequar a bancada, confirmar serviço da porta 23 e solicitar credenciais autorizadas se necessário. Se houver shell, coletar informações somente leitura: `uname -a`, `/proc/cpuinfo`, `/proc/meminfo`, `/proc/mtd`, `/proc/cmdline`, `mount`, `df -h`, `ps`, `ls -la /`, `ls -la /dev`. Identificar kernel, BusyBox, processos, drivers, flash e bootloader. Não assumir comandos disponíveis. Planejar backup integral e validar hash/tamanho antes de qualquer escrita. Não atualizar firmware nem usar imagem de outra placa. Armazenar backup fora do Git público.

Desenvolvimento futuro: biblioteca própria para consultar capacidades/settings de ambos os canais, explorar protocolo de vídeo e logs, medir latência quando sensor for reparado. Alterações de configurações só após backup e autorização; não adivinhar método PUT/POST. Portar OpenIPC é tarefa avançada, não requisito atual; sem suporte oficial identificado para o FH8810. O agente pode registrar logs, scripts e documentação localmente.

## Referências de investigação (links citados em conversas anteriores; não reabertos neste snapshot)

- https://github.com/OpenIPC/ipctool — ferramenta de identificação de câmeras; compatibilidade FH8810 a verificar.
- https://www.cctvforum.com/topic/51615-fh8810-sc1145-bootstrap-image/ — relato FH8810/SC1145, console e backup; sensor e placa não necessariamente iguais.
- https://github.com/pingumacpenguin/FH86XX_Cameras/wiki — família Fullhan, principalmente FH8616; não prova suporte ao FH8810.
- https://github.com/TFyre/yi-outdoor-1080p-ptz — abordagem em outro SoC Fullhan; não usar firmware diretamente nesta câmera.
- https://github.com/OpenIPC — ecossistema de referência.


## Histórico operacional em ordem cronológica

1. Encontrada uma câmera interna PTZ Wi-Fi genérica, com duas antenas, entrada DC, Ethernet e microSD; fonte original não localizada.
2. Desmontado o cabeçote óptico e identificada a placa B1731/LT0135 V1.0. O sensor foi conservado com sua lente; modelo ainda não confirmado.
3. Desmontada a base. Identificado o FH8810 e a placa YYF100 V1.1; a revisão V1.3 era apenas hipótese de pesquisa.
4. Desconectados os periféricos. Trava do flat do sensor quebrou; manter guardada, sem cola.
5. Construído um cabo artesanal reutilizando a ponta USB-A e plugue cilíndrico compatível; mapeamento feito por continuidade improvisada usando controle de ar-condicionado. LED vermelho constante observado. Cabo precisa de isolamento adequado e confirmação de alimentação antes de novo teste energizado.
6. Notebook sem RJ45 conectado por Wi-Fi; câmera ligada por cabo à LAN do roteador. Tabela ARP inicial não revelou a câmera; painel do roteador identificou dispositivo Ethernet.
7. Ping respondeu 4/4. Porta 80 respondeu. Interface HD-IPC abriu, e o usuário entrou com credenciais administrativas conhecidas. Não registrar senhas no Git.
8. Identificada versão v170825.1030. Página Video/Audio confirmou os canais Main Stream e Substream e H.264.
9. DevTools/Network revelou endpoints. Consultas GET independentes via PowerShell/curl.exe retornaram XML HTTP 200 nos dois canais, com limites declarados.
10. Varredura limitada de oito portas confirmou TCP 23, 80 e 443 disponíveis. **Este é o ponto exato da última investigação no ChatGPT. Ainda não houve handshake Telnet, login de shell, extração, backup, gravação, teste de vídeo ou alteração do encoder comprovados.**

## Contexto do vídeo do drone

- Objetivos: FPV digital, massa reduzida, autonomia, filmagem e latência baixa. H.265 é preferência, não requisito absoluto.
- A solução de referência é OpenIPC + WFB-ng, SigmaStar SSC338Q e Sony IMX335; SSC30KQ/IMX335 também foi avaliado como alternativa econômica. Não há compra confirmada desses módulos neste dossiê.
- A câmera Fullhan é uma plataforma de aprendizado barata, não uma substituição aprovada do SigmaStar. H.264 é suficiente para experimentação inicial.
- O usuário também possui um iPhone antigo, provavelmente 7 Plus, com módulo óptico traseiro. Pretende estudar o módulo reaproveitado antes de comprar o sensor de referência. Sensor, interface, níveis elétricos, alimentação, clock, drivers, ISP, foco e estabilização ainda não identificados. Não presumir compatibilidade com FH8810 nem SigmaStar.
- Câmeras intercambiáveis fisicamente são uma proposta; dois streams do mesmo sensor não equivalem a duas câmeras. Não aprovar duas câmeras instaladas simultaneamente por inferência.
- O EU2 foi selecionado no contexto OpenIPC/WFB-ng, mas não foi validado no FH8810. Não confundir H.264/H.265 (codec), RTSP (protocolo) e WFB-ng (transporte).
- Os motores e engrenagens PTZ serão preservados para um eventual módulo Antenna Tracker da NETRUNNER. Essa expansão foi explicitamente adiada.

## Instruções para execução pelo Codex

1. Leia este arquivo, AGENTS.md e os documentos relacionados a vídeo/FH8810. Se o repositório tiver descobertas posteriores, utilize-as e não sobrescreva o progresso. Pause as tarefas de site.
2. Confirme o ambiente local Windows/WSL e se tem acesso à LAN privada do usuário; use somente o endereço da câmera autorizado pelo usuário. Um ambiente remoto pode não alcançar a LAN. Se a bancada ainda estiver com emendas expostas, mantenha a investigação offline até corrigir a alimentação. Não peça para repetir testes já confirmados sem necessidade.
3. Quando a bancada estiver adequada, confirme o serviço na porta 23 e tente conexão Telnet normal. Se exigir autenticação, solicite as credenciais autorizadas ao operador. Não adivinhe senhas nem faça força bruta. Não exponha Telnet na internet.
4. Se houver acesso autenticado ao shell, faça inventário somente leitura: kernel/CPU, memória, montagens, partições MTD, processos, drivers, executáveis, configurações e serviços de imagem. Comandos sugeridos na seção anterior; adapte ao BusyBox e aos privilégios reais.
5. Antes de qualquer gravação, planeje backup seguro e completo, com permissão do usuário. Identifique partições/capacidades, formato e método de leitura, preserve originais, verifique tamanhos e hashes e mantenha cópia fora do repositório público. Não trate um backup parcial como imagem completa.
6. Investigue a relação entre serviços HTTP/PSIA, processos do ISP, drivers, encoder e transmissão de vídeo; pesquise como identificar o sensor e o Wi-Fi. Analise arquivos extraídos localmente no Ghidra/REA quando apropriado.
7. Crie uma ferramenta local em Python para consultas GET de settings/capabilities dos canais 0/1, com timeouts, parsing de XML, mensagens de erro e logs sanitizados; use variáveis locais para configuração. Não invente endpoints de escrita. Não faça alteração de FPS, bitrate, GOP, rede ou firmware sem aprovação.
8. Restabelecimento da imagem: apenas depois de verificar alimentação e recuperar corretamente o conector FFC. Medir latência sensor-tela, resolução, FPS, bitrate, estabilidade e consumo reais. Não use resultados de ping como latência de vídeo.
9. Registre comandos, saídas, data e evidências, diferenciando fatos observados de hipóteses. Preserve os arquivos existentes. Mantenha logs privados, dumps, credenciais e informações identificáveis fora de commits públicos.
10. Trabalhe no que for possível diretamente; pare para solicitar intervenção física ou aprovação quando necessária. Priorize engenharia reversa e aprendizado com peças disponíveis, sem compras desnecessárias.

**Tarefa imediata:** retomar da descoberta do serviço TCP 23. Se o dispositivo estiver com alimentação adequada e acessível na LAN, confirmar o protocolo Telnet e verificar se há shell autorizado. Caso não haja, investigar offline a documentação e a API sem tentar contornar autenticação. Não desenvolver site.

