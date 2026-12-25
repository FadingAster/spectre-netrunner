// Spectre: entrada do vídeo de pilotar no rádio WFB-ng.
//
// Lê o RTP que o app manda para 127.0.0.1:<porta> e repassa ao transmissor do WFB-ng (FEC + cifra),
// como o laço do TxFrame do PixelPilot, com uma diferença: no último pacote de cada quadro (bit de
// marcador do RTP), completa o bloco de FEC na hora, em vez de esperar o quadro seguinte ou o
// tempo-limite. Assim, se um pacote do fim do quadro se perder no ar, a paridade que o recupera já
// foi enviada junto. Sem perda, os pacotes de dados saem na hora de qualquer jeito.
//
// Código nosso. Usa o Transmitter do PixelPilot (GPL-3.0) e o FEC e a cifra do WFB-ng (GPL-3.0):
// o binário resultante segue a GPL se for distribuído.
#pragma once

#include <atomic>
#include <cstdint>
#include <memory>

class Transmitter;

struct FonteVideoEstat {
    std::atomic<uint64_t> pacotes{0}, bytes{0}, quadros{0};
    std::atomic<uint64_t> fechadosNoQuadro{0}, fragmentosVazios{0}, fechadosPorTempo{0}, grandes{0};
};

class FonteVideo {
  public:
    /**
     * @param tx              transmissor já criado (USB no celular, UDP no teste do PC)
     * @param porta           porta UDP local de onde vem o RTP (só 127.0.0.1)
     * @param fecTimeoutMs    reserva: completa o bloco depois desse tempo sem pacotes (0 = nunca)
     * @param fecharNoQuadro  completa o bloco no último pacote de cada quadro
     */
    FonteVideo(std::shared_ptr<Transmitter> tx, int porta, int fecTimeoutMs, bool fecharNoQuadro);
    ~FonteVideo();

    /** Laço principal; volta quando parar() é chamado. Lança std::runtime_error se o soquete falhar. */
    void rodar();
    void parar() { parar_ = true; }

    FonteVideoEstat estat;

  private:
    /** Completa o bloco aberto com fragmentos vazios (a paridade sai no último); devolve quantos. */
    int completarBloco();

    std::shared_ptr<Transmitter> tx_;
    int fd_ = -1;
    int fecTimeoutMs_;
    bool fecharNoQuadro_;
    std::atomic<bool> parar_{false};
};
