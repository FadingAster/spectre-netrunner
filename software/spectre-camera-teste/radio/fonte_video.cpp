// Spectre: entrada do vídeo de pilotar no rádio WFB-ng (ver fonte_video.h).
#include "fonte_video.h"

#include "TxFrame.h" // Transmitter (PixelPilot), WFB_PACKET_FEC_ONLY e MAX_PAYLOAD_SIZE (WFB-ng)

#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <netinet/in.h>
#include <poll.h>
#include <stdexcept>
#include <sys/socket.h>
#include <unistd.h>

FonteVideo::FonteVideo(std::shared_ptr<Transmitter> tx, int porta, int fecTimeoutMs, bool fecharNoQuadro)
        : tx_(std::move(tx)), fecTimeoutMs_(fecTimeoutMs), fecharNoQuadro_(fecharNoQuadro) {
    fd_ = ::socket(AF_INET, SOCK_DGRAM, 0);
    if (fd_ < 0) throw std::runtime_error(std::string("socket: ") + std::strerror(errno));
    int um = 1;
    ::setsockopt(fd_, SOL_SOCKET, SO_REUSEADDR, &um, sizeof(um));
    int buf = 1 << 20;
    ::setsockopt(fd_, SOL_SOCKET, SO_RCVBUF, &buf, sizeof(buf));
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(static_cast<uint16_t>(porta));
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK); // só o próprio celular manda vídeo para o rádio
    if (::bind(fd_, reinterpret_cast<sockaddr *>(&a), sizeof(a)) < 0) {
        int e = errno;
        ::close(fd_);
        throw std::runtime_error(std::string("bind ") + std::to_string(porta) + ": " + std::strerror(e));
    }
}

FonteVideo::~FonteVideo() {
    if (fd_ >= 0) ::close(fd_);
}

int FonteVideo::completarBloco() {
    // Cada chamada "só FEC" acrescenta um fragmento vazio (curto no ar); no k-ésimo, o Transmitter
    // calcula e envia a paridade e volta para o bloco seguinte, e a próxima chamada devolve false.
    int n = 0;
    while (tx_->sendPacket(nullptr, 0, WFB_PACKET_FEC_ONLY)) n++;
    return n;
}

static uint64_t agoraMs() {
    timespec t{};
    clock_gettime(CLOCK_MONOTONIC, &t);
    return static_cast<uint64_t>(t.tv_sec) * 1000u + static_cast<uint64_t>(t.tv_nsec) / 1000000u;
}

void FonteVideo::rodar() {
    uint8_t buf[MAX_PAYLOAD_SIZE + 1];
    uint64_t chave = 0;                                     // próximo anúncio da chave de sessão
    uint64_t fechar = fecTimeoutMs_ > 0 ? agoraMs() + fecTimeoutMs_ : 0;
    pollfd p{fd_, POLLIN, 0};
    while (!parar_) {
        uint64_t t = agoraMs();
        // Acorda pelo menos a cada 100 ms para ver o pedido de parar.
        int espera = 100;
        if (fechar) espera = static_cast<int>(fechar > t ? std::min<uint64_t>(fechar - t, 100) : 0);
        int rc = ::poll(&p, 1, espera);
        if (rc < 0) {
            if (errno == EINTR) continue;
            throw std::runtime_error(std::string("poll: ") + std::strerror(errno));
        }
        t = agoraMs();
        if (rc == 0) {
            if (fechar && t >= fechar) {
                int n = completarBloco();
                if (n) { estat.fechadosPorTempo++; estat.fragmentosVazios += n; }
                fechar = t + fecTimeoutMs_;
            }
            continue;
        }
        // Lê tudo o que já chegou antes de voltar ao poll.
        while (true) {
            ssize_t n = ::recv(fd_, buf, sizeof(buf), MSG_DONTWAIT);
            if (n < 0) break; // EAGAIN: nada mais por agora
            if (n > static_cast<ssize_t>(MAX_PAYLOAD_SIZE)) { estat.grandes++; continue; }
            if (t >= chave) {
                tx_->sendSessionKey();
                chave = t + SESSION_KEY_ANNOUNCE_MSEC;
            }
            tx_->sendPacket(buf, static_cast<size_t>(n), 0);
            estat.pacotes++;
            estat.bytes += static_cast<uint64_t>(n);
            // RTP: versão 2 no byte 0 e marcador no bit alto do byte 1 = último pacote do quadro.
            bool fimDoQuadro = n >= 12 && (buf[0] & 0xC0) == 0x80 && (buf[1] & 0x80);
            if (fimDoQuadro) {
                estat.quadros++;
                if (fecharNoQuadro_) {
                    int v = completarBloco();
                    if (v) { estat.fechadosNoQuadro++; estat.fragmentosVazios += v; }
                }
            }
        }
        if (fecTimeoutMs_ > 0) fechar = agoraMs() + fecTimeoutMs_;
    }
}
