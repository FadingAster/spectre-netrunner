/* Lista de documentos que o visualizador (doc.html) pode abrir.
   Somente arquivos desta lista são carregados (lista de permissão).
   Ao criar um novo documento em docs/, acrescente-o aqui e rode
   `node scripts/check-site.mjs`, que acusa documentos ausentes. */
(function (root) {
  root.NR_DOCS = [
    { key: "readme", path: "README.md", title: "README", sub: "Visão geral, estado e convenção de evidência" },
    { key: "agents", path: "AGENTS.md", title: "AGENTS", sub: "Contexto permanente e regras para agentes" },
    { key: "01-drone", path: "docs/01-drone.md", title: "01 — Aeronave Spectre", sub: "Objetivos, componentes, energia, peso" },
    { key: "02-netrunner", path: "docs/02-netrunner.md", title: "02 — NETRUNNER V1", sub: "Arquitetura, interfaces, RF, alimentação" },
    { key: "03-video", path: "docs/03-video.md", title: "03 — Vídeo digital", sub: "OpenIPC, WFB-ng, EU2, IMX335, iPhone" },
    { key: "04-fh8810-lab", path: "docs/04-fh8810-lab.md", title: "04 — FH8810-Lab", sub: "Hardware, firmware, rede, API" },
    { key: "05-inventario-orcamento", path: "docs/05-inventario-orcamento.md", title: "05 — Inventário e orçamento", sub: "Compras, carrinhos, valores e pendências" },
    { key: "06-roadmap-testes", path: "docs/06-roadmap-testes.md", title: "06 — Roadmap e testes", sub: "Fases, critérios de validação, riscos" },
    { key: "07-decisoes", path: "docs/07-decisoes.md", title: "07 — Histórico de decisões", sub: "Decisões, mudanças e hipóteses" },
    { key: "08-site-github", path: "docs/08-site-github.md", title: "08 — Site GitHub", sub: "Briefing da página pública" },
    { key: "09-spectre-sistema-embarcado", path: "docs/09-spectre-sistema-embarcado.md", title: "09 — Sistema embarcado do Spectre", sub: "Celular, atraso, comandos e NETRUNNER" },
    { key: "prompt-codex", path: "PROMPT_CODEX.md", title: "PROMPT_CODEX", sub: "Instrução inicial de criação do repositório" },
    { key: "changelog", path: "CHANGELOG.md", title: "CHANGELOG", sub: "Mudanças do repositório e do site" }
  ];
})(typeof window !== "undefined" ? window : globalThis);
