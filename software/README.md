# software/

Área reservada para software de apoio executado em computador: ferramentas de consulta, recepção/decodificação de vídeo em Linux e utilitários de análise.

- **Abrir o Spectre:** `powershell -ExecutionPolicy Bypass -File software\spectre.ps1` (com `-Icone`, põe o ícone na área de trabalho). Uma janela com a tela do voo, o Diário e as Gravações.
- `fh8810/`: investigação somente leitura da câmera (ver `fh8810/README.md`).
- [`spectre-camera-teste/`](spectre-camera-teste/README.md): app do celular, receptor do vídeo e tela da estação.
- [`spectre-pos/`](spectre-pos/README.md): copia as gravações do celular, tira o tremor, corta e mostra onde aparecem pessoas, bichos e veículos. Pela tela das Gravações (29/12/2026) ou por comando.
- [`spectre-diario/`](spectre-diario/README.md): Diário de voo (26/12/2026, só com voo simulado).
- [`spectre-copiloto/`](spectre-copiloto/README.md): copiloto por voz da estação (26/12/2026, só com voz sintética).

**O que já conversa entre si (29/12/2026):** a estação guarda os voos para o Diário, marca momentos para as Gravações e abre o copiloto, tudo na mesma janela. **O que falta:** a entrada real dos dados do drone pela serial do ELRS (hoje só voo simulado).

Trabalho previsto (proposta, ainda não iniciado), conforme [docs/04-fh8810-lab.md](../docs/04-fh8810-lab.md) e [docs/03-video.md](../docs/03-video.md):

- Biblioteca para consultar, **somente leitura**, as configurações e capacidades dos dois canais da API PSIA/YG da câmera FH8810. O endereço deve vir da variável de ambiente `CAMERA_IP`, nunca fixo no código.
- Ferramentas de medição de vídeo (latência ponta a ponta, FPS efetivo, perda/jitter) quando houver um enlace de vídeo funcionando.

Escritas na câmera (PUT/POST) só depois de backup verificado e autorização explícita; não adivinhar métodos.
