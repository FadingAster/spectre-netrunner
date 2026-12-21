"""Spectre rev. M: 5" de 6S com a placa do Xiaomi 12 Pro (estudo).

Base: JeNo 5.1 v1.6.0 da WE are FPV (nochamo e Jérôme "Jéjé FPV"), https://github.com/WE-are-FPV/JeNo-5.1,
licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). As peças saem do STEP original (inputs/).
Mudanças (ver handoff.md):
  1. os 4 espaçadores do meio saem; entram 2 laterais em (±30; -3), com orelhas nas placas de baixo e de cima;
  2. espaçadores de 35 mm (JeNo: 30) e placa de cima de 3 mm (JeNo: 2);
  3. saem as placas da câmera do JeNo; entra um nariz de TPU com as duas câmeras do celular, uma sobre a outra, a 25°;
  4. bandeja de PETG com grades nas laterais para a placa do celular, presa nos espaçadores laterais;
  5. berço do EU2 na furação traseira do JeNo, plaquinha do USB por cima, cauda de TPU com as antenas nos espaçadores de trás;
  6. nariz arredondado (contorno da Kenko + principal) com borda em pétala que não entra na imagem e quilha embaixo;
  7. bateria presa por dois velcros em cruz na placa de cima (laços em barrinhas entre fendas e em orelhas novas);
     casco de fibra de vidro em gota ADIADO (peça separada, feita depois): desenho guardado, entra com COM_CASCO = True
     (encaixe da bateria com borrachinha, guelras, faixa magenta, GPS em cima da casca);
  8. grade de TPU no nariz fechando a frente do corpo por baixo da placa de cima, com fendas de ar e passagem dos flats.
Rebaixos e gravações das placas modificadas não são modelados (massa um pouco maior que a real).

Eixos do STEP do JeNo: x para a direita, y para a frente, z para cima; z = 0 na face de cima da placa de baixo.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd
from OCP.BRepTools import BRepTools
import numpy as np

OUT = Path(sys.argv[1])
STEP = Path(__file__).resolve().parents[1] / "inputs" / "JeNo 5_1.6.0.step"

# ------------------------------------------------------------------ JeNo 5.1 (CONFIRMADO no STEP)
SOL = bd.import_step(STEP).solids()
if len(SOL) != 20:
    sys.exit(f"STEP com {len(SOL)} sólidos; esperado 20 (JeNo 5.1 v1.6.0)")
IDX = {"placa_meio": 0, "chave": 1, "bracos": (2, 3, 4, 5), "placa_baixo": 18, "placa_cima": 19}
MOTORES_XY = [(90.0, 66.5), (90.0, -66.5), (-90.0, -66.5), (-90.0, 66.5)]   # furo central dos braços
ESP_FRENTE = [(-16.5, 51.3), (16.5, 51.3)]
ESP_TRAS = [(-11.5, -69.3), (11.5, -69.3)]
ESP_MEIO_JENO = [(sx * 15.3, sy * 26.6) for sx in (-1, 1) for sy in (-1, 1)]
FUROS_EU2 = [(sx * 12.8, y) for sx in (-1, 1) for y in (-34.3, -59.8)]      # furação traseira 25,5 do JeNo
Z_SUP_JENO, ESP_SUP_JENO = 30.0, 2.0


def confere(i, caixa):
    b = SOL[i].bounding_box()
    v = (b.min.X, b.max.X, b.min.Y, b.max.Y, b.min.Z, b.max.Z)
    if any(abs(a - c) > 0.15 for a, c in zip(v, caixa)):
        sys.exit(f"sólido {i} fora do esperado: {[round(x, 2) for x in v]}")


confere(18, (-36.1, 36.1, -74.4, 84.1, -2.5, 0.0))
confere(19, (-20.5, 20.5, -73.4, 60.7, 30.0, 32.0))
confere(0, (-35.8, 35.8, -28.5, 28.5, 6.0, 8.5))

# ------------------------------------------------------------------ mudanças (rev. M)
ESP_LATERAL = [(-30.0, -3.0), (30.0, -3.0)]   # 6,8 mm dos braços e 3,7 mm da placa do meio (medido no STEP)
ESPACADORES = ESP_FRENTE + ESP_LATERAL + ESP_TRAS
ALTURA = 35.0                                  # espaçadores (JeNo: 30)
ESP_SUP = 3.0                                  # placa de cima (JeNo: 2; 2,5 mm não igualava o JeNo na conta da viga)
Z_SUP = ALTURA
Z_TOPO = Z_SUP + ESP_SUP
ESPACADOR_D, M3, FOLGA_TUBO = 5.0, 3.2, 0.2
TUBO_R = 4.2                                   # raio externo dos tubinhos de TPU em volta dos espaçadores
ARREDONDA = 2.0

# Eletrônica (CATÁLOGO quando indicado; HIPÓTESE no resto)
ESC = (45.6, 44.0, 8.0)                        # SpeedyBee BLS 55A (CATÁLOGO 45,6 x 44 x 8)
FC = (41.6, 39.4, 7.8)                         # SpeedyBee F405 V4 (CATÁLOGO 41,6 x 39,4 x 7,8)
Z_ESC = 8.5 + 0.5                              # amortecedores: ESC 0,5 mm acima da placa do meio (HIPÓTESE)
Z_FC = Z_ESC + 18.3 - FC[2]                    # pilha de 18,3 mm (CATÁLOGO)
TOPO_PILHA = Z_ESC + 18.3                      # 27,3
CELULAR = (46.0, 68.0, 3.5)                    # ESTIMATIVA pelas fotos; espessura HIPÓTESE
Z_CEL = TOPO_PILHA + 1.0                       # 1 mm de ar sobre a controladora
CAM_PRINC = (22.0, 8.0, 20.0)                  # largura, profundidade, altura (profundidade HIPÓTESE)
CAM_GA = (11.0, 6.0, 11.0)
KENKO = (26.0, 14.8)                           # Kenko KCL-040W sem o clipe: Ø26 x 14,8 (CATÁLOGO)
EU2 = (32.0, 32.0, 12.0)                       # CATÁLOGO 32 x 32 x 3,4; dissipador e ventoinha HIPÓTESE
EU2_Y = -47.05
USB = (23.0, 23.0, 10.0)                       # plaquinha do USB do celular, deitada (RESERVA até medir)
ENERGIA = (22.0, 30.0, 8.0)                    # nossa placa 6S -> ~4 V, deitada (RESERVA, a desenhar)
ENERGIA_Y, ENERGIA_Z = 44.5, 0.5
GPS = (16.0, 12.0, 4.5)                        # Flywoo GM10 Nano V3.1 (CATÁLOGO)
BATERIA = (35.0, 75.0, 39.5)                   # CNHL Black 6S 1.100 (CATÁLOGO 75 x 35 x 39,5)
MOTOR_D, MOTOR_H = 27.45, 22.0                 # ECO II 2207: Ø da ECO original (CATÁLOGO); altura do sino HIPÓTESE
DISCO, HELICE_ESP = 127.0, 6.0                 # hélice de 5" (escolha do autor; o JeNo 5.1 é feito para 5,1" = 129,5); envelope HIPÓTESE
Z_MOTOR = 6.0
Z_HELICE = Z_MOTOR + MOTOR_H + 0.5

# Nariz: coordenadas locais com y ao longo do eixo das lentes, z para cima, origem na frente da grande-angular.
CAM_INCL = 25.0
NARIZ_Y, NARIZ_Z = 70.0, 18.6                  # onde fica a origem local (a base do nariz encosta na placa de baixo)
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

DENS = {"carbono": 1.6, "petg": 1.27, "aluminio": 2.7, "tpu": 1.21, "fibra": 1.7, "borracha": 1.2}   # fibra de vidro laminada à mão (ESTIMATIVA)
PRETO, CINZA = (0.13, 0.13, 0.14), (0.24, 0.24, 0.26)
AZUL_TPU = (0.07, 0.17, 0.42)                  # cor do TPU escolhida pelo autor (21/12): azul-escuro; carbono preto


def rotulo(s, nome, cor):
    s = bd.Solid(s.wrapped) if isinstance(s, bd.Solid) else s
    s.label, s.color = nome, bd.Color(*cor)
    return s


def caixa(nome, dx, dy, dz, cx, cy, z0, cor):
    return rotulo(bd.Pos(cx, cy, z0 + dz / 2) * bd.Box(dx, dy, dz), nome, cor)


def solido_unico(s, nome):
    ss = s.solids()
    if len(ss) != 1:
        bbs = [x.bounding_box() for x in ss]
        info = "; ".join(f"V={x.volume:.0f} x{b.min.X:.0f}..{b.max.X:.0f} y{b.min.Y:.0f}..{b.max.Y:.0f} z{b.min.Z:.0f}..{b.max.Z:.0f}" for x, b in zip(ss, bbs))
        sys.exit(f"{nome} com {len(ss)} partes: {info}")
    return bd.Solid(ss[0].wrapped)


def solto(s):
    """Cópia sem pai: uma peça já posta na montagem não exporta sozinha."""
    ss = [bd.Solid(x.wrapped) for x in s.solids()]
    return ss[0] if len(ss) == 1 else bd.Compound(ss)


def contorno_redondo(*circulos):
    ed = []
    for (x, y), r in circulos:
        ed += (bd.Pos(x, y) * bd.Circle(r)).edges()
    return bd.make_hull(ed)


def face_plana(s, z):
    fs = [f for f in s.faces().filter_by(bd.Axis.Z) if abs(f.center().Z - z) < 0.01]
    return max(fs, key=lambda f: f.area)


def placa_modificada(i, z_face, z0, esp, nome):
    """Placa do JeNo refeita a partir de uma face: furos do meio fechados, orelhas laterais e furos M3 novos."""
    f = bd.Pos(0, 0, -z_face) * face_plana(SOL[i], z_face)      # face levada para z = 0
    manter = [w for w in f.inner_wires()
              if not any(math.hypot(w.bounding_box().center().X - x, w.bounding_box().center().Y - y) < 0.3
                         for x, y in ESP_MEIO_JENO)]
    if len(manter) != len(f.inner_wires()) - 4:
        sys.exit(f"{nome}: furos dos espaçadores do meio não encontrados")
    ext = lambda face: bd.extrude(face, esp, dir=(0, 0, 1))
    s = ext(bd.Face(f.outer_wire()))
    ref = [(v.X, v.Y) for v in f.outer_wire().vertices()]
    for sx in (-1, 1):
        x, y = sx * abs(ESP_LATERAL[0][0]), ESP_LATERAL[0][1]
        lobo = contorno_redondo(((x, y), 4.5), ((sx * 16.0, y), 9.0))
        s = s + ext(lobo)
        ref += [(v.X, v.Y) for v in lobo.vertices()]
    emendas = [(e.center().X, e.center().Y) for e in s.edges().filter_by(bd.Axis.Z)
               if min(math.hypot(e.center().X - x, e.center().Y - y) for x, y in ref) > 0.05]
    for ex, ey in emendas:
        e = min(s.edges().filter_by(bd.Axis.Z), key=lambda e: math.hypot(e.center().X - ex, e.center().Y - ey))
        try:
            s = bd.fillet([e], ARREDONDA)
        except Exception:
            pass
    for w in manter:
        s = s - ext(bd.Face(w))
    for x, y in ESP_LATERAL:
        s = s - bd.Pos(x, y, esp / 2) * bd.Cylinder(M3 / 2, esp + 2)
    return solido_unico(bd.Pos(0, 0, z0) * s, nome)


def tubo(nome, x, y, z0, h, r_ext, r_int, cor):
    return rotulo(bd.Pos(x, y, z0 + h / 2) * (bd.Cylinder(r_ext, h) - bd.Cylinder(r_int, h)), nome, cor)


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
        s = bd.fillet(s.edges().filter_by(bd.Axis.Y), 1.5)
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
    yb0, yb1, zb = 60.0, 84.0, 2.2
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
        ponte = bd.Pos(sx * 13.6, (y + 68.0) / 2, 21.0) * bd.Box(6.0, 68.0 - y, 18.0)
        s = s + anel + ponte
        s = s - bd.Pos(x, y, Z_SUP / 2) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, Z_SUP + 2)
    # grade da frente do corpo (por baixo da placa de cima): fendas de ar e passagem central dos flats
    g0, g1, gy = 10.5, Z_SUP - FOLGA_TUBO, 47.75
    grade = bd.Pos(0, gy, (g0 + g1) / 2) * bd.Box(37.0, 1.5, g1 - g0)
    for z in (12.5, 16.5, 20.5, 24.5):
        grade = grade - bd.Pos(0, gy, z + 1.2) * bd.Box(30.0, 4.0, 2.4)
    grade = grade - bd.Pos(0, gy, 30.75) * bd.Box(24.0, 4.0, 5.5)
    s = s + grade
    s = s - no_nariz(vazios[1])                 # a ponte não pode fechar o furo da lente
    return rotulo(solido_unico(s, "nariz"), "nariz", AZUL_TPU)


# ------------------------------------------------------------------ bandeja de TPU da placa do celular
def bandeja():
    cw, cl, ch = CELULAR
    f, w = 0.3, 1.2                            # folga em volta da placa e parede
    xi, xe = cw / 2 + f, cw / 2 + f + w
    yi, ye = cl / 2 + f, cl / 2 + f + w
    z0, z1 = TOPO_PILHA + 0.1, Z_CEL + ch + 1.5
    # fundo: só a moldura fora da controladora (que tem 41,6 x 39,4)
    fundo = bd.Pos(0, 0, (z0 + Z_CEL) / 2) * (bd.Box(2 * xe, 2 * ye, Z_CEL - z0) - bd.Box(2 * (cw / 2 - 1.2), 2 * (FC[1] / 2 + 1.3), 5))
    paredes = bd.Pos(0, 0, (z0 + z1) / 2) * (bd.Box(2 * xe, 2 * ye, z1 - z0) - bd.Box(2 * xi, 2 * yi, z1 - z0 + 2))
    s = fundo + paredes
    # frente e trás abertas no meio (flats das câmeras e cabo da plaquinha do USB)
    for sy in (-1, 1):
        s = s - bd.Pos(0, sy * (yi + w / 2), Z_CEL + 5) * bd.Box(28.0, w + 2, 10.0)
    # grades: fendas nas laterais, fora da região das orelhas
    for sx in (-1, 1):
        for y in (-28.0, -19.0, 8.0, 17.0, 26.0):
            s = s - bd.Pos(sx * (xi + w / 2), y, Z_CEL + 1.8) * bd.Box(w + 2, 6.0, 2.8)
    # orelhas até os espaçadores laterais, com anel por cima até a placa de cima
    for x, y in ESP_LATERAL:
        sx = 1 if x > 0 else -1
        s = s + bd.Pos(sx * (xe + abs(x)) / 2, y, (z0 + z1) / 2) * bd.Box(abs(x) - xe + 1.0, 7.0, z1 - z0)
        s = s + bd.Pos(x, y, (z0 + Z_SUP - FOLGA_TUBO) / 2) * bd.Cylinder(TUBO_R, Z_SUP - FOLGA_TUBO - z0)
        s = s - bd.Pos(x, y, 20) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, 40)
    _, (ya, yb), _, _ = LADOS[1]                    # parede rebaixada embaixo do laço do velcro de lado de trás
    for sx in (-1, 1):
        s = s - bd.Pos(sx * (xe + 1.0) / 2 + sx * (xi - 1.0) / 2, (ya + yb) / 2, BANDEJA_REBAIXO_Z + 5) * bd.Box(xe - xi + 2.0, yb - ya + 2.0, 10)
    return rotulo(solido_unico(s, "bandeja"), "bandeja", AZUL_TPU)


def apoios_bandeja():
    z1 = TOPO_PILHA + 0.1
    return [tubo(f"apoio_bandeja_{i}", x, y, 0.0, z1, TUBO_R, ESPACADOR_D / 2 + FOLGA_TUBO, AZUL_TPU)
            for i, (x, y) in enumerate(ESP_LATERAL, start=1)]


# ------------------------------------------------------------------ traseira
def berco_eu2():
    b, parede, hp, folga = 1.0, 1.2, 3.0, 0.3
    lx, ly = EU2[0] + 2 * (folga + parede), EU2[1] + 2 * (folga + parede)
    s = bd.Pos(0, EU2_Y, b / 2) * bd.Box(lx, ly, b)
    paredes = bd.Pos(0, EU2_Y, b + hp / 2) * (bd.Box(lx, ly, hp) - bd.Box(lx - 2 * parede, ly - 2 * parede, hp + 1))
    for sy in (-1, 1):
        paredes = paredes - bd.Pos(0, EU2_Y + sy * ly / 2, b + hp / 2) * bd.Box(lx - 8.0, 4.0, hp + 1)
    s = s + paredes
    for x, y in FUROS_EU2:
        s = s - bd.Pos(x, y, b / 2) * bd.Cylinder(0.9, b + 2)
    return rotulo(solido_unico(s, "berco_eu2"), "berco_eu2", (0.25, 0.25, 0.28))


ANTENA_D, ANTENA_L, ANTENA_ABRE, ANTENA_TRAS = 5.0, 40.0, 35.0, 35.0
ANTENA_BASE = (12.5, -75.5, 32.0)            # atrás dos espaçadores traseiros, longe das hélices de trás


def antena_dir(sx):
    a, t = math.radians(ANTENA_ABRE), math.radians(ANTENA_TRAS)
    return (sx * math.sin(a) * math.cos(t), -math.sin(t), math.cos(a) * math.cos(t))


def ao_longo(sx, comp, diam, inicio=0.0):
    d = antena_dir(sx)
    rx = math.degrees(math.asin(-d[1]))
    ry = math.degrees(math.atan2(d[0], d[2]))
    meio = inicio + comp / 2
    x0, y0, z0 = sx * ANTENA_BASE[0], ANTENA_BASE[1], ANTENA_BASE[2]
    return bd.Pos(x0 + d[0] * meio, y0 + d[1] * meio, z0 + d[2] * meio) * bd.Rot(0, ry, 0) * bd.Rot(rx, 0, 0) * bd.Cylinder(diam / 2, comp)


def cauda():
    """Cauda de TPU: presa nos espaçadores de trás, com as luvas das antenas; mesmo estilo arredondado do nariz."""
    z0, z1 = 26.0, Z_SUP - FOLGA_TUBO
    xb, yb = ANTENA_BASE[0], ANTENA_BASE[1]
    planta = contorno_redondo(*[((x, y), TUBO_R) for x, y in ESP_TRAS], ((-xb, yb), 5.0), ((xb, yb), 5.0), ((0.0, yb - 8.0), 4.0))
    s = bd.Pos(0, 0, z0) * bd.extrude(planta, z1 - z0, dir=(0, 0, 1))
    try:
        s = bd.fillet(s.edges().group_by(bd.Axis.Z)[-1], 2.0)
    except Exception:
        pass
    for sx in (-1, 1):
        s = s + ao_longo(sx, 9.0, 8.0, -2.0)
    s = s - bd.Pos(0, ESP_TRAS[0][1] - 0.5, z0 + 2.4) * bd.Box(2 * abs(ESP_TRAS[0][0]) - 2 * TUBO_R - 2.4, 9.0, 4.8)   # alívio por baixo
    s = s - bd.Pos(0, (-74.0 + -30.0) / 2, z1 + 25) * bd.Box(100, 44.0, 50)    # nada sobe embaixo da placa de cima
    for x, y in ESP_TRAS:
        s = s - bd.Pos(x, y, 20) * bd.Cylinder(ESPACADOR_D / 2 + FOLGA_TUBO, 40)
    for sx in (-1, 1):
        s = s - ao_longo(sx, 30.0, ANTENA_D, 0.0)
    return rotulo(solido_unico(s, "cauda"), "cauda", AZUL_TPU)


# ------------------------------------------------------------------ casco de fibra de vidro (estudo)
# Gota lisa e baixa sobre o corpo, no estilo da foto escolhida pelo autor (21/12), com encaixe da bateria:
# a bateria apoia na placa de cima e sobe para fora; a casca cobre placa do celular, controladora e traseira.
# Fibra laminada sobre molde de papelão; só sai para fabricação depois do teste de calor com o molde.
from scipy.interpolate import PchipInterpolator

CASCO_ESP = 0.8                     # 3 camadas de tecido fino (HIPÓTESE)
CASCO_Z0 = Z_TOPO + 0.2             # abas e pés da casca, 0,2 mm acima da placa de cima
SAIA_Z0 = 10.0                      # saia começa 1,5 mm acima da placa do meio
Z_PAREDE = Z_TOPO + 0.7             # a parede fica reta até aqui (passa da placa de cima); o ombro começa acima
CASCO_FRENTE, CASCO_TRAS = 44.5, -62.0
# meia largura (planta) e altura do topo ao longo de y; folga das hélices conferida no plugin
_LARG = [(CASCO_TRAS, 19.0), (-54.0, 21.0), (-46.0, 23.5), (-38.0, 27.0), (-30.0, 31.0), (-20.0, 36.0), (-10.0, 39.0),
         (-3.0, 39.5), (8.0, 39.0), (20.0, 36.0), (30.0, 31.0), (38.0, 27.0), (CASCO_FRENTE, 21.5)]
_TOPO = [(CASCO_TRAS, 44.0), (-54.0, 46.0), (-46.0, 47.0), (-30.0, 49.5), (-10.0, 51.0), (10.0, 51.0), (28.0, 49.0),
         (38.0, 47.0), (CASCO_FRENTE, 45.0)]
LARG = PchipInterpolator(*zip(*_LARG))
TOPO = PchipInterpolator(*zip(*_TOPO))
BAT_Y_CASCO = -8.5                  # encaixe da bateria (CG centrado com ~0,5 mm de diferença)
FOLGA_BAT = 1.8                     # folga do encaixe; a borracha da borda fecha até 0,3 mm da bateria
FOLGA_BORRACHA = 0.3
BORRACHA_FUNDO = 3.0                # a borracha desce 3 mm por baixo da pele da casca, na borda do encaixe
# Velcros da bateria presos na placa de cima (a bateria fica presa com ou sem a casca). Cada ponta dá um laço numa
# barrinha de carbono entre duas fendas (ou na borda da orelha), sem atravessar por cima da placa do celular.
VELCRO_E = 1.5                      # espessura da tira (HIPÓTESE)
COMPRIDO_X = 10.0                   # velcro no comprido: 20 mm de largura
COMPRIDO_FENDAS = ((35.5, 38.5), (41.5, 44.5), (-49.0, -46.0), (-55.0, -52.0))   # frente A, frente B, trás A, trás B
# Velcros de lado (15 mm): um na frente e um atrás das orelhas dos espaçadores do meio (pedido do autor). Cada um com
# fenda numa orelha nova da placa de cima e laço na borda dela. O de trás fica mais para dentro para manter 5 mm das
# hélices de trás; a parede da bandeja é rebaixada embaixo do laço dele.
LADOS = [("velcro_lado_frente", (6.0, 21.0), (25.5, 28.5), (14.0, 32.0, 2.5, 24.5)),
         ("velcro_lado_tras", (-33.0, -18.0), (21.5, 24.5), (14.0, 28.0, -36.5, -14.5))]   # nome, y, fenda x, orelha
BANDEJA_REBAIXO_Z = 32.8            # topo da parede da bandeja embaixo do laço do velcro de lado de trás
FUROS_FECHADOS = ((-5.0, 5.0, 20.8, 38.8), (5.6, 9.1, -54.3, -29.3), (-9.1, -5.6, -54.3, -29.3))  # furos do JeNo nas fendas novas
ACESSO_D = 7.0                      # furos da chave na casca sobre os parafusos dos espaçadores do meio
GUELRAS_Y, GUELRA, GUELRA_INCL = [-26.0, -16.0, -6.0, 4.0, 14.0, 24.0], (3.0, 18.0), 35.0
COM_CASCO = False                   # casca adiada pelo autor (21/12): fica fora da montagem; True para estudá-la
GPS_Y = -57.0 if COM_CASCO else -64.0   # sem casca: GPS em cima da placa de cima, atrás (como antes da casca)


def secao_gota(y, desloca=0.0):
    """Perfil no plano XZ em y: parede reta da saia, ombro arredondado e topo em arco grande (liso, sem vinco).
    Só retas e arcos: as camadas de dentro e de fora saem por deslocamento 2D, sem faces coincidentes."""
    pl = bd.Plane(origin=(0, y, 0), x_dir=(1, 0, 0), z_dir=(0, -1, 0))     # x local = X, y local = Z
    w, t = float(LARG(y)), float(TOPO(y))
    zb = SAIA_Z0 - 3.0
    r_o = min(8.0, 0.35 * w, 0.6 * (t - Z_PAREDE))
    zo = Z_PAREDE + r_o
    for _ in range(6):                                          # canto tal que o arco do ombro comece em Z_PAREDE
        sobe = t - zo
        lado = math.hypot(w, sobe)
        t_o = r_o * math.tan(math.acos(sobe / lado) / 2)
        zo = Z_PAREDE + t_o
    sobe = t - zo
    lado = math.hypot(w, sobe)
    f = bd.Face(bd.Wire.make_polygon([(w, zb), (w, zo), (0, t), (-w, zo), (-w, zb)], close=True))
    r_t = (lado - t_o - 0.5) * w / sobe                         # arco do topo que consome o resto do telhado
    ombros = [v for v in f.vertices() if abs(v.Y - zo) < 1e-6]
    topo = [v for v in f.vertices() if abs(v.Y - t) < 1e-6]
    f = f.fillet_2d(r_o, ombros)
    f = f.fillet_2d(r_t, topo)
    if desloca:
        f = bd.offset(f, amount=desloca, kind=bd.Kind.INTERSECTION).faces()[0]
    return pl * f.outer_wire()


def loft_gota(desloca=0.0, y0=CASCO_TRAS, y1=CASCO_FRENTE, passo=3.0):
    n = max(2, int(round((y1 - y0) / passo)))
    return bd.Solid.make_loft([secao_gota(y0 + (y1 - y0) * k / n, desloca) for k in range(n + 1)], ruled=True)


def bolsa_bateria():
    return bd.Pos(0, BAT_Y_CASCO, CASCO_Z0 - 0.5 + 30) * bd.Box(BATERIA[0] + 2 * FOLGA_BAT, BATERIA[1] + 2 * FOLGA_BAT, 60)


def casco():
    abaixo = bd.Pos(0, 0, SAIA_Z0 - 25) * bd.Box(200, 300, 50)
    s = loft_gota() - loft_gota(-CASCO_ESP, CASCO_TRAS + 1.5, CASCO_FRENTE - 1.5) - abaixo
    # frente e trás abertas por baixo da placa de cima (a casca entra por cima; a frente é fechada pela grade do nariz)
    for y, w in ((CASCO_FRENTE, float(LARG(CASCO_FRENTE))), (CASCO_TRAS, float(LARG(CASCO_TRAS)))):
        s = s - bd.Pos(0, y, CASCO_Z0 / 2) * bd.Box(2 * (w - CASCO_ESP), 5.0, CASCO_Z0)
    s = s - bolsa_bateria()
    # pés e abas nos parafusos de cima dos 6 espaçadores
    pe = lambda x, y: bd.Pos(x, y, CASCO_Z0 + CASCO_ESP / 2) * bd.Cylinder(5.0, CASCO_ESP)
    barra = lambda x0, x1, y0, y1: bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, CASCO_Z0 + CASCO_ESP / 2) * bd.Box(abs(x1 - x0), abs(y1 - y0), CASCO_ESP)
    for x, y in ESP_LATERAL:
        sx = 1 if x > 0 else -1
        s = s + pe(x, y) + barra(x, sx * (float(LARG(y)) - CASCO_ESP / 2), y - 3.0, y + 3.0)
    for x, y in ESP_FRENTE:
        s = s + pe(x, y) + barra(x - 3.0, x + 3.0, CASCO_FRENTE - 1.0, y)
    for x, y in ESP_TRAS:
        s = s + pe(x, y) + barra(x - 3.0, x + 3.0, y, CASCO_TRAS + 1.0)
    for x, y in ESPACADORES:
        s = s - bd.Pos(x, y, CASCO_Z0) * bd.Cylinder(M3 / 2 + 0.1, 10)
    # fendas do velcro (no comprido, presas na frente e atrás da bateria) e guelras diagonais na saia
    for v in velcros(0.5):                                 # passagem dos velcros na borda do encaixe
        s = s - v
    for x, y in ESP_LATERAL:                               # furos da chave sobre os parafusos do meio
        s = s - bd.Pos(x, y, CASCO_Z0 + 2.0 + 50) * bd.Cylinder(ACESSO_D / 2, 100)
    for sx in (-1, 1):
        for y in GUELRAS_Y:
            s = s - bd.Pos(sx * 36.0, y, 23.0) * bd.Rot(GUELRA_INCL, 0, 0) * bd.Box(16.0, GUELRA[0], GUELRA[1])
    return rotulo(solido_unico(s, "casco"), "casco", AZUL_TPU)


MAGENTA = (0.9, 0.1, 0.55)


def faixa_magenta():
    """Detalhe assimétrico: faixa diagonal de 7 mm só do lado esquerdo, entre duas guelras (pintura ou vinil; 0,3 mm no CAD)."""
    camada = loft_gota(0.3, CASCO_TRAS - 0.5, CASCO_FRENTE + 0.5) - loft_gota()
    faixa = bd.Pos(-25.0, 9.0, 23.0) * bd.Rot(GUELRA_INCL, 0, 0) * bd.Box(50.0, 7.0, 90.0)
    for x, y in ESP_LATERAL:
        faixa = faixa - bd.Pos(x, y, CASCO_Z0 + 2.0 + 50) * bd.Cylinder(ACESSO_D / 2, 100)
    s = (camada & faixa) - bolsa_bateria() - bd.Pos(0, 0, SAIA_Z0 + 1.0 - 25) * bd.Box(200, 300, 50)
    return rotulo(solido_unico(s, "faixa_magenta"), "faixa_magenta", MAGENTA)


def caixa_xyz(x0, x1, y0, y1, z0, z1, f=0.0):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(x1 - x0 + 2 * f, y1 - y0 + 2 * f, z1 - z0 + 2 * f)


def placa_velcro(p):
    """Orelhas do velcro de lado, furos do JeNo que cairiam nas fendas fechados e as 6 fendas dos velcros."""
    z0, z1 = Z_SUP, Z_TOPO
    for _, _, _, (x0, x1, y0, y1) in LADOS:
        for sx in (-1, 1):
            f = bd.Face(bd.Wire.make_polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True))
            f = f.fillet_2d(3.0, [v for v in f.vertices() if v.X > x0 + 1])
            p = p + bd.Pos(0, 0, z0) * bd.extrude(bd.mirror(f, bd.Plane.YZ) if sx < 0 else f, ESP_SUP, dir=(0, 0, 1))
    for a, b, c, d in FUROS_FECHADOS:
        p = p + caixa_xyz(a - 0.5, b + 0.5, c - 0.5, d + 0.5, z0, z1)
    for a, b in COMPRIDO_FENDAS:
        p = p - caixa_xyz(-COMPRIDO_X - 1.0, COMPRIDO_X + 1.0, a, b, z0 - 1, z1 + 1)
    for _, (ya, yb), (a, b), _ in LADOS:
        for sx in (-1, 1):
            p = p - caixa_xyz(min(sx * a, sx * b), max(sx * a, sx * b), ya - 1.0, yb + 1.0, z0 - 1, z1 + 1)
    return solido_unico(p, "placa_cima")


def velcros(f=0.0):
    """Tiras de velcro (1,5 mm) como passam de verdade: por cima da bateria, descendo pelas faces dela, pela placa até
    a fenda e em laço na barrinha. Com f > 0 servem de molde para os recortes da casca e da borracha."""
    e, zt, zs = VELCRO_E, Z_TOPO, Z_SUP
    zb = Z_TOPO + BATERIA[2]
    yb0, yb1 = BAT_Y_CASCO - BATERIA[1] / 2, BAT_Y_CASCO + BATERIA[1] / 2
    bx = BATERIA[0] / 2
    X = COMPRIDO_X
    (fa0, fa1), (fb0, fb1), (ta1, ta0), (tb1, tb0) = COMPRIDO_FENDAS      # trás: (perto do fim, perto da bateria)
    c = [caixa_xyz(-X, X, yb0 - e, yb1 + e, zb, zb + e, f),
         caixa_xyz(-X, X, yb1, yb1 + e, zt, zb + e, f), caixa_xyz(-X, X, yb1, fa1, zt, zt + e, f),
         caixa_xyz(-X, X, fa1 - e, fa1, zs - e, zt + e, f), caixa_xyz(-X, X, fa1 - e, fb0 + e, zs - e, zs, f),
         caixa_xyz(-X, X, fb0, fb0 + e, zs - e, zt + e, f), caixa_xyz(-X, X, fa1 - e, fb0 + e, zt, zt + e, f),
         caixa_xyz(-X, X, yb0 - e, yb0, zt, zb + e, f), caixa_xyz(-X, X, ta1, ta1 + e, zs - e, zt + e, f),
         caixa_xyz(-X, X, tb0 - e, ta1 + e, zs - e, zs, f), caixa_xyz(-X, X, tb0 - e, tb0, zs - e, zt + e, f),
         caixa_xyz(-X, X, tb0 - e, yb0, zt, zt + e, f)]
    comprido = c[0]
    for k in c[1:]:
        comprido = comprido + k
    tiras = [solido_unico(comprido, "velcro_comprido")]
    for nome, (ya, yb), (fx0, fx1), orelha in LADOS:
        borda = orelha[1]
        lado = caixa_xyz(-bx - e, bx + e, ya, yb, zb + e, zb + 2 * e, f)
        for sx in (-1, 1):
            for x0, x1, z0, z1 in ((bx, bx + e, zt, zb + 2 * e), (bx, fx1, zt, zt + e), (fx1 - e, fx1, zs - e, zt + e),
                                   (fx1 - e, borda + e, zs - e, zs), (borda, borda + e, zs - e, zt + e),
                                   (fx1 - e, borda + e, zt, zt + e)):
                lado = lado + caixa_xyz(min(sx * x0, sx * x1), max(sx * x0, sx * x1), ya, yb, z0, z1, f)
        tiras.append(solido_unico(lado, nome))
    return tiras


def borracha_bateria():
    """Borrachinha na borda do encaixe da bateria (ideia do autor): tira de borracha colada no corte da casca, em volta
    da bateria, para ela não ficar solta e não bater na fibra. No CAD fica a 0,3 mm da bateria."""
    anel = (bd.Pos(0, BAT_Y_CASCO, 60) * bd.Box(BATERIA[0] + 2 * FOLGA_BAT, BATERIA[1] + 2 * FOLGA_BAT, 120)
            - bd.Pos(0, BAT_Y_CASCO, 60) * bd.Box(BATERIA[0] + 2 * FOLGA_BORRACHA, BATERIA[1] + 2 * FOLGA_BORRACHA, 130))
    faixa = loft_gota() - loft_gota(-BORRACHA_FUNDO, BAT_Y_CASCO - 45.0, BAT_Y_CASCO + 45.0)
    faixa = faixa - bd.Pos(0, 0, CASCO_Z0 - 50) * bd.Box(200, 300, 100)   # só a borda de cima, não o fundo da gota
    r = anel & faixa
    for v in velcros(0.3):                                          # os velcros cortam a borracha em tiras
        r = r - v
    pedacos = sorted(r.solids(), key=lambda p: (p.center().Y, p.center().X))
    filhos = []
    for k, p in enumerate(pedacos, start=1):
        f = bd.Solid(p.wrapped)
        f.label, f.color = f"borracha_{k}", bd.Color(0.12, 0.12, 0.12)
        filhos.append(f)
    return bd.Compound(children=filhos, label="borracha_bateria")


Z_CASCO_TOPO = max(float(TOPO(GPS_Y + d)) for d in (-6.0, 0.0, 6.0))   # GPS num calço, no ponto mais alto embaixo dele
Z_GPS = Z_CASCO_TOPO + 0.2 if COM_CASCO else Z_TOPO


# ------------------------------------------------------------------ montagem
bracos = [rotulo(SOL[i], f"braco_{k}", PRETO) for k, i in enumerate(IDX["bracos"], start=1)]
placa_baixo = rotulo(placa_modificada(18, 0.0, -2.5, 2.5, "placa_baixo"), "placa_baixo", PRETO)
placa_cima = rotulo(placa_velcro(placa_modificada(19, Z_SUP_JENO, Z_SUP, ESP_SUP, "placa_cima")), "placa_cima", PRETO)
estrutura = [placa_baixo, rotulo(SOL[0], "placa_meio", PRETO), rotulo(SOL[1], "chave", PRETO), *bracos, placa_cima,
             nariz(), bandeja(), *apoios_bandeja(), berco_eu2(), cauda(),
             *([casco(), faixa_magenta(), borracha_bateria()] if COM_CASCO else [])]
ferragens = [tubo(f"espacador_{i}", x, y, 0.0, ALTURA, ESPACADOR_D / 2, M3 / 2 - 0.1, (0.75, 0.22, 0.2))
             for i, (x, y) in enumerate(ESPACADORES, start=1)]
motores, helices = [], []
for k, (x, y) in enumerate(MOTORES_XY, start=1):
    motores.append(rotulo(bd.Pos(x, y, Z_MOTOR + MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H), f"motor_{k}", (0.55, 0.55, 0.6)))
    helices.append(rotulo(bd.Pos(x, y, Z_HELICE + HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), f"helice_{k}", (0.75, 0.82, 0.9, 0.3)))

kr = KENKO[0] / 2
eletronica = [
    caixa("esc", *ESC, 0, 0, Z_ESC, (0.1, 0.35, 0.75)),
    caixa("controladora", *FC, 0, 0, Z_FC, (0.15, 0.5, 0.85)),
    caixa("placa_celular", *CELULAR, 0, 0, Z_CEL, (0.6, 0.15, 0.1)),
    rotulo(no_nariz(bd.Pos(0, -CAM_GA[1] / 2, 0) * bd.Box(*CAM_GA)), "camera_grande_angular", (0.15, 0.15, 0.2)),
    rotulo(no_nariz(bd.Pos(0, Y_KENKO0, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.Circle(kr), KENKO[1], dir=(0, 0, 1))), "lente_kenko", (0.2, 0.2, 0.22)),
    rotulo(no_nariz(bd.Pos(0, Y_PRINC - CAM_PRINC[1] / 2, Z_PRINC) * bd.Box(*CAM_PRINC)), "camera_principal", (0.1, 0.1, 0.1)),
    caixa("placa_energia", *ENERGIA, 0, ENERGIA_Y, ENERGIA_Z, (0.95, 0.6, 0.1)),
    caixa("eu2", *EU2, 0, EU2_Y, 1.0, (0.7, 0.3, 0.1)),
    caixa("placa_usb", *USB, 0, EU2_Y, 1.0 + EU2[2] + 0.5, (0.95, 0.8, 0.2)),
    caixa("gps", *GPS, 0, GPS_Y, Z_GPS, (0.9, 0.9, 0.9)),
    rotulo(ao_longo(1, ANTENA_L, ANTENA_D, 4.0), "antena_d", (0.9, 0.2, 0.6)),
    rotulo(ao_longo(-1, ANTENA_L, ANTENA_D, 4.0), "antena_e", (0.9, 0.2, 0.6)),
]

# Massas (g). Celular e câmeras: HIPÓTESE (docs/03-video.md); resto de catálogo.
MASSAS = {"esc": 23.5, "controladora": 10.5, "placa_celular": 22.0, "camera_grande_angular": 3.0, "lente_kenko": 14.0,
          "camera_principal": 6.0, "placa_energia": 7.0, "eu2": 8.0, "placa_usb": 3.0, "gps": 2.5, "antena_d": 1.5,
          "antena_e": 1.5, **{f"motor_{k}": 33.5 for k in range(1, 5)}, **{f"helice_{k}": 4.5 for k in range(1, 5)}}
EXTRA = {"receptor ELRS, fios, parafusos e cinta (HIPÓTESE)": (25.0, (0.0, 0.0, 15.0))}
M_BAT = 211.0
material = {**{s.label: "carbono" for s in estrutura}, "nariz": "tpu", "bandeja": "petg", "apoio_bandeja_1": "petg",
            "apoio_bandeja_2": "petg", "berco_eu2": "petg", "cauda": "tpu", "casco": "fibra",
            "borracha_bateria": "borracha"}
pecas = {s.label: s for s in estrutura}
massa_estr = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items() if n in pecas}
itens = [(massa_estr[n], pecas[n].center(bd.CenterOf.MASS)) for n in massa_estr]
itens += [(s.volume / 1000 * DENS["aluminio"], s.center(bd.CenterOf.MASS)) for s in ferragens]
for s in eletronica + motores + helices:
    itens.append((MASSAS[s.label], s.center(bd.CenterOf.BOUNDING_BOX)))
itens += [(m, bd.Vector(*c)) for m, c in EXTRA.values()]
m_sem = sum(m for m, _ in itens)
y_sem = sum(m * c.Y for m, c in itens) / m_sem
# bateria onde centra o CG em y (motores centrados em y = 0), limitada pela placa de cima e pelo GPS
y_bat = -m_sem * y_sem / M_BAT
y_min = y_max = BAT_Y_CASCO                        # a bateria fica no encaixe da casca
BAT_Y = round(min(max(y_bat, y_min), y_max), 1)
bateria = [caixa("bateria", *BATERIA, 0, BAT_Y, Z_TOPO, (0.8, 0.1, 0.2))]
bateria += [rotulo(v, n, (0.1, 0.1, 0.1)) for v, n in zip(velcros(), ["velcro_comprido"] + [l[0] for l in LADOS])]
itens.append((M_BAT, bateria[0].center(bd.CenterOf.BOUNDING_BOX)))
mt = sum(m for m, _ in itens)
cg = [sum(m * getattr(c, ax) for m, c in itens) / mt for ax in ("X", "Y", "Z")]

assembly = bd.Compound(label="spectre", children=[
    bd.Compound(children=estrutura, label="estrutura"), bd.Compound(children=ferragens, label="ferragens"),
    bd.Compound(children=motores + helices, label="propulsao"),
    bd.Compound(children=eletronica, label="eletronica"), bd.Compound(children=bateria, label="bateria")])

for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True, exist_ok=True)
for nome in ("nariz", "bandeja", "apoio_bandeja_1", "berco_eu2", "cauda"):
    p = solto(pecas[nome])
    BRepTools.Clean_s(p.wrapped)  # malha nova: com 0,01 mm as cunhas da borda da Kenko deixavam arestas abertas na STL
    bd.export_step(p, OUT / "components" / f"{nome}.step")
    bb = p.bounding_box()
    bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * p, OUT / "print" / f"{nome}.stl", tolerance=0.05, angular_tolerance=0.2)
for nome in ("placa_baixo", "placa_cima"):
    bd.export_step(solto(pecas[nome]), OUT / "components" / f"{nome}.step")
if COM_CASCO:
    bd.export_step(solto(pecas["casco"]), OUT / "components" / "casco.step")
# a malha da vista 3D vem depois das STL: reaproveitar a malha dela deixava arestas abertas na STL do nariz
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)

# campos de visão (para as verificações de folga)
fov_p = no_nariz(cone_local(*FOV_PRINC, Y_PRINC, Z_PRINC, 160.0))
fov_g = no_nariz(cone_local(*FOV_GA, Y_GUARDA - 1.0, 0.0, 12.0))
bd.export_step(fov_p, OUT / "features" / "fov_principal.step")
bd.export_step(fov_g, OUT / "features" / "fov_grande_angular_perto.step")
obst = bd.Compound([solto(s) for s in (*helices, *motores, *bracos, pecas["nariz"], placa_cima, *([pecas["casco"]] if COM_CASCO else []))])
bd.export_step(obst, OUT / "features" / "obstaculos_principal.step")
bd.export_step(solto(pecas["nariz"]), OUT / "features" / "nariz.step")


# ------------------------------------------------------------------ hélice na imagem (amostragem de raios)
def cobertura(origem, eixo_incl, hdeg, vdeg, olho_de_peixe, n=240):
    a = math.radians(eixo_incl)
    frente, cima, direita = np.array([0, math.cos(a), math.sin(a)]), np.array([0, -math.sin(a), math.cos(a)]), np.array([1.0, 0, 0])
    o = np.array(origem)
    acerto = total = 0
    for i in range(n):
        for j in range(n * 9 // 16):
            u, v = (i + 0.5) / n * 2 - 1, (j + 0.5) / (n * 9 // 16) * 2 - 1
            if olho_de_peixe:                   # equidistante: ângulo proporcional à distância ao centro
                x, y = u * hdeg / 2, v * vdeg / 2
                th, ph = math.radians(math.hypot(x, y)), math.atan2(y, x)
                d = frente * math.cos(th) + (direita * math.cos(ph) + cima * math.sin(ph)) * math.sin(th)
            else:
                d = frente + direita * u * math.tan(math.radians(hdeg / 2)) + cima * v * math.tan(math.radians(vdeg / 2))
            total += 1
            for zp in (Z_HELICE, Z_HELICE + HELICE_ESP):
                if abs(d[2]) < 1e-9 or (zp - o[2]) / d[2] <= 0:
                    continue
                p = o + d * (zp - o[2]) / d[2]
                if any(MOTOR_D / 2 < math.hypot(p[0] - mx, p[1] - my) < DISCO / 2 for mx, my in MOTORES_XY):
                    acerto += 1
                    break
    return round(100 * acerto / total, 1)


lente_ga = (0.0, *ponto_nariz(Y_KENKO0 + KENKO[1], 0.0))
lente_p = (0.0, *ponto_nariz(Y_PRINC, Z_PRINC))
hel_ga = cobertura(lente_ga, CAM_INCL, *FOV_GA, True)
hel_p = cobertura(lente_p, CAM_INCL, *FOV_PRINC, False)


# ------------------------------------------------------------------ placa de cima: viga com a bateria (comparação)
def viga(apoios, t, n=400):
    """Viga de Euler-Bernoulli na linha da placa de cima, carga da bateria distribuída; devolve momento e flecha máximos
    relativos (mesma largura e material nas duas versões, que se cancelam na razão)."""
    y0, y1 = -73.4, 60.7
    ys = np.linspace(y0, y1, n + 1)
    L = ys[1] - ys[0]
    EI = t ** 3 / 12.0
    K = np.zeros((2 * (n + 1), 2 * (n + 1)))
    F = np.zeros(2 * (n + 1))
    ke = EI / L ** 3 * np.array([[12, 6 * L, -12, 6 * L], [6 * L, 4 * L * L, -6 * L, 2 * L * L],
                                 [-12, -6 * L, 12, -6 * L], [6 * L, 2 * L * L, -6 * L, 4 * L * L]])
    q = 1.0 / BATERIA[1]
    for e in range(n):
        idx = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]
        K[np.ix_(idx, idx)] += ke
        ym = (ys[e] + ys[e + 1]) / 2
        if abs(ym - BAT_Y) <= BATERIA[1] / 2:
            F[idx] += q * np.array([L / 2, L * L / 12, L / 2, -L * L / 12])
    fixos = [2 * int(round((a - y0) / L)) for a in apoios]
    livres = [i for i in range(2 * (n + 1)) if i not in fixos]
    u = np.zeros(2 * (n + 1))
    u[livres] = np.linalg.solve(K[np.ix_(livres, livres)], F[livres])
    m = [abs(EI / L ** 2 * np.dot([-6, -4 * L, 6, -2 * L], u[2 * e:2 * e + 4])) for e in range(n)]
    return max(m) / (t ** 2 / 6), float(np.max(np.abs(u[0::2])))


FOLGA_NARIZ = NARIZ_CORPO.distance_to(solto(placa_cima))
if FOLGA_NARIZ < 1.0:
    sys.exit(f"corpo do nariz a {FOLGA_NARIZ:.2f} mm da placa de cima (mínimo 1 mm)")
# passagem de ar (ESTIMATIVA pelas medidas desenhadas; não é regra)
_fendas = 5 * 6.0 * 2.8
PASSAGEM_AR = {"nivel": "ESTIMATIVA pelas aberturas desenhadas",
               "vao_sobre_a_placa_do_celular": round(CELULAR[0] * (Z_SUP - Z_CEL - CELULAR[2]), 1),
               "fendas_laterais_por_lado": _fendas,
               "abertura_da_frente_da_bandeja": round(28.0 * (Z_CEL + CELULAR[2] + 1.5 - Z_CEL), 1),
               "abertura_de_tras_da_bandeja": round(28.0 * (Z_CEL + CELULAR[2] + 1.5 - Z_CEL), 1),
               "grade_da_frente_do_corpo": round(4 * 30.0 * 2.4 + 24.0 * 5.5, 1),
               **({"guelras_do_casco_por_lado": round(len(GUELRAS_Y) * GUELRA[0] * GUELRA[1], 1)} if COM_CASCO else {}),
               **({"saida_de_tras_por_baixo_da_placa": round(2 * (float(LARG(CASCO_TRAS)) - CASCO_ESP) * (Z_SUP - SAIA_Z0), 1)} if COM_CASCO else {})}
tens_m, flecha_m = viga([51.3, ESP_LATERAL[0][1], -69.3], ESP_SUP)
tens_j, flecha_j = viga([51.3, 26.6, -26.6, -69.3], ESP_SUP_JENO)

(OUT / "reviews" / "estimativas.json").write_text(json.dumps({
    "nivel": "ESTIMATIVA: volume x densidade típica; massas de catálogo e HIPÓTESES (ver build.py)",
    "massa_total_g": round(mt, 1), "massa_sem_bateria_g": round(m_sem, 1),
    "bateria_y_mm": BAT_Y, "bateria_y_ideal_mm": round(y_bat, 1),
    "cg_mm": {"x": round(cg[0], 1), "y_a_frente_do_centro_dos_motores": round(cg[1], 1),
              "z_acima_do_meio_das_helices": round(cg[2] - (Z_HELICE + HELICE_ESP / 2), 1)},
    "massa_pecas_g": massa_estr, "total_estrutura_g": round(sum(massa_estr.values()), 1),
    "espacadores_aluminio_g": round(sum(s.volume for s in ferragens) / 1000 * DENS["aluminio"], 1),
    "folga_corpo_do_nariz_placa_de_cima_mm": round(FOLGA_NARIZ, 2),
    "borda_da_kenko_mm": {"nivel": "altura em cada direção; vidro de Ø22 HIPÓTESE", **BORDA_ALTURAS},
    "passagem_de_ar_mm2": PASSAGEM_AR,
    "helice_na_imagem_pct": {"grande_angular_150_graus": hel_ga, "principal": hel_p},
    "placa_de_cima_vs_jeno": {
        "nivel": "ESTIMATIVA: viga simples sobre os espaçadores, carga da bateria; razão rev. M / JeNo original",
        "tensao_maxima": round(tens_m / tens_j, 2), "flecha_maxima": round(flecha_m / flecha_j, 2)},
    "lentes_xyz_mm": {"grande_angular_frente_da_kenko": [round(v, 1) for v in lente_ga],
                      "principal": [round(v, 1) for v in lente_p]},
    "niveis_z_mm": {"esc": Z_ESC, "controladora": round(Z_FC, 2), "topo_da_pilha": TOPO_PILHA,
                    "placa_celular": Z_CEL, "placa_de_cima": Z_SUP, "topo": Z_TOPO,
                    "helice": [Z_HELICE, Z_HELICE + HELICE_ESP]},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

centros = {}
for grupo in assembly.children:
    for s in grupo.children:
        b = s.bounding_box()
        centros[f"{grupo.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                              round((b.min.Z + b.max.Z) / 2, 3)]
        for f in (s.children if isinstance(s, bd.Compound) and s.label == "borracha_bateria" else []):
            b = f.bounding_box()
            centros[f"{grupo.label}/{s.label}/{f.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                                            round((b.min.Z + b.max.Z) / 2, 3)]
print(json.dumps(centros))
