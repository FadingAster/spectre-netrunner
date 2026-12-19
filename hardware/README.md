# hardware/

Área reservada para material de hardware **à medida que for produzido e verificado**: esquemas, pinagens medidas, desenhos mecânicos, listas de ligação e fotos revisadas.

Estado em 18/12/2026. O [primeiro estudo de posicionamento do Spectre](drone/layout-preliminar.svg) registra a hipótese inicial. A [comparação de geometrias e resistência](drone/geometrias-frame.svg) inclui as solicitações posteriores sobre aros e suporte da câmera. A [prancha de geometrias dimensionadas](drone/geometrias-dimensionadas.svg) é gerada por `node scripts/spectre-geometria.mjs --svg`, com cotas hipotéticas marcadas até a medição das peças. O [primeiro modelo 3D de envelopes (rev. A)](drone/cad/spectre-rev-a/handoff.md) é gerado pelo plugin Physical Engineering a partir de `drone/cad/spectre-rev-a/geometry/build.py`. As saídas ficam em `local/cad/`, fora do Git. O [esqueleto estrutural (rev. B)](drone/cad/spectre-rev-b/handoff.md) acrescenta a junta dos braços, a furação, os espaçadores e os alívios ([planta](drone/spectre-rev-b-planta.png)). A [junta reforçada (rev. C)](drone/cad/spectre-rev-c/handoff.md) acrescenta o batente central e a placa de fixação de 2,5 mm ([planta](drone/spectre-rev-c-planta.png)). A [rev. D](drone/cad/spectre-rev-d/handoff.md) acrescenta o nariz no padrão FPV de 19 mm e os rasgos para os fios ([planta](drone/spectre-rev-d-planta.png)). A [rev. E](drone/cad/spectre-rev-e/handoff.md) acrescenta a cauda da placa inferior com os reguladores do vídeo e as antenas do EU2 ([planta](drone/spectre-rev-e-planta.png)). A [rev. F](drone/cad/spectre-rev-f/handoff.md) recua o "X" dos motores 9 mm para centralizar o CG estimado ([planta](drone/spectre-rev-f-planta.png)). A [rev. G](drone/cad/spectre-rev-g/handoff.md) acrescenta a capa modular contra chuvisco com visual cyberpunk ([planta](drone/spectre-rev-g-planta.png)). A [rev. H](drone/cad/spectre-rev-h/handoff.md) é um estudo parado de frame arredondado com capa em 2 metades. A [rev. I](drone/cad/spectre-rev-i/handoff.md) usa como base o JeNo 3,5" (WE are FPV, CC BY 4.0), modificado para as nossas peças ([planta](drone/spectre-rev-i-planta.png)). A [rev. J](drone/cad/spectre-rev-j/handoff.md) tira a cauda e põe uma mochila de TPU nos espaçadores traseiros para os reguladores e as antenas ([planta](drone/spectre-rev-j-planta.png)). Foi superada pela [rev. K](drone/cad/spectre-rev-k/handoff.md), com o bloco da MC800S no nariz e o corpo mais baixo ([vistas](drone/spectre-rev-k.png), [planta](drone/spectre-rev-k-planta.png), [pacote para orçamento](drone/fabricacao/spectre-rev-k/LEIA-ME.md)). Desenhos de fabricação e medições físicas estão pendentes. A seleção de componentes está em [docs/01-drone.md](../docs/01-drone.md), [docs/02-netrunner.md](../docs/02-netrunner.md) e [docs/05-inventario-orcamento.md](../docs/05-inventario-orcamento.md).

Organização sugerida quando houver conteúdo:

| Pasta | Conteúdo |
|---|---|
| `drone/` | Montagem da aeronave, fiação FC/ESC/GPS/vídeo, balanço de massa medido |
| `netrunner/` | Layout da maleta, base acrílica, distribuição elétrica, ligações S3/WROOM/E28 |
| `fh8810-lab/` | Identificação de CIs, pontos de teste, cabo de bancada (após verificação elétrica) |

Regras:

- Pinagens só entram depois de confirmadas por datasheet da variante exata **e** medição; marque a fonte.
- Não publicar fotos que exponham serial, QR, CID, MAC ou etiquetas do dispositivo. Fotos brutas ficam em `assets/raw/` (ignorado pelo Git) até serem revisadas.
