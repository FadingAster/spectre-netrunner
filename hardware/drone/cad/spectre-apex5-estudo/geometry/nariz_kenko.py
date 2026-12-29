"""Nariz da rev. M (câmeras uma sobre a outra, Kenko 0,4x embaixo) adaptado às colunas da frente do Apex 5".
z = 0 na face de cima da placa de baixo. O anel de 2 mm fica apertado entre a coluna original e o espaçador novo.
Desde 29/12/2026 o nariz e o berço são de PETG, por causa do tremor (tremor.py), com um para-choque de TPU separado na frente."""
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
ESPACADOR_D, FOLGA_TUBO, TUBO_R = 5.0, 0.1, 4.2  # tubo justo na coluna e encostado nas duas placas
APERTO = 0.15                                  # só em features/nariz_aperto.stl: sobra em cada ponta do tubo, que o aperto dos parafusos esmaga
PAREDE, FOLGA_CAM = 1.6, 0.35
NX = KENKO[0] / 2 + 0.2 + 1.4                  # meia largura do nariz
Y_KENKO0 = 0.5                                 # Kenko 0,5 mm à frente do vidro da câmera
Y_GUARDA = Y_KENKO0 + KENKO[1] + 1.0           # borda 1 mm à frente da lente
# Principal num berço próprio (26/12/2026), que gira em dois parafusos M2 laterais: 25° para voo rápido, 10° para filmar devagar.
INCL_PRINC = 25.0                              # inclinação da principal em relação ao drone; o build troca com --principal
INCL_FAIXA = (0.0, 25.0)                       # faixa em que o berço gira sem encostar em nada (conferida no build)
PIVO = (12.9, 28.1)                            # y, z locais do eixo: centro da câmera
BERCO_LADO, BERCO_PAREDE, BERCO_FRENTE = 3.0, 1.4, 1.35   # lado grosso: porca M2 embutida por dentro
ORELHA_E, ORELHA_FOLGA, ORELHA_R = 2.8, 0.15, 5.0
MARCAS = ((10.0, 8.2), (25.0, 10.6))            # ângulo e até onde vai o risco: curto = 10°, comprido = 25°
LINGUA, LINGUA_X, GANCHO, LABIO = 5.0, 7.0, 0.7, 0.5                   # línguas que dobram e dão o clique embaixo; lábio fixo em cima
PC_R, PC_Y0, PC_TOPO, PC_MAX, PC_ABA = 17.6, 10.3, 14.4, 4.5, 0.6      # para-choque de TPU: raio, começo, corte de cima (berço), altura e aba na Kenko
NERVURA, NERVURA_Y, NERVURA_Z = 0.5, (11.6, 12.6), 4.0         # friso no tubo que segura o para-choque; até z = 9 o STEP saía com uma face errada
PORCA_M2, PORCA_FUNDO = 4.2, 2.0               # entre faces, com folga; fundura do alojamento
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


def confere_raios(s, nome):
    """Raios que saem da beira do vidro no limite da imagem de pilotar não podem tocar a peça."""
    for k in range(72):
        phi = 2 * math.pi * k / 72
        th = theta_borda(phi)
        o = (R_VIDRO * math.cos(phi), Y_FRENTE, -R_VIDRO * math.sin(phi))
        d = (math.sin(th) * math.cos(phi), math.cos(th), -math.sin(th) * math.sin(phi))
        toque = s & bd.Solid.make_cylinder(0.03, 12.0, bd.Plane(origin=o, z_dir=d))
        if toque is not None and sum(q.volume for q in toque.solids()) > 1e-6:
            sys.exit(f"{nome} entra na imagem em phi = {math.degrees(phi):.0f}°")


def para_choque(n=72):
    """TPU: veste a ponta do tubo, passa à frente da lente e segura a Kenko pela beirada. A frente segue o limite da imagem."""
    def fio(raio, y):
        return bd.Polyline(*[(raio(2 * math.pi * k / n) * math.cos(2 * math.pi * k / n), y, raio(2 * math.pi * k / n) * math.sin(2 * math.pi * k / n)) for k in range(n)], close=True)

    def disco(r, y0, y1):
        return bd.Pos(0, y1, 0) * bd.Rot(90, 0, 0) * bd.extrude(bd.Circle(r), y1 - y0, dir=(0, 0, 1))
    tan = lambda phi: math.tan(theta_borda(phi)) / MARGEM_BORDA
    fim = Y_FRENTE + PC_MAX
    s = disco(PC_R, PC_Y0, fim) - disco(NX + 0.1, PC_Y0 - 1, Y_FRENTE + 0.02)
    s = s - bd.loft([bd.make_face(fio(lambda p: R_VIDRO, Y_FRENTE)), bd.make_face(fio(lambda p: R_VIDRO + (PC_MAX + 1) * tan(p), fim + 1))], ruled=True)      # o que a câmera vê
    s = s - bd.extrude(bd.make_face(fio(lambda p: max(12.0, R_VIDRO + PC_ABA * tan(p)), Y_FRENTE - 1)), 4.0, dir=(0, 1, 0))                                # aba com pelo menos 0,6 mm
    s = s - bd.Pos(0, 0, PC_TOPO + 20) * bd.Box(60, 80, 40)                                          # espaço para o berço girar
    a, b = NERVURA_Y
    s = s - disco(NX + NERVURA + 0.1, a - 0.1, b + 0.1)
    confere_raios(s, "para-choque")
    return solido_unico(no_nariz(s), "para_choque")


def na_principal(s, incl=None):
    """Do sistema da câmera principal (origem no centro dela, y para a frente) para o drone."""
    return no_nariz(bd.Pos(0, *PIVO) * bd.Rot((INCL_PRINC if incl is None else incl) - CAM_INCL, 0, 0) * s)


def ponto_principal(yl, zl, incl=None):
    a = math.radians(INCL_PRINC if incl is None else incl)
    y0, z0 = ponto_nariz(*PIVO)
    return (y0 + yl * math.cos(a) - zl * math.sin(a), z0 + yl * math.sin(a) + zl * math.cos(a))


BERCO_X = CAM_PRINC[0] / 2 + FOLGA_CAM + BERCO_LADO           # meia largura do berço
ORELHA_X = (BERCO_X + ORELHA_FOLGA, BERCO_X + ORELHA_FOLGA + ORELHA_E)


def campo_principal(alcance=60.0, extra=2.0):
    """O que a principal enxerga, no sistema dela; nada do nariz pode entrar aqui."""
    return cone_local(*FOV_PRINC, CAM_PRINC[1] / 2, 0.0, alcance, extra=extra)


def berco_principal():
    """Berço de PETG da principal, no sistema dela: aberto atrás para o flat, janela na frente, porcas M2 presas pela própria câmera.
    A câmera entra por trás: a parte de cima primeiro, sob o lábio fixo, e embaixo duas línguas dobram e dão o clique."""
    w, d, h = CAM_PRINC
    hz = h / 2 + FOLGA_CAM + BERCO_PAREDE
    y0, y1 = -d / 2 - 0.1, d / 2 + FOLGA_CAM + BERCO_FRENTE
    s = bd.Pos(0, (y0 + y1) / 2, 0) * bd.Box(2 * BERCO_X, y1 - y0, 2 * hz)
    s = bd.fillet(s.edges().filter_by(bd.Axis.Y), 2.5)
    bolso = bd.Pos(0, (y0 - 5 + d / 2 + FOLGA_CAM) / 2, 0) * bd.Box(w + 2 * FOLGA_CAM, d / 2 + FOLGA_CAM - y0 + 5, h + 2 * FOLGA_CAM)
    s = s - bolso - campo_principal(20.0, extra=6.0)
    zb = h / 2 + FOLGA_CAM                                  # face de dentro das paredes de cima e de baixo
    for sx in (-1, 1):
        for q in (-1, 1):                                   # rasgos dos dois lados de cada língua
            s = s - bd.Pos(sx * LINGUA_X + q * (LINGUA / 2 + 0.4), (y0 + y1 - 2.0) / 2 - 1, -zb - 1) * bd.Box(0.8, y1 - y0 - 2.0 + 2, 4)
        gancho = bd.make_face(bd.Polyline((0, y0 + 0.01, -hz), (0, y0 - 1.6, -hz), (0, y0 - 1.2, -zb + FOLGA_CAM), (0, y0, -zb + FOLGA_CAM + GANCHO), (0, y0 + 0.01, -zb + FOLGA_CAM + GANCHO), close=True))
        s = s + bd.Pos(sx * LINGUA_X - LINGUA / 2, 0, 0) * bd.extrude(gancho, LINGUA, dir=(1, 0, 0))
        s = s + bd.Pos(sx * LINGUA_X, y0 - 0.4 + 0.005, (zb - FOLGA_CAM - LABIO + hz) / 2) * bd.Box(LINGUA, 0.81, hz - zb + FOLGA_CAM + LABIO)
    for sx in (-1, 1):
        eixo = bd.Plane(origin=(sx * (BERCO_X + 1), 0, 0), z_dir=(-sx, 0, 0))
        s = s - bd.Solid.make_cylinder(1.1, BERCO_LADO + 2, eixo)
        porca = bd.Plane(origin=(sx * (w / 2 + FOLGA_CAM - 0.01), 0, 0), z_dir=(sx, 0, 0)) * bd.RegularPolygon(PORCA_M2 / 2, 6, major_radius=False)
        s = s - bd.extrude(porca, PORCA_FUNDO + 0.01)
        for graus, r1 in MARCAS:                            # risco que encontra o da orelha quando a câmera está nesse ângulo
            s = s - bd.Pos(sx * BERCO_X, 0, 0) * bd.Rot(CAM_INCL - graus, 0, 0) * bd.Pos(0, 0, (5.6 + r1) / 2) * bd.Box(1.2, 0.8, r1 - 5.6)
    return solido_unico(s, "berco_principal")


def orelhas():
    """Duas orelhas no nariz, uma de cada lado do berço, com furo e marcas de 10° e 25°."""
    yp, zp = PIVO
    pecas = []
    for sx in (-1, 1):
        pts = [(0.2, 1.0), (9.5, 1.0), (9.8, 9.0), (yp + ORELHA_R, zp), (yp - ORELHA_R, zp), (0.2, 9.0)]         # recuada para o para-choque passar
        face = bd.make_face(bd.Polyline(*[(0.0, y, z) for y, z in pts], close=True))
        x0 = ORELHA_X[0] if sx > 0 else -ORELHA_X[1]
        o = bd.Pos(x0, 0, 0) * bd.extrude(face, ORELHA_E, dir=(1, 0, 0))
        o = o + bd.Solid.make_cylinder(ORELHA_R, ORELHA_E, bd.Plane(origin=(x0, yp, zp), z_dir=(1, 0, 0)))
        o = o + bd.Pos(sx * (10.0 + ORELHA_X[1]) / 2, 5.0, 5.0) * bd.Box(ORELHA_X[1] - 10.0, 9.6, 8.0)       # liga a orelha ao tubo da Kenko
        o = o - bd.Pos(sx * ORELHA_X[1], yp, zp + 4.0) * bd.Box(1.2, 0.8, 2.4)      # risco que aponta para as marcas do berço
        o = o - bd.Solid.make_cylinder(1.1, 40.0, bd.Plane(origin=(sx * 5.0, yp, zp), z_dir=(sx, 0, 0)))
        pecas.append(o)
    return pecas


def nariz(aperto=0.0):
    """Nariz de PETG: tubo da Kenko, orelhas do berço da principal em cima e uma aba ligando cada orelha à coluna."""
    kr = KENKO[0] / 2
    r_int, r_ext = kr + 0.2, kr + 0.2 + 1.4
    contorno = bd.Circle(r_ext)
    y_tras = -(CAM_GA[1] + 1.5)
    # extrusão de y_tras até a face da frente; Rot(90) leva o z local do contorno para y negativo
    s = bd.Pos(0, Y_FRENTE, 0) * bd.Rot(90, 0, 0) * bd.extrude(contorno, Y_FRENTE - y_tras, dir=(0, 0, 1))
    for sx in (-1, 1):                                                                          # atrás da Kenko só o bloco da grande-angular
        s = s - bd.Pos(sx * (8.0 + 15), (y_tras - 5 - 0.8) / 2, 0) * bd.Box(30, -y_tras + 5 - 0.8, 60)
    try:
        s = bd.chamfer(s.edges().filter_by(bd.Axis.Y), 0.8)          # chanfro: o arredondado terminava numa ponta que não vira malha
    except Exception:
        pass
    for o in orelhas():
        s = s + o
    vazios = [
        bd.Pos(0, (y_tras - 2 + FOLGA_CAM) / 2, 0) * bd.Box(CAM_GA[0] + 2 * FOLGA_CAM, -y_tras + 2 + FOLGA_CAM, CAM_GA[2] + 2 * FOLGA_CAM),
        bd.Pos(0, Y_KENKO0 - 0.3, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.Circle(r_int), 30, dir=(0, 0, 1)),
    ]
    a, b = NERVURA_Y                                                                            # friso do para-choque, longe das orelhas
    friso = bd.Pos(0, b, 0) * bd.Rot(90, 0, 0) * bd.extrude(bd.Circle(r_ext + NERVURA) - bd.Circle(r_ext - 0.3), b - a, dir=(0, 0, 1))
    s = s + (friso & bd.Pos(0, 0, NERVURA_Z - 25) * bd.Box(60, 60, 50))
    for v in vazios:
        s = s - v
    confere_raios(s, "nariz")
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
        anel = bd.Pos(x, y, Z_SUP / 2) * bd.Cylinder(TUBO_R, Z_SUP + 2 * aperto)                             # encosta nas duas placas (em cima, na arruela)
        yp, zp = ponto_nariz(*PIVO)                                                             # aba da orelha até a coluna, por baixo da placa de cima
        aba = bd.make_face(bd.Polyline(*[(0.0, *q) for q in ((y, 18.0), (y, Z_SUP - 0.3), (75.0, Z_SUP - 0.3), (yp - 4.0, zp - 1.5), (yp, zp - 4.0), (yp, 30.0), (80.0, 18.0))], close=True))
        anel = anel + bd.Pos(ORELHA_X[0] if sx > 0 else -ORELHA_X[1], 0, 0) * bd.extrude(aba, ORELHA_E, dir=(1, 0, 0))
        ponte = bd.Pos(sx * 13.0, (y + NARIZ_Y + 2.0) / 2, 17.0) * bd.Box(5.0, NARIZ_Y + 2.0 - y, 20.0)
        s = s + anel + ponte
        s = s - bd.Pos(x, y, (Z_JUNTA - 1) / 2) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, Z_JUNTA + 1)
        s = s - bd.Pos(x, y, Z_JUNTA + 1) * bd.Cylinder(1.6, 6.0)
        s = s - bd.Pos(x, y, Z_JUNTA + ANEL + 10) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, 20)
    s = s - no_nariz(vazios[1])                 # a ponte não pode fechar o furo da lente
    return solido_unico(s, "nariz")


