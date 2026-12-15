# software/

Área reservada para software de apoio executado em computador: ferramentas de consulta, recepção/decodificação de vídeo em Linux e utilitários de análise.

Estado em 15/12/2026: ferramenta `fh8810/` de investigação somente leitura da câmera (ver `fh8810/README.md`). Demais utilitários ainda não iniciados.

Trabalho previsto (proposta, ainda não iniciado), conforme [docs/04-fh8810-lab.md](../docs/04-fh8810-lab.md) e [docs/03-video.md](../docs/03-video.md):

- Biblioteca para consultar, **somente leitura**, as configurações e capacidades dos dois canais da API PSIA/YG da câmera FH8810. O endereço deve vir da variável de ambiente `CAMERA_IP`, nunca fixo no código.
- Ferramentas de medição de vídeo (latência ponta a ponta, FPS efetivo, perda/jitter) quando houver um enlace de vídeo funcionando.

Escritas na câmera (PUT/POST) só depois de backup verificado e autorização explícita; não adivinhar métodos.
