"""Óculos FPV impresso, ligado por HDMI ao computador da maleta. ESTUDO: nada medido, comprado nem impresso.

Uma tela de 5,5" (1440 x 2560) deitada, metade para cada olho, e um par de lentes de 34 mm com foco de 45 mm.
A mesma caixa aceita duas telas de 2,9" trocando a moldura (conferido no fim deste arquivo).
O rosto é uma máscara separada, curva, no contorno da espuma de reposição do DJI Goggles 2 (pedido do autor, 25/12/2026).
Eixos: x para a direita de quem usa, y para a frente (longe do rosto), z para cima.
y = 0 é o meio da máscara, onde a espuma cola; z = 0 é a altura dos olhos.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd
from OCP.BRepTools import BRepTools

OUT = Path(sys.argv[1])

# ------------------------------------------------------------------ peças compradas
TELA = (128.49, 1.35, 70.94)       # CATÁLOGO (LS055R1SX04; o SX08 do anúncio é HIPÓTESE de mesma medida)
TELA_ATIVA = (120.96, 68.04)       # CATÁLOGO; centrada no contorno é HIPÓTESE
TELA_PX = 2560
DUPLA = (54.24, 1.51, 59.02)       # CATÁLOGO (LS029B3SX, 1440 x 1440)
DUPLA_ATIVA, DUPLA_PX = 51.84, 1440
LENTE_D, FOCO = 34.0, 45.0         # CATÁLOGO do anúncio (PMMA, 3 abas); foco real a medir
LENTE_BORDA, ABA_R, ABA_L = 2.0, 20.4, 9.0     # ESTIMATIVA pelas fotos do anúncio
PLACA = (62.0, 11.0, 66.0)         # RESERVA: placas HDMI estimadas por foto em ~65 x 56 a 62 mm; medir
ADAPT = (26.0, 7.0, 45.0)          # RESERVA: placa adaptadora do flat
PLUGUE = (41.0, 11.0, 22.0)        # RESERVA: plugue HDMI com a saída do cabo, mais o USB-C ao lado

# ------------------------------------------------------------------ óptica
DIP = 64.0                         # HIPÓTESE: distância entre os olhos; o autor mede a dele e imprime de novo só esta peça
Y_TELA = 47.0                      # face da tela virada para o olho
D_NOM, D_MIN, D_MAX = 44.0, 39.5, 49.5         # lente -> tela
Y_L = Y_TELA - D_NOM               # meio da lente no ajuste normal
IMAGEM = (56.0, 31.5)              # 16:9 em cada olho
OLHO = -18.0                       # HIPÓTESE: olho 8 mm atrás da testa, com a espuma apertada a 10 mm
RAIO = 2 * (1.49 - 1) * FOCO       # lente simétrica de acrílico
SAG = RAIO - math.sqrt(RAIO ** 2 - (LENTE_D / 2) ** 2)
LENTE_E = LENTE_BORDA + 2 * SAG

# ------------------------------------------------------------------ peças impressas
PAREDE = 2.2
IX, IZ = 65.0, 36.3                # meia largura e meia altura por dentro
FOLGA = 0.3
# Espuma do Goggles 2, aberta na mesa: 190 x 73 mm e "18,5 x 7,5 cm" em dois campos do mesmo anúncio (CATÁLOGO).
# Contorno lido da foto de frente de outro anúncio (ESTIMATIVA). Instalada, ela mede ~145 a 148 mm de largura na foto,
# contra os 167,4 mm do óculos inteiro: a curva que leva 187,5 mm a ~149 mm tem raio de ~82 mm (ESTIMATIVA).
CABECA_R = 82.0
ESPUMA_E = 18.0                    # CATÁLOGO: 20 mm num anúncio, 14 a 23 mm noutro
ESPUMA_FORA = [(0, 38.5, 0), (93.75, 38.5, 34), (93.75, -38.5, 34), (38, -38.5, 6), (16, -27, 4), (9, -20.5, 4), (0, -19, 0)]
ESPUMA_DENTRO = [(0, 20.5, 0), (68.5, 20.5, 17), (68.5, -19.5, 17), (27, -19.5, 6), (9, -3, 5), (0, -1, 0)]
VAO = [(0, 27, 0), (72, 27, 18), (72, -26, 18), (31, -26, 6), (10, -6, 5), (0, -3.5, 0)]      # vão da máscara
Y_ABA = 49.5                       # frente do corpo (a tela fica em y = 47 a 48,35, com espuma de ~1 mm)
FRENTE = (151.0, 89.0, 6.0)        # contorno da frente, da bandeja e da tampa
FUROS = [(sx * 70.0, sz * 39.0) for sx in (-1, 1) for sz in (-1, 1)]
BANDEJA_E = 2.0
Y_TAMPA = Y_ABA + BANDEJA_E
TAMPA_FUNDO, TAMPA_E = 14.0, 2.0
Y_FIM = Y_TAMPA + TAMPA_FUNDO + TAMPA_E
MASCARA_E = 2.8
MASCARA_FUROS = [(sx * 30.0, sz * 43.0) for sx in (-1, 1) for sz in (-1, 1)]
ANG_ABAS = (30, 150, 270)
TRAVA_FUROS = (90, 180, 330)       # lente direita; a esquerda é espelhada
NARIZ = ((-14.0, 9.0, 2.0), (-52.0, 21.7, 23.1))      # (z, meia largura, y da frente): HIPÓTESE de rosto médio
TUNEL_E = 1.8

PETG = 1.27
GRAFITE, ESCURO, AMBAR = (0.16, 0.17, 0.19), (0.10, 0.11, 0.12), (1.0, 0.62, 0.10)


def rotulo(s, nome, cor):
    s.label, s.color = nome, bd.Color(*cor)
    return s


def cx(x0, x1, y0, y1, z0, z1):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))


def cil_y(x, z, r, y0, y1):
    return bd.Pos(x, (y0 + y1) / 2, z) * bd.Rot(90, 0, 0) * bd.Cylinder(r, abs(y1 - y0))


def cil_x(x0, x1, y, z, r):
    return bd.Pos((x0 + x1) / 2, y, z) * bd.Rot(0, 90, 0) * bd.Cylinder(r, abs(x1 - x0))


def ret(l, a, r, y):
    """Retângulo arredondado no plano XZ, na altura y."""
    return bd.Plane((0, y, 0), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.RectangleRounded(l, a, r)


def prisma(l, a, r, y0, y1):
    return bd.extrude(ret(l, a, r, y0), y1 - y0, dir=(0, 1, 0))


def cabeca(r):
    """Cilindro em pé que representa a testa; r maior avança para a frente."""
    return bd.Pos(0, -CABECA_R, 0) * bd.Cylinder(r, 200)


def contorno(pts, fora=0.0):
    """Metade direita (arco, z, raio do canto) -> prisma em y do contorno enrolado na curva do rosto."""
    todos = [(s, z, r) for s, z, r in pts] + [(-s, z, r) for s, z, r in reversed(pts) if s > 0]
    f = bd.make_face(bd.Polyline(*[(s, z) for s, z, _ in todos], close=True))
    for s, z, r in todos:
        if r:
            v = min(f.vertices(), key=lambda q: (q.X - s) ** 2 + (q.Y - z) ** 2)
            f = bd.fillet(v, r)
    if fora:
        f = bd.offset(f, fora)
    fio = f.faces()[0].outer_wire()
    n = 220
    xz = [(CABECA_R * math.sin(q.X / CABECA_R), q.Y) for q in (fio.position_at(i / n) for i in range(n))]
    return bd.extrude(bd.make_face(bd.Polyline(*[(x, -90, z) for x, z in xz], close=True)), 120, dir=(0, 1, 0))


def cunha_nariz(e, prisma_y=None):
    """Espaço do nariz com e mm a mais em volta; com prisma_y, atravessa em y (rasgo do porta-lentes)."""
    (z0, w0, y0), (z1, w1, y1) = NARIZ
    if prisma_y:
        f = bd.make_face(bd.Polyline((-(w1 + e), prisma_y[0], z1), (w1 + e, prisma_y[0], z1), (w0 + e, prisma_y[0], z0 + e),
                                     (-(w0 + e), prisma_y[0], z0 + e), close=True))
        return bd.extrude(f, prisma_y[1] - prisma_y[0], dir=(0, 1, 0))
    faces = []
    for z, w, y in ((z0 + e, w0, y0), (z1, w1, y1)):
        faces.append(bd.Pos(0, (y + e - 60) / 2, z) * bd.Rectangle(2 * (w + e), y + e + 60))
    return bd.loft(faces, ruled=True)


def uma(s, nome):
    if len(s.solids()) != 1:
        sys.exit(f"{nome} com {len(s.solids())} partes: {[round(q.volume, 1) for q in s.solids()]}")
    return s


def solto(s):
    return bd.Solid(s.solids()[0].wrapped)


# ------------------------------------------------------------------ corpo
def orelha(sx):
    """Passador da cinta, com rampa de 45 graus para imprimir sem suporte; o meio fica livre para o botão do foco."""
    x0 = IX + PAREDE - 0.5
    perfil = bd.make_face(bd.Polyline((sx * x0, -26, 0), (sx * 82, -26, 0), (sx * 82, -22, 0), (sx * x0, -7.5, 0), close=True))
    s = bd.extrude(perfil, 24, dir=(0, 0, 1), both=True) - cx(sx * (x0 + 0.5), sx * 90, -21.5, 10, -9.5, 9.5)
    return s - cx(sx * 74.5, sx * 78.2, -40, 10, -20, 20)


def bossa(x, z):
    """Apoio do parafuso da máscara, do lado de fora da caixa, também em rampa."""
    sz = 1 if z > 0 else -1
    zb = sz * (IZ + PAREDE - 0.5)
    f = bd.make_face(bd.Polyline((x - 5, -30, zb), (x - 5, 9, zb), (x - 5, 0.0, sz * 47.5), (x - 5, -30, sz * 47.5), close=True))
    return bd.extrude(f, 10, dir=(1, 0, 0))


def corpo():
    fora = prisma(2 * (IX + PAREDE), 2 * (IZ + PAREDE), 4.0, -60, Y_ABA)
    s = fora + prisma(*FRENTE, Y_ABA - 4.0, Y_ABA) + orelha(-1) + orelha(1)
    for x, z in MASCARA_FUROS:
        s = s + bossa(x, z)
    s = s - prisma(2 * IX, 2 * IZ, 1.0, -61, Y_ABA + 1)
    # aba que segura a tela, parede do meio e túnel do nariz
    s = s + (cx(-IX - 1, IX + 1, Y_TELA - 1.6, Y_TELA, -IZ - 1, IZ + 1) - cx(-62.5, 62.5, 0, 60, -34.4, 34.4))
    s = s + cx(-0.8, 0.8, Y_SEPTO, Y_TELA - 0.3, -IZ - 1, IZ + 1)
    s = s + ((cunha_nariz(TUNEL_E) - cunha_nariz(0.0)) & fora)
    s = s - cunha_nariz(0.0) - cabeca(CABECA_R + MASCARA_E)          # a traseira segue a curva da máscara
    # saída do flat da tela, rasgos do foco, furos e porcas
    s = s - cx(IX - 1, IX + 4.5, Y_TELA, Y_ABA + 1, -23, 23)
    y_k0, y_k1 = Y_TELA - D_MAX + KNOB_DY, Y_TELA - D_MIN + KNOB_DY
    for sx in (-1, 1):
        s = s - cx(sx * (IX - 1), sx * (IX + PAREDE + 1), y_k0, y_k1, -1.7, 1.7)
        for y in (y_k0, y_k1):
            s = s - cil_x(sx * (IX - 1), sx * (IX + PAREDE + 1), y, 0, 1.7)
    hexa = lambda x, y, z, h: bd.extrude(bd.Plane((x, y, z), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.RegularPolygon(3.25, 6), h, dir=(0, 1, 0))
    for x, z in FUROS:
        s = s - cil_y(x, z, 1.7, 30, 60) - hexa(x, Y_ABA - 4.0, z, 2.6)
    for x, z in MASCARA_FUROS:
        s = s - cil_y(x, z, 1.7, -30, 20) - hexa(x, -1.0, z, 20)       # porca por fora, apoiada em ~3 mm de material
    for x in (46, 53, 60):                          # respiro contra embaçar, atrás das lentes, em cima e embaixo
        y = math.sqrt((CABECA_R + MASCARA_E) ** 2 - x ** 2) - CABECA_R + 5.5
        for sx in (-1, 1):
            s = s - cx(sx * (x - 1.5), sx * (x + 1.5), y - 2.5, y + 2.5, -50, 50)
    return uma(s, "corpo")


def casca_mascara(folga=0.0):
    """Chapa curva; com folga, é a chapa e tudo atrás dela: o porta-lentes anda para a frente e não pode raspar."""
    casca = cabeca(CABECA_R + MASCARA_E + folga)
    if not folga:
        casca = casca - cabeca(CABECA_R)
    s = contorno(ESPUMA_FORA, 0.5) + prisma(2 * (IX + PAREDE), 2 * (IZ + PAREDE), 4.0, -90, 30)
    for x, z in MASCARA_FUROS:
        s = s + cx(x - 5, x + 5, -90, 30, z - 8, z + 8 if z < 0 else 47.5) if z > 0 else s + cx(x - 5, x + 5, -90, 30, -47.5, z + 8)
    return (s - (contorno(VAO, -folga) if folga else contorno(VAO))) & casca


def mascara():
    s = casca_mascara() - cunha_nariz(0.0)
    for x, z in MASCARA_FUROS:
        y = math.sqrt(CABECA_R ** 2 - x ** 2) - CABECA_R
        s = s - cil_y(x, z, 1.7, -40, 20) - cil_y(x, z, 3.1, -40, y + 0.6)        # cabeça do parafuso embaixo da espuma
    return uma(s, "mascara")


KNOB_DY = -2.2                     # o parafuso do foco fica no meio da saia do porta-lentes
Y_SEPTO = Y_TELA - D_MIN + 2.8 + 0.5


# ------------------------------------------------------------------ lentes e porta-lentes (desenhados com o meio da lente em y = 0)
def lente():
    """Perfil girado em volta do eixo óptico, mais as três abas."""
    r = LENTE_D / 2
    a = math.asin(r / RAIO) / 2
    topo, borda = LENTE_E / 2, LENTE_BORDA / 2
    mx, my = RAIO * math.sin(a), topo - RAIO + RAIO * math.cos(a)
    f = bd.make_face([bd.ThreePointArc((0, topo, 0), (mx, my, 0), (r, borda, 0)), bd.Line((r, borda, 0), (r, -borda, 0)),
                      bd.ThreePointArc((r, -borda, 0), (mx, -my, 0), (0, -topo, 0)), bd.Line((0, -topo, 0), (0, topo, 0))])
    return bd.revolve(f, bd.Axis.Y, 360) + abas(ABA_R, ABA_L, -borda, borda)


def abas(r, l, y0, y1, r0=14.0):
    partes = [bd.Rot(0, -a, 0) * cx(r0, r, y0, y1, -l / 2, l / 2) for a in ANG_ABAS]
    return partes[0] + partes[1] + partes[2]


def furos_trava():
    pts = []
    for sx in (-1, 1):
        for a in TRAVA_FUROS:
            pts.append((sx * (DIP / 2 + 22 * math.cos(math.radians(a))), 22 * math.sin(math.radians(a))))
    return pts


def porta_lentes():
    l, a = 2 * (IX - FOLGA), 2 * (IZ - FOLGA)
    s = prisma(l, a, 1.0, -1.2, 2.8) + (prisma(l, a, 1.0, -7.2, 2.8) - prisma(l - 4, a - 4, 1.0, -8, 3))
    for sx in (-1, 1):
        s = s + cx(sx * 57.0, sx * (IX - FOLGA), -7.2, 2.8, -6, 6)
        s = s - cil_x(sx * 50, sx * 70, KNOB_DY, 0, 1.7) - cx(sx * 59.0, sx * 61.8, -8, KNOB_DY + 2.9, -2.9, 2.9)
        x = sx * DIP / 2
        s = s - cil_y(x, 0, LENTE_D / 2 - 0.8, -5, 5) - cil_y(x, 0, LENTE_D / 2 + 0.4, -5, 1.6)
        s = s - bd.Pos(x, 0, 0) * abas(ABA_R + 0.6, ABA_L + 0.8, -5, 1.0)
    for x, z in furos_trava():
        s = s - cil_y(x, z, 0.85, -5, 2.0)
    return uma(s - cunha_nariz(TUNEL_E + 0.5, (-10, 5)) - bd.Pos(0, D_MAX - Y_TELA, 0) * ESPACO_MASCARA, "porta_lentes")


def trava_lentes():
    s = cx(-14, 14, -2.8, -1.2, -7, 12)
    for sx in (-1, 1):
        s = s + cil_y(sx * DIP / 2, 0, 25.0, -2.8, -1.2)
    for sx in (-1, 1):
        s = s - cil_y(sx * DIP / 2, 0, LENTE_D / 2 - 0.3, -5, 5)
    for x, z in furos_trava():
        s = s - cil_y(x, z, 1.1, -5, 5)
    return uma(s - cunha_nariz(TUNEL_E + 0.5, (-10, 5)) - bd.Pos(0, D_MAX - Y_TELA, 0) * ESPACO_MASCARA, "trava_lentes")


def botao(sx):
    x0 = IX + PAREDE + 0.4
    s = cil_x(sx * x0, sx * (x0 + 8), 0, 0, 8.0)
    for i in range(8):
        s = s - bd.Rot(45 * i, 0, 0) * cil_x(sx * (x0 + 2), sx * (x0 + 9), 9.0, 0, 2.0)
    s = s - cil_x(sx * (x0 - 1), sx * (x0 + 9), 0, 0, 1.6)
    s = s - bd.Pos(sx * (x0 + 8 - 1.5), 0, 0) * bd.Rot(0, 90, 0) * bd.extrude(bd.RegularPolygon(3.25, 6), 3, both=True)
    return uma(s, "botao")


# ------------------------------------------------------------------ bandeja e tampa
def bandeja():
    s = prisma(*FRENTE, Y_ABA, Y_ABA + BANDEJA_E) - cx(62.3, 69.5, 40, 60, -23, 23)
    for x, z in FUROS:
        s = s - cil_y(x, z, 1.7, 40, 60)
    return uma(s, "bandeja")


def tampa():
    l, a, r = FRENTE
    s = prisma(l, a, r, Y_TAMPA, Y_FIM)
    s = bd.chamfer(s.faces().sort_by(bd.Axis.Y)[-1].edges(), 1.4)
    miolo = prisma(l - 2 * PAREDE, a - 2 * PAREDE, r - PAREDE, Y_TAMPA - 1, Y_FIM - TAMPA_E)
    for x, z in FUROS:
        miolo = miolo - cil_y(x, z, 4.2, Y_TAMPA - 2, Y_FIM)
    s = s - miolo
    s = s - cx(-l / 2 - 1, -l / 2 + 4, Y_TAMPA - 1, Y_TAMPA + 9, -13, 13)          # saída dos dois cabos, para a esquerda
    for x, z in FUROS:
        s = s - cil_y(x, z, 1.7, 40, 80) - cil_y(x, z, 3.1, Y_FIM - 3.2, 80)
    for i in range(9):                              # ar: entra embaixo, sai em cima
        x = -28 + 8 * i
        for sz in (-1, 1):
            s = s - cx(x - 1.5, x + 1.5, Y_TAMPA + 2.5, Y_FIM - 3.5, sz * (a / 2 - 4), sz * (a / 2 + 1))
    return uma(s, "tampa")


def moldura_duas_telas():
    """Opcional: entra no lugar da tela de 5,5"; os dois painéis ficam centrados nas lentes."""
    s = prisma(2 * IX - 0.6, 2 * IZ - 0.8, 1.0, Y_TELA, Y_TELA + 2.3)
    for sx in (-1, 1):
        x = sx * DIP / 2
        s = s - cx(x - 26.2, x + 26.2, 40, 60, -26.2, 26.2)
        s = s - cx(x - DUPLA[0] / 2 - 0.2, x + DUPLA[0] / 2 + 0.2, Y_TELA + 0.7, 60, -DUPLA[2] / 2 - 0.2, DUPLA[2] / 2 + 0.2)
        s = s - cx(x - 15, x + 15, Y_TELA + 0.7, 60, -IZ - 1, 0)                  # saída do flat
    return uma(s, "moldura_duas_telas")


# ------------------------------------------------------------------ montagem
ESPACO_MASCARA = casca_mascara(0.5)
p_masc = mascara()
p_corpo, p_porta, p_trava, p_band, p_tampa = corpo(), porta_lentes(), trava_lentes(), bandeja(), tampa()
b_e, b_d = botao(-1), botao(1)
em_foco = lambda s, d=D_NOM: bd.Pos(0, Y_TELA - d, 0) * s
em_knob = lambda s, d=D_NOM: bd.Pos(0, Y_TELA - d + KNOB_DY, 0) * s
impressas = [rotulo(p_corpo, "corpo", GRAFITE), rotulo(p_masc, "mascara", (0.24, 0.25, 0.28)),
             rotulo(em_foco(p_porta), "porta_lentes", (0.28, 0.29, 0.32)),
             rotulo(em_foco(p_trava), "trava_lentes", (0.45, 0.46, 0.5)), rotulo(p_band, "bandeja", (0.3, 0.32, 0.36)),
             rotulo(p_tampa, "tampa", ESCURO), rotulo(em_knob(b_e), "botao_e", AMBAR), rotulo(em_knob(b_d), "botao_d", AMBAR)]
otica = [rotulo(solto(bd.Pos(-DIP / 2, Y_L, 0) * lente()), "lente_e", (0.6, 0.85, 1.0, 0.45)),
         rotulo(solto(bd.Pos(DIP / 2, Y_L, 0) * lente()), "lente_d", (0.6, 0.85, 1.0, 0.45)),
         rotulo(cx(-TELA[0] / 2, TELA[0] / 2, Y_TELA, Y_TELA + TELA[1], -TELA[2] / 2, TELA[2] / 2), "tela", (0.05, 0.25, 0.55))]
yp = Y_TAMPA + 2.0
eletronica = [rotulo(cx(-28, -28 + PLACA[0], yp, yp + PLACA[1], -PLACA[2] / 2, PLACA[2] / 2), "placa_hdmi", (0.1, 0.35, 0.75)),
              rotulo(cx(35.5, 35.5 + ADAPT[0], yp, yp + ADAPT[1], -ADAPT[2] / 2, ADAPT[2] / 2), "placa_adaptadora", (0.1, 0.5, 0.25)),
              rotulo(cx(-28.2 - PLUGUE[0], -28.2, yp, yp + PLUGUE[1], -PLUGUE[2] / 2, PLUGUE[2] / 2), "plugue_hdmi", (0.3, 0.3, 0.3))]
espuma = (cabeca(CABECA_R) - cabeca(CABECA_R - ESPUMA_E)) & (contorno(ESPUMA_FORA) - contorno(ESPUMA_DENTRO))
th = 94.0 / CABECA_R                               # a espuma acaba na direção do raio, não para trás da cabeça
setor = bd.make_face(bd.Polyline((0, -CABECA_R, -60), (-200 * math.sin(th), -CABECA_R + 200 * math.cos(th), -60),
                                 (200 * math.sin(th), -CABECA_R + 200 * math.cos(th), -60), close=True))
espuma = espuma & bd.extrude(setor, 120, dir=(0, 0, 1))
conforto = [rotulo(uma(espuma, "espuma"), "espuma", (0.22, 0.22, 0.24))]

# ------------------------------------------------------------------ conferências que o medidor da montagem não faz
revisao, falhas = {}, []


def choque(nome, a, b, limite=0.01):
    i = a & b
    v = 0.0 if i is None else sum(q.volume for q in i.solids())
    revisao[nome] = round(v, 3)
    if v > limite:
        falhas.append(f"{nome}: {v:.2f} mm3")


# controle: deslocado 1 mm, o porta-lentes TEM de bater no corpo; se não bater, o teste não mede nada
controle = sum(q.volume for q in ((bd.Pos(1, Y_L, 0) * p_porta) & p_corpo).solids())
revisao["controle_porta_deslocada_1mm_mm3"] = round(controle, 1)
if controle < 10:
    falhas.append("controle de interferência não detectou a batida")


par = bd.Compound([bd.Solid(q.wrapped) for q in (bd.Pos(-DIP / 2, 0, 0) * lente()).solids() + (bd.Pos(DIP / 2, 0, 0) * lente()).solids()])
for d in (D_MIN, D_NOM, D_MAX):
    choque(f"foco_{d}_porta_no_corpo_mm3", em_foco(p_porta, d), p_corpo)
    choque(f"foco_{d}_trava_no_corpo_mm3", em_foco(p_trava, d), p_corpo)
    choque(f"foco_{d}_lentes_no_corpo_mm3", em_foco(par, d), p_corpo)
    choque(f"foco_{d}_botao_no_corpo_mm3", em_knob(b_d, d), p_corpo)
    choque(f"foco_{d}_porta_na_mascara_mm3", em_foco(p_porta, d), p_masc)
    choque(f"foco_{d}_trava_na_mascara_mm3", em_foco(p_trava, d), p_masc)
    choque(f"foco_{d}_lentes_na_mascara_mm3", em_foco(par, d), p_masc)
    yl = Y_TELA - d - LENTE_E / 2                           # do olho até a borda da lente
    visao = bd.loft([bd.Plane((DIP / 2, OLHO, 0), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.Circle(3),
                     bd.Plane((DIP / 2, yl, 0), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.Circle(LENTE_D / 2 - 0.5)])
    choque(f"foco_{d}_visao_na_mascara_mm3", visao, p_masc)
    y = Y_TELA - d + 2.85                                   # luz da imagem até a lente direita: nada pode ficar no caminho
    feixe = bd.loft([bd.Plane((DIP / 2, y, 0), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.Circle(15.5),
                     bd.Plane((DIP / 2, Y_TELA - 0.05, 0), x_dir=(1, 0, 0), z_dir=(0, 1, 0)) * bd.Rectangle(*IMAGEM)])
    choque(f"foco_{d}_imagem_tapada_mm3", feixe, p_corpo)
choque("mascara_no_corpo_mm3", p_masc, p_corpo)
choque("porta_nas_lentes_mm3", p_porta, par)
choque("trava_nas_lentes_mm3", p_trava, par)
# material em volta da cabeça dos 4 parafusos da tampa: um anel de 1 mm tem de existir inteiro
for i, (x, z) in enumerate(FUROS):
    anel = cil_y(x, z, 4.1, Y_FIM - 3.0, Y_FIM - 1.5) - cil_y(x, z, 3.1, Y_FIM - 4, Y_FIM)
    falta = anel.volume - sum(q.volume for q in (anel & p_tampa).solids())
    revisao[f"borda_parafuso_{i}_faltando_mm3"] = round(falta, 3)
    if falta > 0.01:
        falhas.append(f"borda do parafuso {i} da tampa aberta: {falta:.2f} mm3")
# o porta-lentes entra pelo lado do rosto: o caminho até a posição de uso tem de estar livre
for y in (-60, -45, -30, -20, -12):
    choque(f"entrada_porta_y{y}_mm3", bd.Pos(0, y, 0) * p_porta, p_corpo)
moldura = moldura_duas_telas()
choque("duas_telas_moldura_no_corpo_mm3", moldura, p_corpo)
choque("duas_telas_moldura_na_bandeja_mm3", moldura, p_band)
paineis = [cx(s * DIP / 2 - DUPLA[0] / 2, s * DIP / 2 + DUPLA[0] / 2, Y_TELA + 0.7, Y_TELA + 0.7 + DUPLA[1], -DUPLA[2] / 2, DUPLA[2] / 2) for s in (-1, 1)]
for i, q in enumerate(paineis):
    choque(f"duas_telas_painel_{i}_na_moldura_mm3", q, moldura)
    choque(f"duas_telas_painel_{i}_no_corpo_mm3", q, p_corpo)


def campo(meia, d):
    return 2 * math.degrees(math.atan(meia / d))


def dioptria(d):
    return 1000 / FOCO - 1000 / d


px_1 = IMAGEM[0] * TELA_PX / TELA_ATIVA[0]
volumes = {n: s for n, s in (("corpo", p_corpo), ("mascara", p_masc), ("porta_lentes", p_porta), ("trava_lentes", p_trava), ("bandeja", p_band),
                             ("tampa", p_tampa), ("botao_e", b_e), ("botao_d", b_d))}
massa = {n: round(s.volume / 1000 * PETG, 1) for n, s in volumes.items()}
COMPRADO = {"tela (HIPÓTESE)": 40.0, "placas (HIPÓTESE)": 35.0, "lentes (volume x 1,18)": round(2 * par.volume / 2 / 1000 * 1.18, 1),
            "espuma, cinta e parafusos (HIPÓTESE)": 60.0}
relatorio = {
    "nivel": "ESTIMATIVA: conta de lente fina e volume x densidade; nada medido nem impresso",
    "uma_tela": {"imagem_por_olho_mm": IMAGEM, "imagem_por_olho_px": [round(px_1), round(px_1 * 9 / 16)],
                 "campo_horizontal_graus": round(campo(IMAGEM[0] / 2, D_NOM), 1), "campo_vertical_graus": round(campo(IMAGEM[1] / 2, D_NOM), 1),
                 "px_por_grau": round(px_1 / campo(IMAGEM[0] / 2, D_NOM), 1)},
    "duas_telas": {"imagem_por_olho_px": [DUPLA_PX, DUPLA_PX * 9 // 16], "campo_horizontal_graus": round(campo(DUPLA_ATIVA / 2, D_NOM), 1),
                   "px_por_grau": round(DUPLA_PX / campo(DUPLA_ATIVA / 2, D_NOM), 1)},
    "foco_dioptrias": {str(d): round(dioptria(d), 2) for d in (D_MIN, D_NOM, D_MAX)},
    "olho_ate_a_lente_mm": {str(d): round(Y_TELA - d - LENTE_E / 2 - OLHO, 1) for d in (D_MIN, D_NOM, D_MAX)},
    "lente_espessura_mm": round(LENTE_E, 2),
    "massa_impressa_g": massa, "massa_impressa_total_g": round(sum(massa.values()), 1), "massa_comprada_g": COMPRADO,
    "massa_total_g": round(sum(massa.values()) + sum(COMPRADO.values()), 0),
    "tamanho_corpo_mm": [round(v, 1) for v in p_corpo.bounding_box().size],
    "tamanho_oculos_sem_espuma_mm": [round(v, 1) for v in (p_corpo + p_masc + p_tampa).bounding_box().size],
    "interferencias": revisao, "falhas": falhas}
for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True, exist_ok=True)
(OUT / "reviews" / "optica_e_massa.json").write_text(json.dumps(relatorio, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
if falhas:
    print(json.dumps(relatorio, indent=1, ensure_ascii=False))
    sys.exit("FALHAS:\n" + "\n".join(falhas))

assembly = bd.Compound(label="oculos", children=[
    bd.Compound(children=impressas, label="impressas"), bd.Compound(children=otica, label="otica"),
    bd.Compound(children=eletronica, label="eletronica"), bd.Compound(children=conforto, label="conforto")])
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)

GIRO = {"corpo": (-90, 0, 0), "mascara": (90, 0, 0), "porta_lentes": (-90, 0, 0), "trava_lentes": (90, 0, 0), "bandeja": (90, 0, 0), "tampa": (-90, 0, 0),
        "botao_d": (0, -90, 0)}
prontas = {s.label: s for s in impressas}
bd.export_step(solto(moldura), OUT / "features" / "moldura_duas_telas.step")      # opcional, fora da montagem
for nome, giro in GIRO.items():
    p = solto(prontas[nome])
    BRepTools.Clean_s(p.wrapped)
    bd.export_step(p, OUT / "components" / f"{nome}.step")
    q = bd.Rot(0, 0, giro[2]) * bd.Rot(0, giro[1], 0) * bd.Rot(giro[0], 0, 0) * p
    bb = q.bounding_box()
    bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * q, OUT / "print" / f"{nome}.stl",
                  tolerance=0.02, angular_tolerance=0.1)
centros = {}
for grupo in assembly.children:
    for s in grupo.children:
        q = s.bounding_box()
        centros[f"{grupo.label}/{s.label}"] = [round((q.min.X + q.max.X) / 2, 3), round((q.min.Y + q.max.Y) / 2, 3), round((q.min.Z + q.max.Z) / 2, 3)]
(OUT / "reviews" / "centros.json").write_text(json.dumps(centros, indent=1))
print(json.dumps(relatorio, indent=1, ensure_ascii=False))
print(json.dumps(centros, indent=1))
