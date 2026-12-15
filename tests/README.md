# tests/

Registros de testes de bancada e de campo, um arquivo por teste, seguindo a [matriz de testes](../docs/06-roadmap-testes.md#matriz-de-testes).

Estado em 15/12/2026: nenhum registro formal neste formato. Os resultados já observados (boot do FH8810, ping, API HTTP, portas) estão descritos em [docs/04-fh8810-lab.md](../docs/04-fh8810-lab.md).

Como registrar:

1. Copie [`modelo-registro-de-teste.md`](modelo-registro-de-teste.md) para `AAAA-MM-DD-nome-do-teste.md`.
2. Preencha somente com o que foi observado. Estimativas e hipóteses vão em campos próprios.
3. Sanitize antes de versionar: substitua IPs reais por `CAMERA_IP` (ou pelo exemplo fictício `192.168.1.100`) e remova credenciais, MACs, seriais e dados pessoais. Saídas brutas ficam em `local/logs/`.
4. Rode `node scripts/check-site.mjs` antes do commit.

A verificação do próprio site (links, manifesto, privacidade) é feita por [`scripts/check-site.mjs`](../scripts/check-site.mjs).
