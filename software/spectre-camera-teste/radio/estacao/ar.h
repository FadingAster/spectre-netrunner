// Spectre: ar simulado entre o drone e a estação, para testar o WFB-ng sem rádio.
//
// Cada pacote gasta o tempo que gastaria no ar (802.11n, uma antena por fluxo, sem confirmação), espera a vez numa fila
// e se perde conforme o sinal: distância no espaço livre, obstáculos, sombra lenta e o vaivém rápido das reflexões
// (Rice), que depende da velocidade e faz as perdas virem em rajada.
//
// É CONTA, não medição: compara situações, não garante alcance. Não simula interferência de outras redes, o chão,
// a direção das antenas nem a troca automática de velocidade. De onde sai cada número: docs/09.
#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <random>

struct Cena {
    double distancia = 50;   // m
    double obstaculo = 0;    // dB somados no caminho
    double velocidade = 5;   // m/s
};

struct ArConfig {
    double potencia = 20;    // dBm na antena; hipótese, não é a potência autorizada
    double antenas = 4;      // dBi, as duas pontas somadas
    double perdas = 3;       // dB: cabo, polarização e desalinhamento
    double freq = 5745;      // MHz
    double fila = 50;        // ms: o que esperar mais que isso é descartado
    double intervalo = 30;   // us entre pacotes; dá ~46 Mbps no MCS 7, perto do que o devourer mediu (47 a 51)
    uint64_t semente = 1;
};

class Ar {
  public:
    struct Viagem { bool cheia, perdido; int64_t chega; double sinal; };

    explicit Ar(const ArConfig &c) : c_(c), rnd_(c.semente) {
        for (auto &g : g_) g = normal_(rnd_) * M_SQRT1_2;
        sombra_ = normal_(rnd_);
    }

    void mudar(const Cena &s) { s_ = s; }

    double sinalMedio(const Cena &s) const {
        double km = std::max(1.0, s.distancia) / 1000;
        return c_.potencia + c_.antenas - c_.perdas - (32.44 + 20 * std::log10(c_.freq) + 20 * std::log10(km)) - s.obstaculo;
    }

    /** Sinal mínimo (10% de perda com 4096 bytes). Pontas da placa irmã BL-M8812CU2; os do meio, espaçados como na norma. */
    static double minima(int mcs, int largura) {
        static const double d[8] = {-88, -85, -83, -80, -76, -72, -71, -70};
        return d[mcs & 7] + (largura == 40 ? 3 : 0);
    }

    static double perda(double sinal, int mcs, int bytes, int largura) {
        double p = 1 / (1 + 9 * std::exp(2 * (sinal - minima(mcs, largura))));
        return 1 - std::pow(1 - p, bytes / 4096.0);
    }

    static double duracaoUs(int bytes, int mcs, int largura) {
        static const int b20[8] = {26, 52, 78, 104, 156, 208, 234, 260}, b40[8] = {54, 108, 162, 216, 324, 432, 486, 540};
        return 36 + 4 * std::ceil((bytes * 8 + 22) / double((largura == 40 ? b40 : b20)[mcs & 7]));
    }

    /** Um pacote entregue à placa em agora (ns). Os dois sentidos dividem o mesmo ar: chamar para ambos. */
    Viagem passar(int bytes, int mcs, int largura, int64_t agora) {
        int64_t comeca = std::max(agora, livre_);
        if (comeca - agora > int64_t(c_.fila * 1e6)) return {true, false, 0, 0};
        int64_t chega = comeca + int64_t(duracaoUs(bytes, mcs, largura) * 1000);
        livre_ = chega + int64_t(c_.intervalo * 1000);
        double s = sinalMedio(s_) + variar(comeca);
        return {false, sorteio_(rnd_) < perda(s, mcs, bytes, largura), chega, s};
    }

  private:
    /** Quanto o sinal está acima ou abaixo da média neste instante (dB). */
    double variar(int64_t t) {
        double dt = antes_ < 0 ? 1e9 : (t - antes_) / 1e9, v = std::max(0.1, s_.velocidade);
        antes_ = t;
        bool livre = s_.obstaculo < 3;
        // O vaivém rápido muda a cada fração do comprimento de onda; a sombra, a cada ~10 m.
        double r = std::exp(-dt / (0.423 * (299.792 / c_.freq) / v)), q = std::sqrt(1 - r * r);
        for (auto &g : g_) g = r * g + q * normal_(rnd_) * M_SQRT1_2;
        double rs = std::exp(-dt * v / 10);
        sombra_ = rs * sombra_ + std::sqrt(1 - rs * rs) * normal_(rnd_);
        // Caminho livre: 8 dB de sinal direto sobre as reflexões. Atrás de obstáculo: 0 dB. Média das duas antenas da placa.
        double k = livre ? 6.31 : 1, direto = std::sqrt(k / (k + 1)), resto = std::sqrt(1 / (k + 1)), p = 0;
        for (int a = 0; a < 2; a++) p += std::pow(direto + resto * g_[2 * a], 2) + std::pow(resto * g_[2 * a + 1], 2);
        return 10 * std::log10(p / 2 + 1e-9) + sombra_ * (livre ? 1 : 3);
    }

    ArConfig c_;
    Cena s_;
    std::mt19937_64 rnd_;
    std::normal_distribution<double> normal_{0, 1};
    std::uniform_real_distribution<double> sorteio_{0, 1};
    double g_[4], sombra_ = 0;
    int64_t livre_ = 0, antes_ = -1;
};
