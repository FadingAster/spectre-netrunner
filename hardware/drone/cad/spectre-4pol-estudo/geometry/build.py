"""Spectre 4" de 6S: ESTUDO com a placa do Xiaomi 12 Pro na bandeja. Não é decisão do autor nem desenho de corte.

Base: JeNo 3/3,5" v1.2.1 da WE are FPV (nochamo e Jérôme "Jéjé FPV"),
https://github.com/WE-are-FPV/JeNo-3-3.5, licença CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Parte da rev. L (3,5" de 4S) e traz a bandeja e o nariz da rev. M.
Mudanças em relação à rev. L (ver handoff.md):
  1. braços mais longos (hélice de 4") e de 5 mm; furos dos motores do JeNo sem alteração (rasgos de 9 a 12 mm);
  2. controladora AIO de 6S na furação 25,5 original do JeNo;
  3. bandeja de PETG da placa do celular, presa nos espaçadores laterais; sem dissipador até medir o celular;
  4. nariz da rev. M; espaçadores da frente mais abertos e placa de baixo alongada até a ponta do nariz;
  5. placa de cima de 2,5 mm; bateria 6S deitada, presa por 3 velcros (1 no comprido e 2 de lado, como na rev. M);
  6. cauda de TPU pequena e lisa, em gota (pedido do autor, 24/12), só com a plaquinha do USB e as antenas;
  7. placa de energia mais estreita, deitada na frente, embaixo das câmeras.
Eixos: x para a direita, y para a frente, z para cima; z = 0 na face de baixo da placa de baixo.
"""
import json
import math
import os
import sys
from pathlib import Path

import build123d as bd
from OCP.BRepTools import BRepTools

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jeno_dxf as J  # noqa: E402
import nariz_kenko as NZ  # noqa: E402

OUT = Path(sys.argv[1])
DXF = Path(__file__).resolve().parent.parent / "inputs" / "JeNo3_ALL_VERSIONS_1.2.1.dxf"

# ------------------------------------------------------------------ base JeNo (CONFIRMADO no DXF)
# Janela de cada peça no DXF e a origem que leva a peça às coordenadas da placa de baixo.
# Placa de cima: alinhada pelos 6 espaçadores (x - 4,88 e y - 9,9 em relação ao desenho dela).
# Placa do meio e chave: centradas no furo central da placa de baixo (y = 2,77).
CY = 2.77                      # centro da chave, da placa do meio e do "X" dos motores
PECAS = {
    "placa_inferior": ((73, 127, -911, -780), (100.135, -845.8)),
    "placa_meio": ((479, 531, -866, -818), (504.9, -842.2 - CY)),
    "chave": ((655, 675, -858, -838), (665.0, -848.5 - CY)),
    "braco": ((816, 836, -900, -803), (826.1, -851.7)),
    "placa_superior": ((280, 345, -915, -795), (310.9 + 4.88, -854.8 + 9.9)),
}
ESP = {"placa_inferior": 2.0, "placa_meio": 2.0, "chave": 4.0, "braco": 5.0, "placa_superior": 2.5}
# Braços: radiais a partir de (0, CY). Furo da porca de pressão a 25,06 mm (20,23; 14,79), 53,83° da frente.
ANG_BRACO = math.degrees(math.atan2(20.23, 14.79))
ANGULOS = {"fd": ANG_BRACO, "td": 180 - ANG_BRACO, "te": 180 + ANG_BRACO, "fe": 360 - ANG_BRACO}
BRACO_DESLOC = 49.78           # r = y local do braço + 49,78 (furo M3 em -24,72 -> 25,06; eixo em 30,89 -> 80,67)
BRACO_ESTICA = (10.2, float(os.environ.get("ESTICA", "14.0")))   # sobre o JeNo 3,5"; em r = 60
R = 30.89 + BRACO_DESLOC + BRACO_ESTICA[1]   # centro -> eixo do motor (JeNo: 80,67; rev. L: 84,17)
ESPACADORES_JENO = [(-6.6, 34.32), (6.6, 34.32), (-13.83, -16.62), (13.83, -16.62), (-8.62, -57.47), (8.62, -57.47)]

# ------------------------------------------------------------------ espaçadores (rev. L)
# Os da frente e os do meio do JeNo cairiam dentro da placa do celular. Ordem: frente, meio, trás (esq., dir.).
ESP_FRENTE = NZ.ESP_FRENTE[1]  # mais abertos que na rev. L (±10): passagem dos flats entre os anéis do nariz
ESP_MEIO = (27.5, CY)          # nas laterais, na cintura do corpo, longe dos braços e das hélices
ESPACADORES = [(-ESP_FRENTE[0], ESP_FRENTE[1]), ESP_FRENTE, (-ESP_MEIO[0], ESP_MEIO[1]), ESP_MEIO,
               (-8.62, -57.47), (8.62, -57.47)]
JENO_FECHADOS = [(-6.6, 34.32), (6.6, 34.32), (-13.83, -16.62), (13.83, -16.62)]
ARREDONDA = 2.0                # raio nas emendas das orelhas com o contorno do JeNo
M2_FURO, M3_FURO = 2.2, 3.2
ESPACADOR_D = 5.0              # alumínio M3 (o JeNo recomenda Ø5)

DISCO = 102.0                  # HIPÓTESE: hélice de 4" (Gemfan 4023), 101,6 mm + arredondamento
HELICE_ESP = 9.0               # HIPÓTESE: cubo de ~7 mm + pás flexionando; modelo da hélice a escolher
MOTOR_D, MOTOR_H = 26.8, 14.65  # CATÁLOGO: F2203.5, corpo sem o eixo (desenho do fabricante: 26,45 - 11,8)
MOTOR_SINO = 14.65             # CATÁLOGO: a hélice apoia no topo do corpo
EIXO_D, EIXO_H = 5.0, 11.8     # CATÁLOGO: eixo M5; furação do motor 4 x M2 em Ø12 mm

AIO = (33.0, 33.0, 8.0)        # CATÁLOGO: SpeedyBee F405 AIO, 25,5 x 25,5
# Xiaomi 12 Pro (ESTIMATIVA pelas fotos da desmontagem, docs/03-video.md; medir a peça)
CELULAR = (46.0, 68.0, 3.5)    # placa principal com as blindagens dos dois lados (espessura HIPÓTESE)
CELULAR_Y = 2.8                # centrada entre as hélices da frente e de trás
EU2 = (32.0, 32.0, 12.0)       # CATÁLOGO 32 x 32 x 3,4; dissipador e ventoinha HIPÓTESE
EU2_Y = -38.385                # centrado entre os espaçadores do meio (borda y -21.8) e os traseiros (borda y -54.97)
BERCO = (1.0, 1.2, 3.0, 0.3)   # mudança 5: base, parede, altura da parede, folga em volta da placa (HIPÓTESE)
BERCO_FUROS = [(sx * 10.0, y) for sx in (-1, 1) for y in (-26.58, -46.58)]   # furação 20 x 20 do JeNo (VTX)
GPS = (16.0, 12.0, 4.5)        # CATÁLOGO Flywoo GM10 Nano V3.1 (16 mm na transversal)
GPS_Y = -48.5                  # atrás da bateria, a >= 10 mm dos reguladores
BATERIA = (46.0, 65.0, 31.0)   # deitada (escolha do autor, 24/12). CATÁLOGO, maior de cada lado: Tattu R-Line V5 60x30x45, Ovonic 59,8x30,7x45,7, GNB 65x30x45

# Níveis em z (corpo de 25 mm: espaçador comum de 25 mm)
Z_BRACO = ESP["placa_inferior"]                 # 2
Z_MEIO = Z_BRACO + ESP["braco"]                 # 6
Z_AIO = Z_MEIO + ESP["placa_meio"] + 2.0        # amortecedores de 2 mm -> 11
Z_CELULAR = Z_AIO + AIO[2] + 1.0                # 20: 1 mm de ar sobre a controladora
Z_SUP = Z_BRACO + NZ.Z_SUP                      # 27: 3,5 mm de ar sobre a placa do celular
Z_TOPO = Z_SUP + ESP["placa_superior"]
Z_MOTOR = Z_MEIO
Z_HELICE = Z_MOTOR + MOTOR_SINO

# Velcros da bateria: 15 mm de largura e 1,5 mm de espessura (HIPÓTESE), com laço numa barrinha de carbono da placa de cima
VELCRO_E, COMPRIDO_X = 1.5, 7.5
COMPRIDO_FENDAS = ((35.0, 37.2), (40.2, 42.4), (-37.0, -34.8), (-42.2, -40.0))   # frente A, frente B, trás A, trás B
LADOS = [("velcro_lado_frente", (8.5, 23.5)), ("velcro_lado_tras", (-18.0, -3.0))]   # faixa em y, longe das hélices
LADO_FENDA, LADO_BORDA, LADO_RAIZ = (24.3, 26.5), 30.0, 11.0                       # x da fenda, da borda da aba e da raiz
JENO_RASGOS = [(6.08, 9.58, -12.31, 7.48), (6.08, 9.58, 9.87, 24.94), (4.29, 7.79, -40.7, -22.6),
               (0.0, 9.8, -45.0, -43.3)]   # fechados: apoiam as abas e a barrinha de trás

REG5 = (16.0, 30.0, 8.0)       # nossa placa de energia (6S -> ~4 V do celular e 5 V do EU2), deitada: RESERVA, não desenhada
REG5_Y, REG5_Z = 40.2, 5.2     # entre os espaçadores da frente, sobre espuma adesiva de ~3 mm na placa de baixo
REG12 = (23.0, 10.0, 23.0)     # plaquinha do USB do celular, em pé, tomada para cima: RESERVA até medir

# Cauda de TPU em gota (mudança 6): lisa, aberta em cima da plaquinha; a frente reta vai na mesa da impressora, sem suportes
CAUDA_Y, CAUDA_Z0, CAUDA_TOPO = -63.9, 0.5, 26.0     # a placa de baixo termina em y = -63,4; a de cima começa em z = 27
CAUDA_PAREDE, CAUDA_FOLGA = 1.2, 0.3
USB_Y = CAUDA_Y - CAUDA_PAREDE - CAUDA_FOLGA         # face da frente da plaquinha
USB_Z = CAUDA_Z0 + CAUDA_PAREDE + CAUDA_FOLGA
CAUDA_MEIA = 14.4              # meia largura do trecho reto
# Só retas e arcos tangentes (centro, raio): a parede recuada é exata e a malha de impressão segue a peça a menos de 0,1 mm
CAUDA_LADO, CAUDA_BICO = ((CAUDA_MEIA - 22.4, -70.0), 22.4), ((0.0, -88.55), 2.2)          # visto de cima, em (x, y)
CAUDA_CIMA, CAUDA_BAIXO = ((-76.2, CAUDA_TOPO - 15.94), 15.94), ((-75.0, CAUDA_Z0 + 18.59), 18.59)   # visto de lado, em (y, z)
CAUDA_QUINA = ((-90.0, 12.0), 2.0)
LUVA = (8.0, 9.0)              # diâmetro externo e comprimento da luva de cada antena
ANTENA_D, ANTENA_L = 5.0, 40.0
ANTENA_BASE = (12.4, -78.0, 17.0)
ANTENA_ABRE, ANTENA_TRAS = 45.0, 30.0   # V de 90 graus, como na rev. L
ANTENA_INICIO = 5.0

DENS = {"carbono": 1.6, "petg": 1.27, "aluminio": 2.7, "tpu": 1.21}
PRETO, CINZA = (0.15, 0.15, 0.17), (0.18, 0.18, 0.2)
AZUL_TPU = (0.07, 0.17, 0.42)  # cor escolhida pelo autor em 21/12
ENTS = J.entidades(DXF)


def rotulo(s, nome, cor):
    s.label, s.color = nome, bd.Color(*cor) if isinstance(cor, tuple) else bd.Color(cor)
    return s


def caixa(nome, dx, dy, dz, cx, cy, z0, cor):
    return rotulo(bd.Pos(cx, cy, z0 + dz / 2) * bd.Box(dx, dy, dz), nome, cor)


def eixo(a, r):
    return r * math.sin(math.radians(a)), CY + r * math.cos(math.radians(a))


def face_jeno(nome, sem_furos=(), estica=None):
    """Face da peça do JeNo; sem_furos: (x, y) de furos que esta revisão fecha."""
    jan, org = PECAS[nome]
    f, _ = J.face(ENTS, jan, origem=org, estica=estica, tol=1e-2)
    if sem_furos:
        manter = [w for w in f.inner_wires()
                  if not any(math.hypot(w.bounding_box().center().X - x, w.bounding_box().center().Y - y) < 0.3 for x, y in sem_furos)]
        if len(manter) != len(f.inner_wires()) - len(sem_furos):
            sys.exit(f"{nome}: furos a fechar não encontrados")
        f = bd.Face(f.outer_wire(), manter)
    return f


def placa(nome, z0, sem_furos=(), bosses=(), furos=(), estica=None):
    s = bd.Pos(0, 0, z0) * bd.extrude(face_jeno(nome, sem_furos, estica), ESP[nome], dir=(0, 0, 1))
    for x, y, r in bosses:
        s = s + bd.Pos(x, y, z0) * bd.extrude(bd.Circle(r), ESP[nome], dir=(0, 0, 1))
    for x, y, d in furos:
        s = s - bd.Pos(x, y, z0 + ESP[nome] / 2) * bd.Cylinder(d / 2, ESP[nome] + 2)
    return s


def cilindros(pontos, d, z0, h):
    return [bd.Pos(x, y, z0 + h / 2) * bd.Cylinder(d / 2, h) for x, y in pontos]


def alivios(lista, z0, h):
    return [bd.Pos(cx, cy, z0 + h / 2) * bd.extrude(bd.RectangleRounded(w, l, 3.0), h / 2, both=True)
            for cx, cy, w, l in lista]


# ------------------------------------------------------------------ peças de carbono
def contorno_redondo(*circulos):
    """Lóbulo no estilo do JeNo: envoltória de círculos ((x, y), r)."""
    ed = []
    for (x, y), r in circulos:
        ed += (bd.Pos(x, y) * bd.Circle(r)).edges()
    return bd.make_hull(ed)


def placa_com_lobos(nome, z0, lobos, furos=()):
    """Contorno do JeNo + lóbulos, emendas arredondadas, furos do JeNo (menos os fechados) e furos novos."""
    jan, org = PECAS[nome]
    f, _ = J.face(ENTS, jan, origem=org, tol=1e-2)
    h = ESP[nome]
    ext = lambda face: bd.extrude(face, h, dir=(0, 0, 1))
    s = ext(bd.Face(f.outer_wire()))
    ref = [(v.X, v.Y) for v in f.outer_wire().vertices()]
    for lf in lobos:
        s = s + ext(lf)
        ref += [(v.X, v.Y) for v in lf.vertices()]
    emendas = [(e.center().X, e.center().Y) for e in s.edges().filter_by(bd.Axis.Z)
               if min(math.hypot(e.center().X - x, e.center().Y - y) for x, y in ref) > 0.05]
    for ex, ey in emendas:                        # emendas quase tangentes não arredondam e já ficam suaves
        e = min(s.edges().filter_by(bd.Axis.Z), key=lambda e: math.hypot(e.center().X - ex, e.center().Y - ey))
        try:
            s = bd.fillet([e], ARREDONDA)
        except ValueError:
            pass
    fechados = 0
    for w in f.inner_wires():
        c = w.bounding_box().center()
        if any(math.hypot(c.X - x, c.Y - y) < 0.3 for x, y in JENO_FECHADOS):
            fechados += 1
            continue
        s = s - ext(bd.Face(w))
    if fechados != len(JENO_FECHADOS):
        sys.exit(f"{nome}: {fechados} furos do JeNo fechados, esperado {len(JENO_FECHADOS)}")
    for x, y, d in furos:
        s = s - bd.Pos(x, y, h / 2) * bd.Cylinder(d / 2, h + 2)
    if len(s.solids()) != 1:
        sys.exit(f"{nome} com {len(s.solids())} partes")
    return bd.Pos(0, 0, z0) * s


def orelhas(x_raiz):
    return [contorno_redondo(((sx * ESP_MEIO[0], ESP_MEIO[1]), 4.5), ((sx * x_raiz, ESP_MEIO[1]), 9.0)) for sx in (-1, 1)]


def placa_inferior():
    furos = [(x, y, M3_FURO) for x, y in ESPACADORES[:4]]
    fx, fy = ESP_FRENTE
    ponta = contorno_redondo(((-fx, fy), 4.5), ((fx, fy), 4.5), ((-7.0, NZ.BASE_FIM - 5.0), 5.0), ((7.0, NZ.BASE_FIM - 5.0), 5.0))
    return rotulo(placa_com_lobos("placa_inferior", 0.0, orelhas(17.0) + [ponta], furos), "placa_inferior", PRETO)


def placa_meio():
    return rotulo(placa("placa_meio", Z_MEIO), "placa_meio", PRETO)      # JeNo sem alteração (25,5 x 25,5)


def placa_superior():
    fx, fy = ESP_FRENTE
    frente = contorno_redondo(((-12.0, 36.0), 3.44), ((12.0, 36.0), 3.44), ((-fx, fy), 4.5), ((fx, fy), 4.5))
    furos = [(x, y, M3_FURO) for x, y in ESPACADORES[:4]]
    s = placa_com_lobos("placa_superior", Z_SUP, orelhas(13.5) + [frente], furos)
    z0, z1 = Z_SUP, Z_TOPO
    for sx in (-1, 1):
        for a, b, c, d in JENO_RASGOS:
            s = s + caixa_xyz(sx * a - sx * 0.3, sx * b + sx * 0.3, c - 0.3, d + 0.3, z0, z1)
        for _, (ya, yb) in LADOS:                 # abas dos velcros de lado, com a fenda e a barrinha do laço
            aba = caixa_xyz(sx * LADO_RAIZ, sx * LADO_BORDA, ya - 2.0, yb + 2.0, z0, z1)
            s = s + bd.fillet(aba.edges().filter_by(bd.Axis.Z).group_by(bd.Axis.X)[-1 if sx > 0 else 0], 2.0)
    for sx in (-1, 1):
        for _, (ya, yb) in LADOS:
            s = s - caixa_xyz(sx * LADO_FENDA[0], sx * LADO_FENDA[1], ya - 0.5, yb + 0.5, z0 - 1, z1 + 1)
        s = s - bd.Pos(sx * ESP_MEIO[0], ESP_MEIO[1], z0) * bd.Cylinder(M3_FURO / 2, 20)
    for a, b in COMPRIDO_FENDAS:
        s = s - caixa_xyz(-COMPRIDO_X - 0.75, COMPRIDO_X + 0.75, a, b, z0 - 1, z1 + 1)
    if len(s.solids()) != 1:
        sys.exit(f"placa superior com {len(s.solids())} partes")
    return rotulo(s, "placa_superior", CINZA)


def caixa_xyz(x0, x1, y0, y1, z0, z1):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(abs(x1 - x0), abs(y1 - y0), z1 - z0)


def velcros(yc):
    """As 3 tiras como passam de verdade: por cima da bateria, pelas faces dela, pela placa e em laço na barrinha."""
    e, zt, zs, zb, X, bx = VELCRO_E, Z_TOPO, Z_SUP, Z_TOPO + BATERIA[2], COMPRIDO_X, BATERIA[0] / 2
    y0, y1 = yc - BATERIA[1] / 2, yc + BATERIA[1] / 2
    (_, fa1), (fb0, _), (ta1, _), (_, tb0) = COMPRIDO_FENDAS
    c = [(y0 - e, y1 + e, zb, zb + e), (y1, y1 + e, zt, zb + e), (y1, fa1, zt, zt + e), (fa1 - e, fa1, zs - e, zt + e),
         (fa1 - e, fb0 + e, zs - e, zs), (fb0, fb0 + e, zs - e, zt + e), (fa1 - e, fb0 + e, zt, zt + e),
         (y0 - e, y0, zt, zb + e), (ta1, ta1 + e, zs - e, zt + e), (tb0 - e, ta1 + e, zs - e, zs),
         (tb0 - e, tb0, zs - e, zt + e), (tb0 - e, y0, zt, zt + e)]
    s = caixa_xyz(-X, X, *c[0])
    for k in c[1:]:
        s = s + caixa_xyz(-X, X, *k)
    tiras = [("velcro_comprido", s)]
    f1, borda = LADO_FENDA[1], LADO_BORDA
    for nome, (ya, yb) in LADOS:
        s = caixa_xyz(-bx - e, bx + e, ya, yb, zb + e, zb + 2 * e)
        for sx in (-1, 1):
            for a, b, z0, z1 in ((bx, bx + e, zt, zb + 2 * e), (bx, f1, zt, zt + e), (f1 - e, f1, zs - e, zt + e),
                                 (f1 - e, borda + e, zs - e, zs), (borda, borda + e, zs - e, zt + e), (f1 - e, borda + e, zt, zt + e)):
                s = s + caixa_xyz(sx * a, sx * b, ya, yb, z0, z1)
        tiras.append((nome, s))
    for nome, s in tiras:
        if len(s.solids()) != 1:
            sys.exit(f"{nome} com {len(s.solids())} partes")
    return [rotulo(s, nome, (0.1, 0.1, 0.1)) for nome, s in tiras]


def braco(nome, a):
    s = bd.Pos(0, BRACO_DESLOC, Z_BRACO) * bd.extrude(face_jeno("braco", estica=BRACO_ESTICA), ESP["braco"], dir=(0, 0, 1))
    return rotulo(bd.Pos(0, CY, 0) * bd.Rot(0, 0, -a) * s, nome, PRETO)


def chave():
    return rotulo(bd.Pos(0, 0, Z_BRACO) * bd.extrude(face_jeno("chave"), ESP["chave"], dir=(0, 0, 1)), "chave", PRETO)


def berco_eu2():
    b, parede, hp, folga = BERCO
    lx, ly = EU2[0] + 2 * (folga + parede), EU2[1] + 2 * (folga + parede)
    z0 = Z_BRACO
    base = bd.Pos(0, EU2_Y, z0 + b / 2) * bd.Box(lx, ly, b)
    # orelhas da base até a furação 20 x 20 do JeNo
    base = base + bd.Pos(0, sum(y for _, y in BERCO_FUROS) / 4, z0 + b / 2) * bd.Box(26.0, 26.0, b)
    paredes = bd.Pos(0, EU2_Y, z0 + b + hp / 2) * (bd.Box(lx, ly, hp) - bd.Box(lx - 2 * parede, ly - 2 * parede, hp + 1))
    # aberturas: u.FL atrás e conector J3 na frente (fotos do anúncio: conectores no meio das bordas)
    for sy in (-1, 1):
        paredes = paredes - bd.Pos(0, EU2_Y + sy * ly / 2, z0 + b + hp / 2) * bd.Box(lx - 8.0, 4.0, hp + 1)
    s = base + paredes
    # passagem dos espaçadores que ladeiam o berço (folga de 0.5 mm)
    for x, y in ESPACADORES:
        s = s - bd.Pos(x, y, z0 + 2) * bd.Cylinder(ESPACADOR_D / 2 + 0.5, 8)
    for x, y in BERCO_FUROS:
        s = s - bd.Pos(x, y, z0 + b / 2) * bd.Cylinder(M2_FURO / 2, b + 2)
    return rotulo(s, "berco_eu2", (0.25, 0.25, 0.28))


# ------------------------------------------------------------------ bandeja da placa do celular (rev. M)
def bandeja():
    cw, cl, ch = CELULAR
    f, w = 0.3, 1.2                            # folga em volta da placa e parede
    xi, xe, yi, ye = cw / 2 + f, cw / 2 + f + w, cl / 2 + f, cl / 2 + f + w
    z0, z1 = Z_CELULAR - 0.9, Z_CELULAR + ch + 1.5
    fundo = bd.Pos(0, 0, (z0 + Z_CELULAR) / 2) * (bd.Box(2 * xe, 2 * ye, Z_CELULAR - z0) - bd.Box(2 * (cw / 2 - 1.2), 2 * (AIO[1] / 2 + 1.3), 5))
    s = fundo + bd.Pos(0, 0, (z0 + z1) / 2) * (bd.Box(2 * xe, 2 * ye, z1 - z0) - bd.Box(2 * xi, 2 * yi, z1 - z0 + 2))
    for sy in (-1, 1):                         # frente e trás abertas no meio: flats e cabo do USB
        s = s - bd.Pos(0, sy * (yi + w / 2), Z_CELULAR + 5) * bd.Box(28.0, w + 2, 10.0)
    for sx in (-1, 1):                         # fendas de ar nas laterais
        for y in (-27.0, -18.0, -9.0, 9.0, 18.0, 27.0):
            s = s - bd.Pos(sx * (xi + w / 2), y, Z_CELULAR + 1.8) * bd.Box(w + 2, 5.6, 2.8)
        x, y = sx * ESP_MEIO[0], ESP_MEIO[1] - CELULAR_Y
        topo = Z_SUP - 0.2
        s = s + bd.Pos(sx * (xe + abs(x)) / 2, y, (z0 + z1) / 2) * bd.Box(abs(x) - xe + 1.0, 7.0, z1 - z0)
        anel = bd.Pos(x, y, (z0 + topo) / 2) * bd.Cylinder(TUBO_R, topo - z0)
        s = s + (anel - bd.Pos(0, 0, 20) * bd.Box(2 * xi, 2 * yi, 40))      # o anel não entra no lugar da placa
        s = s - bd.Pos(x, y, 20) * bd.Cylinder(ESPACADOR_D / 2 + 0.2, 40)
    if len(s.solids()) != 1:
        sys.exit(f"bandeja com {len(s.solids())} partes")
    return rotulo(bd.Pos(0, CELULAR_Y, 0) * s, "bandeja", AZUL_TPU)


def apoio(i, sx):
    h = Z_CELULAR - 1.0 - Z_BRACO
    s = bd.Pos(sx * ESP_MEIO[0], ESP_MEIO[1], Z_BRACO + h / 2) * (bd.Cylinder(APOIO_R, h) - bd.Cylinder(ESPACADOR_D / 2 + 0.2, h))
    return rotulo(s, f"apoio_bandeja_{i}", AZUL_TPU)


TUBO_R, APOIO_R = 4.2, 4.0


def nariz():
    return rotulo(bd.Pos(0, 0, Z_BRACO) * NZ.nariz(), "nariz", AZUL_TPU)


def no_nariz(s):
    return bd.Pos(0, 0, Z_BRACO) * NZ.no_nariz(s)


def poligono_x(pts, x0, x1):
    """Prisma de perfil (y, z) entre x0 e x1."""
    f = bd.make_face(bd.Polyline(*[(x0, y, z) for y, z in pts], close=True))
    return bd.extrude(f, x1 - x0, dir=(1, 0, 0))


def corpo_cauda(d):
    """Gota recuada d mm em toda a volta: contorno visto de cima cruzado com o perfil visto de lado."""
    def ponto(c, r, a):
        return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))

    def arcos(grande, pequeno, a0):                          # do ponto de tangência com a reta até onde encosta no bico
        (c, r), (q, _) = grande, pequeno
        a1 = math.atan2(q[1] - c[1], q[0] - c[0])
        a1 += 2 * math.pi * round((a0 - a1) / (2 * math.pi))
        return [ponto(c, r - d, a) for a in (a0, (a0 + a1) / 2, a1)]

    def bico(p, q, meio):                                    # arco pequeno da ponta
        return bd.ThreePointArc(p, meio, q)

    m = arcos(CAUDA_LADO, CAUDA_BICO, 0.0)
    e = [(-x, y) for x, y in m]
    frente = CAUDA_Y - d
    lado = bd.make_face([bd.Line((m[0][0], frente), m[0]), bd.ThreePointArc(*m), bico(m[2], e[2], (0.0, CAUDA_BICO[0][1] - CAUDA_BICO[1] + d)),
                         bd.ThreePointArc(*e[::-1]), bd.Line(e[0], (e[0][0], frente)), bd.Line((e[0][0], frente), (m[0][0], frente))])
    v = lambda p: (-30.0, *p)
    c, b = arcos(CAUDA_CIMA, CAUDA_QUINA, math.pi / 2), arcos(CAUDA_BAIXO, CAUDA_QUINA, 3 * math.pi / 2)
    f = bd.make_face([bd.Line(v((frente, c[0][1])), v(c[0])), bd.ThreePointArc(*map(v, c)),
                      bico(v(c[2]), v(b[2]), v((CAUDA_QUINA[0][0] - CAUDA_QUINA[1] + d, CAUDA_QUINA[0][1]))),
                      bd.ThreePointArc(*map(v, b[::-1])), bd.Line(v(b[0]), v((frente, b[0][1]))), bd.Line(v((frente, b[0][1])), v((frente, c[0][1])))])
    return bd.extrude(lado, 40, dir=(0, 0, 1)) & bd.extrude(f, 60, dir=(1, 0, 0))


def suporte_traseiro():
    """Cauda pequena em gota: copo da plaquinha do USB, ponta oca por onde passam os cabos das antenas e duas presilhas."""
    s = corpo_cauda(0.0)
    for sx in (-1, 1):
        s = s + ao_longo(sx, LUVA[1], LUVA[0], -3.0)
    s = s - corpo_cauda(CAUDA_PAREDE)
    mx = REG12[0] / 2 + CAUDA_FOLGA
    s = s - caixa_xyz(-mx, mx, USB_Y - REG12[1] - CAUDA_FOLGA, USB_Y + CAUDA_FOLGA, CAUDA_Z0 + CAUDA_PAREDE, 60)
    s = s - caixa_xyz(-4.5, 4.5, CAUDA_Y - 3, CAUDA_Y + 2, USB_Z + 1.5, CAUDA_TOPO - 3)          # passagem dos cabos
    for sx in (-1, 1):                          # presilhas nos espaçadores traseiros: anel acima do EU2 e meia-cana embaixo
        x, y = sx * abs(ESPACADORES[-1][0]), ESPACADORES[-1][1]
        for z0, z1, corte in ((16.0, 21.5, 99.0), (3.5, 9.0, y + 1.4)):
            p = bd.Pos(x, y, (z0 + z1) / 2) * bd.Cylinder(4.3, z1 - z0)
            p = p + bd.Pos(x, (y + CAUDA_Y - 0.6) / 2, (z0 + z1) / 2) * bd.Box(6.4, y - CAUDA_Y + 0.6, z1 - z0)
            if corte < 90:
                p = p - bd.Pos(x, corte + 10, 6) * bd.Box(20, 20, 20)
            s = s + p
        s = s - bd.Pos(x, y, 12) * bd.Cylinder(ESPACADOR_D / 2, 40)
        s = s - ao_longo(sx, 34.0, ANTENA_D, -5.0)       # o cabo da antena entra na cauda por dentro da luva
    for z in (CAUDA_Z0 + 0.6, 12.0):            # o fundo e a ponta têm de existir: uma parede invertida passaria nas folgas
        if not s.is_inside((0, USB_Y - 5, z) if z < 5 else (0, CAUDA_BICO[0][1] - CAUDA_BICO[1] + 0.6, z)):
            sys.exit(f"cauda sem parede em z = {z}")
    if len(s.solids()) != 1:
        sys.exit(f"suporte traseiro com {len(s.solids())} partes soltas: {[round(q.volume, 1) for q in s.solids()]}")
    return rotulo(s, "suporte_traseiro", AZUL_TPU)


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


def tubo(nome, x, y, z0, h, cor=(0.75, 0.3, 0.3)):
    s = bd.Pos(x, y, z0 + h / 2) * (bd.Cylinder(ESPACADOR_D / 2, h) - bd.Cylinder(M3_FURO / 2 - 0.1, h))
    return rotulo(s, nome, cor)


def solto(s):
    ss = [bd.Solid(x.wrapped) for x in s.solids()]
    return ss[0] if len(ss) == 1 else bd.Compound(ss)


# ------------------------------------------------------------------ montagem
estrutura = [placa_inferior(), chave(), *[braco("braco_" + k, a) for k, a in ANGULOS.items()],
             placa_meio(), placa_superior(), bandeja(), apoio(1, -1), apoio(2, 1), berco_eu2(), nariz(), suporte_traseiro()]
ferragens = [tubo(f"espacador_{i}", x, y, Z_BRACO, Z_SUP - Z_BRACO) for i, (x, y) in enumerate(ESPACADORES)]
motores, helices = [], []
for k, a in ANGULOS.items():
    x, y = eixo(a, R)
    motores.append(rotulo(bd.Pos(x, y, Z_MOTOR + MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H) + bd.Pos(x, y, Z_MOTOR + MOTOR_H + EIXO_H / 2) * bd.Cylinder(EIXO_D / 2, EIXO_H), "motor_" + k, (0.55, 0.55, 0.6)))
    helices.append(rotulo(bd.Pos(x, y, Z_HELICE + HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), "helice_" + k, (0.3, 0.6, 1.0, 0.35)))
kr = NZ.KENKO[0] / 2
eletronica = [
    caixa("controladora", *AIO, 0, CY, Z_AIO, (0.1, 0.4, 0.8)),
    caixa("placa_celular", *CELULAR, 0, CELULAR_Y, Z_CELULAR, (0.6, 0.15, 0.1)),
    rotulo(no_nariz(bd.Pos(0, -NZ.CAM_GA[1] / 2, 0) * bd.Box(*NZ.CAM_GA)), "camera_grande_angular", (0.15, 0.15, 0.2)),
    rotulo(no_nariz(bd.Pos(0, NZ.Y_KENKO0, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.Circle(kr), NZ.KENKO[1], dir=(0, 0, 1))), "lente_kenko", (0.2, 0.2, 0.22)),
    rotulo(no_nariz(bd.Pos(0, NZ.Y_PRINC - NZ.CAM_PRINC[1] / 2, NZ.Z_PRINC) * bd.Box(*NZ.CAM_PRINC)), "camera_principal", (0.1, 0.1, 0.1)),
    caixa("eu2", *EU2, 0, EU2_Y, Z_BRACO + BERCO[0], (0.7, 0.3, 0.1)),
    caixa("gps", *GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    caixa("placa_energia", *REG5, 0, REG5_Y, REG5_Z, (0.95, 0.6, 0.1)),
    caixa("placa_usb", *REG12, 0, USB_Y - REG12[1] / 2, USB_Z, (0.95, 0.8, 0.2)),
    rotulo(ao_longo(1, ANTENA_L, ANTENA_D, ANTENA_INICIO), "antena_d", (0.9, 0.2, 0.6)),
    rotulo(ao_longo(-1, ANTENA_L, ANTENA_D, ANTENA_INICIO), "antena_e", (0.9, 0.2, 0.6)),
]

# Massas (g): celular e câmeras HIPÓTESE; motor, AIO, EU2, GPS e Kenko de catálogo; bateria e hélices HIPÓTESE
MASSAS = {"controladora": 13.6, "placa_celular": 22.0, "camera_grande_angular": 3.0, "lente_kenko": 14.0, "camera_principal": 6.0,
          "eu2": 8.0, "gps": 2.5, "placa_energia": 7.0, "placa_usb": 3.0, "antena_d": 1.5, "antena_e": 1.5,
          **{"motor_" + k: 19.7 for k in ANGULOS}, **{"helice_" + k: 3.5 for k in ANGULOS}}
M_BAT, M_EXTRA = 150.0, 25.0                    # receptor, fios, parafusos e cintas
pecas = {s.label: s for s in estrutura}
material = {**{s.label: "carbono" for s in estrutura}, "bandeja": "petg", "apoio_bandeja_1": "petg", "apoio_bandeja_2": "petg",
            "berco_eu2": "petg", "nariz": "tpu", "suporte_traseiro": "tpu"}
massa = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items()}
itens = [(massa[n], pecas[n].center(bd.CenterOf.MASS)) for n in massa]
itens += [(s.volume / 1000 * DENS["aluminio"], s.center(bd.CenterOf.MASS)) for s in ferragens]
itens += [(MASSAS[s.label], s.center(bd.CenterOf.BOUNDING_BOX)) for s in eletronica + motores + helices]
itens.append((M_EXTRA, bd.Vector(0, 0, 13.0)))
m_sem = sum(m for m, _ in itens)
y_ideal = (CY * (m_sem + M_BAT) - sum(m * c.Y for m, c in itens)) / M_BAT
y_min, y_max = COMPRIDO_FENDAS[2][1] + VELCRO_E + BATERIA[1] / 2, COMPRIDO_FENDAS[0][0] - VELCRO_E + BATERIA[1] / -2
BATERIA_Y = round(min(max(y_ideal, y_min), y_max), 1)
bateria = [caixa("bateria", *BATERIA, 0, BATERIA_Y, Z_TOPO, (0.8, 0.1, 0.2)), *velcros(BATERIA_Y)]
itens.append((M_BAT, bateria[0].center(bd.CenterOf.BOUNDING_BOX)))
mt = sum(m for m, _ in itens)
g = [sum(m * getattr(c, ax) for m, c in itens) / mt for ax in ("X", "Y", "Z")]

assembly = bd.Compound(label="spectre", children=[
    bd.Compound(children=estrutura, label="estrutura"), bd.Compound(children=ferragens, label="ferragens"),
    bd.Compound(children=motores + helices, label="propulsao"),
    bd.Compound(children=eletronica, label="eletronica"), bd.Compound(children=bateria, label="bateria")])
for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True, exist_ok=True)
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)
for nome in ("berco_eu2", "nariz", "suporte_traseiro", "bandeja", "apoio_bandeja_1"):
    p = solto(pecas[nome])
    BRepTools.Clean_s(p.wrapped)
    bd.export_step(p, OUT / "components" / f"{nome}.step")
    bb = p.bounding_box()
    bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * p, OUT / "print" / f"{nome}.stl", tolerance=0.05, angular_tolerance=0.2)
for nome in ("placa_inferior", "placa_meio", "placa_superior", "chave", "braco_fd"):
    bd.export_step(solto(pecas[nome]), OUT / "components" / f"{nome}.step")
_, ly, lz = 0.0, *NZ.ponto_nariz(NZ.Y_FRENTE, 0.0)
(OUT / "reviews" / "massa_estimada.json").write_text(json.dumps({
    "nivel": "ESTIMATIVA: volume x densidade e massas de catálogo ou HIPÓTESES (ver build.py)",
    "massa_total_g": round(mt, 1), "sem_bateria_g": round(m_sem, 1), "estrutura_g": round(sum(massa.values()), 1), "massa_g": massa,
    "bateria_y_mm": BATERIA_Y, "bateria_y_ideal_mm": round(y_ideal, 1), "cg_x_mm": round(g[0], 1),
    "cg_y_a_frente_dos_motores_mm": round(g[1] - CY, 1), "cg_z_mm": round(g[2], 1), "R_mm": round(R, 2), "diagonal_mm": round(2 * R, 1),
    "motor_fd_xy": [round(v, 2) for v in eixo(ANGULOS["fd"], R)], "lente_kenko_yz_mm": [round(ly, 1), round(lz + Z_BRACO, 1)],
    "borda_kenko_mm": NZ.BORDA_ALTURAS}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
centros = {}
for grupo in assembly.children:
    for s in grupo.children:
        q = s.bounding_box()
        centros[f"{grupo.label}/{s.label}"] = [round((q.min.X + q.max.X) / 2, 3), round((q.min.Y + q.max.Y) / 2, 3), round((q.min.Z + q.max.Z) / 2, 3)]
(OUT / "reviews" / "centros.json").write_text(json.dumps(centros, indent=1))
