# Spectre rev. H: plano de implementação

> **Para agentes:** use superpowers:executing-plans. Cada passo tem uma caixa (`- [ ]`) para marcar.

**Objetivo:** um frame de carbono mais leve e arredondado (placas e braços afinados) e uma capa em 3 partes com janela para a bateria. Nada pode piorar na queda nem nas folgas.

**Arquitetura:**
- A receita nova `hardware/drone/cad/spectre-rev-h/` é uma cópia da rev. G.
- Só mudam `geometry/build.py`, `assembly.json`, `catalog/parts.csv` e `handoff.md`.
- O builder e o verificador do plugin Physical Engineering rodam no WSL.
- A conta de queda ganha uma seção da rev. H em `scripts/spectre-queda.mjs`.

**Ferramentas:** build123d 0.13 (runtime do plugin no WSL), Node para os scripts e a planta em `planta_png.py`.

**Desenho:** [`docs/superpowers/specs/2026-12-19-spectre-rev-h-design.md`](../specs/2026-12-19-spectre-rev-h-design.md)

## Restrições globais

- Nunca afrouxar limites em `assembly.json` nem editar o verificador. Quando uma verificação falhar, corrigir a geometria.
- Queda sobre um motor com 278 g: pelo menos ~1,6 m, a estimativa da rev. G.
- Ficam intactos:
  - as abas sobre os braços (r de 15 a 43, mais o semicírculo de 8 mm);
  - pelo menos 6 mm de material em volta dos furos M3;
  - os furos da Cube.
- Nervuras de pelo menos 4 mm entre os recortes. Pelo menos 2 mm de carbono de cada lado do rasgo de abraçadeira.
- A capa mais a capota não passam de 8,4 g estimados.
- Todos os textos seguem as etiquetas de evidência do projeto. Commit só local, sem push.

## Pontos de atenção na revisão

1. **Bateria fora do centro ou ligeiramente maior** que o envelope de 37 × 65 mm: a janela do aro precisa de folga, com uma verificação aro × bateria de pelo menos 0,5 mm.
2. **Montagem da capa:** o aro encaixa na borda da placa superior. É contato intencional, sem verificação de folga, mas sem interferência fora do encaixe.
3. **Recortes que caem sobre um apoio** (amortecedores da Cube, porca do calço do EU2, calços): o `build.py` confere a distância até cada furo e recusa a geração se faltar material.
4. **O afinamento do braço não pode encostar no rasgo de abraçadeira:** o `build.py` confere o material lateral.
5. **CG:** a massa sai da frente e de trás de forma diferente. Recalcular o CG e informar a diferença para a rev. G.

---

### Tarefa 1: conta de queda da rev. H

**Arquivos:** modificar `scripts/spectre-queda.mjs`.

- [ ] Acrescentar a seção "Rev. H: braço afinado". Viga de seção variável (largura de 14 mm em r = 51 até `BRACO_PONTA` em r = 71,3) e carga no eixo. Calcular energia e força de ruptura e a altura de queda sobre um motor com 278 g.
- [ ] Rodar `node scripts/spectre-queda.mjs`. Esperado: o reto de 14 mm dá ~1,6 m e o afinado dá ≥ 1,6 m, com a mesma força na raiz (~693 N).

### Tarefa 2: frame mais leve

**Arquivos:** criar `hardware/drone/cad/spectre-rev-h/`, copiada da rev. G, e modificar seu `geometry/build.py`.

- [ ] Braço: trocar o `Box` do trecho livre por um trapézio de 14 mm (em r = 51) a `BRACO_PONTA` mm (em r = 71,3), com valor de 9 a 10. Se precisar, mudar `ABRACADEIRA` para deixar ≥ 2 mm de cada lado. Acrescentar uma asserção no `build.py`.
- [ ] Placas inferior e de fixação:
  - contorno do corpo com cantos arredondados (`RectangleRounded` ou `fillet` em planta);
  - mais recortes em `ALIVIO_INF` e `ALIVIO_FIX`;
  - função `confere_material(placa, furos, minimo)` que mede a distância entre a borda de cada recorte e cada furo M3/M2 e a borda da placa, e chama `sys.exit` se faltar material.
- [ ] Placa superior: cantos arredondados e recortes maiores só dentro da área da bateria.
- [ ] Rascunho de geração. Esperado: a massa da estrutura cai em relação aos 81,9 g e as asserções passam.

### Tarefa 3: capa em 3 partes

**Arquivos:** o mesmo `build.py`, mais `assembly.json`, `parts.csv` e `handoff.md`.

- [ ] Peças `capa/aro_superior`, `capa/lateral_d`, `capa/lateral_e` e `capa/capota_cauda`, substituindo `capa/capa`.
- [ ] No `assembly.json`:
  - verificações do aro × bateria (≥ 0,5 mm) e das laterais × hélices (≥ 3 mm);
  - as mesmas verificações da rev. G contra a eletrônica e o nariz, sem mudar os limites;
  - IDs de BOM EST-08a/b/c, ou EST-08, EST-10 e EST-11.
- [ ] Relatório de massa: capa por peça, total ≤ 8,4 g e CG com e sem capa.

### Tarefa 4: geração, verificação, imagens e documentação

- [ ] Gerar `spectre-rev-h-001` e rodar a verificação. Esperado: todas as verificações e a verificação independente aprovadas.
- [ ] Gerar a planta e a vista 3D (`hardware/drone/spectre-rev-h*.png`) e olhar as imagens.
- [ ] Atualizar `docs/01-drone.md`, `docs/07-decisoes.md`, `index.html`, `CHANGELOG.md`, `hardware/README.md` e o registro do `AGENTS.md`.
- [ ] Rodar `node scripts/check-site.mjs`, revisar o diff e fazer o commit local.
