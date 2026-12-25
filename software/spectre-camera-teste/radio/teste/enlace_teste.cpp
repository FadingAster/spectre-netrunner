// Spectre: teste no PC do Enlace (enlace.cpp, o mesmo código do celular) com um rádio falso no lugar do EU2.
//
//   drone (Enlace)                         "ar" (perda sorteada)        estação (WFB-ng, como na NETRUNNER)
//   RTP -> base      -> vídeo 0x00   ->  RadioFalso::send_packet  ->  agregador gs.key -> base+10 (conferido aqui)
//   SPC1 -> base+5   -> estado 0x30  ->           〃               ->  agregador gs.key -> base+11 (comandos.mjs)
//   base+4 (Comandos) <- comando 0xB0 <- RadioFalso::entregar     <-  transmissor gs.key <- base+12 (comandos.mjs)
//
// O vídeo é sintético (RTP com marcador no fim de cada quadro e conteúdo conferível pelo número de sequência).
// O canal SPC1 é exercitado de fora, pelo celular falso em Java e pela estação em Node (enlace-teste.sh).
//   enlace_teste <pasta das chaves> <porta base> <perda %> <segundos>
#include "enlace.h"
#include "fonte_video.h"

#include "TxFrame.h"
#include "devourer/src/IRtlDevice.h"
#include "devourer/src/RxPacket.h"
#include "wfb-ng/src/rx.hpp"

#include <algorithm>
#include <arpa/inet.h>
#include <condition_variable>
#include <cstdio>
#include <cstring>
#include <mutex>
#include <netinet/in.h>
#include <random>
#include <sys/socket.h>
#include <thread>
#include <unistd.h>
#include <vector>

namespace {

std::mt19937 rnd(4321);
std::mutex mRnd;
double perda = 0;
std::atomic<uint64_t> noAr{0}, perdidosAr{0}, subida{0}, perdidosSubida{0};

bool perder(const uint8_t *wfb) {
    if (wfb[0] == WFB_PACKET_SESSION) return false; // a chave de sessão se repete a cada 1 s no ar
    std::lock_guard<std::mutex> l(mRnd);
    return std::uniform_real_distribution<double>(0, 100)(rnd) < perda;
}

/** Faz o papel do EU2: o que o Enlace manda vai para noAr; entregar() simula um quadro recebido. */
class RadioFalso : public IRtlDevice {
  public:
    std::function<void(const uint8_t *, size_t)> aoEnviar;

    void Init(Action_ParsedRadioPacket, SelectedChannel) override {}
    void InitWrite(SelectedChannel) override {}
    void SetMonitorChannel(SelectedChannel) override {}
    SelectedChannel GetSelectedChannel() override { return {}; }

    void StartRxLoop(Action_ParsedRadioPacket p) override {
        std::unique_lock<std::mutex> l(m_);
        cb_ = std::move(p);
        cv_.wait(l, [this] { return parado_; });
        cb_ = nullptr;
    }
    void StopRxLoop() override {
        std::lock_guard<std::mutex> l(m_);
        parado_ = true;
        cv_.notify_all();
    }
    bool send_packet(const uint8_t *p, size_t n) override {
        size_t rt = p[2] | (p[3] << 8); // tamanho do radiotap (little-endian)
        if (rt >= n) return false;
        aoEnviar(p + rt, n - rt);
        return true;
    }
    /** Quadro 802.11 completo, já com os 4 bytes de FCS no fim, como o devourer entrega. */
    void entregar(std::vector<uint8_t> &q) {
        std::lock_guard<std::mutex> l(m_);
        if (!cb_) return;
        Packet p{};
        p.Data = std::span<uint8_t>(q.data(), q.size());
        cb_(p);
    }

  private:
    std::mutex m_;
    std::condition_variable cv_;
    Action_ParsedRadioPacket cb_;
    bool parado_ = false;
};

/** Transmissor da estação: põe o cabeçalho 802.11 e o FCS e entrega ao rádio falso do drone. */
class TxEstacao : public Transmitter {
  public:
    TxEstacao(const std::string &chave, uint32_t canal, RadioFalso &r)
            : Transmitter(1, 2, chave, 0, canal), canal_(canal), r_(r) {}
    void selectOutput(int) override {}
    void dumpStats(FILE *, uint64_t, uint32_t &, uint32_t &, uint32_t &) override {}

  private:
    void injectPacket(const uint8_t *buf, size_t size) override {
        subida++;
        if (perder(buf)) { perdidosSubida++; return; }
        std::vector<uint8_t> q(sizeof(ieee80211_header) + size + 4, 0);
        std::memcpy(q.data(), ieee80211_header, sizeof(ieee80211_header));
        q[0] = FRAME_TYPE_DATA;
        uint32_t c = htonl(canal_);
        std::memcpy(&q[SRC_MAC_THIRD_BYTE], &c, 4);
        std::memcpy(&q[DST_MAC_THIRD_BYTE], &c, 4);
        std::memcpy(&q[sizeof(ieee80211_header)], buf, size);
        r_.entregar(q);
    }
    uint32_t canal_;
    RadioFalso &r_;
};

int udpLocal(int porta) {
    int fd = socket(AF_INET, SOCK_DGRAM, 0);
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(porta);
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (bind(fd, (sockaddr *)&a, sizeof(a)) < 0) { perror("bind"); exit(2); }
    int buf = 4 << 20;
    setsockopt(fd, SOL_SOCKET, SO_RCVBUF, &buf, sizeof(buf));
    return fd;
}

/** Conteúdo conferível do pacote número i do vídeo sintético. */
size_t pacote(uint32_t i, bool fim, uint8_t *b) {
    size_t n = 300 + (i * 397) % 900; // 300 a 1199 bytes, como o Transmissor (até 1200)
    b[0] = 0x80;
    b[1] = static_cast<uint8_t>(96 | (fim ? 0x80 : 0));
    b[2] = static_cast<uint8_t>(i >> 8);
    b[3] = static_cast<uint8_t>(i);
    std::memcpy(b + 4, &i, 4); // número inteiro (não só os 16 bits do RTP)
    std::memset(b + 8, 0, 4);
    for (size_t k = 12; k < n; k++) b[k] = static_cast<uint8_t>(i * 31 + k * 7);
    return n;
}

} // namespace

int main(int argc, char **argv) {
    if (argc < 5) { fprintf(stderr, "uso: enlace_teste <chaves> <base> <perda%%> <segundos>\n"); return 2; }
    const std::string dir = argv[1];
    const int base = atoi(argv[2]);
    perda = atof(argv[3]);
    const int segundos = atoi(argv[4]);

    RadioFalso radio;
    EnlaceConfig c;
    c.chave = dir + "/drone.key";
    c.udpVideo = base;
    c.udpComandos = base + 4;
    c.udpEstado = base + 5;

    // Estação: dois agregadores (vídeo e estado) e um transmissor (comandos).
    const uint32_t chV = (c.linkId << 8) | Enlace::PORTA_VIDEO, chE = (c.linkId << 8) | Enlace::PORTA_ESTADO;
    AggregatorUDPv4 aggV("127.0.0.1", base + 10, dir + "/gs.key", 0, chV, 0);
    AggregatorUDPv4 aggE("127.0.0.1", base + 11, dir + "/gs.key", 0, chE, 0);
    std::mutex mAgg;
    uint64_t outros = 0;
    radio.aoEnviar = [&](const uint8_t *q, size_t n) {
        noAr++;
        if (n <= sizeof(ieee80211_header) || q[0] != FRAME_TYPE_DATA) { outros++; return; }
        const uint8_t *w = q + sizeof(ieee80211_header);
        if (perder(w)) { perdidosAr++; return; }
        uint32_t ch;
        std::memcpy(&ch, q + SRC_MAC_THIRD_BYTE, 4);
        ch = ntohl(ch);
        int8_t rssi[4] = {-40, -40, 1, 1}, ruido[4] = {1, 1, 1, 1};
        uint8_t ant[4] = {1, 1, 1, 1};
        std::lock_guard<std::mutex> l(mAgg);
        if (ch == chV) aggV.process_packet(w, n - sizeof(ieee80211_header), 0, ant, rssi, ruido, 5745, 1, 20, nullptr);
        else if (ch == chE) aggE.process_packet(w, n - sizeof(ieee80211_header), 0, ant, rssi, ruido, 5745, 1, 20, nullptr);
        else outros++;
    };
    auto txCmd = std::make_shared<TxEstacao>(dir + "/gs.key", (c.linkId << 8) | Enlace::PORTA_COMANDO, radio);
    FonteVideo entradaCmd(txCmd, base + 12, 0, false);

    // Vídeo recebido na estação.
    int fdOut = udpLocal(base + 10);
    std::atomic<bool> fim{false};
    std::atomic<uint64_t> recebidos{0}, corrompidos{0}, foraDeOrdem{0};
    std::thread rx([&] {
        uint8_t b[2048], ref[2048];
        int64_t ultimo = -1;
        timeval t{0, 100000};
        setsockopt(fdOut, SOL_SOCKET, SO_RCVTIMEO, &t, sizeof(t));
        while (!fim) {
            ssize_t n = recv(fdOut, b, sizeof(b), 0);
            if (n < 12) continue;
            uint32_t i;
            std::memcpy(&i, b + 4, 4);
            size_t m = pacote(i, (b[1] & 0x80) != 0, ref);
            if (static_cast<size_t>(n) != m || std::memcmp(b, ref, m)) corrompidos++;
            if (static_cast<int64_t>(i) <= ultimo) foraDeOrdem++;
            ultimo = i;
            recebidos++;
        }
    });

    Enlace e(&radio, c);
    std::thread tCmd([&] { entradaCmd.rodar(); });
    std::thread tEnlace([&] { e.rodar(); });

    // Vídeo sintético: 60 quadros/s, 20 pacotes por quadro, durante até 4 s.
    int fdIn = socket(AF_INET, SOCK_DGRAM, 0);
    sockaddr_in dst{};
    dst.sin_family = AF_INET;
    dst.sin_port = htons(base);
    dst.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    usleep(200000);
    uint32_t enviados = 0;
    const int quadros = 60 * std::min(segundos, 4);
    for (int q = 0; q < quadros; q++) {
        uint8_t b[2048];
        for (int p = 0; p < 20; p++) {
            size_t n = pacote(enviados, p == 19, b);
            sendto(fdIn, b, n, 0, (sockaddr *)&dst, sizeof(dst));
            enviados++;
        }
        usleep(16667);
    }
    // O resto do tempo fica para o canal SPC1 (celular falso e estação de fora).
    for (int s = std::min(segundos, 4); s < segundos; s++) sleep(1);
    usleep(300000);

    e.parar();
    entradaCmd.parar();
    tEnlace.join();
    tCmd.join();
    fim = true;
    rx.join();

    printf("RESUMO {\"perda_pct\":%.1f,\"rtp_enviados\":%u,\"rtp_recebidos\":%llu,\"corrompidos\":%llu,"
           "\"fora_de_ordem\":%llu,\"no_ar\":%llu,\"perdidos_no_ar\":%llu,\"subida\":%llu,\"perdidos_subida\":%llu,"
           "\"outros\":%llu,%s,\"erro\":\"%s\"}\n",
           perda, enviados, (unsigned long long)recebidos.load(), (unsigned long long)corrompidos.load(),
           (unsigned long long)foraDeOrdem.load(), (unsigned long long)noAr.load(),
           (unsigned long long)perdidosAr.load(), (unsigned long long)subida.load(),
           (unsigned long long)perdidosSubida.load(), (unsigned long long)outros, e.estadoJson().c_str(),
           e.erro().c_str());
    return 0;
}
