# 02 — NETRUNNER V1 / estação terrestre FPV

## Conceito

Cyberdeck de campo modular, estética **Netrunner** (cyberpunk técnica, assimétrica, módulos aparentes). Identidade anterior preto/violeta industrial foi substituída pela direção Netrunner. Não é uma rádio comercial convencional: o controle Xbox USB é a entrada de pilotagem escolhida. O computador para vídeo é independente do caminho crítico de controle.

## Arquitetura

```mermaid
flowchart LR
  X[Xbox USB] --> S[ESP32-S3]
  UI[Encoder / joystick auxiliar / teclas] --> S
  S --> D[TFT 3,5 e indicadores]
  S <-->|Interface serial a definir| W[ESP32-WROOM-32]
  W <-->|SPI e pinos RF a validar| E[EBYTE E28-2G4M27S]
  E <-->|ELRS 2,4 GHz| RX[Drone]
  AIR[Vídeo do drone] -->|Enlace WFB-ng candidato| VR[EU2 RX / antena de vídeo]
  VR --> L[Notebook Linux ou SBC futuro]
  L --> MON[Monitor externo ou tela existente]
  P[Power bank / futura bateria interna] --> R[Regulação e proteção]
  R --> S
  R --> W
  R --> E
  R --> VR
```

### Controle

- ESP32-S3 com expansão para host USB do Xbox. Compra do Kit A registrada em 16/12/2026. A variante consta como N16R8 no histórico e foi ditada como N16R18 na conferência dos pedidos. Verificar a inscrição do módulo, a porta USB nativa, o protocolo/modelo do Xbox e a alimentação de 5 V para o controle.
- ESP32-WROOM-32 USB-C dedicado ao rádio ELRS TX. Comunicação com S3 ainda precisa ser definida (serial/CRSF é candidato; validar). Não assumir que basta conectar o módulo para virar TX funcional: mapear SPI, BUSY/DIO, reset, alimentação, PA/LNA e target do firmware.
- EBYTE E28-2G4M27S, opção JKS/SX1281 conforme registro de compra; 2,4 GHz, potência nominal reportada 27 dBm (~500 mW). Confirmar datasheet da variante, níveis lógicos, requisitos de corrente, pinagem, firmware ELRS e permissões regulatórias. Não usar potência máxima indiscriminadamente.
- Xbox USB é a única entrada principal selecionada; gimbals dedicados descartados no V1. Dock portátil separada adiada. Possibilidade de usar a mesma maleta conectada ao PC.
- Joystick analógico 2 eixos, encoder tipo rodinha de mouse e três teclas mecânicas fazem parte do plano de interface auxiliar. Em 16/12/2026, o autor cogitou adiar teclas e switches e começar por USB. Trackball descartada; chave de três posições descartada; joystick de cinco direções foi avaliado, não confirmado.
- Chave protegida (amarela escura), buzzer, barra de LED e iluminação interna; funções e lógica de segurança a validar. TFT de 3,5″ confirmado como display local; telas maiores/ultrawide avaliadas, não selecionadas por custo.

### Vídeo e computação

- Recepção digital OpenIPC/WFB-ng com adaptador EU2, via USB para notebook/PC ou eventual SBC; uso com celular discutido mas depende de driver/OTG/software.
- BL-M8812EU2 é a referência do carrinho anterior. Em 16/12/2026, foi relatado no carrinho um módulo com código ditado como `PLM 882L2`. Confirmar SKU, status de compra, função RX/TX e quantidade para cada ponta. 5,8 GHz foi opção selecionada no carrinho de vídeo. Frequência e modo de transmissão finais seguem a validar, incluindo coexistência com ELRS 2,4 GHz.
- Linux no notebook/SBC futuro para decodificação e exibição. Radxa (3W em conceito) avaliado, não confirmado como compra. Não tornar o Linux dependência do controle.
- Óculos FPV e segundo receptor/segunda visualização foram discutidos para expansão. Não são itens obrigatórios nesta fase.
- Monitor externo removível; notebook Samsung antigo desmontado, prata, aproximadamente 2012, CPU i3/i5 incerta. Placa-mãe e tela disponíveis, estado desconhecido. Conceito visual citava tela 13,3″ Samsung Series 5 Ultra (~294×166 mm), mas modelo real/pinagem e funcionamento da tela ainda precisam ser verificados. Controladora LCD depende do painel; não comprar sem part number. Reaproveitar placa-mãe pode aumentar consumo e não elimina os ESP32 dedicados.

## Mecânica e layout

- Maleta rígida preta, 250×200 mm; altura nominal 76 mm em compra/conceitos e 66 mm em discussão posterior. Medir dimensões úteis internas, especialmente altura, antes de cortar a base.
- Tampa própria, fechamento independente do monitor. Monitor externo removível, suporte articulado/engate rápido; conceito de inclinação 0–120° e HDMI + alimentação USB-C não validado.
- Base de acrílico transparente de 3 mm, tamanho útil preliminar ~194×128 mm (medir). Espaçadores M3 pretos; PCB perfurada preta; fiação organizada e módulos substituíveis.
- Layout conceitual: alimentação à esquerda, processamento no centro, RF à direita, afastamento entre antenas e cabos de sinal; projetar conectores externos USB-A/USB-C, antenas removíveis, fixação e ventilação.

## Energia

- Power bank foi fonte inicial escolhida; usuário deseja bateria interna posteriormente. Topologia final, capacidade, BMS e carregador não fechados.
- Cinco conversores ajustáveis foram relatados como comprados em 16/12/2026. Conferir o código do CI por divergência com o registro MP1584EN. O abaixador adicional anunciado para 4–38 V está no carrinho, com modelo a confirmar. Verificar entrada, saída, corrente e condições térmicas de cada módulo e ajustar a saída antes de conectar cargas.
- INA226 para monitoramento de corrente/tensão, verificar variante do shunt e faixa. Fusível, chave, proteção de inversão, conectores, trilhas/fios e carregamento devem ser dimensionados.
- Conceitos antigos mostram entrada 12–24 V e rails 5 V/3,3 V; isso não confirma uma implementação. Não misturar com alimentação USB 5 V do power bank sem arquitetura definida.
- Medir consumo de cada módulo em repouso e pico, particularmente RF, monitor e SBC. Autonomia de pior caso ainda não medida.

## Antenas

- Duas antenas compradas (3 dBi e 5 dBi conforme usuário); confirmar faixa, conectores, impedância e função antes de usar. Ganho informado não é medida.
- Direcional terrestre é opção futura para o vídeo; antena compacta no drone. Separar enlaces de controle e vídeo, medir interferência e desempenho.

## Módulo futuro: Antenna Tracker

**ADIADO por decisão expressa.** Guardar os dois motores e engrenagens pan/tilt da câmera FH8810, junto com cabos. Conceito: módulo externo removível que orienta antena direcional a partir do GPS/telemetria do drone. Torque, alimentação, posição, precisão e controle ainda não identificados. Não comprar peças nem desenvolver nesta fase.
