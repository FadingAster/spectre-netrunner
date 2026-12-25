// Só para o teste no PC: registro do WFB-ng (no celular vale o wfb_log.h do PixelPilot).
#pragma once
#include <cstdio>
#define WFB_ERR(...) std::fprintf(stderr, __VA_ARGS__)
#define WFB_INFO(...) (void)0
#define WFB_DBG(...) (void)0
#define ANDROID_IPC_MSG(...) (void)0
#define IPC_MSG(...) (void)0
#define IPC_MSG_SEND() (void)0
