"""Spectre no frame pronto Apex 5": estudo de encaixe da placa do Xiaomi 12 Pro (25/12/2026).

O frame foi medido por FOTOS de anúncio, usando a furação de 30,5 mm da controladora como régua. NÃO é desenho de corte:
o projeto do Apex é da ImpulseRC; aqui só há um envelope para conferir encaixe. Erro esperado de 1 a 2 mm.

Ideia: a bandeja entra na altura da placa de cima original, apertada entre as colunas do frame e espaçadores M3 novos.
A placa do celular fica atravessada, entre os pares de colunas; a placa de cima sobe 19 mm (12 mm com "--sem-dissipador"). Nada do frame é cortado ou furado.
A chapa de alumínio dos dissipadores fica presa nas quatro colunas do meio, entre dois espaçadores de 8 mm (ideia do autor, 25/12/2026):
uma pancada em cima desce pelas colunas, e a placa do celular só recebe o que passa pela almofada térmica.

Eixos: x para a direita, y para a frente, z para cima; origem no meio da furação da controladora, z = 0 na face de cima
da placa de baixo.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd
import numpy as np
from OCP.BRepTools import BRepTools

sys.path.insert(0, str(Path(__file__).resolve().parent))
import nariz_kenko as nk
import pes
import tele_barriga as tb

OUT = Path(sys.argv[1])
DISSIPADOR = "--sem-dissipador" not in sys.argv   # decisão do autor (25/12/2026): deixar lugar para o dissipador
TELE = "--tele" in sys.argv                       # teleobjetiva embaixo, olhando para o chão (estudo de 29/12/2026)
if "--principal" in sys.argv:                     # inclinação da câmera de filmar: 25 (rolê, rápido) ou 10 (evento, devagar)
    nk.INCL_PRINC = float(sys.argv[sys.argv.index("--principal") + 1])

# ------------------------------------------------------------------ frame (fotos; espessuras do anúncio)
COLUNAS = [(sx * 12.0, y) for y in (70.0, 30.0, -30.0, -70.0) for sx in (-1, 1)]      # pares de 24 mm
PARAF_FORA = [(sx * 22.0, sy * 20.5) for sx in (-1, 1) for sy in (-1, 1)]             # parafuso de fora de cada braço
PARAF_DENTRO = [(sx * 7.1, sy * 10.0) for sx in (-1, 1) for sy in (-1, 1)]
FUROS_TRAS = [(sx * 10.0, y) for sx in (-1, 1) for y in (-39.5, -59.5)]               # furação 20 x 20 da traseira
MOTOR_XY = (90.0, 67.5)                        # Apex original: 3:4:5 em 225 mm, e a vista de cima de uma cópia confere
MOTOR_XY_ANUNCIO = (91.5, 65.0)                # "130 x 183 mm" do anúncio: conferido como variante
BAIXO_E, BRACO_E, MEIO_E, CIMA_E = 2.5, 5.5, 2.0, 2.0
Z_MEIO = BRACO_E                               # 5,5: placa do meio
Z_PISO = Z_MEIO + MEIO_E                       # 7,5: onde a controladora e a traseira apoiam
COL_TRAS = 20.0                                # coluna de trás; a da frente é de 28 mm (aqui 27,5: a diferença some no aperto)
Z_JUNTA = Z_PISO + COL_TRAS                    # 27,5: aqui ficava a placa de cima
ANEL = 2.0                                     # orelhas da bandeja, prateleira e nariz, apertadas na junta
ESP = 8.0                                      # com dissipador: 16 espaçadores M3 macho-fêmea de 8 mm, dois por coluna
CHAPA_E = 1.0                                  # chapa entre os dois, nas colunas do meio; nas outras, arruelas da mesma altura
ESP_NOVO = 2 * ESP + CHAPA_E if DISSIPADOR else 10.0   # sem dissipador: 8 espaçadores de 10 mm
Z_CIMA = Z_JUNTA + ANEL + ESP_NOVO             # 46,5 (39,5 sem dissipador)
Z_TOPO = Z_CIMA + CIMA_E                       # 48,5
ARRUELA = CHAPA_E if DISSIPADOR else 0.0       # debaixo da placa de cima, nas colunas da frente e de trás
nk.Z_SUP = Z_CIMA - ARRUELA
COL_D = 5.0

# ------------------------------------------------------------------ eletrônica
ESC, FC = (45.6, 44.0, 8.0), (41.6, 39.4, 7.8)  # SpeedyBee BLS 55A e F405 V4 (CATÁLOGO)
Z_ESC = Z_PISO + 2.5                           # passa por cima dos parafusos de fora dos braços (altura da cabeça HIPÓTESE)
PARAF_ALT = 2.0
TOPO_PILHA = Z_ESC + 18.3                      # pilha de 18,3 mm (CATÁLOGO)
CELULAR = (68.0, 46.0, 3.5)                    # atravessada; ESTIMATIVA por fotos, espessura HIPÓTESE
Z_CHAPA = Z_JUNTA + ANEL + ESP                 # 37,5: quem dá a altura são os espaçadores, não a placa do celular
ALMOFADA = (30.0, 30.0, 0.8)                   # almofada térmica isolante de 1 mm, apertada para 0,8; posição do processador HIPÓTESE
Z_CEL = Z_CHAPA - ALMOFADA[2] - CELULAR[2] if DISSIPADOR else 32.0            # 33,2
CHAPA = (64.0, 42.0, CHAPA_E)                  # alumínio: espalha o calor e segura a pancada
CHAPA_ABA = (34.0, 69.0)                       # abas até as colunas do meio (largura, comprimento total)
SINK, SINK_Y = (44.0, 29.0, 6.0), -3.5         # 6 dissipadores de 14 x 14 x 6 já comprados, entre as duas cintas
Z_SINK = Z_CHAPA + CHAPA[2] + 0.2              # 0,2 mm de fita térmica
EU2, EU2_Y = (32.0, 32.0, 12.0), -49.5         # 32 x 32 (CATÁLOGO); altura com dissipador HIPÓTESE
USB = (23.0, 23.0, 8.0)                        # RESERVA; no celular ela cabe em 8,16 mm com tampa e tela
ENERGIA, ENERGIA_Y = (22.0, 30.0, 8.0), 50.0   # RESERVA
GPS, GPS_Y = (21.0, 21.0, 8.02), -61.5           # HGLRC M100-5883, com bússola (CATÁLOGO)
BATERIA, M_BAT = (40.0, 78.0, 34.0), 197.0     # Tattu R-Line 5.0 6S 1.200 (CATÁLOGO de lojas)
MOTOR_D, MOTOR_H = 27.45, 22.0                 # ECO II 2207 (HIPÓTESE, como na rev. M)
DISCO, HELICE_ESP = 127.0, 6.0
Z_HELICE = BRACO_E + MOTOR_H + 0.5

# rádio do controle: EP1, 2,4 GHz (anúncio, sem dizer se conta o conector); a haste de 40 mm é o tamanho anunciado da antena, com diâmetro HIPÓTESE
RX, RX_Y = (10.0, 10.0, 6.0), -87.8            # entre as duas paredes do suporte da antena
ANT24_D, ANT24_L, ANT24_Y = 5.0, 40.0, -118.0  # em pé, para baixo: quem pilota está embaixo do drone, e o carbono não fica na frente

DENS = {"carbono": 1.6, "petg": 1.27, "tpu": 1.21, "aluminio": 2.7}
PRETO, CINZA, AZUL = (0.13, 0.13, 0.14), (0.24, 0.24, 0.26), (0.07, 0.17, 0.42)


def rotulo(s, nome, cor):
    ss = s.solids()
    if len(ss) != 1:
        sys.exit(f"{nome} com {len(ss)} partes: " + "; ".join(f"{q.volume:.1f} {q.center()}" for q in ss))
    s = bd.Solid(ss[0].wrapped)
    s.label, s.color = nome, bd.Color(*cor)
    return s


def solto(s):
    return bd.Solid(s.solids()[0].wrapped)


def cx(x0, x1, y0, y1, z0, z1):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(x1 - x0, y1 - y0, z1 - z0)


def cil(x, y, r, z0, z1):
    return bd.Pos(x, y, (z0 + z1) / 2) * bd.Cylinder(r, z1 - z0)


def poli(meia, z0, z1, r=2.0):
    """Placa simétrica a partir de metade do contorno [(x, y)...], com os cantos arredondados."""
    pts = meia + [(-x, y) for x, y in reversed(meia) if x > 1e-6]
    f = bd.make_face(bd.Polyline(*pts, close=True))
    try:
        f = bd.offset(bd.offset(f, -r, kind=bd.Kind.INTERSECTION), r, kind=bd.Kind.ARC).faces()[0]
    except Exception:
        pass
    return bd.Pos(0, 0, z0) * bd.extrude(f, z1 - z0, dir=(0, 0, 1))


def furo(pts, z0, z1):
    f = bd.make_face(bd.Polyline(*pts, close=True))
    return bd.Pos(0, 0, z0 - 1) * bd.extrude(f, z1 - z0 + 2, dir=(0, 0, 1))


def espelha(pts):
    return [(-x, y) for x, y in pts]


# ------------------------------------------------------------------ carbono
def placa_baixo():
    m = [(0, 73.5), (12.5, 72.5), (15.5, 70), (15.5, 46), (17.5, 38), (22, 29.5), (27, 25.5), (28.6, 21), (27, 16), (20, 8), (16, 0),
         (20, -8), (27, -15), (28.8, -20.5), (26, -26.5), (20, -27), (14, -22.5), (0, -16)]
    s = poli(m, -BAIXO_E, 0)
    for x, y in [c for c in COLUNAS if c[1] > 0] + PARAF_FORA + PARAF_DENTRO:
        s = s - cil(x, y, 1.6, -BAIXO_E - 1, 1)
    s = s - furo([(0, 66), (5, 60), (6.5, 53), (0, 45), (-6.5, 53), (-5, 60)], -BAIXO_E, 0)
    return rotulo(s, "placa_baixo", PRETO)


def placa_meio():
    m = [(0, 16.3), (14, 23.5), (20, 28.0), (26, 26.5), (28.7, 20.5), (27, 14), (22.5, 6), (21.6, 0), (22.5, -6), (27, -14), (28.6, -20.5),
         (25, -27), (18.5, -33), (16.2, -39), (15.8, -50), (15.8, -71), (14, -72.8), (4.5, -72.8), (3.5, -69), (0, -69)]
    s = poli(m, Z_MEIO, Z_PISO)
    for x, y in [c for c in COLUNAS if c[1] < 0] + PARAF_FORA + [(sx * 15.25, sy * 15.25) for sx in (-1, 1) for sy in (-1, 1)]:
        s = s - cil(x, y, 1.6, Z_MEIO - 1, Z_PISO + 1)
    for x, y in FUROS_TRAS:
        s = s - cil(x, y, 1.1, Z_MEIO - 1, Z_PISO + 1)
    s = s - furo([(0, -27), (4.5, -30), (4.5, -35), (0, -37.5), (-4.5, -35), (-4.5, -30)], Z_MEIO, Z_PISO)
    return rotulo(s, "placa_meio", PRETO)


def placa_cima():
    m = [(0, 60), (6, 61.5), (9.5, 66), (10, 72.8), (13.8, 72.8), (15.2, 70), (15.2, 45), (16, 30), (19.7, 15.5), (18.6, 7), (22.5, -10),
         (23.2, -16), (21, -23), (16.5, -30), (15.4, -45), (15.4, -71), (13.8, -72.8), (9, -72.8), (6, -66), (0, -64)]
    s = poli(m, Z_CIMA, Z_TOPO, r=1.0)
    for x, y in COLUNAS:
        s = s - cil(x, y, 1.6, Z_CIMA - 1, Z_TOPO + 1)
    s = s - furo([(0, 55), (6, 48), (6.5, 38), (0, 36.5), (-6.5, 38), (-6, 48)], Z_CIMA, Z_TOPO)
    s = s - furo([(0, -16.5), (5.2, -24), (5.2, -30), (0, -38), (-5.2, -30), (-5.2, -24)], Z_CIMA, Z_TOPO)
    lados = [[(4, 25), (13, 12), (4, 10.5)], [(5, 8), (12.5, 5), (16.5, -10), (16.5, -19), (13, -19.5), (5, -4)],
             [(4.5, -39), (10, -36), (10, -58), (4.5, -62)]]
    for p in lados:
        s = s - furo(p, Z_CIMA, Z_TOPO) - furo(espelha(p), Z_CIMA, Z_TOPO)
    return rotulo(s, "placa_cima", PRETO)


BRACO = [(-7.5, 0.8), (-4, 3.8), (0, 4.3), (6, 4.6), (14, 6.7), (20, 6.7), (28, 5.6), (45, 5.2), (65, 5.4), (80, 6.0), (87, 8.0), (92, 11.0),
         (97, 11.6), (104, 11.2), (110, 10.6), (115, 8.0), (119, 4.5), (120.5, 0.8)]    # (distância do parafuso de dentro, meia largura)


def braco(sx, sy, nome, motor=MOTOR_XY):
    x0, y0 = PARAF_DENTRO[3]
    comp = math.hypot(motor[0] - x0, motor[1] - y0)
    a = math.degrees(math.atan2(motor[1] - y0, motor[0] - x0))
    k = comp / 100.9                                                       # estica a parte reta para o motor cair no lugar
    pts = [(d if d < 28 else (d * k if d < 80 else d - 100.9 + comp), w) for d, w in BRACO]
    pts = pts + [(d, -w) for d, w in reversed(pts)]
    s = bd.extrude(bd.make_face(bd.Polyline(*pts, close=True)), BRACO_E, dir=(0, 0, 1))
    s = s - cil(0, 0, 1.6, -1, 7) - cil(18.2, 0, 1.6, -1, 7) - cil(comp, 0, 3.0, -1, 7) - cil(comp + 15.5, 0, 2.3, -1, 7)
    for ang in (45, 135, 225, 315):
        c, t = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        s = s - cil(comp + 8.0 * c, 8.0 * t, 1.6, -1, 7) - cil(comp + 9.0 * c, 9.0 * t, 1.6, -1, 7)
    s = bd.Pos(x0, y0, 0) * bd.Rot(0, 0, a) * s
    s = s & cx(0.15, 200, 0.15, 200, -1, 7)
    if sx < 0:
        s = s.mirror(bd.Plane.YZ)
    if sy < 0:
        s = s.mirror(bd.Plane.XZ)
    return rotulo(s, nome, PRETO)


# ------------------------------------------------------------------ peças impressas
FOLGA, PAREDE = 0.3, 1.6
XI, YI = CELULAR[0] / 2 + FOLGA, CELULAR[1] / 2 + FOLGA
XE, YE = XI + PAREDE, YI + PAREDE


def bandeja():
    """Moldura de PETG da placa do celular, com quatro orelhas nas colunas do meio e a prateleira da plaquinha do USB atrás."""
    z0, zb, z1 = Z_JUNTA, Z_CEL - 1.5, Z_CEL + CELULAR[2] + 1.5
    fora = bd.Pos(0, 0, z0) * bd.extrude(bd.RectangleRounded(2 * XE, 2 * YE, 3.5), z1 - z0, dir=(0, 0, 1))
    s = fora - bd.Pos(0, 0, z0 - 1) * bd.extrude(bd.RectangleRounded(2 * XI, 2 * YI, 0.9), z1 - z0 + 2, dir=(0, 0, 1))
    # beirada de 1,8 mm onde a placa apoia; o meio fica aberto para o ar e para os flats
    beira = bd.Pos(0, 0, zb) * bd.extrude(bd.RectangleRounded(2 * XI + 0.4, 2 * YI + 0.4, 2.0), 1.5, dir=(0, 0, 1))
    s = s + (beira - cx(-XI + 2.1, XI - 2.1, -YI + 2.1, YI - 2.1, zb - 1, zb + 3))
    zj = Z_JUNTA + ANEL
    for x, y in COLUNAS[2:6]:
        sy = 1 if y > 0 else -1
        s = s + cil(x, y, 4.2, Z_JUNTA, zj) + cx(x - 5.0, x + 5.0, min(sy * (YI + 0.4), y), max(sy * (YI + 0.4), y), Z_JUNTA, zj)
        s = s + cx(x - 5.0, x + 5.0, min(sy * YE, sy * (YE + 1.0)), max(sy * YE, sy * (YE + 1.0)), Z_JUNTA, Z_JUNTA + 5.0)   # reforço
    # prateleira da plaquinha do USB, presa também nas colunas de trás
    s = s + cx(-15.5, 15.5, -73.0, -YI - 0.4, Z_JUNTA, zj)
    s = s + (cx(-USB[0] / 2 - 1.5, USB[0] / 2 + 1.5, -62.8, -36.8, zj - 0.5, zj + 4.0)
             - cx(-USB[0] / 2 - 0.3, USB[0] / 2 + 0.3, -61.3, -38.3, zj - 1, zj + 5) - cx(-6.5, 6.5, -70, -30, zj, zj + 5))
    s = s - cx(-9.0, 9.0, -58.5, -41.0, Z_JUNTA - 1, zj + 1)                    # ar para o EU2
    if TELE:                                                                    # fenda para o cabo da teleobjetiva descer
        s = s - cx(-4.8, 4.8, tb.Y_DESCE - 1.5, tb.Y_DESCE + 1.5, Z_JUNTA - 1, zj + 1)
    for x, y in COLUNAS[2:]:
        s = s - cil(x, y, 1.6, Z_JUNTA - 1, zj + 1)
        s = s - cil(x, y, COL_D / 2 + 0.2, zj, zj + 20)
    # janelas: flats das câmeras na frente, cabo do USB atrás, fendas de ar nos quatro lados
    for sy in (-1, 1):
        s = s - cx(-6.6, 6.6, min(sy * (YI - 0.5), sy * (YE + 2)), max(sy * (YI - 0.5), sy * (YE + 2)), Z_JUNTA + (ANEL if sy < 0 else -1), Z_CEL + 1.5)
        for xc in (-26.0, 26.0):
            s = s - cx(xc - 5, xc + 5, min(sy * (YI - 0.5), sy * (YE + 1)), max(sy * (YI - 0.5), sy * (YE + 1)), Z_CEL + 0.6, Z_CEL + 3.4)
    for sx in (-1, 1):
        for yc in (-13.0, 0.0, 13.0):
            s = s - cx(min(sx * (XI - 0.5), sx * (XE + 1)), max(sx * (XI - 0.5), sx * (XE + 1)), yc - 4, yc + 4, Z_CEL + 0.6, Z_CEL + 3.4)
    if DISSIPADOR:                                                              # rebaixo para as abas da chapa passarem por cima da moldura
        s = s - cx(-CHAPA_ABA[0] / 2 - 0.6, CHAPA_ABA[0] / 2 + 0.6, -40, 40, Z_CHAPA - 0.5, z1 + 1)
    return rotulo(s, "bandeja", AZUL)


def berco_eu2():
    b, w = 2.0, 1.2
    lx, ly = EU2[0] + 2 * (0.3 + w), EU2[1] + 0.6
    s = cx(-lx / 2, lx / 2, EU2_Y - ly / 2, EU2_Y + ly / 2, Z_PISO, Z_PISO + b)
    for sx in (-1, 1):
        s = s + cx(min(sx * (EU2[0] / 2 + 0.3), sx * lx / 2), max(sx * (EU2[0] / 2 + 0.3), sx * lx / 2), EU2_Y - ly / 2, EU2_Y + ly / 2, Z_PISO + b - 0.5, Z_PISO + b + 3)
    for x, y in FUROS_TRAS:
        s = s - cil(x, y, 1.1, Z_PISO - 1, Z_PISO + b + 1) - cil(x, y, 2.1, Z_PISO + 0.8, Z_PISO + b + 1)
    s = s - cx(-6, 6, EU2_Y - 12, EU2_Y + 12, Z_PISO - 1, Z_PISO + b + 1)
    return rotulo(s, "berco_eu2", CINZA)


ANT_D, ANT_L, ANT_ABRE, ANT_TRAS = 5.0, 40.0, 35.0, 35.0
ANT_BASE = (13.0, -77.0, 32.0)


def ao_longo(sx, comp, diam, inicio=0.0):
    a, t = math.radians(ANT_ABRE), math.radians(ANT_TRAS)
    d = (sx * math.sin(a) * math.cos(t), -math.sin(t), math.cos(a) * math.cos(t))
    rx, ry = math.degrees(math.asin(-d[1])), math.degrees(math.atan2(d[0], d[2]))
    m = inicio + comp / 2
    return bd.Pos(sx * ANT_BASE[0] + d[0] * m, ANT_BASE[1] + d[1] * m, ANT_BASE[2] + d[2] * m) * bd.Rot(0, ry, 0) * bd.Rot(rx, 0, 0) * bd.Cylinder(diam / 2, comp)


def cauda():
    """Presilha de TPU nos dois espaçadores novos de trás, com as luvas das antenas."""
    z0, z1 = Z_JUNTA + ANEL + 0.2, Z_CIMA - ARRUELA - 0.3
    ed = []
    for (x, y), r in (((-12, -70), 4.2), ((12, -70), 4.2), ((-13, -77), 5.0), ((13, -77), 5.0)):
        ed += (bd.Pos(x, y) * bd.Circle(r)).edges()
    s = bd.Pos(0, 0, z0) * bd.extrude(bd.make_hull(ed), z1 - z0, dir=(0, 0, 1))
    s = s - cx(-6.5, 6.5, -75.0, -60, z0 - 1, z1 + 1)                            # passagem da tomada USB
    for sx in (-1, 1):
        s = s + (ao_longo(sx, 12.0, 8.0, 1.0))
    s = s + cil(0, ANT24_Y, ANT24_D / 2 + 1.5, z0, z1)                           # luva da antena do controle, afastada por duas paredes em V
    for sx in (-1, 1):
        s = s + bd.Pos(0, 0, z0) * bd.extrude(bd.make_face(bd.Polyline((sx * 9.2, -80.0), (sx * 10.8, -80.0), (sx * 1.6, ANT24_Y), (0, ANT24_Y), close=True)), 10.0, dir=(0, 0, 1))
    s = s + bd.Pos(0, 0, z0) * bd.extrude(bd.make_face(bd.Polyline((-9.5, -80.0), (9.5, -80.0), (6.0, -94.0), (-6.0, -94.0), close=True)), 1.0, dir=(0, 0, 1))      # piso do receptor
    s = s - cx(-30, 30, -74.0, -60, z1, z1 + 20)
    for x, y in COLUNAS[6:]:
        s = s - cil(x, y, COL_D / 2 + 0.2, z0 - 1, z1 + 1)
    for sx in (-1, 1):
        s = s - ao_longo(sx, 40.0, ANT_D, 0.0)
    s = s - cil(0, ANT24_Y, ANT24_D / 2 + 0.1, z0 - 1, z1 - 1.2)                 # fechada em cima, para a haste não sair
    s = s - cil(0, ANT24_Y, 1.0, z1 - 3, z1 + 1)                                 # saída do cabinho
    return rotulo(s, "cauda", AZUL)


def chapa():
    """Alumínio de 1 mm com quatro furos nas colunas do meio."""
    s = bd.extrude(bd.RectangleRounded(CHAPA[0], CHAPA[1], 2.0), CHAPA_E, dir=(0, 0, 1)) + bd.extrude(bd.RectangleRounded(*CHAPA_ABA, 4.0), CHAPA_E, dir=(0, 0, 1))
    s = bd.Pos(0, 0, Z_CHAPA) * s
    for x, y in COLUNAS[2:6]:
        s = s - cil(x, y, 1.6, Z_CHAPA - 1, Z_CHAPA + CHAPA_E + 1)
    return rotulo(s, "chapa_aluminio", (0.7, 0.7, 0.73))


# ------------------------------------------------------------------ montagem
CANTO = {(1, 1): "fd", (1, -1): "td", (-1, -1): "te", (-1, 1): "fe"}
bracos = [braco(sx, sy, f"braco_{n}") for (sx, sy), n in CANTO.items()]
chave = cx(-8.5, 8.5, -4.6, 4.6, 0.25, 5.25)
for b in bracos:
    chave = chave - b
chave = rotulo(max(chave.solids(), key=lambda q: q.volume), "chave", PRETO)
frame = [placa_baixo(), *bracos, chave, placa_meio(), placa_cima()]
col = [rotulo(cil(x, y, COL_D / 2, 0.0 if y > 0 else Z_PISO, Z_JUNTA) - cil(x, y, 1.5, -1, 60), f"coluna_{i}", (0.2, 0.2, 0.22)) for i, (x, y) in enumerate(COLUNAS)]
LARANJA, Z_E = (0.95, 0.6, 0.1), Z_JUNTA + ANEL
novos, arruelas = [], []
for i, (x, y) in enumerate(COLUNAS):
    if not DISSIPADOR:
        novos.append(rotulo(cil(x, y, COL_D / 2, Z_E, Z_CIMA) - cil(x, y, 1.5, Z_E + 5, 60), f"espacador_{i}", LARANJA))
        continue
    meio = abs(y) < 50                          # no meio a chapa entra entre os dois; nas pontas eles se encostam e a arruela vai em cima
    z2 = Z_E + ESP + (CHAPA_E if meio else 0.0)
    novos.append(rotulo(cil(x, y, COL_D / 2, Z_E, Z_E + ESP) - cil(x, y, 1.5, Z_E + 2, Z_E + ESP + 1), f"espacador_{i}", LARANJA))
    novos.append(rotulo(cil(x, y, COL_D / 2, z2, z2 + ESP) - cil(x, y, 1.5, z2 + 2, z2 + ESP + 1), f"espacador_cima_{i}", LARANJA))
    if not meio:
        arruelas.append(rotulo(cil(x, y, 3.5, Z_CIMA - ARRUELA, Z_CIMA) - cil(x, y, 1.6, Z_CIMA - 5, Z_CIMA + 1), f"arruela_{i}", (0.7, 0.7, 0.72)))
novos += arruelas
cabecas = [rotulo(cil(x, y, 2.9, Z_PISO, Z_PISO + PARAF_ALT), f"parafuso_braco_{i}", (0.7, 0.7, 0.72)) for i, (x, y) in enumerate(PARAF_FORA)]
impressas = [rotulo(nk.nariz(), "nariz", AZUL), bandeja(), berco_eu2(), cauda(), rotulo(nk.na_principal(nk.berco_principal()), "berco_principal", AZUL)]
if TELE:
    impressas.append(rotulo(tb.suporte(), "suporte_tele", LARANJA))
    _x0, _y0 = PARAF_DENTRO[3]                  # pés de pouso: com a câmera embaixo, ela seria o ponto mais baixo
    _pe = bd.Pos(_x0, _y0, 0) * bd.Rot(0, 0, math.degrees(math.atan2(MOTOR_XY[1] - _y0, MOTOR_XY[0] - _x0))) * pes.pe(BRACO, BRACO_E)
    for (sx, sy), n in CANTO.items():
        q = _pe.mirror(bd.Plane.YZ) if sx < 0 else _pe
        impressas.append(rotulo(q.mirror(bd.Plane.XZ) if sy < 0 else q, f"pe_{n}", LARANJA))
impressas.append(rotulo(nk.para_choque(), "para_choque", LARANJA))

motores, helices = [], []
for (sx, sy), n in CANTO.items():
    x, y = sx * MOTOR_XY[0], sy * MOTOR_XY[1]
    motores.append(rotulo(cil(x, y, MOTOR_D / 2, BRACO_E, BRACO_E + MOTOR_H), f"motor_{n}", (0.55, 0.55, 0.6)))
    helices.append(rotulo(cil(x, y, DISCO / 2, Z_HELICE, Z_HELICE + HELICE_ESP), f"helice_{n}", (0.75, 0.82, 0.9)))
    helices[-1].color = bd.Color(0.75, 0.82, 0.9, 0.3)


def bloco(nome, dim, x, y, z0, cor):
    return rotulo(bd.Pos(x, y, z0 + dim[2] / 2) * bd.Box(*dim), nome, cor)


eletronica = [
    bloco("esc", ESC, 0, 0, Z_ESC, (0.1, 0.35, 0.75)), bloco("controladora", FC, 0, 0, TOPO_PILHA - FC[2], (0.15, 0.5, 0.85)),
    bloco("placa_celular", CELULAR, 0, 0, Z_CEL, (0.75, 0.15, 0.1)),
    rotulo(nk.no_nariz(bd.Pos(0, -nk.CAM_GA[1] / 2, 0) * bd.Box(*nk.CAM_GA)), "camera_grande_angular", (0.15, 0.15, 0.2)),
    rotulo(nk.no_nariz(bd.Pos(0, nk.Y_KENKO0, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.Circle(nk.KENKO[0] / 2), nk.KENKO[1], dir=(0, 0, 1))), "lente_kenko", (0.2, 0.2, 0.22)),
    rotulo(nk.na_principal(bd.Box(*nk.CAM_PRINC)), "camera_principal", (0.1, 0.1, 0.1)),
    bloco("placa_energia", ENERGIA, 0, ENERGIA_Y, 0.5, (0.95, 0.6, 0.1)), bloco("eu2", EU2, 0, EU2_Y, Z_PISO + 2.0, (0.7, 0.3, 0.1)),
    bloco("placa_usb", USB, 0, -49.8, Z_JUNTA + ANEL + 0.1, (0.95, 0.8, 0.2)), bloco("gps", GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    rotulo(ao_longo(1, ANT_L, ANT_D - 0.2, 0.5), "antena_d", (0.9, 0.2, 0.6)), rotulo(ao_longo(-1, ANT_L, ANT_D - 0.2, 0.5), "antena_e", (0.9, 0.2, 0.6)),
    bloco("receptor_controle", RX, 0, RX_Y, Z_JUNTA + ANEL + 1.3, (0.2, 0.75, 0.35)),
    rotulo(cil(0, ANT24_Y, ANT24_D / 2, Z_CIMA - ARRUELA - 1.6 - ANT24_L, Z_CIMA - ARRUELA - 1.6), "antena_controle", (0.2, 0.75, 0.35))]

# conectores das câmeras na placa do celular: foto do passo 17 da VRM24, com os 74,6 mm de largura do aparelho como régua (29/12/2026, +-2 mm).
# u no lado de 68 mm, v no de 46 mm (0 = topo do celular). Antes, "grande_angular" estava entre os dois conectores pequenos.
CON = {"principal": (37.9, 13.7), "grande_angular": (49.6, 41.9), "teleobjetiva": (49.5, 31.1)}
if TELE:
    cabo_tele, linha_tele = tb.cabo((CON["teleobjetiva"][0] - 34, CON["teleobjetiva"][1] - 23), Z_CEL)
    eletronica += [rotulo(tb.camera(), "camera_teleobjetiva", (0.1, 0.1, 0.1)), rotulo(tb.janela(), "janela_tele", (0.7, 0.85, 0.95)), rotulo(cabo_tele, "cabo_tele", (0.95, 0.75, 0.2))]

if DISSIPADOR:
    eletronica += [chapa(), bloco("almofada_termica", ALMOFADA, 0, 0, Z_CEL + CELULAR[2], (0.55, 0.75, 0.9)), bloco("dissipadores", SINK, 0, SINK_Y, Z_SINK, (0.8, 0.8, 0.83))]

# ------------------------------------------------------------------ massas e equilíbrio (ESTIMATIVA)
MASSAS = {"esc": 23.5, "controladora": 10.5, "placa_celular": 22.0, "dissipadores": 12.0, "almofada_termica": 2.7, "camera_grande_angular": 3.0, "lente_kenko": 14.0,
          "camera_principal": 6.0, "placa_energia": 7.0, "eu2": 8.0, "placa_usb": 3.0, "gps": 7.7, "antena_d": 1.5, "antena_e": 1.5, "receptor_controle": 0.5, "antena_controle": 0.8,
          "camera_teleobjetiva": 3.0, "janela_tele": 0.2, "cabo_tele": 0.6,
          **{m.label: 33.5 for m in motores}, **{h.label: 4.5 for h in helices}}
mat = {**{s.label: "carbono" for s in frame}, **{s.label: "aluminio" for s in col + novos}, **{s.label: "aluminio" for s in cabecas},
       "nariz": "petg", "berco_principal": "petg", "para_choque": "tpu", "suporte_tele": "tpu", **{f"pe_{n}": "tpu" for n in CANTO.values()}, "cauda": "tpu", "bandeja": "petg", "berco_eu2": "petg"}
fixas = frame + col + novos + cabecas + impressas
massa = {s.label: s.volume / 1000 * DENS[mat[s.label]] for s in fixas}
if DISSIPADOR:
    MASSAS["chapa_aluminio"] = eletronica[-3].volume / 1000 * DENS["aluminio"]
itens = [(massa[s.label], s.center(bd.CenterOf.MASS)) for s in fixas] + [(MASSAS[s.label], s.center(bd.CenterOf.BOUNDING_BOX)) for s in eletronica + motores + helices]
itens.append((29.0, bd.Vector(0, -5, 15)))       # fios, parafusos, porcas e cintas (HIPÓTESE)
m_sem = sum(m for m, _ in itens)
ideal = -sum(m * c.Y for m, c in itens) / M_BAT
y_min, y_max = GPS_Y + GPS[1] / 2 + 1 + BATERIA[1] / 2, 73.0 - BATERIA[1] / 2
BAT_Y = round(min(max(ideal, y_min), y_max), 1)
Z_BAT = Z_TOPO + 1.0                             # manta antiderrapante de 1 mm
bat = bloco("bateria", BATERIA, 0, BAT_Y, Z_BAT, (0.8, 0.1, 0.2))
itens.append((M_BAT, bat.center(bd.CenterOf.BOUNDING_BOX)))
total = sum(m for m, _ in itens)
cg = [sum(m * getattr(c, e) for m, c in itens) / total for e in "XYZ"]


def cinta(nome, yc, larg=15.0, e=1.5):
    meia = 23.6
    s = cx(-meia - e, meia + e, yc - larg / 2, yc + larg / 2, Z_CIMA - e - 0.1, Z_BAT + BATERIA[2] + e + 0.1)
    return rotulo(s - cx(-meia, meia, yc - larg, yc + larg, Z_CIMA - 0.1, Z_BAT + BATERIA[2] + 0.1), nome, (0.08, 0.08, 0.08))


bateria = [bat, cinta("cinta_frente", 19.5), cinta("cinta_tras", -40.6)]

# ------------------------------------------------------------------ conferências
falhas, rev = [], {}


def vol(a, b):
    i = a & b
    return 0.0 if i is None else sum(q.volume for q in i.solids())


corpo = fixas + eletronica + bateria + motores
pares = 0
for i, a in enumerate(corpo):
    ba = a.bounding_box()
    for b in corpo[i + 1:]:
        bb = b.bounding_box()
        if any(getattr(ba.min, e) >= getattr(bb.max, e) - 1e-6 or getattr(bb.min, e) >= getattr(ba.max, e) - 1e-6 for e in "XYZ"):
            continue
        pares += 1
        v = vol(a, b)
        if v > 0.05:
            falhas.append(f"batida {a.label} x {b.label}: {v:.2f} mm3")
rev["pares_proximos_conferidos"] = pares
# controle: com a placa 5 mm para a frente ela TEM de bater na bandeja; se não bater, o teste não mede nada
band = impressas[1]
controle = vol(bd.Pos(0, 5, 0) * eletronica[2], band)
rev["controle_placa_deslocada_5mm_mm3"] = round(controle, 1)
if controle < 10:
    falhas.append("controle de interferência não detectou a batida")
# no comprido a placa bate nas colunas do meio: é o motivo de ela ir atravessada
comprida = bd.Pos(0, 0, Z_CEL + 1.75) * bd.Box(CELULAR[1], CELULAR[0], CELULAR[2])
rev["placa_no_comprido_bate_nas_colunas_mm3"] = round(sum(vol(comprida, e) for e in novos), 1)

# câmara de vapor do celular, medida na foto (90 x 45 mm; "língua" de 30 x 54 mm): na altura da placa, a língua bate nas colunas
lingua = cx(-15.0, 15.0, -78.0, -23.5, Z_CEL - 0.5, Z_CEL)
rev["camara_de_vapor_bate_nas_colunas_mm3"] = round(sum(vol(lingua, e) for e in novos), 2)
rev["vao_livre_entre_colunas_mm"] = 2 * 12.0 - COL_D

folga = {}
giram = {"frame_medido": helices, "frame_do_anuncio": [cil(sx * MOTOR_XY_ANUNCIO[0], sy * MOTOR_XY_ANUNCIO[1], DISCO / 2, Z_HELICE, Z_HELICE + HELICE_ESP)
                                                      for sx in (-1, 1) for sy in (-1, 1)]}
for caso, hs in giram.items():
    folga[caso] = {s.label: round(min(s.distance_to(h) for h in hs), 2)
                   for s in impressas + [eletronica[2], frame[-1], bateria[1], bateria[2]] + [s for s in eletronica if s.label.startswith("antena")]}
    folga[caso]["entre_helices"] = round(2 * (MOTOR_XY if caso == "frame_medido" else MOTOR_XY_ANUNCIO)[1] - DISCO, 1)
    for n, d in folga[caso].items():
        if d < (3.0 if n == "entre_helices" else 5.0):
            falhas.append(f"{caso}: {n} a {d} mm da hélice")
peca = {s.label: s for s in eletronica}
minimos = {"pilha_ate_a_bandeja": (eletronica[1], band, 1.0), "pilha_ate_a_placa_do_celular": (eletronica[1], eletronica[2], 3.0),
           "esc_ate_as_colunas": (eletronica[0], col[2], 3.0), "esc_ate_o_parafuso_do_braco": (eletronica[0], cabecas[0], 0.4),
           "celular_ate_a_cinta": (peca["placa_celular"], bateria[1], 2.0), "celular_ate_a_placa_de_cima": (peca["placa_celular"], frame[-1], 3.5),
           "eu2_ate_a_prateleira": (peca["eu2"], band, 4.0), "camera_principal_ate_a_placa_de_cima": (peca["camera_principal"], frame[-1], 1.0),
           "energia_ate_o_nariz": (peca["placa_energia"], impressas[0], 0.3)}
if DISSIPADOR:
    minimos.update({"dissipador_ate_a_cinta": (peca["dissipadores"], bateria[1], 0.8), "dissipador_ate_a_placa_de_cima": (peca["dissipadores"], frame[-1], 1.2),
                    "chapa_ate_a_placa_do_celular": (peca["chapa_aluminio"], peca["placa_celular"], 0.7), "chapa_ate_a_bandeja": (peca["chapa_aluminio"], band, 0.4)})
dist = {}
for n, (a, b, m) in minimos.items():
    dist[n] = round(a.distance_to(b), 2)
    if dist[n] < m:
        falhas.append(f"{n}: {dist[n]} mm (mínimo {m})")

a24 = peca["antena_controle"]
rev["antena_do_controle_mm"] = {"ate_o_carbono": round(min(a24.distance_to(s) for s in frame), 1), "ate_as_antenas_de_video": round(min(a24.distance_to(peca[n]) for n in ("antena_d", "antena_e")), 1),
                                "ate_o_radio_de_video": round(a24.distance_to(peca["eu2"]), 1), "ponta_acima_do_fundo_do_frame": round(a24.bounding_box().min.Z + BAIXO_E, 1)}
if rev["antena_do_controle_mm"]["ate_o_carbono"] < 5.0 or rev["antena_do_controle_mm"]["ponta_acima_do_fundo_do_frame"] < 1.0:
    falhas.append(f"antena do controle: {rev['antena_do_controle_mm']}")

# ------------------------------------------------------------------ berço da principal: gira na faixa toda sem encostar e sem entrar nas imagens
fixos_nariz = [impressas[0], impressas[-1], peca["lente_kenko"], peca["camera_grande_angular"], frame[-1]] + col + novos + bateria
berco0, cam0, campo0 = nk.berco_principal(), bd.Box(*nk.CAM_PRINC), nk.campo_principal()
raios_ga = []                                       # beirada da imagem da grande-angular, saindo da borda do vidro da Kenko
for k in range(48):
    phi = 2 * math.pi * k / 48
    th = nk.theta_borda(phi)
    d = (math.sin(th) * math.cos(phi), math.cos(th), math.sin(th) * math.sin(phi))
    raios_ga.append(nk.no_nariz(bd.Solid.make_cylinder(0.05, 40.0, bd.Plane(origin=(nk.R_VIDRO * math.cos(phi), nk.Y_FRENTE, nk.R_VIDRO * math.sin(phi)), z_dir=d))))
giro = {}
for g in sorted({*np.arange(nk.INCL_FAIXA[0], nk.INCL_FAIXA[1] + 0.1, 5.0).tolist(), nk.INCL_PRINC}):
    b, c, v = (nk.na_principal(s, g) for s in (berco0, cam0, campo0))
    bate = round(sum(vol(q, o) for q in (b, c) for o in fixos_nariz), 2)
    na_princ = round(sum(vol(v, o) for o in [impressas[0], impressas[-1], peca["lente_kenko"], b] + helices), 2)
    na_ga = sum(1 for r in raios_ga if vol(r, b) > 1e-6)
    giro[f"{g:g}"] = {"batida_mm3": bate, "nariz_na_imagem_da_principal_mm3": na_princ, "raios_da_grande_angular_cortados": na_ga,
                      "ate_a_placa_de_cima_mm": round(min(b.distance_to(frame[-1]), c.distance_to(frame[-1])), 2),
                      "berco_ate_a_kenko_mm": round(b.distance_to(peca["lente_kenko"]), 2)}
    if bate > 0.05 or na_princ > 0.05 or na_ga:
        falhas.append(f"berço da principal a {g:g} graus: {giro[f'{g:g}']}")
rev["giro_do_berco_da_principal"] = giro
# controles: estes três TÊM de acusar, senão a conferência acima não vale
nariz_orelhas = [nk.no_nariz(o) for o in nk.orelhas()]
if any(vol(r, o) > 1e-6 for r in raios_ga for o in nariz_orelhas):
    falhas.append("orelha do berço dentro da imagem da grande-angular")
controle = {"berco_5_mm_mais_baixo_bate_mm3": round(sum(vol(bd.Pos(0, 0, -5) * nk.na_principal(berco0), o) for o in fixos_nariz), 1),
            "principal_apontada_70_graus_para_baixo_ve_o_nariz_mm3": round(sum(vol(nk.na_principal(campo0, -70.0), o) for o in (impressas[0], peca["lente_kenko"])), 1),
            "berco_20_mm_a_frente_e_15_abaixo_corta_raios": sum(1 for r in raios_ga if vol(r, bd.Pos(0, 20, -15) * nk.na_principal(berco0)) > 1e-6)}
rev["controles_do_giro"] = controle
if min(controle.values()) <= 0:
    falhas.append(f"controle do giro do berço não acusou: {controle}")

# ------------------------------------------------------------------ flats das câmeras (conectores lidos na foto da desmontagem, +-3 mm)
if TELE:
    livre = [s for s in corpo + helices if s.label not in ("camera_teleobjetiva", "janela_tele")]
    rev["teleobjetiva"] = {
        "peca_na_imagem_mm3": round(sum(vol(tb.campo(), s) for s in livre), 2),
        "controle_lente_15_mm_acima_mm3": round(sum(vol(tb.campo(dz=15.0), s) for s in livre), 1),
        "inclinacao_graus": tb.INCL, "passa_do_fundo_do_frame_mm": round(-BAIXO_E - impressas[5].bounding_box().min.Z, 1),
        "ate_o_chao_mm": round(impressas[5].bounding_box().min.Z - impressas[6].bounding_box().min.Z, 1),
        "pe_afunda_mm_descendo_a_1_m_s": round(pes.amassa(total, 1.0)[0], 1), "cabo_ate_o_berco_do_eu2_mm": round(peca["cabo_tele"].distance_to(impressas[2]), 2),
        "cabo_ate_a_pilha_mm": round(min(peca["cabo_tele"].distance_to(q) for q in eletronica[:2]), 2),
        "cabo_ate_a_borda_do_furo_da_placa_do_meio_mm": round(peca["cabo_tele"].distance_to(next(s for s in frame if s.label == "placa_meio")), 2)}
    if rev["teleobjetiva"]["peca_na_imagem_mm3"] > 0.05 or rev["teleobjetiva"]["controle_lente_15_mm_acima_mm3"] <= 0:
        falhas.append(f"imagem da teleobjetiva: {rev['teleobjetiva']}")
    if rev["teleobjetiva"]["ate_o_chao_mm"] < 3.0:
        falhas.append("teleobjetiva perto demais do chão")
# processador para cima (chapa e dissipadores); conectores das câmeras para baixo, no vão de 3,7 mm sobre a controladora
TRAS_CAM = {"principal": nk.ponto_principal(-nk.CAM_PRINC[1] / 2, 0.0), "grande_angular": nk.ponto_nariz(-nk.CAM_GA[1], 0)}


def flat(cam, x, y, yn=0.0, z=Z_CEL - 2.0):
    ye, ze = TRAS_CAM[cam]
    return round(abs(x) + (ye + yn - y) + abs(ze - z) + 10.0)   # caminho em esquina, mais 10 mm de curva e folga


flats = {"atravessada_lado_da_bateria_para_a_frente": {c: flat(c, u - 34, v - 23) for c, (u, v) in CON.items() if c in TRAS_CAM},
         "atravessada_topo_do_celular_para_a_frente": {c: flat(c, u - 34, 23 - v) for c, (u, v) in CON.items() if c in TRAS_CAM},
         "no_comprido_como_na_rev_M": {c: flat(c, v - 23, u - 34, -12.0) for c, (u, v) in CON.items() if c in TRAS_CAM}}

flats["principal_conforme_o_giro_do_berco"] = {}
for g in (0.0, 10.0, 25.0):
    b = nk.na_principal(cam0, g).center(bd.CenterOf.BOUNDING_BOX)
    a = math.radians(g)
    y, z = b.Y - nk.CAM_PRINC[1] / 2 * math.cos(a), b.Z - nk.CAM_PRINC[1] / 2 * math.sin(a)
    flats["principal_conforme_o_giro_do_berco"][f"{g:g}"] = round(abs(CON["principal"][0] - 34) + (y - (CON["principal"][1] - 23)) + abs(z - (Z_CEL - 2.0)) + 10.0)
if TELE:
    flats["teleobjetiva_embaixo"] = round(linha_tele + 10.0)


# ------------------------------------------------------------------ hélice na imagem (mesmo cálculo da rev. M)
def cobertura(o, hdeg, vdeg, olho_de_peixe, n=240, incl=nk.CAM_INCL):
    a = math.radians(incl)
    fr, ci, di = np.array([0, math.cos(a), math.sin(a)]), np.array([0, -math.sin(a), math.cos(a)]), np.array([1.0, 0, 0])
    o, acerto, tot = np.array(o), 0, 0
    for i in range(n):
        for j in range(n * 9 // 16):
            u, v = (i + 0.5) / n * 2 - 1, (j + 0.5) / (n * 9 // 16) * 2 - 1
            if olho_de_peixe:
                x, y = u * hdeg / 2, v * vdeg / 2
                th, ph = math.radians(math.hypot(x, y)), math.atan2(y, x)
                d = fr * math.cos(th) + (di * math.cos(ph) + ci * math.sin(ph)) * math.sin(th)
            else:
                d = fr + di * u * math.tan(math.radians(hdeg / 2)) + ci * v * math.tan(math.radians(vdeg / 2))
            tot += 1
            for zp in (Z_HELICE, Z_HELICE + HELICE_ESP):
                if abs(d[2]) < 1e-9 or (zp - o[2]) / d[2] <= 0:
                    continue
                p = o + d * (zp - o[2]) / d[2]
                if any(MOTOR_D / 2 < math.hypot(p[0] - sx * MOTOR_XY[0], p[1] - sy * MOTOR_XY[1]) < DISCO / 2 for sx, sy in CANTO):
                    acerto += 1
                    break
    return round(100 * acerto / tot, 1)


lente_ga, lente_p = (0.0, *nk.ponto_nariz(nk.Y_FRENTE, 0.0)), (0.0, *nk.ponto_principal(nk.CAM_PRINC[1] / 2, 0.0))
bb_t = bd.Compound([solto(s) for s in fixas + eletronica + [bat]]).bounding_box()
relatorio = {
    "inclinacao_graus": {"grande_angular": nk.CAM_INCL, "principal": nk.INCL_PRINC},
    "nivel": "ESTIMATIVA: frame medido por fotos (1 a 2 mm de erro); massas de catálogo e HIPÓTESES; nada medido na peça",
    "folga_ate_a_helice_mm": folga, "folgas_mm": dist, "flats_mm": flats,
    "helice_na_imagem_pct": {"grande_angular_150_graus": cobertura(lente_ga, *nk.FOV_GA, True), "principal": cobertura(lente_p, *nk.FOV_PRINC, False, incl=nk.INCL_PRINC)},
    "massa_total_g": round(total), "massa_sem_bateria_g": round(m_sem),
    "massa_carbono_g": round(sum(v for k, v in massa.items() if mat[k] == "carbono"), 1),
    "massa_pecas_g": {k: round(massa[k], 1) for k in ("nariz", "berco_principal", "para_choque", "bandeja", "berco_eu2", "cauda", "suporte_tele", "pe_fd") if k in massa},
    "massa_espacadores_g": round(sum(v for k, v in massa.items() if k.startswith(("espacador", "arruela"))), 1),
    "massa_chapa_g": round(MASSAS.get("chapa_aluminio", 0.0), 1),
    "bateria_y_mm": BAT_Y, "bateria_y_ideal_mm": round(ideal, 1), "cg_mm": [round(v, 1) for v in cg],
    "cg_acima_do_meio_da_helice_mm": round(cg[2] - Z_HELICE - HELICE_ESP / 2, 1),
    "niveis_z_mm": {"piso": Z_PISO, "topo_da_pilha": TOPO_PILHA, "junta": Z_JUNTA, "placa_celular": [Z_CEL, Z_CEL + CELULAR[2]], "placa_de_cima": [Z_CIMA, Z_TOPO], "helice": [Z_HELICE, Z_HELICE + HELICE_ESP]},
    "comprimento_do_corpo_mm": round(bb_t.size.Y), "altura_com_bateria_mm": round(bb_t.size.Z),
    "conferencias": rev, "falhas": falhas}
for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True, exist_ok=True)
(OUT / "reviews" / "encaixe.json").write_text(json.dumps(relatorio, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
if falhas and "--forcar" not in sys.argv:
    print(json.dumps(relatorio, indent=1, ensure_ascii=False))
    sys.exit("FALHAS:\n" + "\n".join(falhas))

assembly = bd.Compound(label="spectre", children=[
    bd.Compound(children=frame, label="frame"), bd.Compound(children=col + novos + cabecas, label="ferragens"),
    bd.Compound(children=impressas, label="impressas"), bd.Compound(children=eletronica, label="eletronica"),
    bd.Compound(children=motores + helices, label="propulsao"), bd.Compound(children=bateria, label="bateria")])
GIRO = {"suporte_tele": 180.0, "nariz": 0, "berco_principal": -90.0 - nk.INCL_PRINC, "para_choque": 90.0 - nk.CAM_INCL, "bandeja": 0, "berco_eu2": 0, "cauda": 0}
for s in impressas:
    if s.label.startswith("pe_") and s.label != "pe_fd":
        continue                                # os quatro são iguais
    p = solto(s)
    BRepTools.Clean_s(p.wrapped)
    bd.export_step(p, OUT / "components" / f"{s.label}.step")
    p = p.rotate(bd.Axis.X, GIRO[s.label]) if GIRO.get(s.label) else p      # berço da principal: frente na mesa
    b = p.bounding_box()
    bd.export_stl(bd.Pos(-(b.min.X + b.max.X) / 2, -(b.min.Y + b.max.Y) / 2, -b.min.Z) * p, OUT / "print" / f"{s.label}.stl", tolerance=0.03, angular_tolerance=0.15)
# o nariz para imprimir: 0,15 mm a mais em cada ponta dos tubos, para entrar apertado (tremor.py). O de print/ é a peça exata, para conferência
p = solto(rotulo(nk.nariz(nk.APERTO), "nariz_aperto", AZUL))
BRepTools.Clean_s(p.wrapped)
bd.export_step(p, OUT / "features" / "nariz_aperto.step")
b = p.bounding_box()
bd.export_stl(bd.Pos(-(b.min.X + b.max.X) / 2, -(b.min.Y + b.max.Y) / 2, -b.min.Z) * p, OUT / "features" / "nariz_aperto.stl", tolerance=0.03, angular_tolerance=0.15)
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)
centros = {}
for g in assembly.children:
    for s in g.children:
        b = s.bounding_box()
        centros[f"{g.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3), round((b.min.Z + b.max.Z) / 2, 3)]
(OUT / "reviews" / "centros.json").write_text(json.dumps(centros, indent=1))
print(json.dumps(relatorio, indent=1, ensure_ascii=False))
