# Spectre + NETRUNNER — Projeto FPV

**Snapshot de engenharia: 15/12/2026.** Projeto pessoal, em desenvolvimento, de uma aeronave FPV digital modular e sua estação terrestre, com reaproveitamento de eletrônica e foco em aprendizado. Não é um produto acabado nem um sistema de voo validado.

## Visão geral

- **Spectre (drone)** em planejamento, com frame próprio em CAD para a plataforma de 3,5 polegadas. Projetado para FPV, filmagem e manobras, com 250 g como referência flexível e manobrabilidade como condição para aceitar mais massa.
- **NETRUNNER V1:** estação terrestre modular de estética cyberpunk assimétrica, controle Xbox via USB, rádio ExpressLRS dedicado e expansão de vídeo digital e processamento Linux.
- **FH8810-Lab:** bancada experimental de engenharia reversa de uma câmera IP reaproveitada. Já inicializou e oferece uma API de vídeo HTTP, mas não é a câmera de voo definitiva.
- **Antenna Tracker:** proposta de módulo futuro; fora do escopo imediato.

## Documentação

| Documento | Conteúdo |
|---|---|
| [AGENTS.md](AGENTS.md) | Contexto operacional e regras para o Codex |
| [01 — Plano do Spectre](docs/01-drone.md) | Frame, placas, ligações, disposição física, massa e ordem de montagem |
| [02 — NETRUNNER](docs/02-netrunner.md) | Arquitetura, interfaces, RF, design e alimentação |
| [03 — Sistema de vídeo](docs/03-video.md) | OpenIPC, WFB-ng, EU2, IMX335, iPhone e alternativas |
| [04 — FH8810-Lab](docs/04-fh8810-lab.md) | Hardware, firmware, rede, API e próximos experimentos |
| [05 — Inventário e orçamento](docs/05-inventario-orcamento.md) | Compras, carrinhos, valores e pendências |
| [06 — Roadmap e testes](docs/06-roadmap-testes.md) | Fases, critérios de validação e riscos |
| [07 — Histórico de decisões](docs/07-decisoes.md) | Decisões, mudanças e hipóteses |
| [08 — Site GitHub](docs/08-site-github.md) | Briefing de uma página pública de documentação |
| [PROMPT_CODEX.md](PROMPT_CODEX.md) | Instrução inicial para criar o repositório e site |
| [CHANGELOG.md](CHANGELOG.md) | Mudanças do repositório e do site |
| [docs/arquivo/](docs/arquivo/README.md) | Dossiê consolidado original de 15/12/2026 (somente leitura) |

## Estado resumido

| Subsistema | Estado |
|---|---|
| Aeronave | Frame próprio decidido. Cube G4 e motores no carrinho. Plano de integração em revisão. |
| Controle terrestre | Dois ESP32 e módulo RF selecionados/compras registradas; integração não validada |
| Vídeo digital | IMX335 pretendida para FPV. Arquitetura modular definida, implementação e latência pendentes |
| FH8810 | Alimentação, Ethernet, interface administrativa e consultas HTTP testadas |
| Câmera do iPhone | Segunda câmera pretendida para gravação local. Pesquisa em paralelo, fora do Spectre por agora (18/12/2026) |
| Autonomia, alcance e massa | Metas, sem medições de voo |

## Convenção de evidência

**CONFIRMADO** = decisão expressa ou resultado observado pelo usuário; **COMPRADO/REGISTRADO** = compra relatada ou registrada em resumo anterior, sem necessariamente significar recebido; **SELECIONADO** = peça escolhida, compra não comprovada; **HIPÓTESE** = inferência que precisa de teste; **PROPOSTA** = arquitetura ou ideia sem implementação; **ADIADO** = fora do escopo imediato.

Este snapshot consolida conversas e resumos recuperados em 15/12/2026. Não foi feita auditoria de notas fiscais nem validação independente de datasheets. Nenhuma meta de voo é apresentada como resultado medido. Dados de rede local e credenciais administrativas não devem ser publicados no site.

## Estrutura do repositório

```text
.
├── README.md                 este arquivo
├── AGENTS.md                 contexto permanente para agentes / próximas sessões
├── PROMPT_CODEX.md           instrução inicial de criação do repositório e site
├── CHANGELOG.md              mudanças do repositório e do site
├── docs/                     documentação técnica (FONTE DE VERDADE)
│   ├── 01-drone.md … 08-site-github.md
│   └── arquivo/              dossiê consolidado original, somente leitura
├── index.html                site: página principal (GitHub Pages)
├── doc.html                  site: visualizador dos Markdown de docs/
├── site/                     CSS, JS e ícone do site (sem dependências)
│   ├── css/netrunner.css
│   ├── js/main.js, md.js, doc-viewer.js, manifest.js
│   └── img/favicon.svg
├── assets/                   imagens do projeto (vazio; raw/ é ignorado)
├── hardware/                 esquemas, pinagens e mecânica (estudo do Spectre)
├── firmware/                 firmware próprio e configs (vazio; sem dumps)
├── software/                 ferramentas de apoio (vazio)
├── tests/                    registros de teste + modelo
├── scripts/                  serve.mjs (preview), check-site.mjs (verificação) e spectre-geometria.mjs (estudo de geometria)
├── local/                    área privada: capturas, backups, logs (ignorada)
├── .github/workflows/        CI: roda a verificação a cada push
├── .gitignore
├── .nojekyll                 serve os arquivos como estão no GitHub Pages
└── package.json              atalhos npm, sem dependências
```

## Site

Site estático em HTML, CSS e JavaScript puros, com identidade visual Netrunner (fundo escuro, painéis assimétricos, acentos âmbar e ciano). A página resume `docs/`, separa metas de resultados por etiquetas de evidência e traz diagramas SVG próprios, cada um com versão textual. O `doc.html` renderiza qualquer documento de `docs/` direto do Markdown, sem cópia, então a documentação continua sendo a fonte única.

**Por que essa stack:** não precisa de build, dependências, backend nem conta em serviço externo. Funciona em qualquer navegador, publica direto pelo GitHub Pages "deploy from branch" e qualquer edição é só abrir o arquivo. Geradores como Jekyll, Hugo ou MkDocs exigiriam toolchain e tema sem ganho real para um site deste tamanho. Mermaid não foi incluído no site para evitar dependência de CDN: os blocos Mermaid dos `.md` aparecem como código-fonte rotulado no visualizador, e o GitHub os renderiza graficamente ao abrir o arquivo no repositório.

### Pré-visualizar localmente

Requer Node.js 18 ou superior. Na raiz do repositório:

```bash
node scripts/serve.mjs          # ou: npm run serve
# abrir http://localhost:8000/
```

O `index.html` também abre direto do disco com duplo clique. O `doc.html` precisa do servidor, porque o navegador bloqueia a leitura de arquivos via `file://`. Qualquer outro servidor estático na raiz também serve.

### Verificar antes de cada commit

```bash
node scripts/check-site.mjs     # ou: npm run check
```

O script verifica links internos, âncoras, marcadores SVG, o manifesto do visualizador e cada link dos Markdown. Também procura IPs privados reais, credenciais, e-mails, endereços MAC e arquivos de firmware ou captura fora de `local/`. Sai com erro se encontrar problema. A verificação automática **não substitui** a revisão humana dos arquivos.

### Publicar no GitHub Pages

> **Publicado em 15/12/2026.** Repositório público: https://github.com/FadingAster/spectre-netrunner · Site: https://fadingaster.github.io/spectre-netrunner/

1. Criar o repositório **público** no GitHub (nome a confirmar) e enviar a branch `main`.
2. Em **Settings → Pages → Build and deployment**, escolher **Source: Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O site fica no endereço `https://USUARIO.github.io/REPOSITORIO/` (modelo, não é URL real). Todos os caminhos são relativos, então funciona em subpasta de projeto sem ajuste.
4. O workflow `Verificar site` roda `check-site.mjs` a cada push e não publica nada. Resultado na aba **Actions** do repositório.

Atenção: num repositório **público**, todo arquivo versionado também fica acessível pelo site. Por isso dados locais ficam em `local/` e o `.gitignore` bloqueia dumps, capturas e segredos.

### Manutenção

- Uma descoberta nova vai primeiro para o Markdown correspondente em `docs/`; depois a seção equivalente do `index.html` é atualizada. As duas fontes não devem divergir.
- Documento novo em `docs/` deve ser registrado em `site/js/manifest.js`. O `check-site.mjs` acusa a ausência.
- Mudanças do repositório e do site vão no `CHANGELOG.md`; decisões técnicas vão em `docs/07-decisoes.md`.
- Licença: **nenhuma, por decisão do autor (15/12/2026)**. Sem arquivo de licença, código e documentação ficam com todos os direitos reservados: qualquer pessoa pode ler, mas reutilizar exige permissão do autor. Pode ser revisto depois. Firmware de terceiros nunca recebe licença deste projeto.
