// Spectre: o lado do drone (enlace.cpp e radio_udp.cpp, os mesmos do celular) rodando no PC, para o ar-teste.sh.
//   drone_udp <drone.key> <ip> <porta do ar> <porta base local> <segundos> [mcs]
#include "enlace.h"
#include "radio_udp.h"

#include <cstdio>
#include <thread>
#include <unistd.h>

int main(int argc, char **argv) {
    if (argc < 6) return 2;
    EnlaceConfig c;
    c.chave = argv[1];
    const int base = atoi(argv[4]);
    c.udpVideo = base; c.udpComandos = base + 4; c.udpEstado = base + 5;
    if (argc > 6) c.mcs = atoi(argv[6]);
    RadioUdp r(argv[2], atoi(argv[3]));
    Enlace e(&r, c);
    std::thread t([&] { e.rodar(); });
    sleep(atoi(argv[5]));
    e.parar();
    t.join();
    printf("{%s,\"erro\":\"%s\"}\n", e.estadoJson().c_str(), e.erro().c_str());
    return e.erro().empty() ? 0 : 1;
}
