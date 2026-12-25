// Spectre: diz a hora em que uma mudança de claro para escuro aparece na tela do Windows, para medir visor e ffplay
// com a mesma régua. Usado por ../../teste/tela-atraso.mjs.
//
//   medidor <título da janela> <segundos>
//
// Lê o centro da janela pela duplicação da área de trabalho (DXGI) e escreve "M hora claro(0|1)" a cada mudança. A
// hora é a que o Windows deu para a troca da imagem (LastPresentTime, ns, mesmo relógio do Node). Serve para comparar
// programas. O valor absoluto pode ficar até um quadro da tela abaixo do real (17 ms a 60 Hz), porque a imagem montada
// ainda espera a próxima varredura, e não inclui o painel acender os pontos: isso só com o medidor de LED.
#define COBJMACROS
#define INITGUID
#include <d3d11.h>
#include <dxgi1_2.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int64_t emNs(LARGE_INTEGER c) {
    LARGE_INTEGER f;
    QueryPerformanceFrequency(&f);
    return c.QuadPart / f.QuadPart * 1000000000LL + c.QuadPart % f.QuadPart * 1000000000LL / f.QuadPart;
}

// A maior janela visível cujo título começa com o pedido: o navegador pode pôr mais texto no fim (" - [Convidado]") e
// a busca por título exato do Windows já devolveu uma janela sem altura.
static const char *titulo;
static HWND achada;
static long area;
static BOOL CALLBACK olhar(HWND h, LPARAM l) {
    char t[300];
    RECT r;
    (void)l;
    if (!IsWindowVisible(h) || IsIconic(h) || !GetWindowTextA(h, t, sizeof t) || strncmp(t, titulo, strlen(titulo))) return TRUE;
    GetClientRect(h, &r);
    if (r.right * r.bottom > area) { area = r.right * r.bottom; achada = h; }
    return TRUE;
}

int main(int argc, char **argv) {
    if (argc < 3) return 2;
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    titulo = argv[1];
    for (int i = 0; i < 100 && !achada; i++) { EnumWindows(olhar, 0); if (!achada) Sleep(100); }
    HWND j = achada;
    if (!j) { fprintf(stderr, "medidor: janela não apareceu\n"); return 1; }
    Sleep(700); // o ffplay só acerta o tamanho no primeiro quadro
    SetWindowPos(j, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE); // no canto e na frente: nada pode cobrir o ponto medido
    Sleep(300);
    RECT r;
    POINT p = {0, 0};
    GetClientRect(j, &r);
    p.x = r.right / 2; p.y = r.bottom / 2;
    ClientToScreen(j, &p);
    HWND naFrente = GetAncestor(WindowFromPoint(p), GA_ROOT);
    fprintf(stderr, "medidor: janela %ldx%ld, ponto %ld,%ld%s\n", r.right, r.bottom, p.x, p.y, naFrente == j ? "" : " COBERTO POR OUTRA JANELA");

    // A tela pode estar ligada a qualquer uma das placas de vídeo.
    IDXGIFactory1 *fab;
    CreateDXGIFactory1(&IID_IDXGIFactory1, (void **)&fab);
    IDXGIAdapter1 *ad = NULL;
    IDXGIOutputDuplication *dup = NULL;
    ID3D11Device *dev = NULL;
    ID3D11DeviceContext *ctx = NULL;
    for (UINT a = 0; !dup && IDXGIFactory1_EnumAdapters1(fab, a, &ad) == S_OK; a++) {
        IDXGIOutput *o;
        for (UINT k = 0; !dup && IDXGIAdapter1_EnumOutputs(ad, k, &o) == S_OK; k++) {
            DXGI_OUTPUT_DESC d;
            IDXGIOutput_GetDesc(o, &d);
            if (!PtInRect(&d.DesktopCoordinates, p)) continue;
            IDXGIOutput1 *o1;
            IDXGIOutput_QueryInterface(o, &IID_IDXGIOutput1, (void **)&o1);
            if (FAILED(D3D11CreateDevice((IDXGIAdapter *)ad, D3D_DRIVER_TYPE_UNKNOWN, NULL, 0, NULL, 0, D3D11_SDK_VERSION, &dev, NULL, &ctx))) continue;
            HRESULT h = IDXGIOutput1_DuplicateOutput(o1, (IUnknown *)dev, &dup);
            if (FAILED(h)) { fprintf(stderr, "medidor: duplicação recusada (0x%lx)\n", h); return 1; }
            p.x -= d.DesktopCoordinates.left; p.y -= d.DesktopCoordinates.top;
        }
    }
    if (!dup) { fprintf(stderr, "medidor: tela não encontrada\n"); return 1; }
    D3D11_TEXTURE2D_DESC td = {.Width = 1, .Height = 1, .MipLevels = 1, .ArraySize = 1, .Format = DXGI_FORMAT_B8G8R8A8_UNORM,
        .SampleDesc = {1, 0}, .Usage = D3D11_USAGE_STAGING, .CPUAccessFlags = D3D11_CPU_ACCESS_READ};
    ID3D11Texture2D *ponto;
    ID3D11Device_CreateTexture2D(dev, &td, NULL, &ponto);

    ULONGLONG fim = GetTickCount64() + (ULONGLONG)(atof(argv[2]) * 1000);
    int claro = -1;
    long trocas = 0;
    int menor = 255, maior = 0, falhas = 0;
    while (GetTickCount64() < fim) {
        DXGI_OUTDUPL_FRAME_INFO inf;
        IDXGIResource *res;
        HRESULT h = IDXGIOutputDuplication_AcquireNextFrame(dup, 200, &inf, &res);
        if (h == DXGI_ERROR_WAIT_TIMEOUT) continue;
        if (FAILED(h)) { fprintf(stderr, "medidor: perdeu a tela (0x%lx)\n", h); return 1; }
        if (inf.LastPresentTime.QuadPart) {
            trocas++;
            ID3D11Texture2D *t;
            IDXGIResource_QueryInterface(res, &IID_ID3D11Texture2D, (void **)&t);
            D3D11_BOX cx = {p.x, p.y, 0, p.x + 1, p.y + 1, 1};
            ID3D11DeviceContext_CopySubresourceRegion(ctx, (ID3D11Resource *)ponto, 0, 0, 0, 0, (ID3D11Resource *)t, 0, &cx);
            D3D11_MAPPED_SUBRESOURCE m;
            if (SUCCEEDED(ID3D11DeviceContext_Map(ctx, (ID3D11Resource *)ponto, 0, D3D11_MAP_READ, 0, &m))) {
                int v = ((uint8_t *)m.pData)[1], agora = v > 70; // uma caixa do Windows aberta escurece a tela toda
                if (v < menor) menor = v;
                if (v > maior) maior = v;
                ID3D11DeviceContext_Unmap(ctx, (ID3D11Resource *)ponto, 0);
                if (agora != claro) {
                    if (claro >= 0) { printf("M %lld %d\n", (long long)emNs(inf.LastPresentTime), agora); fflush(stdout); }
                    claro = agora;
                }
            }
            else falhas++;
            ID3D11Texture2D_Release(t);
        }
        IDXGIResource_Release(res);
        IDXGIOutputDuplication_ReleaseFrame(dup);
    }
    fprintf(stderr, "medidor: %ld trocas de imagem na tela, brilho do ponto de %d a %d, falhas de leitura %d\n", trocas, menor, maior, falhas);
    return 0;
}
