// Spectre: confere as contas do ar simulado (estacao/ar.h) contra valores feitos à mão. Sem rádio.
#include "estacao/ar.h"

#include <cstdio>

static int falhas = 0;
static void conferir(const char *o, double v, double min, double max) {
    bool ok = v >= min && v <= max;
    printf("  %-62s %9.3f  (%g a %g) %s\n", o, v, min, max, ok ? "ok" : "FALHOU");
    if (!ok) falhas++;
}

int main() {
    ArConfig c;
    Cena s;
    s.distancia = 1000;
    // 32,44 + 20 log10(5745 MHz) + 20 log10(1 km) = 107,63 dB; 20 dBm + 4 dBi - 3 dB - 107,63 = -86,63 dBm.
    conferir("sinal médio a 1 km, espaço livre (dBm)", Ar(c).sinalMedio(s), -86.7, -86.5);
    Cena perto = s, longe = s;
    perto.distancia = 100; perto.obstaculo = 20;
    conferir("20 dB de obstáculo valem 10x a distância (diferença)", Ar(c).sinalMedio(perto) - Ar(c).sinalMedio(longe), -0.01, 0.01);

    // 1400 bytes: 11222 bits em símbolos de 260 = 44 símbolos de 4 us + 36 us de preâmbulo.
    conferir("tempo no ar, 1400 bytes, MCS 7, 20 MHz (us)", Ar::duracaoUs(1400, 7, 20), 212, 212);
    conferir("tempo no ar, 1290 bytes, MCS 3, 20 MHz (us)", Ar::duracaoUs(1290, 3, 20), 436, 436);
    conferir("tempo no ar, 1290 bytes, MCS 3, 40 MHz (us)", Ar::duracaoUs(1290, 3, 40), 228, 228); // 48 símbolos

    conferir("perda na sensibilidade, 4096 bytes", Ar::perda(-88, 0, 4096, 20), 0.099, 0.101);
    conferir("perda na sensibilidade, 1290 bytes", Ar::perda(-88, 0, 1290, 20), 0.030, 0.036);
    conferir("perda 6 dB acima", Ar::perda(-82, 0, 1290, 20), 0, 1e-5);
    conferir("perda 6 dB abaixo", Ar::perda(-94, 0, 1290, 20), 0.95, 0.96); // 1 - (5,5e-5)^(1290/4096)
    conferir("40 MHz pede 3 dB a mais", Ar::minima(3, 40) - Ar::minima(3, 20), 3, 3);

    // Pacotes de 1290 bytes a cada 0,6 ms.
    auto rodar = [&](Cena cena, int mcs, int n, double &rajada) {
        Ar ar(c);
        ar.mudar(cena);
        int perdidos = 0, seguidos = 0, depoisDePerda = 0;
        bool antes = false;
        for (int i = 0; i < n; i++) {
            bool p = ar.passar(1290, mcs, 20, i * 600000LL).perdido;
            if (antes) { depoisDePerda++; if (p) seguidos++; }
            if (p) perdidos++;
            antes = p;
        }
        rajada = depoisDePerda ? double(seguidos) / depoisDePerda : 0;
        return double(perdidos) / n;
    };
    double raj;
    Cena a; a.distancia = 30;
    conferir("perda a 30 m, livre, MCS 4", rodar(a, 4, 100000, raj), 0, 0.001);
    a.distancia = 5000;
    conferir("perda a 5 km, livre, MCS 4", rodar(a, 4, 20000, raj), 0.99, 1);
    a.distancia = 200; a.velocidade = 5;
    double p = rodar(a, 4, 100000, raj);
    conferir("perda a 200 m, livre, MCS 4, 5 m/s", p, 0.001, 0.2);
    conferir("  as perdas vêm em rajada (perda depois de perda / média)", raj / p, 2, 1e9);
    a.obstaculo = 12;
    conferir("  mais perda com uma parede no caminho", rodar(a, 4, 100000, raj) - p, 0.1, 1);
    a.obstaculo = 0; a.distancia = 150;
    double livre150 = rodar(a, 4, 100000, raj);
    a.distancia = 400;
    conferir("  mais perda mais longe", rodar(a, 4, 100000, raj) - livre150, 0.05, 1);

    // Fila: mil pacotes de uma vez. Cada um ocupa 436 + 30 us; o que esperaria mais de 50 ms é descartado.
    Ar ar(c);
    a.distancia = 30;
    ar.mudar(a);
    int aceitos = 0;
    int64_t ultimo = 0;
    bool emOrdem = true;
    for (int i = 0; i < 1000; i++) {
        auto v = ar.passar(1290, 3, 20, 0);
        if (v.cheia) continue;
        aceitos++;
        emOrdem &= v.chega > ultimo;
        ultimo = v.chega;
    }
    conferir("fila: pacotes aceitos em 50 ms", aceitos, 107, 109);
    conferir("fila: chegam em ordem", emOrdem, 1, 1);
    conferir("fila: o último chega em (ms)", ultimo / 1e6, 49.5, 51);
    printf(falhas ? "ar simulado: REPROVADO\n" : "ar simulado: APROVADO\n");
    return falhas ? 1 : 0;
}
