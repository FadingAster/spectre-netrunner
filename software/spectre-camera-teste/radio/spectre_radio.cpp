// Spectre: ponte JNI do rádio do drone (classe Java spectre.camerateste.RadioWfb).
//
// O app abre o EU2 (RTL8812EU) pelo UsbManager e passa o descritor de arquivo; daqui para baixo é tudo
// do processo do app, sem root e sem driver no kernel: libusb sobre o descritor, devourer (driver
// Realtek em espaço de usuário) e o Enlace (enlace.h), que faz o WFB-ng.
//
// Potência: aplicada como DESCONTO sobre a tabela calibrada do chip (SetTxPowerOffsetQdb, em quartos
// de dB), limitado ao maior desconto que o chip aceita. Nada aqui diz qual potência é permitida: isso
// é do operador. Não emitir sem antena ou carga de 50 ohms.
//
// Código nosso. Liga com o devourer (GPL-2.0), PixelPilot e WFB-ng (GPL-3.0).
#include "enlace.h"
#include "radio_udp.h"

#include "devourer/src/WiFiDriver.h"
#include "libusb.h"

#include <android/log.h>
#include <jni.h>

#include <memory>
#include <mutex>
#include <string>

#define TAG "spectre-radio"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, TAG, __VA_ARGS__)

namespace {

std::mutex m;
Enlace *enlace = nullptr; // só enquanto nativeRodar está dentro de Enlace::rodar()
bool pararPedido = false;
std::string ultimoErro, ultimoEstado;
int descontoAplicado = 0;

std::string str(JNIEnv *env, jstring s) {
    const char *c = env->GetStringUTFChars(s, nullptr);
    std::string r(c);
    env->ReleaseStringUTFChars(s, c);
    return r;
}

void erro(const std::string &e) {
    std::lock_guard<std::mutex> l(m);
    ultimoErro = e;
}

void comecar() {
    std::lock_guard<std::mutex> l(m);
    pararPedido = false;
    ultimoErro.clear();
    ultimoEstado.clear();
}

/** Roda o enlace até nativeParar(). Devolve 0, ou -4 se algo falhou no meio. */
int rodarEnlace(IRtlDevice *dev, const EnlaceConfig &cfg, int desconto) {
    Enlace e(dev, cfg);
    {
        std::lock_guard<std::mutex> l(m);
        descontoAplicado = desconto;
        enlace = &e;
        if (pararPedido) e.parar();
    }
    e.rodar();
    std::lock_guard<std::mutex> l(m);
    enlace = nullptr;
    ultimoEstado = e.estadoJson();
    if (e.erro().empty()) return 0;
    ultimoErro = e.erro();
    return -4;
}

int falhou(const std::exception &x) {
    std::lock_guard<std::mutex> l(m);
    enlace = nullptr;
    ultimoErro = x.what();
    return -5;
}

} // namespace

/**
 * Teste sem a placa: o mesmo enlace, com os quadros indo pelo Wi-Fi comum para a estação com o ar simulado no PC
 * (radio/estacao, pc/ar.mjs). Não liga rádio nenhum. Mesmas regras do nativeRodar.
 */
extern "C" JNIEXPORT jint JNICALL Java_spectre_camerateste_RadioWfb_nativeRodarUdp(
    JNIEnv *env, jclass, jstring jip, jint porta, jstring jchave, jint largura, jint mcs, jint k, jint n) {
    EnlaceConfig cfg;
    cfg.chave = str(env, jchave);
    cfg.largura = largura;
    cfg.mcs = mcs;
    cfg.k = k;
    cfg.n = n;
    comecar();
    try {
        RadioUdp dev(str(env, jip), porta);
        return rodarEnlace(&dev, cfg, 0);
    } catch (const std::exception &x) {
        return falhou(x);
    }
}

/**
 * Liga o rádio e só volta quando nativeParar() é chamado ou algo falha. Rodar numa thread própria.
 * Devolve 0 se parou normalmente, negativo em erro (o motivo fica em nativeEstado()).
 */
extern "C" JNIEXPORT jint JNICALL Java_spectre_camerateste_RadioWfb_nativeRodar(
    JNIEnv *env, jclass, jint fd, jstring jchave, jstring jpasta, jint canal, jint largura, jint mcs, jint k, jint n,
    jint descontoQdb) {
    EnlaceConfig cfg;
    cfg.chave = str(env, jchave);
    cfg.largura = largura;
    cfg.mcs = mcs;
    cfg.k = k;
    cfg.n = n;
    const std::string pasta = str(env, jpasta);
    comecar();

    libusb_context *ctx = nullptr;
    libusb_set_option(nullptr, LIBUSB_OPTION_NO_DEVICE_DISCOVERY);
    if (libusb_init(&ctx) < 0) { erro("libusb_init"); return -1; }
    libusb_device_handle *h = nullptr;
    if (libusb_wrap_sys_device(ctx, static_cast<intptr_t>(fd), &h) < 0) {
        libusb_exit(ctx);
        erro("libusb_wrap_sys_device");
        return -2;
    }
    if (libusb_kernel_driver_active(h, 0) == 1) libusb_detach_kernel_driver(h, 0);
    libusb_claim_interface(h, 0);

    int rc = 0;
    {
        WiFiDriver drv(std::make_shared<Logger>());
        devourer::DeviceConfig dc;
        dc.rx.enable_with_tx = true;  // Jaguar3: decidir antes do InitWrite para manter a recepção aberta
        dc.usb.lock_dir = pasta;      // /tmp não existe no Android
        dc.usb.rx_zerocopy = false;   // como o PixelPilot: só buffers comuns
        std::shared_ptr<IRtlDevice> dev = drv.CreateRtlDevice(h, ctx, nullptr, dc);
        if (!dev) {
            erro("CreateRtlDevice (o chip não respondeu ou não é suportado)");
            rc = -3;
        } else {
            try {
                dev->InitWrite(SelectedChannel{
                    .Channel = static_cast<uint8_t>(canal),
                    .ChannelOffset = 0,
                    .ChannelWidth = largura == 40 ? CHANNEL_WIDTH_40 : CHANNEL_WIDTH_20,
                });
                devourer::TxPowerCaps caps = dev->GetTxPowerCaps();
                int pedido = descontoQdb > 0 ? -descontoQdb : descontoQdb;
                if (caps.supported && pedido < caps.offset_min_qdb) pedido = caps.offset_min_qdb;
                int aplicado = dev->SetTxPowerOffsetQdb(pedido);
                LOGI("canal %d, %d MHz, MCS %d, FEC %d/%d, desconto de potência pedido %d qdB, aplicado %d qdB", canal,
                     largura, mcs, k, n, pedido, aplicado);
                rc = rodarEnlace(dev.get(), cfg, aplicado);
            } catch (const std::exception &x) {
                rc = falhou(x);
            }
            dev->Stop(); // desliga TX/RX do chip antes de soltar o USB
        }
    } // o aparelho some antes do libusb_exit
    libusb_release_interface(h, 0);
    libusb_exit(ctx);
    return rc;
}

extern "C" JNIEXPORT void JNICALL Java_spectre_camerateste_RadioWfb_nativeParar(JNIEnv *, jclass) {
    std::lock_guard<std::mutex> l(m);
    pararPedido = true;
    if (enlace) enlace->parar();
}

/** Contadores em JSON, para a tela. */
extern "C" JNIEXPORT jstring JNICALL Java_spectre_camerateste_RadioWfb_nativeEstado(JNIEnv *env, jclass) {
    std::lock_guard<std::mutex> l(m);
    std::string s = std::string("{\"ligado\":") + (enlace && enlace->rodando() ? "true" : "false") +
                    ",\"desconto_qdb\":" + std::to_string(descontoAplicado);
    std::string c = enlace ? enlace->estadoJson() : ultimoEstado;
    if (!c.empty()) s += "," + c;
    std::string e = ultimoErro;
    for (char &ch : e) if (ch == '"' || ch == '\\') ch = '\'';
    s += ",\"erro\":\"" + e + "\"}";
    return env->NewStringUTF(s.c_str());
}
