// Teste da leitura das mensagens, no PC (Linux ou WSL), dentro de teste-xbox/:
//   g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined tests/xbox_gip_test.cpp -o /tmp/t && /tmp/t
// Os pacotes foram construídos à mão a partir do protocolo; não são capturas de um controle real.
#include "../xbox_gip.h"
#include <cstdio>

static int falhas = 0, total = 0;
#define CONFERE(c) do { total++; if (!(c)) { falhas++; printf("FALHOU linha %d: %s\n", __LINE__, #c); } } while (0)

int main() {
  using namespace gip;
  Estado e{};
  const uint8_t p[18] = {0x20, 0, 1, 14, 0x14, 0x21, 0xff, 0x03, 0x01, 0x00, 0xff, 0x7f, 0x00, 0x80, 0xff, 0xff, 0x01, 0x00};
  CONFERE(interpretar(p, sizeof p, e) == Resultado::Entrada);
  CONFERE(e.a && e.menu && !e.b && !e.x && !e.y && !e.view);
  CONFERE(e.cima && e.rb && !e.lb && !e.baixo && !e.esquerda && !e.direita && !e.l3 && !e.r3);
  CONFERE(e.lt == 1023 && e.rt == 1);
  CONFERE(e.lx == 32767 && e.ly == -32768 && e.rx == -1 && e.ry == 1);

  // Cada bit liga exatamente um botão (os dois primeiros não são botões nossos).
  for (int byte = 4; byte <= 5; byte++)
    for (int bit = 0; bit < 8; bit++) {
      uint8_t q[18] = {0x20};
      q[byte] = (uint8_t)(1 << bit);
      Estado s{};
      interpretar(q, sizeof q, s);
      const int n = s.a + s.b + s.x + s.y + s.lb + s.rb + s.menu + s.view + s.l3 + s.r3 + s.cima + s.baixo + s.esquerda + s.direita;
      CONFERE(n == (byte == 4 && bit < 2 ? 0 : 1));
    }

  // Pacote curto não altera o estado.
  const Estado antes = e;
  for (size_t n = 0; n < 18; n++) CONFERE(interpretar(p, n, e) == Resultado::Invalido);
  CONFERE(interpretar(nullptr, 18, e) == Resultado::Invalido);
  CONFERE(e.lx == antes.lx && e.a == antes.a);
  const uint8_t outro[4] = {0x03, 0x20, 1, 0};
  CONFERE(interpretar(outro, 4, e) == Resultado::Ignorado);
  const uint8_t anuncio[4] = {0x02, 0x20, 1, 0x1c};
  CONFERE(interpretar(anuncio, 4, e) == Resultado::Anuncio);

  const uint8_t g[6] = {0x07, 0x30, 0x2a, 2, 1, 0x5b};
  CONFERE(interpretar(g, 6, e) == Resultado::BotaoXbox && e.xbox);
  CONFERE(precisaConfirmar(g, 6) && !precisaConfirmar(p, sizeof p));
  uint8_t s[64];
  CONFERE(montarConfirmacao(0x2a, s, sizeof s) == 13 && s[0] == 1 && s[2] == 0x2a && s[3] == 9 && s[5] == 7);
  CONFERE(montarConfirmacao(0, s, 12) == 0);

  auto contar = [&](uint16_t vid, uint16_t pid) {
    int i = 0;
    while (montarInicio(i, vid, pid, 1, s, sizeof s)) i++;
    return i;
  };
  CONFERE(contar(0x045e, 0x02d1) == 3);  // One original
  CONFERE(contar(0x045e, 0x02dd) == 3);  // One de 2015
  CONFERE(contar(0x045e, 0x02ea) == 4);  // One S
  CONFERE(contar(0x1234, 0x02ea) == 3);  // outra marca com o mesmo número
  CONFERE(montarInicio(0, 0x045e, 0x02ea, 7, s, sizeof s) == 5 && s[0] == 5 && s[1] == 0x20 && s[2] == 7 && s[3] == 1 && s[4] == 0);

  printf("%d verificações, %d falha(s)\n", total, falhas);
  return falhas != 0;
}
