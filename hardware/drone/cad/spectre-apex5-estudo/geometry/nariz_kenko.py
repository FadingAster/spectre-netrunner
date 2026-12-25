"""Nariz da rev. M (câmeras uma sobre a outra, Kenko 0,4x embaixo) adaptado às colunas da frente do Apex 5".
z = 0 na face de cima da placa de baixo. O anel de 2 mm fica apertado entre a coluna original e o espaçador novo."""
import math
import sys

import build123d as bd

CAM_PRINC = (22.0, 8.0, 20.0)                  # largura, profundidade, altura (profundidade HIPÓTESE)
CAM_GA = (11.0, 6.0, 11.0)
KENKO = (26.0, 14.8)                           # Kenko KCL-040W sem o clipe: Ø26 x 14,8 (CATÁLOGO)
CAM_INCL = 25.0
NARIZ_Y, NARIZ_Z = 82.0, 18.6                  # a principal passa 1 mm à frente da placa de cima
ESP_FRENTE = [(-12.0, 70.0), (12.0, 70.0)]
Z_JUNTA, ANEL, Z_SUP = 27.5, 2.0, 44.5         # coluna original até 27,5; anel de 2 mm; espaçador novo de 15 mm
BASE_FIM = 90.0                                # a quilha passa da placa de baixo (que acaba em ~73) e protege a lente
ESPACADOR_D, FOLGA_TUBO, TUBO_R = 5.0, 0.2, 4.2
PAREDE, FOLGA_CAM = 1.6, 0.35
NX = KENKO[0] / 2 + 0.2 + 1.4                  # meia largura do nariz
Y_KENKO0 = 0.5                                 # Kenko 0,5 mm à frente do vidro da câmera
Y_GUARDA = Y_KENKO0 + KENKO[1] + 1.0           # borda 1 mm à frente da lente
Z_PRINC = KENKO[0] / 2 + 1.5 + CAM_PRINC[2] / 2  # centro da principal, acima da Kenko
Y_PRINC = Y_GUARDA - 1.0 - 0.35 - 1.0           # face da frente da principal
FOV_PRINC = (76.0, 48.0)                       # 24 mm equivalentes em 16:9 (ESTIMATIVA)
FOV_GA_DIAG = 150.0                            # grande-angular de 115° com a Kenko 0,4x (ESTIMATIVA)
_h = FOV_GA_DIAG / 2 * 16 / math.hypot(16, 9)
FOV_GA = (2 * _h, 2 * FOV_GA_DIAG / 2 * 9 / math.hypot(16, 9))   # equidistante: ~131 x 74



def solido_unico(s, nome):
    ss = s.solids()
    if len(ss) != 1:
        bbs = [x.bounding_box() for x in ss]
        info = "; ".join(f"V={x.volume:.0f} x{b.min.X:.0f}..{b.max.X:.0f} y{b.min.Y:.0f}..{b.max.Y:.0f} z{b.min.Z:.0f}..{b.max.Z:.0f}" for x, b in zip(ss, bbs))
        sys.exit(f"{nome} com {len(ss)} partes: {info}")
    return bd.Solid(ss[0].wrapped)


# ------------------------------------------------------------------ nariz de TPU
def no_nariz(s):
    return bd.Pos(0, NARIZ_Y, NARIZ_Z) * bd.Rot(CAM_INCL, 0, 0) * s


def ponto_nariz(yl, zl):
    a = math.radians(CAM_INCL)
    return (NARIZ_Y + yl * math.cos(a) - zl * math.sin(a), NARIZ_Z + yl * math.sin(a) + zl * math.cos(a))


def cone_local(h, v, y0, z0, alcance, extra=0.0):
    th, tv = math.tan(math.radians(min(h / 2 + extra, 80))), math.tan(math.radians(min(v / 2 + extra, 80)))
    a = 0.2
    base = bd.Plane.XY.offset(a) * bd.Rectangle(2 * a * th + 2 * extra, 2 * a * tv + 2 * extra)
    topo = bd.Plane.XY.offset(alcance) * bd.Rectangle(2 * alcance * th, 2 * alcance * tv)
    return bd.Pos(0, y0, z0) * bd.Rot(-90, 0, 0) * bd.loft([base, topo])


R_VIDRO = 11.0          # raio útil do vidro da frente da Kenko (HIPÓTESE: corpo Ø26, vidro ~Ø22; medir)
MARGEM_BORDA = 0.8      # a borda usa só 80% da altura que ainda não entraria na imagem
Y_FRENTE = Y_KENKO0 + KENKO[1]                  # face da frente da Kenko e do nariz (y local 15,3)


def theta_borda(phi):
    """Ângulo, a partir do eixo, da borda da imagem da grande-angular na direção phi (olho de peixe equidistante)."""
    c, s = abs(math.cos(phi)), abs(math.sin(phi))
    return math.radians(min(FOV_GA[0] / 2 / c if c > 1e-9 else 999, FOV_GA[1] / 2 / s if s > 1e-9 else 999, 89.0))


def altura_borda(phi, r_int):
    """Maior altura da borda em phi sem cortar o raio que entra pela beira do vidro no limite da imagem."""
    return MARGEM_BORDA * (r_int - R_VIDRO) / math.tan(theta_borda(phi))


def borda_petala(r_int, r_ext, n=48):
    """Borda em pétala em volta da Kenko, em coordenadas locais (sai da face da frente para +y)."""
    pecas = []
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        h = min(altura_borda(a0 + (a1 - a0) * t / 4, r_int) for t in range(5))
        if h < 0.2:
            continue
        arco = [a0 + (a1 - a0) * t / 6 for t in range(7)]
        pts = [(r_ext * math.cos(a), r_ext * math.sin(a)) for a in arco] + [(r_int * math.cos(a), r_int * math.sin(a)) for a in reversed(arco)]
        f = bd.make_face(bd.Polyline(*pts, close=True))
        pecas.append(bd.Pos(0, Y_FRENTE, 0) * bd.Rot(-90, 0, 0) * bd.extrude(f, h, dir=(0, 0, 1)))
    s = pecas[0]
    for p in pecas[1:]:
        s = s + p
    return s


def nariz():
    """Nariz arredondado: contorno de frente = envoltória do círculo da Kenko e do retângulo arredondado da principal."""
    kr = KENKO[0] / 2
    r_int, r_ext = kr + 0.2, kr + 0.2 + 1.4
    w_p = CAM_PRINC[0] / 2 + FOLGA_CAM + 1.4
    zp0, zp1 = Z_PRINC - CAM_PRINC[2] / 2 - FOLGA_CAM - 1.4, Z_PRINC + CAM_PRINC[2] / 2 + FOLGA_CAM + 1.4
    contorno = bd.make_hull(bd.Circle(r_ext).edges() + (bd.Pos(0, (zp0 + zp1) / 2) * bd.RectangleRounded(2 * w_p, zp1 - zp0, 5.0)).edges())
    y_tras = -(CAM_GA[1] + 1.5)
    y_cima0 = Y_PRINC - CAM_PRINC[1] - 1.5
    # extrusão de y_tras até a face da frente; Rot(90) leva o z local do contorno para y negativo
    s = bd.Pos(0, Y_FRENTE, 0) * bd.Rot(90, 0, 0) * bd.extrude(contorno, Y_FRENTE - y_tras, dir=(0, 0, 1))
    s = s - bd.Pos(0, (y_tras - 5 + y_cima0) / 2, (kr + 1.5 + 60) / 2) * bd.Box(60, y_cima0 - y_tras + 5, 60 - kr - 1.5)   # atrás da principal
    for sx in (-1, 1):                                                                          # atrás da Kenko só o bloco da grande-angular
        s = s - bd.Pos(sx * (8.0 + 15), (y_tras - 5 - 0.8) / 2, 0) * bd.Box(30, -y_tras + 5 - 0.8, 60)
    try:
        s = bd.fillet(s.edges().filter_by(bd.Axis.Y), 1.2)
    except Exception:
        pass
    vazios = [
        bd.Pos(0, (y_tras - 2 + FOLGA_CAM) / 2, 0) * bd.Box(CAM_GA[0] + 2 * FOLGA_CAM, -y_tras + 2 + FOLGA_CAM, CAM_GA[2] + 2 * FOLGA_CAM),
        bd.Pos(0, Y_KENKO0 - 0.3, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.Circle(r_int), 30, dir=(0, 0, 1)),
        bd.Pos(0, (y_cima0 - 3 + Y_PRINC + FOLGA_CAM) / 2, Z_PRINC) * bd.Box(CAM_PRINC[0] + 2 * FOLGA_CAM, Y_PRINC + FOLGA_CAM - y_cima0 + 3, CAM_PRINC[2] + 2 * FOLGA_CAM),
        cone_local(*FOV_PRINC, Y_PRINC, Z_PRINC, 20.0, extra=4.0),
    ]
    s = s + borda_petala(r_int, r_ext)
    for v in vazios:
        s = s - v
    # conferência da borda: raios da beira do vidro no limite da imagem não podem tocar o nariz
    for k in range(72):
        phi = 2 * math.pi * k / 72
        th = theta_borda(phi)
        o = (R_VIDRO * math.cos(phi), Y_FRENTE, -R_VIDRO * math.sin(phi))        # mesma convenção da pétala (z = -y 2D)
        d = (math.sin(th) * math.cos(phi), math.cos(th), -math.sin(th) * math.sin(phi))
        raio = bd.Solid.make_cylinder(0.03, 6.0, bd.Plane(origin=o, z_dir=d))
        toque = s & raio
        if toque is not None and toque.volume > 1e-6:
            sys.exit(f"borda da Kenko entra na imagem em phi = {math.degrees(phi):.0f}°")
    global BORDA_ALTURAS
    BORDA_ALTURAS = {"lados": round(altura_borda(0, r_int), 2), "cantos": round(altura_borda(math.atan2(FOV_GA[1], FOV_GA[0]), r_int), 2),
                     "cima_e_baixo": round(altura_borda(math.pi / 2, r_int), 2)}
    s = no_nariz(s)
    # base sobre a placa de baixo, quilha central (protege a Kenko por baixo) e anéis nos espaçadores da frente
    yb0, yb1, zb = 66.5, BASE_FIM, 2.2
    s = s + bd.Pos(0, (yb0 + yb1) / 2, zb / 2) * bd.Box(2 * r_ext, yb1 - yb0, zb)
    yr, zr = ponto_nariz(y_tras + 0.5, -r_ext + 1.1)
    yf, zf = ponto_nariz(Y_FRENTE - 0.5, -r_ext + 1.1)
    zfim = zr + (yb1 - yr) / (yf - yr) * (zf - zr)
    perfil = [(yb0, 0.0), (yb1, 0.0), (yb1, zfim), (yr, zr), (yb0, zb)]
    f = bd.make_face(bd.Polyline(*[(-4.0, y, z) for y, z in perfil], close=True))
    s = s + bd.extrude(f, 8.0, dir=(1, 0, 0))
    global NARIZ_CORPO
    NARIZ_CORPO = bd.Solid(solido_unico(s, "corpo do nariz").wrapped)   # sem anéis: folga até a placa de cima
    for x, y in ESP_FRENTE:
        sx = 1 if x > 0 else -1
        anel = bd.Pos(x, y, (Z_SUP - FOLGA_TUBO) / 2) * bd.Cylinder(TUBO_R, Z_SUP - FOLGA_TUBO)
        ponte = bd.Pos(sx * 13.0, (y + NARIZ_Y + 2.0) / 2, 17.0) * bd.Box(5.0, NARIZ_Y + 2.0 - y, 20.0)
        s = s + anel + ponte
        s = s - bd.Pos(x, y, (Z_JUNTA - 1) / 2) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, Z_JUNTA + 1)
        s = s - bd.Pos(x, y, Z_JUNTA + 1) * bd.Cylinder(1.6, 6.0)
        s = s - bd.Pos(x, y, Z_JUNTA + ANEL + 10) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, 20)
    s = s - no_nariz(vazios[1])                 # a ponte não pode fechar o furo da lente
    return solido_unico(s, "nariz")


