// Só para o teste no PC: imita o registro do Android mandando para a saída de erro.
#pragma once
#include <cstdio>
enum { ANDROID_LOG_VERBOSE = 2, ANDROID_LOG_DEBUG, ANDROID_LOG_INFO, ANDROID_LOG_WARN, ANDROID_LOG_ERROR };
#define __android_log_print(prio, tag, ...) (((prio) >= ANDROID_LOG_WARN) ? std::fprintf(stderr, __VA_ARGS__) : 0)
