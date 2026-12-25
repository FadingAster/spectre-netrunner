// Spectre: decodifica e mostra o vídeo de pilotar com o menor atraso possível. Chamado pelo ../receber.mjs --visor.
//
//   visor [--codec h264|hevc] [--desenho opengl|direct3d|...] [--sincronismo] [--tela-cheia] [--sem-janela] [--md5]
//         [--titulo TEXTO]
//
// Entrada (stdin), por quadro, em little-endian: "SPQ1", tamanho u32, número u32, reservado u32, hora em que o último
// pacote chegou i64 (ns, relógio monotônico), e o quadro inteiro em Annex B.
// Saída (stdout), por quadro mostrado ou pulado: V número chegou começou decodificou mostrou [md5]   (ns; mostrou = 0
// se um quadro mais novo já esperava). "Mostrou" é a hora em que a imagem foi entregue ao sistema de vídeo, não a
// hora em que a tela acendeu: essa quem mede é o medidor.c.
//
// Regras: nada de fila. Cada quadro é decodificado assim que chega, sem esperar o próximo; se chegaram vários,
// decodifica todos (um depende do outro) e mostra só o mais novo. Sem sincronismo vertical, a não ser que seja pedido.
// Moldura vermelha: faz mais de 0,25 s que não chega imagem nova, e a que está na tela é velha.
// Teclas: F tela cheia, Esc ou Q sai. Compilar: compilar.sh.

#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <libavcodec/avcodec.h>
#include <libavutil/md5.h>
#define SDL_MAIN_HANDLED
#include <SDL.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#include <windows.h>
#else
#include <time.h>
#endif

// Mesmo relógio do process.hrtime do Node.
static int64_t agora(void) {
#ifdef _WIN32
    static LARGE_INTEGER f;
    LARGE_INTEGER c;
    if (!f.QuadPart) QueryPerformanceFrequency(&f);
    QueryPerformanceCounter(&c);
    return c.QuadPart / f.QuadPart * 1000000000LL + c.QuadPart % f.QuadPart * 1000000000LL / f.QuadPart;
#else
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1000000000LL + t.tv_nsec;
#endif
}

typedef struct Quadro { struct Quadro *prox; uint8_t *d; uint32_t tam, n; int64_t chegou; } Quadro;
static Quadro *primeiro, *ultimo;
static int acabou;
static SDL_mutex *trava;
static SDL_cond *aviso;

static int ler(void *x) {
    (void)x;
    uint8_t c[24];
    while (fread(c, 1, sizeof c, stdin) == sizeof c) {
        Quadro *q = calloc(1, sizeof *q);
        uint32_t magia;
        memcpy(&magia, c, 4); memcpy(&q->tam, c + 4, 4); memcpy(&q->n, c + 8, 4); memcpy(&q->chegou, c + 16, 8);
        if (magia != 0x31515053 || q->tam > 16u << 20) { fprintf(stderr, "visor: entrada fora do formato\n"); free(q); break; }
        q->d = calloc(1, q->tam + AV_INPUT_BUFFER_PADDING_SIZE);
        if (fread(q->d, 1, q->tam, stdin) != q->tam) { free(q->d); free(q); break; }
        SDL_LockMutex(trava);
        if (ultimo) ultimo->prox = q; else primeiro = q;
        ultimo = q;
        SDL_CondSignal(aviso);
        SDL_UnlockMutex(trava);
    }
    SDL_LockMutex(trava);
    acabou = 1;
    SDL_CondSignal(aviso);
    SDL_UnlockMutex(trava);
    return 0;
}

static SDL_Window *jan;
static SDL_Renderer *des;
static SDL_Texture *tex;
static int texL, texA;
static int parada; // nenhuma imagem nova há mais de PARADA_NS: moldura vermelha
#define PARADA_NS 250000000LL

static void desenhar(void) {
    int l, a;
    SDL_GetRendererOutputSize(des, &l, &a);
    SDL_RenderClear(des);
    if (tex) {
        SDL_Rect r = {0, 0, l, (int)((int64_t)l * texA / texL)};
        if (r.h > a) { r.h = a; r.w = (int)((int64_t)a * texL / texA); }
        r.x = (l - r.w) / 2; r.y = (a - r.h) / 2;
        SDL_RenderCopy(des, tex, NULL, &r);
    }
    if (parada) {
        int e = a / 40 + 1;
        SDL_Rect m[4] = {{0, 0, l, e}, {0, a - e, l, e}, {0, 0, e, a}, {l - e, 0, e, a}};
        SDL_SetRenderDrawColor(des, 255, 0, 0, 255);
        SDL_RenderFillRects(des, m, 4);
        SDL_SetRenderDrawColor(des, 0, 0, 0, 255);
    }
    SDL_RenderPresent(des);
}

// No Windows, uma janela OpenGL do tamanho exato da tela vira "exclusiva" e o desenho trava por segundos (visto num
// Intel UHD 630). Sem borda e com uma linha a mais, ela cobre a tela e continua se comportando como janela.
static void telaCheia(int liga) {
#ifdef _WIN32
    static SDL_Rect antes;
    if (liga) {
        SDL_Rect t;
        SDL_GetWindowPosition(jan, &antes.x, &antes.y);
        SDL_GetWindowSize(jan, &antes.w, &antes.h);
        SDL_GetDisplayBounds(SDL_GetWindowDisplayIndex(jan), &t);
        SDL_SetWindowBordered(jan, SDL_FALSE);
        SDL_SetWindowPosition(jan, t.x, t.y);
        SDL_SetWindowSize(jan, t.w, t.h + 1);
    } else {
        SDL_SetWindowBordered(jan, SDL_TRUE);
        SDL_SetWindowSize(jan, antes.w, antes.h);
        SDL_SetWindowPosition(jan, antes.x, antes.y);
    }
    SDL_SetWindowAlwaysOnTop(jan, liga ? SDL_TRUE : SDL_FALSE); // por cima da barra de tarefas
#else
    SDL_SetWindowFullscreen(jan, liga ? SDL_WINDOW_FULLSCREEN_DESKTOP : 0);
#endif
}

static void mostrar(const AVFrame *f) {
    if (!tex || texL != f->width || texA != f->height) {
        if (tex) SDL_DestroyTexture(tex);
        SDL_SetYUVConversionMode(f->color_range == AVCOL_RANGE_JPEG ? SDL_YUV_CONVERSION_JPEG
            : f->height >= 720 ? SDL_YUV_CONVERSION_BT709 : SDL_YUV_CONVERSION_BT601);
        tex = SDL_CreateTexture(des, SDL_PIXELFORMAT_IYUV, SDL_TEXTUREACCESS_STREAMING, f->width, f->height);
        texL = f->width; texA = f->height;
    }
    SDL_UpdateYUVTexture(tex, NULL, f->data[0], f->linesize[0], f->data[1], f->linesize[1], f->data[2], f->linesize[2]);
    desenhar();
}

static void md5(const AVFrame *f, char *s) {
    struct AVMD5 *m = av_md5_alloc();
    uint8_t r[16];
    av_md5_init(m);
    for (int p = 0; p < 3; p++)
        for (int y = 0; y < (p ? (f->height + 1) / 2 : f->height); y++)
            av_md5_update(m, f->data[p] + (ptrdiff_t)y * f->linesize[p], p ? (f->width + 1) / 2 : f->width);
    av_md5_final(m, r);
    av_free(m);
    for (int i = 0; i < 16; i++) sprintf(s + 2 * i, "%02x", r[i]);
}

int main(int argc, char **argv) {
    const char *codec = "h264", *desenho = "opengl", *titulo = "Spectre - video de pilotar";
    int sinc = 0, cheia = 0, semJanela = 0, querMd5 = 0;
    for (int i = 1; i < argc; i++) {
        if (!strcmp(argv[i], "--codec") && i + 1 < argc) codec = argv[++i];
        else if (!strcmp(argv[i], "--desenho") && i + 1 < argc) desenho = argv[++i];
        else if (!strcmp(argv[i], "--titulo") && i + 1 < argc) titulo = argv[++i];
        else if (!strcmp(argv[i], "--sincronismo")) sinc = 1;
        else if (!strcmp(argv[i], "--tela-cheia")) cheia = 1;
        else if (!strcmp(argv[i], "--sem-janela")) semJanela = 1;
        else if (!strcmp(argv[i], "--md5")) querMd5 = 1;
        else { fprintf(stderr, "visor: opção desconhecida: %s\n", argv[i]); return 2; }
    }
#ifdef _WIN32
    _setmode(_fileno(stdin), _O_BINARY);
#endif
    SDL_SetMainReady();
    SDL_SetHint(SDL_HINT_WINDOWS_DPI_AWARENESS, "permonitorv2");
    SDL_SetHint(SDL_HINT_RENDER_SCALE_QUALITY, "linear");
    SDL_SetHint(SDL_HINT_RENDER_DRIVER, desenho);
    if (SDL_Init(semJanela ? 0 : SDL_INIT_VIDEO)) { fprintf(stderr, "visor: %s\n", SDL_GetError()); return 1; }
    if (!semJanela) {
        jan = SDL_CreateWindow(titulo, SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED, 1280, 720,
            SDL_WINDOW_RESIZABLE | SDL_WINDOW_ALLOW_HIGHDPI);
        des = jan ? SDL_CreateRenderer(jan, -1, SDL_RENDERER_ACCELERATED | (sinc ? SDL_RENDERER_PRESENTVSYNC : 0)) : NULL;
        if (!des) { fprintf(stderr, "visor: sem janela: %s\n", SDL_GetError()); return 1; }
        SDL_RendererInfo inf;
        SDL_GetRendererInfo(des, &inf);
        fprintf(stderr, "visor: desenho por %s, sincronismo %s\n", inf.name, inf.flags & SDL_RENDERER_PRESENTVSYNC ? "ligado" : "desligado");
        desenhar();
        // O Windows abre atrás das outras a janela de um programa chamado por outro: põe na frente e solta.
        SDL_SetWindowAlwaysOnTop(jan, SDL_TRUE);
        SDL_SetWindowAlwaysOnTop(jan, SDL_FALSE);
        SDL_RaiseWindow(jan);
        if (cheia) telaCheia(1);
    }

    av_log_set_level(AV_LOG_FATAL);
    const AVCodec *c = avcodec_find_decoder(!strcmp(codec, "hevc") ? AV_CODEC_ID_HEVC : AV_CODEC_ID_H264);
    AVCodecContext *dec = avcodec_alloc_context3(c);
    dec->flags |= AV_CODEC_FLAG_LOW_DELAY;
    dec->thread_type = FF_THREAD_SLICE; // dividir por quadros seria mais rápido, mas segura um quadro por linha de execução
    dec->thread_count = 4;
    if (avcodec_open2(dec, c, NULL) < 0) { fprintf(stderr, "visor: decodificador não abriu\n"); return 1; }
    AVPacket *pac = av_packet_alloc();
    AVFrame *f = av_frame_alloc(), *bom = av_frame_alloc();

    trava = SDL_CreateMutex();
    aviso = SDL_CreateCond();
    SDL_DetachThread(SDL_CreateThread(ler, "entrada", NULL));

    int64_t ultima = agora();
    for (int sair = 0; !sair;) {
        SDL_LockMutex(trava);
        if (!primeiro && !acabou) SDL_CondWaitTimeout(aviso, trava, 8);
        Quadro *q = primeiro;
        if (q) { primeiro = q->prox; if (!primeiro) ultimo = NULL; }
        int maisNovo = primeiro != NULL;
        if (!q && acabou) sair = 1;
        SDL_UnlockMutex(trava);

        if (q) {
            int64_t t0 = agora(), t1, t2 = 0;
            int saiu = 0;
            char soma[33] = "";
            pac->data = q->d; pac->size = (int)q->tam;
            if (avcodec_send_packet(dec, pac) == 0)
                while (avcodec_receive_frame(dec, f) == 0) { av_frame_unref(bom); av_frame_move_ref(bom, f); saiu++; }
            t1 = agora();
            if (saiu && bom->format != AV_PIX_FMT_YUV420P && bom->format != AV_PIX_FMT_YUVJ420P) {
                fprintf(stderr, "visor: formato de imagem %d não suportado\n", bom->format);
                return 1;
            }
            if (saiu && !semJanela && !maisNovo) { parada = 0; mostrar(bom); ultima = t2 = agora(); }
            if (saiu && querMd5) md5(bom, soma);
            // saiu = 0: o decodificador segurou ou recusou o quadro; aparece como "decodificou 0" para não passar em branco.
            printf("V %" PRIu32 " %" PRId64 " %" PRId64 " %" PRId64 " %" PRId64 " %s\n", q->n, q->chegou, t0, saiu ? t1 : 0, t2, soma);
            fflush(stdout);
            free(q->d); free(q);
        }
        if (semJanela) continue;
        if (!parada && agora() - ultima > PARADA_NS) { parada = 1; desenhar(); }
        SDL_Event e;
        while (SDL_PollEvent(&e)) {
            if (e.type == SDL_QUIT) sair = 1;
            else if (e.type == SDL_WINDOWEVENT && (e.window.event == SDL_WINDOWEVENT_EXPOSED || e.window.event == SDL_WINDOWEVENT_SIZE_CHANGED)) desenhar();
            else if (e.type == SDL_KEYDOWN) {
                SDL_Keycode k = e.key.keysym.sym;
                if (k == SDLK_ESCAPE || k == SDLK_q) sair = 1;
                if (k == SDLK_f) { cheia = !cheia; telaCheia(cheia); }
            }
        }
    }
    if (!semJanela) SDL_Quit();
    fflush(stdout);
    _Exit(0); // a linha de execução da entrada pode estar parada no fread
}
