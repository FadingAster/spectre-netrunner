# firmware/

Área reservada para **firmware próprio** do projeto (por exemplo, o código dos ESP32 da NETRUNNER) e para configurações exportadas de firmware aberto (Betaflight/INAV, ExpressLRS, OpenIPC) quando existirem.

Estado em 20/12/2026: só o [teste do Xbox One no ESP32-S3](netrunner/teste-xbox/README.md), que compila mas ainda não rodou em placa.

Regras:

- **Nunca** versionar dumps, backups de flash ou imagens de firmware de terceiros (por exemplo, da câmera FH8810). Eles ficam em `local/backups/`, fora do Git, com tamanho e hash registrados em log local. O `.gitignore` bloqueia `*.bin`, `*.img`, `*.dump`, `*.mtd` e `firmware/dumps/`.
- Não atribuir licença a firmware de terceiros.
- Não gravar firmware de outra revisão de placa "por similaridade" (ver [AGENTS.md](../AGENTS.md)).
