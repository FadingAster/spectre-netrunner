// Spectre: ver radio_udp.h.
#include "radio_udp.h"

#include "devourer/src/RxPacket.h"

#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <netinet/in.h>
#include <netinet/ip.h>
#include <stdexcept>
#include <sys/socket.h>
#include <unistd.h>

RadioUdp::RadioUdp(const std::string &ip, int porta) {
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_port = htons(static_cast<uint16_t>(porta));
    if (inet_pton(AF_INET, ip.c_str(), &a.sin_addr) != 1) throw std::runtime_error("endereço do PC inválido");
    fd_ = ::socket(AF_INET, SOCK_DGRAM, 0);
    if (fd_ < 0) throw std::runtime_error(std::string("socket: ") + std::strerror(errno));
    int buf = 1 << 20, tos = IPTOS_LOWDELAY;
    timeval t{0, 100000};
    ::setsockopt(fd_, SOL_SOCKET, SO_SNDBUF, &buf, sizeof(buf));
    ::setsockopt(fd_, IPPROTO_IP, IP_TOS, &tos, sizeof(tos));
    ::setsockopt(fd_, SOL_SOCKET, SO_RCVTIMEO, &t, sizeof(t));
    if (::connect(fd_, reinterpret_cast<sockaddr *>(&a), sizeof(a)) < 0) { // só aceita resposta do PC
        int e = errno;
        ::close(fd_);
        throw std::runtime_error(std::string("connect: ") + std::strerror(e));
    }
}

RadioUdp::~RadioUdp() { ::close(fd_); }

bool RadioUdp::send_packet(const uint8_t *p, size_t n) { return ::send(fd_, p, n, 0) == static_cast<ssize_t>(n); }

void RadioUdp::StartRxLoop(Action_ParsedRadioPacket cb) {
    uint8_t b[4096];
    while (!parar_) {
        ssize_t n = ::recv(fd_, b, sizeof(b), 0);
        if (n <= 0) continue; // tempo-limite, ou o PC ainda não abriu a porta
        Packet p{};
        p.Data = std::span<uint8_t>(b, static_cast<size_t>(n));
        cb(p);
    }
}
