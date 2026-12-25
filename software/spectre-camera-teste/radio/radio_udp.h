// Spectre: "placa de rádio" que manda pelo Wi-Fi comum (UDP), para testar o WFB-ng do celular sem o EU2.
// Tudo acima dela é o de verdade (correção de erros, cifra, canais); o ar é simulado do outro lado (estacao/).
#pragma once

#include "devourer/src/IRtlDevice.h"

#include <atomic>
#include <string>

class RadioUdp : public IRtlDevice {
  public:
    /** Lança std::runtime_error se o endereço não serve. */
    RadioUdp(const std::string &ip, int porta);
    ~RadioUdp();

    void Init(Action_ParsedRadioPacket, SelectedChannel) override {}
    void InitWrite(SelectedChannel) override {}
    void SetMonitorChannel(SelectedChannel) override {}
    SelectedChannel GetSelectedChannel() override { return {}; }

    /** Quadros 802.11 com 4 bytes de FCS no fim, como o devourer entrega. Bloqueia até StopRxLoop(). */
    void StartRxLoop(Action_ParsedRadioPacket cb) override;
    void StopRxLoop() override { parar_ = true; }
    /** O quadro vai inteiro, com o radiotap: é nele que o ar simulado lê a velocidade pedida. */
    bool send_packet(const uint8_t *p, size_t n) override;

  private:
    int fd_ = -1;
    std::atomic<bool> parar_{false};
};
