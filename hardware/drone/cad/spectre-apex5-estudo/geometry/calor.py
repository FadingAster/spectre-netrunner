"""Calor da placa do celular (ESTIMATIVA, 29/12/2026): chapa, grafite e dissipadores com o mesmo processador e o mesmo vento.

Duas camadas em malha de 1 mm (placa do celular e espalhador) ligadas pela almofada. Graus acima do ar.
Mostra dois pontos: o processador e a borda da placa, perto de onde ficam os sensores que mandam o celular cortar desempenho.
HIPÓTESES: posição e tamanho do processador (14 mm, no meio), cobre da placa, vento em cada situação, dissipador com 4,2x de área e 70% de eficiência.
Uso: python geometry/calor.py   (~15 s)
"""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sla

L, W, d = 68, 46, 1.0                       # placa do celular, mm
CHAPA, ALMOFADA = (64, 42), (30, 30, 0.8, 3.0)   # como em build.py; almofada de 3 W/mK
KT_PLACA = 0.024                            # W/K: ~60 um de cobre somado (HIPÓTESE)
AL, G = 200 * 1.0e-3, 700 * 0.1e-3          # condutividade x espessura: alumínio de 1 mm; uma folha de grafite de 0,1 mm


def monta(kt_esp, sinks, h, asa=0, almof=ALMOFADA, kt_pl=KT_PLACA, sem=False, src=14, g_al=0.0):
    nx, ny = int(L + 2 * asa), W
    XX, YY = np.meshgrid(np.arange(nx) - asa - (L - 1) / 2, np.arange(ny) - (W - 1) / 2, indexing="ij")
    N, A = nx * ny, (d * 1e-3) ** 2
    pl = np.abs(XX) <= L / 2
    es = np.zeros_like(pl) if sem else (np.abs(YY) <= CHAPA[1] / 2) & (np.abs(XX) <= CHAPA[0] / 2 + asa)
    idx = np.arange(N).reshape(nx, ny)
    i, j, v, diag = [], [], [], np.zeros(2 * N)

    def liga(a, b, g):
        i.extend(a); j.extend(b); v.extend(-g); i.extend(b); j.extend(a); v.extend(-g)
        np.add.at(diag, a, g); np.add.at(diag, b, g)
    for c, (m, kt) in enumerate(((pl, KT_PLACA if kt_pl is None else kt_pl), (es, kt_esp))):
        for a, b, ma, mb in ((idx[:-1], idx[1:], m[:-1], m[1:]), (idx[:, :-1], idx[:, 1:], m[:, :-1], m[:, 1:])):
            k = ma & mb
            liga(a[k] + c * N, b[k] + c * N, np.full(k.sum(), kt))
        diag[idx[~m] + c * N] += 1
    dentro = (np.abs(XX) <= almof[0] / 2) & (np.abs(YY) <= almof[1] / 2)
    k = es & pl
    liga(idx[k], idx[k] + N, np.where(dentro, almof[3], 0.027)[k] * A / (almof[2] * 1e-3))
    diag[idx[pl]] += 0.6 * h * A + (h * A if sem else 0)                     # por baixo, vão estreito sobre a controladora
    s = sinks & (np.abs(XX) <= 22) & (np.abs(YY) <= 14.5)
    he = np.where(s, 1 / (1 / (h * 0.7 * 4.2) + 2.5e-4), h) + np.where(pl, 0, h)  # aba fora da placa: ar dos dois lados
    diag[idx[es] + N] += (he * A)[es]
    q = np.zeros(2 * N); f = (np.abs(XX) <= src / 2) & (np.abs(YY) <= src / 2); q[idx[f]] = 1 / f.sum()
    M = sp.coo_matrix((v, (i, j)), shape=(2 * N, 2 * N)).tocsc() + sp.diags(diag, format="csc")
    c_ = np.zeros(2 * N); c_[idx[pl]] = 22 * 0.9 / pl.sum()                  # J/K: placa de 22 g
    c_[idx[es] + N] = g_al * 0.9 / max(es.sum(), 1)
    borda = idx[pl & (np.abs(XX) >= L / 2 - 6)]
    return M, q, c_, borda, N


def caso(**o):
    M, q, _, borda, N = monta(**o)
    T = sla.spsolve(M, q)
    return T[:N].max(), T[borda].mean()


def aquece(P, limite, t_max=1800, dt=5, **o):
    """Segundos até a borda da placa subir `limite` graus; None se não chegar."""
    M, q, c, borda, N = monta(**o)
    c = np.maximum(c, 1e-9); lu = sla.splu((M + sp.diags(c / dt)).tocsc()); T = np.zeros(2 * N)
    for n in range(1, t_max // dt + 1):
        T = lu.solve(P * q + c / dt * T)
        if T[borda].mean() >= limite:
            return n * dt
    return None


OPCOES = {   # massas com a almofada de 2,7 g; grafite ~1,5 g/cm3 mais filme
    "sem nada em cima": (0, dict(kt_esp=0, sinks=False, sem=True)),
    "hoje: chapa 1 mm + 6 dissipadores": (24.3, dict(kt_esp=AL, sinks=True, g_al=21.6)),
    "so a chapa de 1 mm": (12.3, dict(kt_esp=AL, sinks=False, g_al=9.6)),
    "grafite 1 folha": (3.2, dict(kt_esp=G, sinks=False, g_al=0.5)),
    "grafite 2 folhas": (3.7, dict(kt_esp=2 * G, sinks=False, g_al=1.0)),
    "grafite 1 folha + 6 dissipadores": (15.2, dict(kt_esp=G, sinks=True, g_al=12.5)),
    "grafite 2 folhas + 6 dissipadores": (15.7, dict(kt_esp=2 * G, sinks=True, g_al=13.0)),
}
AR = {"parado": 10, "fraco": 15, "pairando": 30, "voando": 60}               # W/m2K, com radiação

if __name__ == "__main__":
    print("graus por watt, processador / borda da placa\n" + " " * 44 + "".join(f"{k:>14s}" for k in AR))
    R = {}
    for n, (g, o) in OPCOES.items():
        R[n] = {k: caso(h=h, **o) for k, h in AR.items()}
        print(f"{n:36s}{g:5.1f} g  " + "".join(f"{a:7.1f}/{b:5.1f} " for a, b in R[n].values()))
    for P in (3, 4.5, 6):
        print(f"\n{P} W: graus acima do ar, processador / borda")
        for n in R:
            print(f"  {n:36s}" + "".join(f"{a * P:7.0f}/{b * P:3.0f}   " for a, b in R[n].values()))
    print("\nwatts que cabem com a borda 15 graus acima do ar (ex.: ar a 30, celular a 45)")
    for n in R:
        print(f"  {n:36s}" + "".join(f"{15 / b:9.1f}" for _, b in R[n].values()))
    print("\nsegundos ate a borda subir 15 graus com 4,5 W")
    for n in list(OPCOES)[1:]:
        print(f"  {n:36s}", {k: aquece(4.5, 15, h=h, **OPCOES[n][1]) for k, h in AR.items()})
    # conferências: caso com resposta conhecida; celular inteiro contra o que as avaliações mediram
    x = caso(kt_esp=50, sinks=False, h=30, kt_pl=50, almof=(200, 200, 0.8, 3000))[0]
    print(f"\ncontrole: conta direta {1 / (30 * (64 * 42 + 0.6 * L * W) * 1e-6):.2f}, modelo {x:.2f}")
    a = 2 * (0.1636 * 0.0746 + 0.00816 * (0.1636 + 0.0746))
    print("celular inteiro parado no ar (h=10):", {P: round(P / (10 * a), 1) for P in (3.2, 4.5, 5.7)}, "graus de media")
    base = OPCOES["hoje: chapa 1 mm + 6 dissipadores"][1]
    print("sensibilidade (hoje, pairando): almofada 1,5 W/mK", [round(v, 1) for v in caso(h=30, almof=(30, 30, 0.8, 1.5), **base)],
          " placa com metade do cobre", [round(v, 1) for v in caso(h=30, kt_pl=0.012, **base)])
