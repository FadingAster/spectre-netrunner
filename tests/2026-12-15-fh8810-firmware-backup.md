# Registro de teste — FH8810: shell, backup integral e análise de firmware

| Campo | Valor |
|---|---|
| Data | 2026-12-15 |
| Subsistema | fh8810-lab |
| Teste (matriz) | FH8810 shell root + backup integral da flash + análise offline |
| Responsável | Proprietário da bancada |
| Hardware e revisão | Câmera ANJIA HD-IPC, modelo AJ0006, placa YYF100 V1.1, SoC Fullhan FH8810 |
| Firmware/software e versão | Firmware `v170825.1030`; ferramentas: `software/fh8810/fh8810.mjs`, `software/fh8810/tftp-recv.mjs`; WSL Ubuntu 24.04 (binwalk, 7z, jefferson) |
| Alimentação usada | Cabo USB-A→DC artesanal (5 V nominal, não medido); câmera já energizada e em rede — sem nova intervenção elétrica nesta sessão |
| Pré-condições de segurança | Operações **somente leitura**; câmera em LAN isolada; nenhuma escrita/flash; firmware baixado tratado como dado não confiável, em diretório isolado |

## Objetivo

Confirmar acesso de shell pela porta 23; identificar kernel, arquitetura, mapa de flash, serviços e drivers; realizar backup integral verificável dos 8 MiB da flash; identificar o sensor; e avaliar a compatibilidade do firmware de referência AJ0186, tudo sem alterar o dispositivo.

## Procedimento

1. Login de root por Telnet (porta 23) com a ferramenta `fh8810.mjs` (credenciais fora do Git). Coleta somente leitura: `uname -a`, `/proc/cpuinfo`, `/proc/mtd`, `/proc/cmdline`, `/proc/net/tcp`, `cat /proc/modules`, `mount`, `ps`.
2. Backup partição a partição: no dispositivo, `tftp -p -b 1400 -l /dev/mtdblockN -r mtdN.bin <PC> 6969`, recebido pelo servidor TFTP local (`tftp-recv.mjs`). Hash no dispositivo com `md5sum /dev/mtdN` para conferência.
3. Concatenação da imagem completa e cálculo de md5/sha256.
4. Análise offline em WSL: `binwalk` na imagem/partições; CramFS (`mtd5`) extraído com `7z`; JFFS2 (`mtd4`) extraído com `jefferson`; leitura de `sysinfo`, `modules.sh`, `sensor.def`, `board.cfg`, `app.cfg`.
5. Download do firmware de referência AJ0186 (`https://update.ichano.cn/avsversion/yangge/AJ0186/Flash.img`) para `local/firmware-ext/`, `binwalk` + extração do `sysinfo` para comparação. **Não instalado.**

## Resultado observado

- **Shell:** login de root pela porta 23 bem-sucedido.
- **Kernel/arquitetura:** Linux 3.0.8, ARM (ARM1176/ARMv6), BusyBox 1.19.3. uImage carga/entrada `0xA0008000`, compressão none→zImage→gzip, build 15/08/2017.
- **Flash:** SPI NOR 8 MiB. Partições: mtd0 bootstrap 64K, mtd1 uboot-env 64K, mtd2 uboot 192K, mtd3 kernel 3M, mtd4 data 512K (JFFS2 `/app/userdata` rw), mtd5 app ~4,19M (CramFS `/app` ro, 332 arquivos).
- **Backup:** imagem única de 8.388.608 bytes; md5/sha1 de cada partição conferidos contra `md5sum /dev/mtdN` do dispositivo — **6/6 OK**. Hashes completos em `local/backups/MANIFEST.md`.
- **Serviços:** 23/80/443/6688(DEV_MANAGE)/8554(RTSP, profile0/1)/1234(FLV) + 843/1300/8699/8857 (nuvem).
- **Drivers:** `vmm, media_process, isp, vpu, enc, vou, jpeg, ac, gpio_wave, exfat, rtl8189etv`. Reset do sensor em GPIO2.
- **Identidade (sysinfo):** brand ANJIA, hw_name HD-IPC, model AJ0006, hw_id AJ-NVT-FH8XXXX, fw_ver v170825.1030, SDK FH881X_IPC_V2.0_20161130, soc=FH8810, phy=IP101G, wifi=RTL8189E.
- **Sensor:** `sensor=auto` entre ov9732/sc1135/sc1145; estado salvo (JFFS2) → `userdata/sensor.bin` = symlink para `sensor_sc1145.bin`, `hw_info` runtime `sensor=sc1145`, 1280×720. **Sensor ativo = SmartSens SC1145.**
- **AJ0186:** 8 MiB, build 2018-05-22, soc=**FH8812**, wifi=RTL8189F, model AJ0186, +sensor h7640 +ptz. Mesmo kernel/SDK/layout, **SoC e Wi-Fi diferentes**.

## Interpretação e hipóteses

- O sensor físico mais provável é o SC1145, pelo perfil salvo; a confirmação definitiva por i²c exige religar o módulo óptico (hoje desconectado → sondagem falha por timeout). Inferência, não medição direta com o sensor ligado.
- O AJ0186, apesar de muito próximo, **não é compatível para regravação** (SoC FH8812 ≠ FH8810; Wi-Fi diferente). Útil só como referência de estudo.

## Pendências e próximos passos

- Religar o sensor para confirmar o SC1145 e obter imagem (depende de adequar o conector FFC, cuja trava quebrou).
- Estudo offline dos binários do app e do protocolo DEV_MANAGE/RTSP; desmontagem da `libsensor.so` com Ghidra se necessário.
- Nenhuma escrita/flash sem autorização explícita e backup prévio.

## Evidências locais (não versionadas)

- `local/backups/` — `mtd0.bin`..`mtd5.bin`, `fh8810-full-8MB.bin`, `MANIFEST.md` (todos os hashes).
- `local/backups/app_7z/` — CramFS extraído; `local/backups/jffs2_out/` — JFFS2 extraído (contém credenciais Wi-Fi/IDs de nuvem/UUID — **não publicar**).
- `local/firmware-ext/aj0186/` — firmware de referência e extração.
- `local/logs/` — saídas brutas do Telnet com o IP real.
