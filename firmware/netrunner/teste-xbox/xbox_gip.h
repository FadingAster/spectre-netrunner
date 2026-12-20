// Leitura das mensagens do controle Xbox One por USB (protocolo GIP).
// Sem dependência do ESP32, para poder ser testado no PC (tests/xbox_gip_test.cpp).
// Posições dos campos conferidas no driver xpad do Linux. Falta validar com um controle real.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <string.h>

namespace gip {

enum Comando : uint8_t {
  CMD_ACK = 0x01,
  CMD_ANUNCIO = 0x02,
  CMD_ENERGIA = 0x05,
  CMD_AUTENTICACAO = 0x06,
  CMD_BOTAO_XBOX = 0x07,
  CMD_LED = 0x0a,
  CMD_ENTRADA = 0x20,
};

struct Estado {
  int16_t lx, ly, rx, ry;  // -32768 a 32767; para cima e para a direita é positivo
  uint16_t lt, rt;         // 0 a 1023
  bool a, b, x, y, lb, rb, menu, view, l3, r3, cima, baixo, esquerda, direita, xbox;
};

enum class Resultado { Ignorado, Entrada, BotaoXbox, Anuncio, Invalido };

static inline int16_t s16(const uint8_t *p) { return (int16_t)(uint16_t)(p[0] | (p[1] << 8)); }
static inline uint16_t u16(const uint8_t *p) { return (uint16_t)(p[0] | (p[1] << 8)); }

// Interpreta um pacote. O estado só muda quando o pacote é válido.
static inline Resultado interpretar(const uint8_t *d, size_t n, Estado &e) {
  if (d == nullptr || n < 4) return Resultado::Invalido;
  if (d[0] == CMD_ANUNCIO) return Resultado::Anuncio;
  if (d[0] == CMD_BOTAO_XBOX) {
    if (n < 5) return Resultado::Invalido;
    e.xbox = (d[4] & 0x03) != 0;
    return Resultado::BotaoXbox;
  }
  if (d[0] != CMD_ENTRADA) return Resultado::Ignorado;
  if (n < 18) return Resultado::Invalido;
  e.menu = d[4] & 0x04;
  e.view = d[4] & 0x08;
  e.a = d[4] & 0x10;
  e.b = d[4] & 0x20;
  e.x = d[4] & 0x40;
  e.y = d[4] & 0x80;
  e.cima = d[5] & 0x01;
  e.baixo = d[5] & 0x02;
  e.esquerda = d[5] & 0x04;
  e.direita = d[5] & 0x08;
  e.lb = d[5] & 0x10;
  e.rb = d[5] & 0x20;
  e.l3 = d[5] & 0x40;
  e.r3 = d[5] & 0x80;
  e.lt = u16(d + 6);
  e.rt = u16(d + 8);
  e.lx = s16(d + 10);
  e.ly = s16(d + 12);
  e.rx = s16(d + 14);
  e.ry = s16(d + 16);
  return Resultado::Entrada;
}

// O controle repete o aviso do botão Xbox até receber esta confirmação.
static inline bool precisaConfirmar(const uint8_t *d, size_t n) {
  return d != nullptr && n >= 3 && d[0] == CMD_BOTAO_XBOX && d[1] == 0x30;
}

static inline size_t montarConfirmacao(uint8_t seq, uint8_t *saida, size_t cap) {
  const uint8_t m[] = {CMD_ACK, 0x20, seq, 0x09, 0x00, CMD_BOTAO_XBOX, 0x20, 0x02, 0, 0, 0, 0, 0};
  if (saida == nullptr || cap < sizeof m) return 0;
  memcpy(saida, m, sizeof m);
  return sizeof m;
}

// Mensagens que "acordam" o controle, na ordem. Devolve 0 quando acabou.
// A segunda só vale para o One S (02ea) e o Elite 2 (0b00), da Microsoft.
static inline size_t montarInicio(int passo, uint16_t vid, uint16_t pid, uint8_t seq, uint8_t *saida, size_t cap) {
  if (saida == nullptr || cap < 7) return 0;
  const bool extra = vid == 0x045e && (pid == 0x02ea || pid == 0x0b00);
  if (passo >= 1 && !extra) passo++;
  switch (passo) {
    case 0: { const uint8_t m[] = {CMD_ENERGIA, 0x20, seq, 0x01, 0x00}; memcpy(saida, m, sizeof m); return sizeof m; }
    case 1: { const uint8_t m[] = {CMD_ENERGIA, 0x20, seq, 0x0f, 0x06}; memcpy(saida, m, sizeof m); return sizeof m; }
    case 2: { const uint8_t m[] = {CMD_LED, 0x20, seq, 0x03, 0x00, 0x01, 0x14}; memcpy(saida, m, sizeof m); return sizeof m; }
    case 3: { const uint8_t m[] = {CMD_AUTENTICACAO, 0x20, seq, 0x02, 0x01, 0x00}; memcpy(saida, m, sizeof m); return sizeof m; }
    default: return 0;
  }
}

}  // namespace gip
