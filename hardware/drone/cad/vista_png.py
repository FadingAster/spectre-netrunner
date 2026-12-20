# Vistas 3D com as cores pretendidas (carbono preto, TPU amarelo) de uma entrega do plugin.
# Uso no WSL: <runtime>/bin/python vista_png.py <assembly.step> <saida.png> ["título"]
import sys

import build123d as bd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

CORES = {"placa_celular": (.08, .30, .16), "dissipador": (.72, .72, .75), "placa_energia": (.05, .35, .22),
         "placa_usb": (.05, .35, .22), "estrutura": (.10, .10, .12), "ferragens": (.95, .72, .05), "bateria": (.22, .23, .27), "motor": (.45, .46, .50),
         "cube": (.10, .28, .60), "mc800s": (.05, .33, .18), "camera": (.04, .04, .05), "eu2": (.55, .57, .60), "gps": (.85, .85, .82),
         "reg_": (.05, .35, .22), "antena": (.05, .05, .06), "nariz": (1.0, .76, .05), "suporte_traseiro": (1.0, .76, .05),
         "berco": (.2, .2, .22)}
a = bd.import_step(sys.argv[1])


def folhas(s, p=""):
    for c in getattr(s, "children", []) or []:
        q = f"{p}/{c.label}"
        if getattr(c, "children", None):
            yield from folhas(c, q)
        else:
            yield q, c


tris, cores, discos = [], [], []
for nome, s in folhas(a):
    if "helice" in nome:
        b = s.bounding_box(); discos.append(((b.min.X + b.max.X) / 2, (b.min.Y + b.max.Y) / 2, b.max.Z, b.size.X / 2)); continue
    cor = next((v for k, v in CORES.items() if k in nome.split("/")[-1]), None) or next(v for k, v in CORES.items() if k in nome)
    v, t = s.tessellate(0.15, 0.4)
    V = np.array([(p.X, p.Y, p.Z) for p in v]); T = V[np.array(t)]
    tris.append(T); cores.append(np.tile(cor, (len(T), 1)))
T, C = np.concatenate(tris), np.concatenate(cores)
N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12


def render(az, el, w=1100, h=720, ss=2, esc=4.3, foco=(0, 5, 22)):
    """Projeção ortográfica com z-buffer; az: direção do observador medida a partir da frente (+y)."""
    W, H, k = w * ss, h * ss, esc * ss
    az, el = np.radians(az), np.radians(el)
    d = np.array([np.sin(az) * np.cos(el), np.cos(az) * np.cos(el), np.sin(el)])      # para o observador
    x = np.cross([0, 0, 1], d); x /= np.linalg.norm(x); y = np.cross(d, x)
    P = T - np.array(foco); Q = np.stack([P @ x * k + W / 2, H / 2 - P @ y * k, P @ d], -1)
    luz = np.array(d * .55 + y * .6 - x * .35); luz /= np.linalg.norm(luz)
    Nn = np.where((N @ d)[:, None] < 0, -N, N)
    som = .38 + .62 * np.clip(Nn @ luz, 0, 1); esp = np.clip(Nn @ ((luz + d) / np.linalg.norm(luz + d)), 0, 1) ** 30
    cor = np.clip(C * som[:, None] + .16 * esp[:, None] + .05, 0, 1)
    fundo = np.linspace(.97, .84, H)[:, None, None] * np.ones((H, W, 3)); img = fundo.copy(); zb = np.full((H, W), -1e9)

    def tri(q, c, alfa=None):
        x0, x1 = max(int(q[:, 0].min()), 0), min(int(q[:, 0].max()) + 1, W - 1); y0, y1 = max(int(q[:, 1].min()), 0), min(int(q[:, 1].max()) + 1, H - 1)
        if x0 > x1 or y0 > y1: return
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        (ax, ay, az_), (bx, by, bz), (cx, cy, cz) = q
        D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(D) < 1e-9: return
        u = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / D; v = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / D; r = 1 - u - v
        m = (u >= -1e-6) & (v >= -1e-6) & (r >= -1e-6); z = u * az_ + v * bz + r * cz
        sub = zb[y0:y1 + 1, x0:x1 + 1]; m &= z > sub
        if alfa is None: sub[m] = z[m]; img[y0:y1 + 1, x0:x1 + 1][m] = c
        else: s = img[y0:y1 + 1, x0:x1 + 1]; s[m] = s[m] * (1 - alfa) + np.array(c) * alfa
    for q, c in zip(Q, cor): tri(q, c)
    for cx, cy, cz, r in discos:
        an = np.linspace(0, 2 * np.pi, 73); p = np.stack([cx + r * np.cos(an), cy + r * np.sin(an), np.full(73, cz)], -1) - np.array(foco)
        q = np.stack([p @ x * k + W / 2, H / 2 - p @ y * k, p @ d], -1); o = np.array([cx, cy, cz]) - np.array(foco); o = np.array([o @ x * k + W / 2, H / 2 - o @ y * k, o @ d])
        for i in range(72): tri(np.array([o, q[i], q[i + 1]]), (.35, .55, .75), .22)
    return img.reshape(h, ss, w, ss, 3).mean((1, 3))


fig, ax = plt.subplots(2, 2, figsize=(22, 14.8))
for e, (t, az, el) in zip(ax.flat, (("frente", 32, 22), ("traseira", 150, 24), ("lado (frente à direita)", 90, 0), ("cima (frente em cima)", 180, 89.9))):
    e.imshow(render(az, el, esc=4.3 if el < 80 else 3.4)); e.set_title(t, fontsize=17); e.axis("off")
fig.suptitle(sys.argv[3] if len(sys.argv) > 3 else "Spectre", fontsize=21)
plt.tight_layout(); plt.savefig(sys.argv[2], dpi=80)
