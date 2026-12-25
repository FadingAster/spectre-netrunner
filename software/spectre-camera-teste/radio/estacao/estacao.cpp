// Spectre: estação de terra com o WFB-ng de verdade e o ar simulado (ar.h). Roda no WSL; quem fala com o celular e com
// o receptor é o pc/ar.mjs, por um soquete UDP só, com uma letra na frente de cada pacote:
//   de lá: A = quadro do celular (radiotap + 802.11) · C = comando SPC1 · K = troca de cena · H = estou vivo · X = sair
//   para lá: V = vídeo RTP · E = estado SPC1 · S = quadro para o celular · I = números da cena, em JSON · H = devolvido com o sinal de agora, para medir o caminho
//   estacao <pasta com gs.key> <porta> [potencia=20 antenas=4 perdas=3 fila=50 semente=1 subida=1]
// Código nosso; liga com o WFB-ng e o PixelPilot (GPL-3.0). Nada é transmitido por rádio.
#include "ar.h"
#include "enlace.h"
#include "fonte_video.h"

#include "TxFrame.h"
#include "wfb-ng/src/rx.hpp"

#include <arpa/inet.h>
#include <atomic>
#include <cstdio>
#include <cstring>
#include <deque>
#include <map>
#include <mutex>
#include <netinet/in.h>
#include <poll.h>
#include <sys/eventfd.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <thread>
#include <unistd.h>
#include <vector>

namespace {

constexpr size_t RADIOTAP = sizeof(radiotap_header_ht), CAB = sizeof(ieee80211_header);

int64_t agora() {
    timespec t{};
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1000000000LL + t.tv_nsec;
}

int soquete = -1;
sockaddr_in repasse{};
std::atomic<bool> temRepasse{false};

void mandar(char letra, const void *p, size_t n) {
    if (!temRepasse) return;
    iovec v[2] = {{&letra, 1}, {const_cast<void *>(p), n}};
    msghdr m{};
    m.msg_name = &repasse;
    m.msg_namelen = sizeof(repasse);
    m.msg_iov = v;
    m.msg_iovlen = 2;
    sendmsg(soquete, &m, 0);
}

class Agregador : public Aggregator {
  public:
    Agregador(char letra, const std::string &chave, uint32_t canal) : Aggregator(chave, 0, canal), letra_(letra) {}
  protected:
    void send_to_socket(const uint8_t *p, uint16_t n) override { mandar(letra_, p, n); }
  private:
    char letra_;
};

struct NoAr { int64_t chega; bool subida; int mcs, largura; double sinal; std::vector<uint8_t> q; };
struct Conta { uint64_t n = 0, perdidos = 0, cheias = 0; double espera = 0, pior = 0, sinal = 0, ocupado = 0; };

std::mutex trava; // ar, fila e contas: a subida entra por outra linha
Ar *ar = nullptr;
std::deque<NoAr> fila;
Conta desce, sobe;
int acordar = -1, mcsSubida = 1;
int64_t ultimoNoAr = 0;
double sinalAgora = 0; // média dos últimos ~100 quadros da descida

/** Põe um quadro 802.11 (sem radiotap e sem FCS) no ar simulado. */
void porNoAr(bool subida, int mcs, int largura, const uint8_t *q, size_t n) {
    std::lock_guard<std::mutex> l(trava);
    Conta &c = subida ? sobe : desce;
    int64_t t = agora();
    auto v = ar->passar(static_cast<int>(n + 4), mcs, largura, t);
    c.n++;
    if (v.cheia) { c.cheias++; return; }
    double us = Ar::duracaoUs(static_cast<int>(n + 4), mcs, largura), esp = (v.chega - t) / 1e6 - us / 1e3;
    c.espera += esp;
    c.pior = std::max(c.pior, esp);
    c.sinal += v.sinal;
    if (!subida) sinalAgora += (v.sinal - sinalAgora) * (c.n == 1 ? 1 : 0.02);
    c.ocupado += us;
    if (!subida) ultimoNoAr = v.chega;
    if (v.perdido) { c.perdidos++; return; }
    fila.push_back({v.chega, subida, mcs, largura, v.sinal, std::vector<uint8_t>(q, q + n)});
}

/** Transmissor da estação (comandos): o do WFB-ng, com o ar simulado no lugar da placa. */
class TxEstacao : public Transmitter {
  public:
    TxEstacao(const std::string &chave, uint32_t canal) : Transmitter(1, 2, chave, 0, canal), canal_(canal) {}
    void selectOutput(int) override {}
    void dumpStats(FILE *, uint64_t, uint32_t &, uint32_t &, uint32_t &) override {}
  private:
    void injectPacket(const uint8_t *buf, size_t n) override {
        std::vector<uint8_t> q(CAB + n);
        std::memcpy(q.data(), ieee80211_header, CAB);
        q[0] = FRAME_TYPE_DATA;
        uint32_t c = htonl(canal_);
        std::memcpy(&q[SRC_MAC_THIRD_BYTE], &c, 4);
        std::memcpy(&q[DST_MAC_THIRD_BYTE], &c, 4);
        std::memcpy(&q[CAB], buf, n);
        porNoAr(true, mcsSubida, 20, q.data(), q.size());
        uint64_t um = 1;
        (void)!write(acordar, &um, sizeof(um));
    }
    uint32_t canal_;
};

std::map<std::string, std::string> campos(const std::string &t, char sep) {
    std::map<std::string, std::string> r;
    for (size_t i = 0; i < t.size();) {
        size_t f = t.find(sep, i);
        if (f == std::string::npos) f = t.size();
        size_t e = t.find('=', i);
        if (e != std::string::npos && e < f) r[t.substr(i, e - i)] = t.substr(e + 1, f - e - 1);
        i = f + 1;
    }
    return r;
}

} // namespace

int main(int argc, char **argv) {
    if (argc < 3) { fprintf(stderr, "uso: estacao <pasta com gs.key> <porta> [nome=valor...]\n"); return 2; }
    const std::string chave = std::string(argv[1]) + "/gs.key";
    const int porta = atoi(argv[2]);
    ArConfig cfg;
    for (int i = 3; i < argc; i++) for (auto &[k, v] : campos(argv[i], ' ')) {
        double x = atof(v.c_str());
        if (k == "potencia") cfg.potencia = x; else if (k == "antenas") cfg.antenas = x; else if (k == "perdas") cfg.perdas = x;
        else if (k == "fila") cfg.fila = x; else if (k == "semente") cfg.semente = static_cast<uint64_t>(x);
        else if (k == "subida") mcsSubida = static_cast<int>(x);
        else { fprintf(stderr, "opção não entendida: %s\n", k.c_str()); return 2; }
    }
    Ar meuAr(cfg);
    ar = &meuAr;
    prctl(PR_SET_TIMERSLACK, 1UL);

    soquete = socket(AF_INET, SOCK_DGRAM, 0);
    int buf = 8 << 20;
    setsockopt(soquete, SOL_SOCKET, SO_RCVBUF, &buf, sizeof(buf));
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(porta);
    // Uma estação que ficou sem dono ainda segura a porta por até 5 s.
    for (int i = 0; bind(soquete, reinterpret_cast<sockaddr *>(&a), sizeof(a)) < 0; i++) {
        if (i == 60) { perror("bind"); return 2; }
        usleep(100000);
    }
    acordar = eventfd(0, EFD_NONBLOCK);

    const EnlaceConfig padrao;
    const uint32_t chV = (padrao.linkId << 8) | Enlace::PORTA_VIDEO, chE = (padrao.linkId << 8) | Enlace::PORTA_ESTADO;
    Agregador aggV('V', chave, chV), aggE('E', chave, chE);
    auto tx = std::make_shared<TxEstacao>(chave, (padrao.linkId << 8) | Enlace::PORTA_COMANDO);
    FonteVideo comandos(tx, porta + 2, 0, false);
    std::thread tCmd([&] { comandos.rodar(); });
    int fdCmd = socket(AF_INET, SOCK_DGRAM, 0);
    sockaddr_in paraCmd = a;
    paraCmd.sin_port = htons(porta + 2);
    paraCmd.sin_addr.s_addr = htonl(INADDR_LOOPBACK);

    int64_t inicio = agora(), vivo = agora();
    auto fecharCena = [&] {
        std::lock_guard<std::mutex> l(trava);
        auto um = [](const Conta &c) {
            double ok = std::max<double>(1, c.n - c.cheias);
            char b[256];
            snprintf(b, sizeof(b), "{\"n\":%llu,\"perdidos\":%llu,\"cheias\":%llu,\"sinal\":%.1f,\"fila_ms\":%.2f,\"fila_pior_ms\":%.1f}",
                     (unsigned long long)c.n, (unsigned long long)c.perdidos, (unsigned long long)c.cheias, c.sinal / ok, c.espera / ok, c.pior);
            return std::string(b);
        };
        double s = std::max<int64_t>(1000000, std::min(agora(), ultimoNoAr) - inicio) / 1e9; // sem contar o tempo depois do último quadro
        char b[1024];
        int n = snprintf(b, sizeof(b), "{\"segundos\":%.2f,\"ar_ocupado\":%.3f,\"desce\":%s,\"sobe\":%s,"
                         "\"consertados\":%u,\"faltaram\":%u,\"entregues\":%u,\"nao_decifrou\":%u}",
                         s, (desce.ocupado + sobe.ocupado + cfg.intervalo * (desce.n - desce.cheias + sobe.n - sobe.cheias)) / (s * 1e6),
                         um(desce).c_str(), um(sobe).c_str(), aggV.count_p_fec_recovered, aggV.count_p_lost, aggV.count_p_outgoing, aggV.count_p_dec_err);
        mandar('I', b, n);
        desce = sobe = Conta();
        aggV.clear_stats();
        aggE.clear_stats();
        inicio = agora();
    };

    printf("estação pronta na porta %d\n", porta);
    fflush(stdout);
    std::vector<uint8_t> b(8192);
    // Sem notícia do pc/ar.mjs por 5 s: ele fechou.
    while (agora() - vivo < 5000000000LL) {
        int64_t espera = 100000000;
        {
            std::lock_guard<std::mutex> l(trava);
            if (!fila.empty()) espera = std::max<int64_t>(0, std::min(espera, fila.front().chega - agora()));
        }
        pollfd p[2] = {{soquete, POLLIN, 0}, {acordar, POLLIN, 0}};
        timespec t{0, static_cast<long>(espera)};
        ppoll(p, 2, &t, nullptr);
        if (p[1].revents) { uint64_t x; (void)!read(acordar, &x, sizeof(x)); }
        for (int k = 0; k < 32; k++) {
            sockaddr_in de{};
            socklen_t td = sizeof(de);
            ssize_t n = recvfrom(soquete, b.data(), b.size(), MSG_DONTWAIT, reinterpret_cast<sockaddr *>(&de), &td);
            if (n < 1) break;
            if (b[0] == 'H') {
                repasse = de; temRepasse = true; vivo = agora();
                int16_t s;
                { std::lock_guard<std::mutex> l(trava); s = static_cast<int16_t>(sinalAgora * 10); }
                if (n == 9) { std::memcpy(&b[9], &s, 2); mandar('H', &b[1], 10); }
            }
            else if (b[0] == 'X') vivo = 0;
            else if (b[0] == 'C') sendto(fdCmd, &b[1], n - 1, 0, reinterpret_cast<sockaddr *>(&paraCmd), sizeof(paraCmd));
            else if (b[0] == 'K') {
                fecharCena();
                auto c = campos(std::string(reinterpret_cast<char *>(&b[1]), n - 1), ';');
                std::lock_guard<std::mutex> l(trava);
                meuAr.mudar({atof(c["distancia"].c_str()), atof(c["obstaculo"].c_str()), atof(c["velocidade"].c_str())});
            } else if (b[0] == 'A' && n > static_cast<ssize_t>(1 + RADIOTAP + CAB) && b[3] == RADIOTAP && b[1 + RADIOTAP] == FRAME_TYPE_DATA) {
                int largura = (b[1 + MCS_FLAGS_OFF] & 3) == IEEE80211_RADIOTAP_MCS_BW_40 ? 40 : 20;
                porNoAr(false, b[1 + MCS_IDX_OFF], largura, &b[1 + RADIOTAP], n - 1 - RADIOTAP);
            }
        }
        for (;;) {
            NoAr q;
            {
                std::lock_guard<std::mutex> l(trava);
                if (fila.empty() || fila.front().chega > agora()) break;
                q = std::move(fila.front());
                fila.pop_front();
            }
            if (q.subida) { q.q.resize(q.q.size() + 4); mandar('S', q.q.data(), q.q.size()); continue; }
            uint32_t ch;
            std::memcpy(&ch, &q.q[SRC_MAC_THIRD_BYTE], 4);
            ch = ntohl(ch);
            int8_t s = static_cast<int8_t>(std::max(-120.0, std::min(-1.0, q.sinal)));
            int8_t rssi[RX_ANT_MAX] = {s, s, 1, 1}, ruido[RX_ANT_MAX] = {-95, -95, 1, 1};
            uint8_t ant[RX_ANT_MAX] = {0, 1, 0xff, 0xff};
            Aggregator *g = ch == chV ? &aggV : ch == chE ? static_cast<Aggregator *>(&aggE) : nullptr;
            if (g) g->process_packet(&q.q[CAB], q.q.size() - CAB, 0, ant, rssi, ruido, 5745, q.mcs, q.largura, nullptr);
        }
    }
    comandos.parar();
    tCmd.join();
    return 0;
}
