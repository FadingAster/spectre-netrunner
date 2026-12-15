# software/fh8810/

Ferramenta local de investigação **somente leitura** da câmera FH8810-Lab.

## Garantias

- **HTTP:** apenas `GET`. Não existe `PUT`/`POST`/`DELETE` no código.
- **Telnet:** só lê o banner e responde à negociação de opções; **não** envia usuário, senha nem comandos.
- **Endereço:** vem de `CAMERA_IP` (variável de ambiente ou `local/camera.env`, ignorado pelo Git). Recusa endereços fora de rede privada.
- **Logs:** a saída completa, com o IP real, vai para `local/logs/` (fora do Git). Na tela o IP é mascarado como `CAMERA_IP`.
- Nenhum endpoint é adivinhado: `webui` lê os caminhos citados nos próprios scripts da interface; `query` usa uma lista fixa de GETs sem parâmetros.

## Uso

```bash
# IP já gravado em local/camera.env (CAMERA_IP=...), ou:
export CAMERA_IP=192.168.x.x

node software/fh8810/fh8810.mjs info      # página inicial e cabeçalhos HTTP
node software/fh8810/fh8810.mjs query     # GETs sem parâmetros (time, ports, suporte)
node software/fh8810/fh8810.mjs video     # config e capacidades dos canais 0 e 1
node software/fh8810/fh8810.mjs telnet    # banner da porta 23, sem login
node software/fh8810/fh8810.mjs webui     # baixa a interface e lista caminhos de API
```

Requer Node.js 18+. Sem dependências. Resultados e interpretação estão em [docs/04-fh8810-lab.md](../../docs/04-fh8810-lab.md) e nos registros em [tests/](../../tests/).

## O que NÃO faz (por decisão de projeto)

- Não tenta senhas nem força bruta.
- Não altera FPS, bitrate, GOP, rede nem firmware.
- Não grava nem lê a flash. Backup de flash exige shell, plano e autorização — ver AGENTS.md.
