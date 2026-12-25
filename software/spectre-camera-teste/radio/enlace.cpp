// Spectre: enlace WFB-ng do lado do drone (ver enlace.h).
#include "enlace.h"

#include "fonte_video.h"

#include "TxFrame.h" // Transmitter (PixelPilot); cabeçalhos e constantes do WFB-ng
#include "devourer/src/IRtlDevice.h"
#include "devourer/src/RxPacket.h"
#include "wfb-ng/src/rx.hpp"

#include <android/log.h>

#include <cstring>
#include <stdexcept>
#include <thread>
#include <vector>

#define TAG "spectre-radio"

/**
 * Como o UsbTransmitter do PixelPilot, com duas diferenças: o envio passa por uma trava (vídeo e
 * estado dividem o rádio) e conta sucessos e falhas.
 */
class TransmissorUsb : public Transmitter {
  public:
    TransmissorUsb(int k, int n, const std::string &chave, uint32_t canal, std::vector<uint8_t> rt, IRtlDevice *dev,
                   std::mutex &trava)
            : Transmitter(k, n, chave, 0, canal), canal_(canal), rt_(std::move(rt)), dev_(dev), trava_(trava) {}

    void selectOutput(int) override {}
    void dumpStats(FILE *, uint64_t, uint32_t &, uint32_t &, uint32_t &) override {}

    std::atomic<uint64_t> enviados{0}, falhas{0}, bytes{0};

  private:
    void injectPacket(const uint8_t *buf, size_t size) override {
        if (size > MAX_FORWARDER_PACKET_SIZE) throw std::runtime_error("pacote grande demais para o rádio");
        uint8_t h[sizeof(ieee80211_header)];
        std::memcpy(h, ieee80211_header, sizeof(h));
        h[0] = FRAME_TYPE_DATA; // o padrão do wfb_tx; qualquer estação WFB-ng aceita
        uint32_t c = htonl(canal_);
        std::memcpy(h + SRC_MAC_THIRD_BYTE, &c, 4);
        std::memcpy(h + DST_MAC_THIRD_BYTE, &c, 4);
        h[FRAME_SEQ_LB] = static_cast<uint8_t>(seq_ & 0xff);
        h[FRAME_SEQ_HB] = static_cast<uint8_t>((seq_ >> 8) & 0xff);
        seq_ += 16;

        quadro_.resize(rt_.size() + sizeof(h) + size);
        std::memcpy(quadro_.data(), rt_.data(), rt_.size());
        std::memcpy(quadro_.data() + rt_.size(), h, sizeof(h));
        std::memcpy(quadro_.data() + rt_.size() + sizeof(h), buf, size);
        bool ok;
        {
            std::lock_guard<std::mutex> l(trava_);
            ok = dev_->send_packet(quadro_.data(), quadro_.size());
        }
        if (ok) { enviados++; bytes += quadro_.size(); } else falhas++;
    }

    const uint32_t canal_;
    std::vector<uint8_t> rt_, quadro_;
    uint16_t seq_ = 0;
    IRtlDevice *dev_;
    std::mutex &trava_;
};

/** Cabeçalho radiotap HT (802.11n), montado como no TxFrame::run do PixelPilot. */
static std::vector<uint8_t> radiotapHt(int largura, int mcs) {
    std::vector<uint8_t> rt(radiotap_header_ht, radiotap_header_ht + sizeof(radiotap_header_ht));
    rt[MCS_FLAGS_OFF] = largura == 40 ? IEEE80211_RADIOTAP_MCS_BW_40 : IEEE80211_RADIOTAP_MCS_BW_20;
    rt[MCS_IDX_OFF] = static_cast<uint8_t>(mcs);
    return rt;
}

Enlace::Enlace(IRtlDevice *dev, const EnlaceConfig &c) : dev_(dev), c_(c) {
    auto rt = radiotapHt(c.largura, c.mcs);
    txVideo_ = std::make_shared<TransmissorUsb>(c.k, c.n, c.chave, (c.linkId << 8) | PORTA_VIDEO, rt, dev, travaEnvio_);
    txEstado_ = std::make_shared<TransmissorUsb>(1, 2, c.chave, (c.linkId << 8) | PORTA_ESTADO, rt, dev, travaEnvio_);
    fonteVideo_ = std::make_shared<FonteVideo>(txVideo_, c.udpVideo, 20, true);
    fonteEstado_ = std::make_shared<FonteVideo>(txEstado_, c.udpEstado, 0, false);
}

Enlace::~Enlace() = default;

void Enlace::falhou(const std::string &onde, const std::string &msg) {
    __android_log_print(ANDROID_LOG_ERROR, TAG, "%s: %s", onde.c_str(), msg.c_str());
    {
        std::lock_guard<std::mutex> l(m_);
        if (erro_.empty()) erro_ = onde + ": " + msg;
    }
    parar();
}

void Enlace::rodar() {
    rodando_ = true;
    auto laco = [this](std::shared_ptr<FonteVideo> f, const char *nome) {
        try {
            f->rodar();
        } catch (const std::exception &e) {
            falhou(nome, e.what());
        }
    };
    std::thread tVideo(laco, fonteVideo_, "video"), tEstado(laco, fonteEstado_, "estado");

    try {
        const uint32_t canalCmd = (c_.linkId << 8) | PORTA_COMANDO;
        const uint32_t canalCmdBe = htobe32(canalCmd);
        uint8_t id[4];
        std::memcpy(id, &canalCmdBe, 4);
        AggregatorUDPv4 agg("127.0.0.1", c_.udpComandos, c_.chave, 0, canalCmd, 0);
        auto aoReceber = [&](const Packet &p) {
            rxQuadros_++;
            const auto &d = p.Data;
            // Como o RxFrame do PixelPilot: quadro de dados (ou RTS, que o PixelPilot usa na subida) com o
            // canal repetido nos dois endereços. Data traz o FCS (4 bytes) no fim.
            if (d.size() < sizeof(ieee80211_header) + 4) return;
            if (d[0] != FRAME_TYPE_DATA && d[0] != FRAME_TYPE_RTS) return;
            if (d[10] != 0x57 || d[11] != 0x42 || d[16] != 0x57 || d[17] != 0x42) return;
            if (std::memcmp(&d[12], id, 4) || std::memcmp(&d[18], id, 4)) return;
            int8_t rssi[4] = {(int8_t)p.RxAtrib.rssi[0], (int8_t)p.RxAtrib.rssi[1], 1, 1};
            int8_t ruido[4] = {1, 1, 1, 1};
            uint8_t ant[4] = {1, 1, 1, 1};
            rxComandos_++;
            agg.process_packet(d.data() + sizeof(ieee80211_header), d.size() - sizeof(ieee80211_header) - 4, 0, ant,
                               rssi, ruido, 0, 0, 0, nullptr);
        };
        if (!parar_) dev_->StartRxLoop(aoReceber); // bloqueia até StopRxLoop()
    } catch (const std::exception &e) {
        falhou("recepção", e.what());
    }
    fonteVideo_->parar();
    fonteEstado_->parar();
    tVideo.join();
    tEstado.join();
    rodando_ = false;
}

void Enlace::parar() {
    parar_ = true;
    if (fonteVideo_) fonteVideo_->parar();
    if (fonteEstado_) fonteEstado_->parar();
    dev_->StopRxLoop();
}

std::string Enlace::erro() const {
    std::lock_guard<std::mutex> l(m_);
    return erro_;
}

std::string Enlace::estadoJson() const {
    auto u = [](const std::atomic<uint64_t> &a) { return static_cast<unsigned long long>(a.load()); };
    const FonteVideoEstat &f = fonteVideo_->estat;
    char b[640];
    snprintf(b, sizeof(b),
             "\"rtp\":%llu,\"quadros\":%llu,\"fechados_no_quadro\":%llu,\"grandes\":%llu,\"ar_video\":%llu,"
             "\"falhas_video\":%llu,\"ar_estado\":%llu,\"falhas_estado\":%llu,\"rx_quadros\":%llu,\"rx_comandos\":%llu",
             u(f.pacotes), u(f.quadros), u(f.fechadosNoQuadro), u(f.grandes), u(txVideo_->enviados),
             u(txVideo_->falhas), u(txEstado_->enviados), u(txEstado_->falhas), u(rxQuadros_), u(rxComandos_));
    return b;
}
