# 08 — Briefing para página GitHub

## Entrega desejada

Uma página de apresentação e documentação técnica do projeto FPV + NETRUNNER, construída pelo Codex no VS Code, com repositório organizado e site estático compatível com GitHub Pages. Nome final do repositório e do drone ainda não definidos; **NETRUNNER é o nome da estação**, não necessariamente da aeronave. Use título provisório `Projeto FPV / NETRUNNER` até decisão do usuário. Não criar repositório remoto ou publicar sem confirmar destino e visibilidade.

> **Atualização 15/12/2026 (decisões do usuário):** a aeronave se chama **Spectre** e o título do site passa a ser `Spectre / NETRUNNER`. Repositório **público**. Sem licença por ora (todos os direitos reservados). Valores do orçamento permanecem visíveis. Um detalhe pessoal sobre o iPhone foi removido da documentação pública. Nome do repositório ainda a confirmar.

## Direção visual

Netrunner/cyberpunk técnico, fundo escuro, painéis assimétricos e estética de equipamento de campo, legibilidade acima de decoração. A interface deve ter personalidade, mas sem inventar logotipo, renders, fotos ou identidade definitiva. Diagramas técnicos, estados claros e tabelas responsivas. Sugestão visual (não decisão prévia): acentos âmbar e verde/ciano discretos, coerentes com chave amarela e eletrônica aparente. Priorizar contraste/acessibilidade, layout móvel, navegação por seções.

## Estrutura de conteúdo

- Home: conceito, objetivos, status geral e destaques técnicos com distinção entre metas e resultados.
- Drone: BOM, arquitetura, baterias, massa e autonomia a medir.
- NETRUNNER: controle, energia, layout, display, rádio e módulos futuros.
- Vídeo: OpenIPC, WFB-ng, opções de sensores, modularidade e pesquisa iPhone.
- FH8810 Lab: narrativa do reaproveitamento, primeiras conquistas, API XML e próximos experimentos; sanitizar dados sensíveis.
- Inventário e orçamento: cenários históricos e distinção comprado/carrinho/selecionado; ocultar valores se usuário preferir.
- Roadmap: fases, checklist de testes e changelog datado.
- Documentação: links aos Markdown do repositório.

## Implementação sugerida

Pode ser HTML/CSS/JS puro ou gerador estático simples. Escolher com justificativa; não exigir backend para ler documentação. Se usar Mermaid, garantir fallback textual. Usar caminhos relativos compatíveis com GitHub Pages de projeto e documentar como visualizar localmente, testar e publicar. Não incluir dependências desnecessárias. Não publicar dump de firmware nem credenciais. Imagens conceituais existentes poderão ser adicionadas pelo usuário posteriormente; usar placeholders rotulados ou diagramas próprios baseados nos documentos até que haja arquivos reais. Não copiar material de terceiros sem licença apropriada.

## Critérios de aceitação

- Site carrega localmente e funciona em viewport móvel/desktop.
- Links internos funcionam; sem erros de build ou console relevantes.
- Metas não aparecem como conquistas; exemplos de IP fictícios e credenciais ausentes.
- Não alegar que hardware foi montado, testado em voo, atingiu alcance ou que OpenIPC suporta FH8810.
- README explica estrutura, estágio atual e comandos de preview/deploy. Documentação não é substituída por marketing.
- Preservar AGENTS.md e fontes Markdown. Separar dados locais de conteúdo público.
