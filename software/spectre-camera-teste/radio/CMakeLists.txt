# Spectre: biblioteca nativa do rádio do drone (libspectreradio.so), para o NDK.
# Não é chamada direto: usar build-radio.sh, que passa PP (pasta cpp do PixelPilot baixado por baixar.sh).
#
# Os grupos de fontes do wfb-ng e do devourer repetem o CMakeLists.txt do PixelPilot no commit fixado
# em baixar.sh (se o commit mudar, conferir as listas de novo). Só o Jaguar3 8822E (RTL8812EU, o EU2)
# entra; o Jaguar1 (RTL8812AU) fica de fora para encurtar a compilação (o devourer testa com
# "#if defined(DEVOURER_HAVE_JAGUAR1)", então a macro simplesmente não é definida).
cmake_minimum_required(VERSION 3.22.1)
project(spectreradio C CXX)

if(NOT PP)
  message(FATAL_ERROR "Passar -DPP=<PixelPilot>/app/wfbngrtl8812/src/main/cpp")
endif()

add_library(wfb-ng STATIC
  ${PP}/wfb-ng/src/zfex.c
  ${PP}/wfb-ng/src/radiotap.c
  ${PP}/wfb-ng/src/rx.cpp
  ${PP}/wfb-ng/src/wifibroadcast.cpp)
target_include_directories(wfb-ng PUBLIC ${PP}/wfb-ng ${PP}/include)
target_compile_definitions(wfb-ng PRIVATE
  __WFB_RX_SHARED_LIBRARY__
  PREINCLUDE_FILE=<${PP}/wfb_log.h>
  ZFEX_UNROLL_ADDMUL_SIMD=8
  ZFEX_USE_ARM_NEON
  ZFEX_INLINE_ADDMUL
  ZFEX_INLINE_ADDMUL_SIMD)
set_property(TARGET wfb-ng PROPERTY CXX_STANDARD 20)

add_library(devourer STATIC
  ${PP}/devourer/src/HalmacCfgParam.cpp
  ${PP}/devourer/src/ParsedRadioPacket.cpp
  ${PP}/devourer/src/Radiotap.c
  ${PP}/devourer/src/RadiotapBuilder.cpp
  ${PP}/devourer/src/RtlAdapter.cpp
  ${PP}/devourer/src/UsbTransport.cpp
  ${PP}/devourer/src/UsbDeviceLock.cpp
  ${PP}/devourer/src/UsbOpen.cpp
  ${PP}/devourer/src/TxMode.cpp
  ${PP}/devourer/src/TxPower.cpp
  ${PP}/devourer/src/LinkHealth.cpp
  ${PP}/devourer/src/LaCapture.cpp
  ${PP}/devourer/src/SignalStop.cpp
  ${PP}/devourer/src/WiFiDriver.cpp
  ${PP}/devourer/src/PhyTableLoader.cpp
  ${PP}/devourer/src/chanmig/ChannelScore.cpp
  ${PP}/devourer/src/chanmig/MigGate.cpp
  ${PP}/devourer/src/jaguar3/RtlJaguar3Device.cpp
  ${PP}/devourer/src/jaguar3/HalJaguar3.cpp
  ${PP}/devourer/src/jaguar3/HalmacJaguar3Fw.cpp
  ${PP}/devourer/src/jaguar3/HalmacJaguar3MacInit.cpp
  ${PP}/devourer/src/jaguar3/RadioManagementJaguar3.cpp
  ${PP}/devourer/src/jaguar3/PhydmRuntimeJaguar3.cpp
  ${PP}/devourer/src/jaguar3/PhyTableLoaderJaguar3.cpp
  ${PP}/devourer/src/jaguar3/Phy8822cTables.cpp
  ${PP}/devourer/src/jaguar3/Halrf8822c.cpp
  ${PP}/devourer/hal/hal8822e_fw.c
  ${PP}/devourer/hal/phydm/rtl8822e/Hal8822e_PhyTables.c
  ${PP}/devourer/src/jaguar3/Phy8822eTables.cpp
  ${PP}/devourer/src/jaguar3/Halrf8822e.cpp)
target_compile_definitions(devourer PUBLIC
  DEVOURER_HAVE_JAGUAR3=1
  DEVOURER_HAVE_JAGUAR3_8822E=1)
target_include_directories(devourer PUBLIC
  ${PP}/include
  ${PP}/devourer ${PP}/devourer/src ${PP}/devourer/hal
  ${PP}/devourer/hal/phydm/rtl8822c ${PP}/devourer/hal/phydm/rtl8822e)
target_link_libraries(devourer PUBLIC log)
set_property(TARGET devourer PROPERTY CXX_STANDARD 20)

add_library(spectreradio SHARED
  ${CMAKE_CURRENT_SOURCE_DIR}/spectre_radio.cpp
  ${CMAKE_CURRENT_SOURCE_DIR}/enlace.cpp
  ${CMAKE_CURRENT_SOURCE_DIR}/radio_udp.cpp
  ${CMAKE_CURRENT_SOURCE_DIR}/fonte_video.cpp
  ${PP}/TxFrame.cpp)
target_include_directories(spectreradio PRIVATE ${CMAKE_CURRENT_SOURCE_DIR} ${PP} ${PP}/include)
target_link_libraries(spectreradio
  devourer wfb-ng android log
  ${PP}/libs/${ANDROID_ABI}/libusb1.0.so
  ${PP}/libs/${ANDROID_ABI}/libsodium.so
  # O rx.cpp do wfb-ng traz junto o receptor por pcap (não usado aqui), então a libpcap entra no link.
  ${PP}/libs/${ANDROID_ABI}/libpcap.a)
set_property(TARGET spectreradio PROPERTY CXX_STANDARD 20)
# 16 KB por página: exigido pelos Android novos e inofensivo nos antigos.
target_link_options(spectreradio PRIVATE "-Wl,-z,max-page-size=16384")
