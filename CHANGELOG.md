# Changelog

Mudanças do **repositório e do site**. O histórico de decisões técnicas do projeto está em [docs/07-decisoes.md](docs/07-decisoes.md).

Formato: data (AAAA-MM-DD), o que mudou e por quê. Não registrar aqui resultados de teste não observados.

## 2026-12-15 — Publicação

- Repositório público criado em https://github.com/FadingAster/spectre-netrunner e GitHub Pages ativado: https://fadingaster.github.io/spectre-netrunner/ (build verificado, sem erros de console).
- O workflow de CI ficou fora do primeiro envio por falta da permissão `workflow` no token do `gh`. Foi enviado no mesmo dia, depois que o autor liberou essa permissão.

## 2026-12-15 — Nome Spectre e decisões de publicação

- Aeronave nomeada **Spectre**. Título do site, cabeçalhos e README passam a `Spectre / NETRUNNER`.
- Detalhe pessoal sobre o iPhone removido de `docs/03-video.md`, do dossiê arquivado e do site. O texto original fica em `local/`, fora do Git.
- Licença: nenhuma por ora (todos os direitos reservados). Repositório será público. Orçamento mantido visível.

## 2026-12-15 — Estrutura inicial do repositório e site

- Dossiê consolidado `NETRUNNER_documentacao_completa.md` dividido nos arquivos de origem (`README.md`, `AGENTS.md`, `PROMPT_CODEX.md`, `docs/01` a `docs/08`) sem alteração de conteúdo; o dossiê original foi preservado em `docs/arquivo/`.
- Site estático para GitHub Pages: `index.html` (página única com seções), `doc.html` (visualizador dos Markdown) e `site/` (CSS/JS próprios, sem dependências). Diagramas SVG próprios com versão textual; espaço reservado rotulado para imagens futuras.
- Ferramentas sem dependências: `scripts/serve.mjs` (pré-visualização local) e `scripts/check-site.mjs` (links, âncoras, manifesto e varredura de privacidade). Workflow `.github/workflows/check-site.yml` roda a verificação em cada push.
- `.gitignore` para dados locais, dumps de firmware, capturas de rede e segredos; área privada `local/`.
- Pastas `hardware/`, `firmware/`, `software/`, `tests/` e `assets/` criadas com README explicando o uso; todas sem conteúdo técnico ainda.
- `README.md` e `AGENTS.md` receberam seções novas sobre estrutura, site e manutenção; o conteúdo original foi mantido.
- Nada foi publicado remotamente: nome do repositório, conta e visibilidade aguardam confirmação do autor.
