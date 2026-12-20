# Teste: Xbox One por fio no ESP32-S3

Lê o controle e mostra analógicos, gatilhos e botões no monitor serial. Não fala com rádio nem motor.

**Estado em 20/12/2026:** compila para o ESP32-S3 (pacote `esp32` 4.0.0) e a leitura das mensagens passa em 52 verificações no PC, com pacotes feitos à mão. **Nunca rodou numa placa nem com um controle real.**

## Ligação

| Conector USB-A fêmea | Placa |
|---|---|
| 5 V | pino de 5 V da placa |
| D− | GPIO 19 |
| D+ | GPIO 20 |
| GND | GND |

- Conferir a ordem dos pinos do conector e medir 5 V com a polaridade certa **antes** de ligar o controle.
- Ligar a placa no PC pela porta marcada `UART` ou `COM`. Deixar a outra porta USB da placa vazia: ela usa os mesmos GPIO 19 e 20.
- O pino de 5 V pode não ter saída em algumas placas. Se medir 0 V, parar e conferir o modelo.
- Usar um cabo USB **de dados** no controle. Muitos cabos de celular só carregam.

## Gravar

Arduino IDE, placa **ESP32S3 Dev Module**, `USB CDC On Boot` desligado. Para o módulo N16R8: `Flash Size` 16 MB e `PSRAM` OPI. Abrir o monitor serial em 115200.

## Resultado esperado

1. `Esperando o controle...`
2. `Aparelho USB 045e:....`, com o código do modelo.
3. `Controle aberto`, e uma linha nova sempre que algo mexe.

Se não funcionar, copiar o que aparecer no monitor. O programa não mostra o identificador único do controle.

## Teste no PC

No Linux ou WSL, dentro desta pasta:

```sh
g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined tests/xbox_gip_test.cpp -o /tmp/t && /tmp/t
```

Referência do protocolo: [driver xpad do Linux](https://github.com/torvalds/linux/blob/master/drivers/input/joystick/xpad.c). O código daqui foi escrito do zero.
