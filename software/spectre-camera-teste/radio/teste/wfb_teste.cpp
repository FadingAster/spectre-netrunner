// Spectre: teste no PC do caminho de rádio do drone, sem rádio e sem celular.
//
//   RtpTeste.java (celular falso) -> [entrada] -> FonteVideo -> Transmitter WFB-ng (FEC + cifra, chave do drone)
//     -> UDP no lugar do ar, com perda sorteada -> Aggregator WFB-ng (chave da estação) -> [saída] -> ffmpeg
//
// Usa o mesmo FonteVideo e o mesmo Transmitter que vão para o celular; só o "ar" é trocado por UDP
// (o UdpTransmitter do próprio PixelPilot). Mede o atraso de cada quadro do último pacote que entrou
// ao último pacote do mesmo quadro que saiu inteiro, e conta os quadros perdidos.
//
//   wfb_teste <pasta das chaves> <porta> <perda %> <fechar no quadro 0|1> <segundos> [k n]
// Portas: porta = entrada do RTP; +1 FonteVideo; +2 ar; +3 saída do agregador; +4 repasse ao ffmpeg.
#include "fonte_video.h"
#include "TxFrame.h"
#include "wfb-ng/src/rx.hpp"

#include <algorithm>
#include <arpa/inet.h>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <mutex>
#include <netinet/in.h>
#include <random>
#include <sys/socket.h>
#include <thread>
#include <unistd.h>
#include <vector>

static int64_t agoraUs() {
    return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now().time_since_epoch()).count();
}

static int abrir(int porta) {
    int fd = socket(AF_INET, SOCK_DGRAM, 0);
    int b = 4 << 20;
    setsockopt(fd, SOL_SOCKET, SO_RCVBUF, &b, sizeof(b));
    timeval tv{0, 200000};
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(porta);
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (bind(fd, (sockaddr *)&a, sizeof(a)) < 0) { perror("bind"); exit(2); }
    return fd;
}

static void mandar(int fd, int porta, const uint8_t *b, size_t n) {
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(porta);
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    sendto(fd, b, n, 0, (sockaddr *)&a, sizeof(a));
}

struct Pacote { uint32_t ts; bool marcador; int64_t entrou, saiu = -1; };

int main(int argc, char **argv) {
    if (argc < 6) { fprintf(stderr, "uso: wfb_teste <chaves> <porta> <perda%%> <fechar 0|1> <segundos> [k n]\n"); return 2; }
    std::string chaves = argv[1];
    int P = atoi(argv[2]);
    double perda = atof(argv[3]) / 100.0;
    bool fechar = atoi(argv[4]) != 0;
    int segundos = atoi(argv[5]);
    int k = argc > 7 ? atoi(argv[6]) : 8, n = argc > 7 ? atoi(argv[7]) : 12;
    uint32_t canal = (0u << 8) | 0u; // link_id 0, porta de rádio 0 (vídeo)

    std::mutex m;
    std::map<uint16_t, Pacote> pac; // por número de sequência RTP
    volatile bool fim = false;
    uint64_t noAr = 0, perdidosAr = 0, bytesAr = 0;

    auto tx = std::make_shared<UdpTransmitter>(k, n, chaves + "/drone.key", "127.0.0.1", P + 2, 0, canal);
    tx->selectOutput(0);
    FonteVideo fonte(tx, P + 1, 20, fechar);
    AggregatorUDPv4 agg("127.0.0.1", P + 3, chaves + "/gs.key", 0, canal, 0);

    int fdEntrada = abrir(P), fdAr = abrir(P + 2), fdSaida = abrir(P + 3);
    int fdMandar = socket(AF_INET, SOCK_DGRAM, 0);

    std::thread tFonte([&] { fonte.rodar(); });
    std::thread tEntrada([&] {
        uint8_t b[4096];
        while (!fim) {
            ssize_t r = recv(fdEntrada, b, sizeof(b), 0);
            if (r < 12) continue;
            uint16_t seq = (b[2] << 8) | b[3];
            {
                std::lock_guard<std::mutex> g(m);
                pac[seq] = Pacote{(uint32_t)((b[4] << 24) | (b[5] << 16) | (b[6] << 8) | b[7]), (b[1] & 0x80) != 0, agoraUs()};
            }
            mandar(fdMandar, P + 1, b, r);
        }
    });
    std::thread tAr([&] {
        std::mt19937 rnd(1234);
        std::uniform_real_distribution<double> u(0, 1);
        uint8_t b[8192];
        uint8_t antena[RX_ANT_MAX] = {0};
        int8_t rssi[RX_ANT_MAX] = {-40}, ruido[RX_ANT_MAX] = {-90};
        while (!fim) {
            ssize_t r = recv(fdAr, b, sizeof(b), 0);
            if (r <= (ssize_t)sizeof(wrxfwd_t)) continue;
            noAr++;
            bytesAr += r - sizeof(wrxfwd_t);
            // A chave de sessão não é sorteada para perder: sem ela nada decifra, e no ar ela se repete a cada 1 s.
            const uint8_t *w = b + sizeof(wrxfwd_t);
            bool sessao = w[0] == WFB_PACKET_SESSION;
            if (!sessao && u(rnd) < perda) { perdidosAr++; continue; }
            agg.process_packet(w, r - sizeof(wrxfwd_t), 0, antena, rssi, ruido, 5805, 1, 20, nullptr);
        }
    });
    std::thread tSaida([&] {
        uint8_t b[4096];
        while (!fim) {
            ssize_t r = recv(fdSaida, b, sizeof(b), 0);
            if (r < 12) continue;
            uint16_t seq = (b[2] << 8) | b[3];
            {
                std::lock_guard<std::mutex> g(m);
                auto it = pac.find(seq);
                if (it != pac.end() && it->second.saiu < 0) it->second.saiu = agoraUs();
            }
            mandar(fdMandar, P + 4, b, r);
        }
    });

    std::this_thread::sleep_for(std::chrono::seconds(segundos));
    fim = true;
    fonte.parar();
    tFonte.join(); tEntrada.join(); tAr.join(); tSaida.join();

    // Quadros pelo carimbo RTP: inteiro se todos os pacotes saíram; atraso = saída do último - entrada do marcador.
    std::map<uint32_t, std::vector<Pacote>> quadros;
    uint64_t entraram = 0, sairam = 0;
    for (auto &kv : pac) { quadros[kv.second.ts].push_back(kv.second); entraram++; if (kv.second.saiu >= 0) sairam++; }
    std::vector<double> atrasos;
    int inteiros = 0, total = 0;
    for (auto &q : quadros) {
        bool tem = std::any_of(q.second.begin(), q.second.end(), [](const Pacote &p) { return p.marcador; });
        if (!tem) continue; // quadro cortado no começo ou no fim do teste
        total++;
        bool inteiro = std::all_of(q.second.begin(), q.second.end(), [](const Pacote &p) { return p.saiu >= 0; });
        if (!inteiro) continue;
        inteiros++;
        int64_t entrada = 0, saida = 0;
        for (auto &p : q.second) { if (p.marcador) entrada = p.entrou; saida = std::max(saida, p.saiu); }
        atrasos.push_back((saida - entrada) / 1000.0);
    }
    std::sort(atrasos.begin(), atrasos.end());
    double soma = 0;
    for (double a : atrasos) soma += a;
    auto pct = [&](double f) { return atrasos.empty() ? -1 : atrasos[std::min(atrasos.size() - 1, (size_t)(atrasos.size() * f))]; };
    printf("RESUMO {\"k\":%d,\"n\":%d,\"perda_pct\":%.1f,\"fechar_no_quadro\":%s,\"rtp_entraram\":%llu,\"rtp_sairam\":%llu,"
           "\"no_ar\":%llu,\"bytes_no_ar\":%llu,\"perdidos_no_ar\":%llu,\"quadros\":%d,\"quadros_inteiros\":%d,"
           "\"atraso_ms\":{\"media\":%.2f,\"p95\":%.2f,\"p99\":%.2f,\"max\":%.2f},"
           "\"fonte\":{\"pacotes\":%llu,\"quadros\":%llu,\"fechados_no_quadro\":%llu,\"fechados_por_tempo\":%llu,\"fragmentos_vazios\":%llu}}\n",
           k, n, perda * 100, fechar ? "true" : "false", (unsigned long long)entraram, (unsigned long long)sairam,
           (unsigned long long)noAr, (unsigned long long)bytesAr, (unsigned long long)perdidosAr, total, inteiros,
           atrasos.empty() ? -1 : soma / atrasos.size(), pct(0.95), pct(0.99), atrasos.empty() ? -1 : atrasos.back(),
           (unsigned long long)fonte.estat.pacotes.load(), (unsigned long long)fonte.estat.quadros.load(),
           (unsigned long long)fonte.estat.fechadosNoQuadro.load(), (unsigned long long)fonte.estat.fechadosPorTempo.load(),
           (unsigned long long)fonte.estat.fragmentosVazios.load());
    return 0;
}
