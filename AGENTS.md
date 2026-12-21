# AGENTS.md — contexto permanente do projeto FPV / NETRUNNER

## Missão

Atue como engenheiro de sistemas embarcados, RF, software, eletrônica e documentação. Este projeto já existe; não reinicie decisões sem explicar por quê. Leia README.md e docs/ antes de executar tarefas. O usuário é o proprietário do hardware de bancada. Priorize baixo custo, peças já adquiridas, aprendizado técnico e desenvolvimento incremental.

## Regras

- Separe resultado observado, decisão, estimativa, hipótese e proposta. Nunca invente benchmarks, compras, logs, pinagens, licenças, fotos ou resultados.
- Preserve arquitetura modular; controle de voo deve funcionar independentemente do computador Linux de vídeo. Não substituir componentes selecionados automaticamente.
- Não publique credenciais, IPs locais reais, CID/QR/serial do dispositivo, informações pessoais, dumps de firmware proprietário ou fotos que exponham identificadores. Use exemplos fictícios de rede nos conteúdos públicos e revise arquivos antes do commit. Não atribua licença ao firmware de terceiros.
- Antes de criar ou publicar repositório remoto, confira a conta/repositório de destino, visibilidade e autorização do usuário. Não confunda criar arquivos locais com publicação efetiva.
- Para investigação do FH8810, limite-se à câmera de propriedade do usuário. Comece com consultas não destrutivas; não faça brute force, não altere firmware, partições, bootloader, rede ou configurações persistentes sem autorização. Faça backup verificável antes de qualquer intervenção de escrita. Não usar firmware de outra revisão por similaridade.
- O cabo de alimentação artesanal atual funcionou, mas as emendas expostas, tensão nominal/polaridade da entrada não verificadas instrumentalmente e trava FFC quebrada são pendências de bancada. Não orientar novos testes energizados até adequar isolamento e confirmar alimentação. Não conectar UART antes de confirmar níveis lógicos. Não abrir fontes ligadas à rede elétrica.
- Não tratar antenas ou módulos RF como intercambiáveis sem verificar faixa, conector, impedância, alimentação, host, driver e regulamentação. Não emitir RF sem antena/carga adequada; não assumir que 27 dBm é potência autorizada.
- Não prometer voo a 1–3 km, autonomia >14 min ou massa <250 g. São metas. Validar requisitos legais aplicáveis antes de operar, respeitando VLOS e as autorizações necessárias. Não declarar isenção automática por massa.
- Preservar a configuração original e registrar comandos e saídas com data, sem segredos. Não publicar dados locais; use `.gitignore` e sanitização de logs. Não inventar referências de documentação externa.

## Prioridade imediata

1. Construir a documentação e página GitHub (ver PROMPT_CODEX.md e docs/08-site-github.md). *(15/12/2026: estrutura local e site criados; faltam revisão do autor, primeiro commit e publicação remota — ver "Estado do repositório" abaixo.)*
2. Continuar compras graduais da aeronave e a fonte de bancada, conforme orçamento.
3. FPV: **Xiaomi 12 Pro** (placa e câmeras, para pilotar e filmar) + BL-M8812EU2, selecionado em 20/12/2026; o celular foi comprado em 21/12/2026 e aguarda entrega (o EU2 ainda não); ver `docs/03-video.md`. Plano B: MC800S (SSC338Q + IMX415) com OpenIPC/WFB-ng. Não cortar o frame da rev. K, cujo nariz é para a MC800S. A pesquisa da câmera do iPhone para gravação local continua em paralelo, mas **fora do Spectre por agora** (decisão de 18/12/2026): não reservar espaço, massa nem alimentação para ela no frame. Spectre: fechar os componentes de volume (bateria, placa de vídeo/IMX335/lente, rádio, GPS, regulador) antes de escolher a geometria modular (braços substituíveis, aros removíveis, nariz como módulo).
4. FH8810: bancada didática, sem obrigação de virar câmera de voo. Shell de root pela porta 23 confirmado; backup integral de 8 MiB feito e verificado (em `local/`); firmware analisado offline; sensor SC1145 identificado pelo perfil salvo. Tudo somente leitura. API de vídeo GET confirmada. Próximo: religar o sensor para confirmá-lo fisicamente e obter imagem. Consulte docs/04-fh8810-lab.md.
5. NETRUNNER V1: integrar entrada Xbox, rádio ELRS, energia, interface local e vídeo em fases. Antenna Tracker só depois.

## Layout sugerido para o repositório

Preserve a documentação em `docs/`; acrescente `hardware/`, `firmware/`, `software/`, `scripts/`, `tests/`, `assets/` e diretórios locais ignorados pelo Git para capturas e backups. A tecnologia do site fica a critério do Codex, desde que simples, estática, responsiva, reproduzível e documentada.

## Estado do repositório (atualizado em 15/12/2026)

- O layout acima foi implementado. A estrutura completa e os comandos estão no README.md, seções "Estrutura do repositório" e "Site".
- Fonte de verdade: `README.md`, `AGENTS.md` e `docs/*.md`. O dossiê consolidado que os originou está em `docs/arquivo/`, somente leitura.
- Site: HTML/CSS/JS puros, sem dependências nem build. `index.html` resume os documentos; `doc.html?f=<chave>` renderiza os Markdown (lista de permissão em `site/js/manifest.js`). Publicação prevista: GitHub Pages "deploy from branch", `main`, `/ (root)`, com `.nojekyll`.
- Preview: `node scripts/serve.mjs`. Verificação (links, âncoras, manifesto, privacidade): `node scripts/check-site.mjs`.
- **Não publicar (decisão do autor, 19/12/2026):** o desenho do painel e o acabamento externo da maleta NETRUNNER. Ficam em `local/netrunner/`; não descrever em `docs/`, site, CHANGELOG nem mensagens de commit.
- Área privada `local/` (capturas, backups, logs) é ignorada pelo Git e bloqueada no servidor local.
- **Nomes:** a aeronave se chama **Spectre**; **NETRUNNER** é a estação terrestre. Não usar um nome pelo outro.
- **Decisões de publicação (15/12/2026):** repositório público; sem licença por ora (todos os direitos reservados); valores do orçamento podem aparecer no site.
- **Publicado (15/12/2026):** repositório público https://github.com/FadingAster/spectre-netrunner (branch `main`), site https://fadingaster.github.io/spectre-netrunner/ (GitHub Pages, deploy from branch, `/` root). Os commits usam o e-mail *noreply* do GitHub configurado só neste repositório; não trocar pelo e-mail pessoal.
- Cada push em `main` republica o site. Rodar `node scripts/check-site.mjs` e revisar o diff antes de qualquer push.
- CI: o workflow `Verificar site` roda `check-site.mjs` a cada push (aba Actions). O token do `gh` tem a permissão `workflow` desde 15/12/2026.

## Ferramentas: onde rodar (decisão do autor, 21/12/2026)

Usar o que já está instalado; entre Windows e WSL, escolher o que gasta menos.

- **WSL (Ubuntu-24.04):** análise de arquivos e firmware — `python3` (rodar com `-I` sobre arquivos baixados), `java`, `binwalk`, `simg2img`, `ffmpeg`, `git` e o plugin de CAD. Chamar por um script `.sh`, não com `$VARIÁVEIS` dentro de `bash -c`.
- **Windows:** o que usa USB ou o site — `adb` oficial do Google em `%USERPROFILE%\ferramentas\platform-tools` (o WSL não enxerga USB sem configuração extra), `node`, `gh`, PowerShell e KiCad.
- Downloads de terceiros vão para uma pasta nova e vazia; arquivos proprietários (firmware, arquivos de câmera) ficam só em `local/`.

## Manutenção da documentação e do site

1. Descoberta confirmada → atualizar primeiro o Markdown em `docs/` com data e nível de evidência (CONFIRMADO, COMPRADO/REGISTRADO, SELECIONADO, HIPÓTESE, PROPOSTA, ADIADO). Não apagar o histórico; marcar o que foi superado.
2. Atualizar a seção correspondente do `index.html`, mantendo as etiquetas `.tag` coerentes com a convenção. Meta nunca recebe etiqueta de resultado.
3. Decisão técnica → `docs/07-decisoes.md`. Mudança no repositório ou no site → `CHANGELOG.md`.
4. Documento novo em `docs/` → registrar em `site/js/manifest.js`.
5. Antes de qualquer commit: rodar `node scripts/check-site.mjs` **e** revisar manualmente o diff em busca de IP real, credenciais, serial/QR/CID/MAC, dados pessoais e firmware proprietário.
6. Registros de teste: usar `tests/modelo-registro-de-teste.md`; saídas brutas ficam em `local/logs/`.

## Registro de sessões

| Data | Sessão | Resultado |
|---|---|---|
| 15/12/2026 | Criação do repositório local e do site | Dossiê dividido nos arquivos de origem, sem alteração de conteúdo; site estático, scripts, CI, `.gitignore` e pastas técnicas criados. Nenhuma investigação física da câmera foi feita nesta sessão, e nada foi publicado. |
| 15/12/2026 | FH8810: Telnet e API | Login de shell na porta 23 confirmado (sem credenciais enviadas); interface web e API mapeadas; RTSP 8554, DEV_MANAGE 6688 e FLV 1234 abertas; vários GETs respondem sem autenticação. Ferramenta somente leitura `software/fh8810/fh8810.mjs`. Bancada seguiu com emendas expostas, por decisão do autor. |
| 15/12/2026 | Decisões de nome e publicação | Aeronave nomeada Spectre; site renomeado para Spectre / NETRUNNER; repositório público sem licença; detalhe pessoal do iPhone removido dos arquivos públicos (original guardado em `local/`, fora do Git); orçamento mantido visível. |
| 15/12/2026 | FH8810: arquitetura de software | Análise estática offline: rootfs = initramfs no kernel (BusyBox + uClibc 0.9.32.1); `apollo` (app principal) estava UPX-packed, desempacotado. Pipeline Sensor SC1145→VI→ISP→VPSS→VENC(H.264)→RTSP/nuvem mapeado pela API do SDK Fullhan; RTSP é servidor próprio; ONVIF e nuvem ICHANO presentes. Sensor i²c-0 @0x30 reg16; Wi-Fi rtl8189etv+wpa_supplicant. Cross-compile alvo ARMv6/uClibc 0.9.32.1. Workspace de Ghidra e binários proprietários só em `local/ghidra/`. Nada regravado; nada publicado remotamente. |
| 15/12/2026 | FH8810: shell, backup e análise de firmware | Login de root na 23 confirmado; inventário somente leitura (Linux 3.0.8/ARMv6, mapa de flash, serviços, drivers). Backup integral de 8 MiB verificado byte a byte (6/6 md5 == dispositivo), em `local/` fora do Git. Análise offline (binwalk/7z/jefferson): sensor **SC1145** confirmado pelo perfil salvo; identidade AJ0006/FH8810/SDK FH881X V2.0. Firmware de referência AJ0186 baixado e analisado offline, **não instalado** (SoC FH8812 ≠ FH8810 → incompatível). Credenciais Wi-Fi/IDs de nuvem/UUID encontrados no JFFS2 mantidos só em `local/`, redigidos. Nenhuma escrita no dispositivo. |
| 16–18/12/2026 | Spectre: planejamento com o Codex | Frame próprio, meta flexível de 250 g, aros, suporte de câmera, estudos de posicionamento e geometrias (`hardware/drone/`), conferência de pedidos e carrinho. Commit local em 18/12, revisado antes. |
| 18/12/2026 | Spectre: escopo, componentes e geometria (Claude Code) | iPhone/gravador adiados no Spectre; modularidade (braços substituíveis, aros removíveis, nariz como módulo); selecionados GM10 Nano V3.1, BL-M8812EU2 e MC800S (SSC338Q + IMX415, 12 V, lente 2,8 mm); Ascent Lite descartado; `scripts/spectre-geometria.mjs` criado; geometria **Wide X** escolhida. Somente documentação; commits locais, sem push. Próximo: medir a MC800S e detalhar juntas dos braços e fixação dos aros. |
| 18/12/2026 | Spectre: modelo 3D rev. A (Claude Code + plugin Physical Engineering no WSL) | Plugin confirmado funcionando. Decisões do autor: sensor da MC800S separado por flat, braço entre placas, aros retirados pela massa (~44 g estimados). Receita em `hardware/drone/cad/spectre-rev-a/`, saídas em `local/cad/`. Wide X sem aros com R = 80,7 mm; 39 verificações aprovadas depois de estreitar a placa superior. Lente de 2,1 mm mostraria hélices nas bordas. Bateria em cima mantida pelo autor (CG estimado ~2,5 mm acima das hélices com a LiPo). Projeto otimizado para manobras com a LiPo; Li-ion só para exploração ocasional na mesma baia, sem mudar o frame. Commit local e7b1e26. Em seguida, rev. B (esqueleto: junta M3, furação, espaçadores, alívios), depois com folga de 6 mm entre hélices (R = 83,3 mm) e 2 calços a mais: 65 verificações, estrutura ~67 g estimados. Commit local 1133327. Estimativa de queda (`scripts/spectre-queda.mjs`): a junta da rev. B rompia antes do braço. Rev. C: placa de fixação de 2,5 mm, batente central com linguetas de 8 mm, parafuso externo a 43 mm; 70 verificações, estrutura ~78,7 g estimados. Visual cyberpunk combinado para depois da rev. C. Somente CAD de estudo; nada publicado. Commit local fac35de. Rev. D: nariz no padrão FPV micro 19 mm (0–50°), lente de 2,1 mm de referência com `scripts/spectre-visao.mjs` (1,8 mm avaliada sem ficha), rasgos de abraçadeira; 74 verificações. Alívio de massa adiado pelo autor. Depois, Cube mantida após comparação com a SpeedyBee F405 AIO V2 e proposta de alimentação do vídeo (reguladores separados do BEC da Cube) e das antenas do EU2. Candidatos de regulador e antenas pesquisados; rev. E com cauda na placa inferior para os reguladores e as antenas (89 verificações; CG estimado ~6 mm para trás). Três andares mantidos; rev. F com o "X" recuado 9 mm (CG estimado centrado, 93 verificações, lente de 2,1 mm sem hélices na imagem). Em 19/12: LiPo de 850 mAh confirmada; alívios de massa adiados até pesar; rev. G com capa modular de TPU e visual cyberpunk (119 verificações). Próximo: pesar as peças quando chegarem e reajustar o recuo, estudo visual cyberpunk e medição da MC800S. |
| 19/12/2026 | Spectre: rev. H e base JeNo (rev. I) (Claude Code) | Rev. H (frame arredondado com alívios, braço afinado verificado pela conta de queda, capa de TPU em 2 metades) parada: o autor adiou a capa e decidiu usar o JeNo 3,5" (WE are FPV, CC BY 4.0) como base, modificando só o necessário. Rev. I lida do DXF original (incluído com crédito em `inputs/`): corpo de 31 mm, espaçadores do meio recuados, furação 26 × 26, cauda, berço do EU2 (sem furação de fixação), câmera fixa a 25°; 91 verificações, estrutura ~54 g estimados, CG centrado com a bateria em y = +16. Folga entre hélices de 5,7 mm (JeNo) em vez de ~6. Somente CAD de estudo; commit local, sem push. Próximo: medir MC800S, EU2 e sensor; pesar e reajustar a bateria. Em seguida, rev. J a pedido do autor: sem cauda, mochila de TPU nos espaçadores traseiros (estilo JeNo) com os dois reguladores em pé e as antenas; MC800S de 38 × 38 mm informada pelo autor, então o corpo de 31 mm continua; 107 verificações, ~3 g a mais que a rev. I. Depois, o autor confirmou a rev. J como formato do frame e pediu os planos para orçamento: pacote em `hardware/drone/fabricacao/spectre-rev-j/`, só para cotação. Ainda em 19/12, a foto da MC800S mostrou sensor de 38 × 38 mm: rev. K com o bloco no nariz de TPU, braços 2,5 mm mais longos, corpo de 20 mm e suporte traseiro pequeno (111 verificações; pacote em `hardware/drone/fabricacao/spectre-rev-k/`, o da rev. J está superado). A seguir: projeto da maleta da NETRUNNER (pedido do autor) e orçamento completo do drone. |
