// NETRUNNER: teste de leitura do controle Xbox One por fio no ESP32-S3.
// Só lê o controle e mostra no monitor serial. Não fala com rádio nem motor.
//
// Ligação: D- no GPIO 19, D+ no GPIO 20, 5 V e GND no conector USB-A do controle.
// Monitor serial: porta USB "UART"/"COM" da placa, 115200.
#include <Arduino.h>
#include "usb/usb_host.h"
#include "xbox_gip.h"

#if !CONFIG_IDF_TARGET_ESP32S3
#error "Este teste é para o ESP32-S3."
#endif

static const uint32_t MOSTRAR_MS = 100;
static const int TAM = 64;

static usb_host_client_handle_t cliente;
static usb_device_handle_t aparelho;
static usb_transfer_t *entrada, *saida;
static uint16_t vid, pid;
static uint8_t epEntrada, epSaida, sequencia;
static int passoInicio;
static bool pegouInterface, saidaOcupada, entradaAtiva, acabou, pararEntrada;
static uint8_t enderecoNovo;
static bool confirmar;
static uint8_t seqConfirmar;
static gip::Estado estado;
static uint32_t pacotes, pacotesAntes;
static bool brutoMostrado[256];

static void enviarProximo() {
  if (!aparelho || acabou || saidaOcupada || !saida) return;
  size_t n = 0;
  if (confirmar) {
    n = gip::montarConfirmacao(seqConfirmar, saida->data_buffer, TAM);
    confirmar = false;
  } else if (passoInicio >= 0) {
    n = gip::montarInicio(passoInicio, vid, pid, sequencia, saida->data_buffer, TAM);
    if (n == 0) { passoInicio = -1; return; }
    passoInicio++;
    if (++sequencia == 0) sequencia = 1;
  }
  if (n == 0) return;
  saida->num_bytes = n;
  esp_err_t r = usb_host_transfer_submit(saida);
  if (r == ESP_OK) saidaOcupada = true;
  else Serial.printf("ERRO ao enviar: %s\n", esp_err_to_name(r));
}

static void aoEnviar(usb_transfer_t *t) {
  saidaOcupada = false;
  if (t->status != USB_TRANSFER_STATUS_COMPLETED) {
    Serial.printf("Envio terminou com status %d\n", (int)t->status);
    return;
  }
  enviarProximo();
}

static void aoReceber(usb_transfer_t *t) {
  entradaAtiva = false;
  if (t->status != USB_TRANSFER_STATUS_COMPLETED) {
    if (t->status != USB_TRANSFER_STATUS_NO_DEVICE && t->status != USB_TRANSFER_STATUS_CANCELED)
      Serial.printf("Leitura terminou com status %d. Desligue e ligue o controle.\n", (int)t->status);
    pararEntrada = true;
    return;
  }
  const uint8_t *d = t->data_buffer;
  const size_t n = t->actual_num_bytes;
  // Mostra o primeiro pacote de cada tipo, para diagnóstico.
  if (n > 0 && !brutoMostrado[d[0]]) {
    brutoMostrado[d[0]] = true;
    Serial.printf("Primeiro pacote 0x%02x (%u bytes):", d[0], (unsigned)n);
    // O anúncio traz o identificador único do controle: não mostrar o conteúdo.
    if (d[0] == gip::CMD_ENTRADA || d[0] == gip::CMD_BOTAO_XBOX) {
      for (size_t i = 0; i < n; i++) Serial.printf(" %02x", d[i]);
    } else {
      Serial.print(" conteúdo omitido");
    }
    Serial.println();
  }
  if (gip::interpretar(d, n, estado) == gip::Resultado::Entrada) pacotes++;
  if (gip::precisaConfirmar(d, n)) {
    confirmar = true;
    seqConfirmar = d[2];
    enviarProximo();
  }
  if (acabou || pararEntrada) return;
  esp_err_t r = usb_host_transfer_submit(t);
  if (r == ESP_OK) entradaAtiva = true;
  else Serial.printf("ERRO ao ler: %s\n", esp_err_to_name(r));
}

static void aoEvento(const usb_host_client_event_msg_t *m, void *) {
  if (m->event == USB_HOST_CLIENT_EVENT_NEW_DEV) {
    enderecoNovo = m->new_dev.address;
  } else if (m->event == USB_HOST_CLIENT_EVENT_DEV_GONE) {
    Serial.println("Controle desconectado.");
    acabou = true;
  }
}

// Procura a interface de dados do controle: FF / 47 / D0, interface 0, alternativa 0.
static bool acharInterface(const usb_config_desc_t *cfg, uint16_t &mps) {
  epEntrada = epSaida = 0;
  mps = 0;
  int pos = 0;
  bool dentro = false;
  const usb_standard_desc_t *d = (const usb_standard_desc_t *)cfg;
  while ((d = usb_parse_next_descriptor(d, cfg->wTotalLength, &pos)) != nullptr) {
    if (d->bDescriptorType == USB_B_DESCRIPTOR_TYPE_INTERFACE) {
      const usb_intf_desc_t *i = (const usb_intf_desc_t *)d;
      Serial.printf("  interface %u alt %u: classe %02x/%02x/%02x\n", i->bInterfaceNumber, i->bAlternateSetting,
                    i->bInterfaceClass, i->bInterfaceSubClass, i->bInterfaceProtocol);
      dentro = i->bInterfaceNumber == 0 && i->bAlternateSetting == 0 && i->bInterfaceClass == 0xff &&
               i->bInterfaceSubClass == 0x47 && i->bInterfaceProtocol == 0xd0;
    } else if (dentro && d->bDescriptorType == USB_B_DESCRIPTOR_TYPE_ENDPOINT) {
      const usb_ep_desc_t *e = (const usb_ep_desc_t *)d;
      if ((e->bmAttributes & USB_BM_ATTRIBUTES_XFERTYPE_MASK) != USB_BM_ATTRIBUTES_XFER_INT) continue;
      if (e->bEndpointAddress & 0x80) {
        if (!epEntrada) {
          epEntrada = e->bEndpointAddress;
          mps = USB_EP_DESC_GET_MPS(e);
        }
      } else if (!epSaida) {
        epSaida = e->bEndpointAddress;
      }
    }
  }
  return epEntrada && epSaida && mps > 0 && mps <= TAM;
}

static void fechar() {
  if (entrada) { usb_host_transfer_free(entrada); entrada = nullptr; }
  if (saida) { usb_host_transfer_free(saida); saida = nullptr; }
  if (pegouInterface) { usb_host_interface_release(cliente, aparelho, 0); pegouInterface = false; }
  if (aparelho) { usb_host_device_close(cliente, aparelho); aparelho = nullptr; }
  acabou = false;
  Serial.println("Esperando o controle...");
}

static bool falhou(const char *onde, esp_err_t r) {
  if (r == ESP_OK) return false;
  Serial.printf("ERRO em %s: %s\n", onde, esp_err_to_name(r));
  return true;
}

// Em caso de erro, marca "acabou" e o loop fecha tudo.
static bool preparar() {
  const usb_device_desc_t *dd;
  const usb_config_desc_t *cfg;
  if (falhou("ler descritor", usb_host_get_device_descriptor(aparelho, &dd))) return false;
  if (falhou("ler configuração", usb_host_get_active_config_descriptor(aparelho, &cfg))) return false;
  vid = dd->idVendor;
  pid = dd->idProduct;
  Serial.printf("Aparelho USB %04x:%04x\n", vid, pid);

  uint16_t mps;
  if (!acharInterface(cfg, mps)) {
    Serial.println("Não é um controle no protocolo do Xbox One. Copie as linhas acima.");
    return false;
  }
  if (falhou("pegar interface", usb_host_interface_claim(cliente, aparelho, 0, 0))) return false;
  pegouInterface = true;
  if (falhou("reservar leitura", usb_host_transfer_alloc(TAM, 0, &entrada))) return false;
  if (falhou("reservar envio", usb_host_transfer_alloc(TAM, 0, &saida))) return false;

  entrada->device_handle = aparelho;
  entrada->bEndpointAddress = epEntrada;
  entrada->callback = aoReceber;
  entrada->num_bytes = mps;  // a leitura precisa ser múltipla do tamanho máximo do pacote
  saida->device_handle = aparelho;
  saida->bEndpointAddress = epSaida;
  saida->callback = aoEnviar;

  estado = gip::Estado{};
  memset(brutoMostrado, 0, sizeof brutoMostrado);
  pacotes = pacotesAntes = 0;
  sequencia = 1;
  passoInicio = 0;
  saidaOcupada = confirmar = pararEntrada = false;
  if (falhou("começar a ler", usb_host_transfer_submit(entrada))) return false;
  entradaAtiva = true;
  return true;
}

static void abrir(uint8_t endereco) {
  if (falhou("abrir", usb_host_device_open(cliente, endereco, &aparelho))) {
    aparelho = nullptr;
    return;
  }
  if (!preparar()) {
    acabou = true;
    return;
  }
  Serial.println("Controle aberto. Mexa nos analógicos e aperte os botões.");
  enviarProximo();
}

static void tarefaBiblioteca(void *) {
  for (;;) {
    uint32_t avisos = 0;
    usb_host_lib_handle_events(portMAX_DELAY, &avisos);
    if (avisos & USB_HOST_LIB_EVENT_FLAGS_NO_CLIENTS) usb_host_device_free_all();
  }
}

static void mostrar() {
  static uint32_t antes;
  const uint32_t agora = millis();
  if (agora - antes < MOSTRAR_MS || pacotes == pacotesAntes) return;
  antes = agora;
  pacotesAntes = pacotes;
  const gip::Estado &e = estado;
  Serial.printf("E %6d %6d | D %6d %6d | LT %4u RT %4u |", e.lx, e.ly, e.rx, e.ry, e.lt, e.rt);
  const struct { bool v; const char *n; } botoes[] = {
    {e.a, "A"}, {e.b, "B"}, {e.x, "X"}, {e.y, "Y"}, {e.lb, "LB"}, {e.rb, "RB"}, {e.l3, "L3"}, {e.r3, "R3"},
    {e.menu, "MENU"}, {e.view, "VIEW"}, {e.cima, "CIMA"}, {e.baixo, "BAIXO"}, {e.esquerda, "ESQ"},
    {e.direita, "DIR"}, {e.xbox, "XBOX"}};
  for (const auto &b : botoes) if (b.v) Serial.printf(" %s", b.n);
  Serial.println();
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\nNETRUNNER: teste do Xbox One no ESP32-S3");
  usb_host_config_t h = {};
  h.intr_flags = ESP_INTR_FLAG_LEVEL1;
  ESP_ERROR_CHECK(usb_host_install(&h));
  if (xTaskCreatePinnedToCore(tarefaBiblioteca, "usb", 4096, nullptr, 5, nullptr, 0) != pdPASS) {
    Serial.println("ERRO: sem memória para a tarefa USB");
    abort();
  }
  usb_host_client_config_t c = {};
  c.is_synchronous = false;
  c.max_num_event_msg = 5;
  c.async.client_event_callback = aoEvento;
  ESP_ERROR_CHECK(usb_host_client_register(&c, &cliente));
  Serial.println("Esperando o controle...");
}

void loop() {
  usb_host_client_handle_events(cliente, pdMS_TO_TICKS(10));
  if (enderecoNovo && !aparelho) {
    const uint8_t n = enderecoNovo;
    enderecoNovo = 0;
    abrir(n);
  }
  if (acabou && !entradaAtiva && !saidaOcupada) fechar();
  if (aparelho && !acabou) mostrar();
}
