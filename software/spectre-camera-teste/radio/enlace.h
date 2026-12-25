// Spectre: enlace WFB-ng do lado do drone sobre um IRtlDevice do devourer (o EU2 no celular, ou um
// rádio falso no teste do PC). Sem libusb nem JNI aqui: isso fica em spectre_radio.cpp.
//
//   RTP local  -> udpVideo   -> FEC k/n + cifra -> rádio, porta 0x00 (vídeo do WFB-ng)
//   SPC1 local -> udpEstado  -> FEC 1/2 + cifra -> rádio, porta 0x30 (estado e respostas)
//   rádio, porta 0xB0 (comandos da estação) -> decifra + FEC -> 127.0.0.1:udpComandos
//
// As portas de rádio 0x30/0xB0 são escolha nossa: não colidem com as do WFB-ng (vídeo 0x00,
// mavlink 0x10/0x90, túnel 0x20/0xA0). O link_id padrão é o do WFB-ng (7669206).
//
// Código nosso. Usa o devourer (GPL-2.0), o Transmitter do PixelPilot (GPL-3.0) e o WFB-ng
// (GPL-3.0): o binário resultante segue a GPL se for distribuído.
#pragma once

#include <atomic>
#include <cstdint>
#include <memory>
#include <mutex>
#include <string>

class IRtlDevice;
class FonteVideo;
class TransmissorUsb;

struct EnlaceConfig {
    std::string chave;      // drone.key: secreta do drone + pública da estação
    int largura = 20;       // MHz (20 ou 40)
    int mcs = 3;
    int k = 8, n = 12;      // FEC do vídeo
    int udpVideo = 5600, udpEstado = 5605, udpComandos = 5604;
    uint32_t linkId = 7669206;
};

class Enlace {
  public:
    static constexpr uint8_t PORTA_VIDEO = 0x00, PORTA_ESTADO = 0x30, PORTA_COMANDO = 0xB0;

    /** Cria transmissores e soquetes (lança std::runtime_error se a chave ou uma porta falhar). */
    Enlace(IRtlDevice *dev, const EnlaceConfig &c);
    ~Enlace();

    /** Bloqueia: vídeo e estado em threads próprias, recepção nesta (StartRxLoop) até parar(). */
    void rodar();
    void parar();

    /** Contadores em JSON. */
    std::string estadoJson() const;
    std::string erro() const;
    bool rodando() const { return rodando_; }

  private:
    void falhou(const std::string &onde, const std::string &msg);

    IRtlDevice *dev_;
    EnlaceConfig c_;
    std::mutex travaEnvio_;   // os dois transmissores dividem o rádio
    mutable std::mutex m_;
    std::shared_ptr<TransmissorUsb> txVideo_, txEstado_;
    std::shared_ptr<FonteVideo> fonteVideo_, fonteEstado_;
    std::atomic<uint64_t> rxQuadros_{0}, rxComandos_{0};
    std::atomic<bool> parar_{false}, rodando_{false};
    std::string erro_;
};
