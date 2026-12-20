"""Spectre rev. L: estudo com a placa do Xiaomi 12 Pro no lugar da MC800S.

Base: JeNo 3/3,5" v1.2.1 da WE are FPV (nochamo e Jérôme "Jéjé FPV"),
https://github.com/WE-are-FPV/JeNo-3-3.5, licença CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). As peças de carbono saem do DXF original
(inputs/), camada de corte. Mudanças em relação à rev. K (ver handoff.md):
  1. placa do celular (~46 x 68 mm, ESTIMATIVA pelas fotos) deitada entre a Cube e a placa de cima,
     com dissipador por cima; vão de ar por baixo e laterais abertas;
  2. espaçadores do meio levados para as laterais, em orelhas arredondadas nas placas de baixo e de cima;
  3. espaçadores da frente adiantados; a placa de cima ganha uma frente arredondada;
  4. corpo 5 mm mais alto (espaçadores de 25 mm);
  5. braços +1 mm (folga dos cantos da placa do celular para as hélices);
  6. nariz de TPU novo com as duas câmeras do celular em pé, a 25°;
  7. suporte traseiro: nossa placa de energia no bolso da frente e a plaquinha do USB do celular atrás.
Rebaixos e escareados do DXF não são modelados (massa um pouco maior que a real).

Eixos: x para a direita, y para a frente, z para cima; origem no centro da placa de baixo do JeNo,
na face de baixo dela.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jeno_dxf as J  # noqa: E402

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
ESP = {"placa_inferior": 2.0, "placa_meio": 2.0, "chave": 3.0, "braco": 4.0, "placa_superior": 2.0}
# Braços: radiais a partir de (0, CY). Furo da porca de pressão a 25,06 mm (20,23; 14,79), 53,83° da frente.
ANG_BRACO = math.degrees(math.atan2(20.23, 14.79))
ANGULOS = {"fd": ANG_BRACO, "td": 180 - ANG_BRACO, "te": 180 + ANG_BRACO, "fe": 360 - ANG_BRACO}
BRACO_DESLOC = 49.78           # r = y local do braço + 49,78 (furo M3 em -24,72 -> 25,06; eixo em 30,89 -> 80,67)
BRACO_ESTICA = (10.2, 3.5)     # rev. K: +2,5 mm; rev. L: +1 mm (folga dos cantos da placa do celular), em r = 60
R = 30.89 + BRACO_DESLOC + BRACO_ESTICA[1]   # centro -> eixo do motor: 84,17 mm (JeNo: 80,67)
ESPACADORES_JENO = [(-6.6, 34.32), (6.6, 34.32), (-13.83, -16.62), (13.83, -16.62), (-8.62, -57.47), (8.62, -57.47)]

# ------------------------------------------------------------------ espaçadores (rev. L)
# Os da frente e os do meio do JeNo cairiam dentro da placa do celular. Ordem: frente, meio, trás (esq., dir.).
ESP_FRENTE = (10.0, 43.5)      # 4,2 mm à frente da placa do celular
ESP_MEIO = (27.5, CY)          # nas laterais, na cintura do corpo, longe dos braços e das hélices
ESPACADORES = [(-ESP_FRENTE[0], ESP_FRENTE[1]), ESP_FRENTE, (-ESP_MEIO[0], ESP_MEIO[1]), ESP_MEIO,
               (-8.62, -57.47), (8.62, -57.47)]
JENO_FECHADOS = [(-6.6, 34.32), (6.6, 34.32), (-13.83, -16.62), (13.83, -16.62)]
ARREDONDA = 2.0                # raio nas emendas das orelhas com o contorno do JeNo
CUBE_FUROS = 26.0              # mudança 3: era 25,5 (CATÁLOGO da Cube: 26 x 26, M2 a conferir)
M2_FURO, M3_FURO = 2.2, 3.2
ESPACADOR_D = 5.0              # alumínio M3 (o JeNo recomenda Ø5)

DISCO = 89.5                   # CATÁLOGO: Gemfan 3520-3
HELICE_ESP = 6.0               # HIPÓTESE: espessura do envelope da hélice girando
MOTOR_D, MOTOR_H = 18.25, 18.5  # CATÁLOGO: DarwinFPV 1504

CUBE = (33.2, 33.2, 8.0)       # CATÁLOGO 33,2 x 33,2; altura instalada HIPÓTESE
# Xiaomi 12 Pro (ESTIMATIVA pelas fotos da desmontagem, docs/03-video.md; medir a peça)
CELULAR = (46.0, 68.0, 3.5)    # placa principal com as blindagens dos dois lados (espessura HIPÓTESE)
CELULAR_Y = 2.8                # centrada entre as hélices da frente e de trás
DISSIPADOR = (36.0, 50.0, 3.5) # alumínio aletado ou chapa de cobre sobre o lado do processador (HIPÓTESE)
CAM_PRINC = (22.0, 8.0, 20.0)  # largura, profundidade (eixo da lente), altura; profundidade HIPÓTESE
CAM_GA = (11.0, 6.0, 11.0)     # grande-angular (piloto); profundidade HIPÓTESE
EU2 = (32.0, 32.0, 12.0)       # CATÁLOGO 32 x 32 x 3,4; dissipador e ventoinha HIPÓTESE
EU2_Y = -38.385                # centrado entre os espaçadores do meio (borda y -21.8) e os traseiros (borda y -54.97)
BERCO = (1.0, 1.2, 3.0, 0.3)   # mudança 5: base, parede, altura da parede, folga em volta da placa (HIPÓTESE)
BERCO_FUROS = [(sx * 10.0, y) for sx in (-1, 1) for y in (-26.58, -46.58)]   # furação 20 x 20 do JeNo (VTX)
GPS = (16.0, 12.0, 4.5)        # CATÁLOGO Flywoo GM10 Nano V3.1 (16 mm na transversal)
GPS_Y = -48.5                  # atrás da bateria, a >= 10 mm dos reguladores
BATERIA = (37.0, 65.0, 37.0)   # DECISÃO 18/12: baia para LiPo 850 e 18650 4S1P 2x2
BATERIA_Y = 12.2               # ESTIMATIVA: posição na placa de cima que centra o CG (ajustar após pesar)

# Níveis em z (corpo de 25 mm: espaçador comum de 25 mm)
Z_BRACO = ESP["placa_inferior"]                 # 2
Z_MEIO = Z_BRACO + ESP["braco"]                 # 6
Z_CUBE = Z_MEIO + ESP["placa_meio"] + 2.0       # amortecedores de 2 mm -> 10
Z_CELULAR = Z_CUBE + CUBE[2] + 1.0              # 19: 1 mm de ar sobre a Cube; o resto da placa fica sem nada embaixo
Z_DISSIP = Z_CELULAR + CELULAR[2]               # 22,5
Z_SUP = Z_BRACO + 25.0                          # 27: 1 mm de ar sobre o dissipador
Z_TOPO = Z_SUP + ESP["placa_superior"]
Z_MOTOR = Z_MEIO
Z_HELICE = Z_MOTOR + MOTOR_H + 1.0

# Nariz (mudança 6). Coordenadas da moldura: y local para a frente (eixo das lentes), z local para cima,
# origem no centro da face de trás da moldura. Câmeras entram por trás; a frente tem 1 mm de parede.
CAM_INCL = 25.0
MOLDURA = (40.0, 11.0, 26.0)                    # largura, profundidade, altura
MOLDURA_R = 4.0
BLOCO_Y = 64.0                                  # centro da face de trás; em 56 as hélices cobriam ~1% da imagem
BLOCO_Z0 = 4.5                                  # ponto mais baixo da moldura
BLOCO_Z = BLOCO_Z0 + MOLDURA[2] / 2 * math.cos(math.radians(CAM_INCL))
X_PRINC, X_GA = -5.0, 13.0                      # centros das câmeras na moldura
FOLGA_CAM = 0.35
NARIZ_FUROS = [(-11.5, 51.0), (11.5, 51.0)]     # M3 na placa de baixo (rev. K: y = 43,5)
NARIZ_BASE = 2.2
# Grande-angular: 115° na diagonal (Xiaomi); 4:3 -> ~103° x ~87°; vídeo 16:9 -> ~103° x ~71°
_t = math.tan(math.radians(57.5))
FOV = {
    "grande_angular": (2 * math.degrees(math.atan(_t * 0.8)), 2 * math.degrees(math.atan(_t * 0.8 * 9 / 16))),
}
FOV_ALCANCE = 160.0

# Suporte traseiro de TPU (mudança 6): reguladores em pé atrás da placa de cima, presos aos espaçadores traseiros
REG5 = (35.0, 8.0, 24.0)       # nossa placa de energia (4S -> ~4 V do celular e 5 V do EU2), em pé: RESERVA, não desenhada
REG12 = (23.0, 10.0, 23.0)     # plaquinha do USB do celular, em pé: RESERVA até medir
SUP_Y, SUP_Z0 = -63.4, 2.5     # face da frente (a placa de cima termina em y = -62,8) e fundo
SUP_PAREDE, SUP_FOLGA, SUP_PISO = 1.2, 0.3, 1.2
LUVA = (8.0, 8.0)              # diâmetro externo e comprimento da luva de cada antena
ANTENA_D, ANTENA_L = 5.0, 40.0
ANTENA_BASE = (15.5, -78.0, 19.0)
ANTENA_ABRE, ANTENA_TRAS = 45.0, 30.0
ANTENA_INICIO = 4.0

DENS = {"carbono": 1.6, "petg": 1.27, "aluminio": 2.7, "tpu": 1.21}
PRETO, CINZA = (0.15, 0.15, 0.17), (0.18, 0.18, 0.2)
AMARELO = (0.98, 0.75, 0.05)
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
    furos = [(x, y, M3_FURO) for x, y in ESPACADORES[:4] + NARIZ_FUROS]
    return rotulo(placa_com_lobos("placa_inferior", 0.0, orelhas(17.0), furos), "placa_inferior", PRETO)


def placa_meio():
    cube_jeno = [(sx * 12.75, CY + sy * 12.75) for sx in (-1, 1) for sy in (-1, 1)]
    p = placa("placa_meio", Z_MEIO, sem_furos=cube_jeno,
              furos=[(sx * CUBE_FUROS / 2, CY + sy * CUBE_FUROS / 2, M2_FURO) for sx in (-1, 1) for sy in (-1, 1)])
    return rotulo(p, "placa_meio", PRETO)


def placa_superior():
    fx, fy = ESP_FRENTE
    frente = contorno_redondo(((-12.0, 36.0), 3.44), ((12.0, 36.0), 3.44), ((-fx, fy), 4.5), ((fx, fy), 4.5))
    furos = [(x, y, M3_FURO) for x, y in ESPACADORES[:4]]
    return rotulo(placa_com_lobos("placa_superior", Z_SUP, orelhas(13.5) + [frente], furos), "placa_superior", CINZA)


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


# ------------------------------------------------------------------ bloco da câmera, nariz e suporte traseiro
def no_bloco(s):
    return bd.Pos(0, BLOCO_Y, BLOCO_Z) * bd.Rot(CAM_INCL, 0, 0) * s


def ponto(yl, zl):
    a = math.radians(CAM_INCL)
    return (BLOCO_Y + yl * math.cos(a) - zl * math.sin(a), BLOCO_Z + yl * math.sin(a) + zl * math.cos(a))


Y_CAM_FRENTE = MOLDURA[1] - 1.0 - FOLGA_CAM       # face da frente das câmeras, 0,35 mm atrás da parede de 1 mm


def camera_local(dim, xc):
    """Câmera no bolso, a 0,35 mm da parede da frente da moldura, centrada na altura."""
    w, p, h = dim
    return bd.Pos(xc, Y_CAM_FRENTE - p / 2, 0) * bd.Box(w, p, h)


def lente_local(xc, p):
    return (xc, Y_CAM_FRENTE, 0.0)                  # centro da face da frente da câmera (posição da lente: HIPÓTESE)


def fov_local(h_graus, v_graus, xc, alcance=FOV_ALCANCE, extra=0.0):
    th, tv = math.tan(math.radians(h_graus / 2 + extra)), math.tan(math.radians(v_graus / 2 + extra))
    z0 = 0.2
    base = bd.Plane.XY.offset(z0) * bd.Rectangle(2 * z0 * th + 2 * extra, 2 * z0 * tv + 2 * extra)
    topo = bd.Plane.XY.offset(alcance) * bd.Rectangle(2 * alcance * th, 2 * alcance * tv)
    x, y, z = lente_local(xc, 0)
    return bd.Pos(x, y, z) * bd.Rot(-90, 0, 0) * bd.loft([base, topo])


def poligono_x(pts, x0, x1):
    """Prisma de perfil (y, z) entre x0 e x1."""
    f = bd.make_face(bd.Polyline(*[(x0, y, z) for y, z in pts], close=True))
    return bd.extrude(f, x1 - x0, dir=(1, 0, 0))


def nariz():
    w, p, h = MOLDURA
    s = no_bloco(bd.Pos(0, p / 2, 0) * bd.Rot(-90, 0, 0) * bd.extrude(bd.RectangleRounded(w, h, MOLDURA_R), p / 2, both=True))
    vazios = []
    for dim, xc in ((CAM_PRINC, X_PRINC), (CAM_GA, X_GA)):   # bolsos abertos atrás (cabo flat)
        cw, cp, ch = dim
        prof = p - 1.0
        vazios.append(bd.Pos(xc, prof / 2 - 6.0, 0) * bd.Box(cw + 2 * FOLGA_CAM, prof + 12.0, ch + 2 * FOLGA_CAM))
    # janelas: o campo de visão (com folga) atravessa a parede da frente
    vazios.append(fov_local(*FOV["grande_angular"], X_GA, alcance=20.0, extra=4.0))
    vazios.append(fov_local(90.0, 70.0, X_PRINC, alcance=20.0, extra=4.0))   # principal: ~84° na diagonal (HIPÓTESE)
    # base sobre a placa de baixo e duas mãos-francesas, abaixo do plano das hélices
    z0, zb = Z_BRACO, Z_BRACO + NARIZ_BASE
    base = bd.Pos(0, 55.0, z0) * bd.extrude(bd.RectangleRounded(29.0, 16.0, 4.0), NARIZ_BASE, dir=(0, 0, 1))
    base = base + bd.Pos(0, 59.0, z0) * bd.extrude(bd.RectangleRounded(41.0, 8.0, 3.0), NARIZ_BASE, dir=(0, 0, 1))
    base = base - bd.Pos(0, 55.5, z0) * bd.extrude(bd.RectangleRounded(12.0, 9.0, 3.0), 10, both=True)
    perfil = [(48.5, z0), (63.0, z0), ponto(7.0, -h / 2 + 0.5), ponto(0.5, 2.0)]
    for sx in (-1, 1):
        x0, x1 = (w / 2 - 3.2, w / 2) if sx > 0 else (-w / 2, -w / 2 + 3.2)
        base = base + poligono_x(perfil, x0, x1)
    for x, y in NARIZ_FUROS:                                   # porca M3 embutida, parafuso por baixo
        base = base + bd.Pos(x, y, z0 + 2.2) * bd.Cylinder(4.0, 4.4)
        base = base - bd.Pos(x, y, z0) * bd.Cylinder(M3_FURO / 2, 20)
        base = base - bd.Pos(x, y, z0 + 1.8) * bd.extrude(bd.RegularPolygon(3.25, 6), 5, dir=(0, 0, 1))
    s = s + base
    for v in vazios:                                           # bolsos e janelas por último: nada os obstrui
        s = s - no_bloco(v)
    if len(s.solids()) != 1:
        sys.exit(f"nariz com {len(s.solids())} partes soltas")
    return rotulo(s, "nariz", AMARELO)


def bolsos():
    """(y da frente, profundidade, largura, altura) dos bolsos do 5 V e do 12 V, de frente para trás."""
    y, out = SUP_Y - SUP_PAREDE, []
    for reg in (REG5, REG12):
        prof = reg[1] + 2 * SUP_FOLGA
        out.append((y, prof, reg[0] + 2 * SUP_FOLGA, reg[2]))
        y -= prof + SUP_PAREDE
    return out


def reg_caixa(i):
    y, prof, _, _ = bolsos()[i]
    return (0.0, y - prof / 2, SUP_Z0 + SUP_PISO)


def suporte_traseiro():
    (y5, p5, l5, h5), (y12, p12, l12, h12) = bolsos()
    m5, m12, yt = l5 / 2 + SUP_PAREDE, l12 / 2 + SUP_PAREDE, y12 - p12 - SUP_PAREDE
    c = 1.4
    lado = [(m5, SUP_Y), (m5, y5 - p5 + 0.4), (m12, y12 - 3.0), (m12, yt + c), (m12 - c, yt)]
    planta = bd.make_face(bd.Polyline(*lado, *[(-x, y) for x, y in reversed(lado)], close=True))
    s = bd.Pos(0, 0, SUP_Z0) * bd.extrude(planta, SUP_PISO + h5, dir=(0, 0, 1))
    # topo em rampa: cai para trás
    s = s - poligono_x([(SUP_Y - 4.0, SUP_Z0 + SUP_PISO + h5), (yt - 1, 18.5), (yt - 1, 60), (SUP_Y - 4.0, 60)], -40, 40)
    zp = SUP_Z0 + SUP_PISO
    for y, p, l, _ in bolsos():
        s = s - bd.Pos(0, y - p / 2, zp + 50) * bd.Box(l, p, 100)
    # ventilação: frente do 5 V, parede entre os dois e laterais do 12 V
    for x, w in ((0, 9.0), (-14.6, 3.6), (14.6, 3.6)):         # sobram 2 colunas de 8 mm onde os anéis se prendem
        s = s - bd.Pos(x, SUP_Y, zp + 12.0) * bd.Box(w, 4, 16.0)
    s = s - bd.Pos(0, (y5 - p5 + y12) / 2, zp + 11.0) * bd.Box(l12 - 5, 4, 15.0)
    s = s - bd.Pos(0, y12 - p12 / 2 - 0.8, zp + 6.0) * bd.Box(60, p12 - 4.5, 7.0)
    for x in (-7.5, -2.5, 2.5, 7.5):                           # fendas inclinadas atrás
        f = bd.make_face(bd.Polyline((x - 2.2, yt, zp + 7.0), (x - 0.2, yt, zp + 7.0), (x + 1.8, yt, zp + 13.0), (x - 0.2, yt, zp + 13.0), close=True))
        s = s - bd.extrude(f, 2.0, dir=(0, 1, 0), both=True)
    nome = bd.Plane(origin=(0, yt, zp + 2.9), x_dir=(1, 0, 0), z_dir=(0, -1, 0)) * bd.Text("SPECTRE", font_size=4.6, font_style=bd.FontStyle.BOLD)
    for f in nome.faces():
        s = s + bd.extrude(f, 0.5, dir=(0, -1, 0)) + bd.extrude(f, 0.2, dir=(0, 1, 0))
    # presilhas nos espaçadores traseiros: anel acima do EU2 e meia-cana embaixo
    for sx in (-1, 1):
        x, y = sx * abs(ESPACADORES[-1][0]), ESPACADORES[-1][1]
        for z0, z1, corte in ((16.0, 21.5, 99.0), (3.5, 9.0, y + 1.4)):
            p = bd.Pos(x, y, (z0 + z1) / 2) * bd.Cylinder(4.3, z1 - z0)
            p = p + bd.Pos(x, (y + SUP_Y - 0.6) / 2, (z0 + z1) / 2) * bd.Box(6.4, y - SUP_Y + 0.6, z1 - z0)
            if corte < 90:
                p = p - bd.Pos(x, corte + 10, 6) * bd.Box(20, 20, 20)
            s = s + p
        s = s - bd.Pos(x, y, 12) * bd.Cylinder(ESPACADOR_D / 2, 40)
        s = s + (ao_longo(sx, LUVA[1], LUVA[0], -2.0) - bd.Pos(0, (y12 - p12 / 2), 30) * bd.Box(l12, p12, 60))
    for sx in (-1, 1):
        s = s - ao_longo(sx, 30.0, ANTENA_D, -1.0)
    if len(s.solids()) != 1:
        sys.exit(f"suporte traseiro com {len(s.solids())} partes soltas")
    return rotulo(s, "suporte_traseiro", AMARELO)


def fov(h_graus, v_graus):
    return no_bloco(fov_local(h_graus, v_graus, X_GA))


CAM_FRENTE = (X_GA, *ponto(Y_CAM_FRENTE, 0.0))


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
             placa_meio(), placa_superior(), berco_eu2(), nariz(), suporte_traseiro()]
ferragens = [tubo(f"espacador_{i}", x, y, Z_BRACO, Z_SUP - Z_BRACO) for i, (x, y) in enumerate(ESPACADORES)]
motores, helices = [], []
for k, a in ANGULOS.items():
    x, y = eixo(a, R)
    motores.append(rotulo(bd.Pos(x, y, Z_MOTOR + MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H), "motor_" + k, (0.55, 0.55, 0.6)))
    helices.append(rotulo(bd.Pos(x, y, Z_HELICE + HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), "helice_" + k, (0.3, 0.6, 1.0, 0.35)))
eletronica = [
    caixa("cube_g4", *CUBE, 0, CY, Z_CUBE, (0.1, 0.4, 0.8)),
    caixa("placa_celular", *CELULAR, 0, CELULAR_Y, Z_CELULAR, (0.6, 0.15, 0.1)),
    caixa("dissipador", *DISSIPADOR, 0, CELULAR_Y, Z_DISSIP, (0.75, 0.75, 0.78)),
    rotulo(no_bloco(camera_local(CAM_PRINC, X_PRINC)), "camera_principal", (0.1, 0.1, 0.1)),
    rotulo(no_bloco(camera_local(CAM_GA, X_GA)), "camera_grande_angular", (0.15, 0.15, 0.2)),
    caixa("eu2", *EU2, 0, EU2_Y, Z_BRACO + BERCO[0], (0.7, 0.3, 0.1)),
    caixa("gps", *GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    caixa("placa_energia", *REG5, *reg_caixa(0), (0.95, 0.6, 0.1)),
    caixa("placa_usb", *REG12, *reg_caixa(1), (0.95, 0.8, 0.2)),
    rotulo(ao_longo(1, ANTENA_L, ANTENA_D, ANTENA_INICIO), "antena_d", (0.9, 0.2, 0.6)),
    rotulo(ao_longo(-1, ANTENA_L, ANTENA_D, ANTENA_INICIO), "antena_e", (0.9, 0.2, 0.6)),
]
bateria = [caixa("bateria", *BATERIA, 0, BATERIA_Y, Z_TOPO, (0.8, 0.1, 0.2))]

assembly = bd.Compound(label="spectre", children=[
    bd.Compound(children=estrutura, label="estrutura"), bd.Compound(children=ferragens, label="ferragens"),
    bd.Compound(children=motores + helices, label="propulsao"),
    bd.Compound(children=eletronica, label="eletronica"), bd.Compound(children=bateria, label="bateria")])

for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True)
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)

pecas = {s.label: s for s in estrutura}
for nome in ("berco_eu2", "nariz", "suporte_traseiro"):
    nz = solto(pecas[nome])
    bd.export_step(nz, OUT / "components" / f"{nome}.step")
    bb = nz.bounding_box()
    bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * nz, OUT / "print" / f"{nome}.stl")
for nome in ("placa_inferior", "placa_meio", "placa_superior", "chave", "braco_fd"):
    bd.export_step(solto(pecas[nome]), OUT / "components" / f"{nome}.step")

obst = bd.Compound([solto(s) for s in [*helices, *motores, *[s for s in estrutura if s.label.startswith(("braco", "nariz"))]]],
                   label="obstaculos")
bd.export_step(obst, OUT / "features" / "obstaculos_visao.step")
for nome, (h, v) in FOV.items():
    p = fov(h, v)
    p.label = "fov_" + nome
    bd.export_step(p, OUT / "features" / f"fov_{nome}.step")

# Massa e CG estimados
material = {**{s.label: "carbono" for s in estrutura}, "berco_eu2": "petg", "nariz": "tpu", "suporte_traseiro": "tpu"}
massa = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items()}
massa_ferr = round(sum(s.volume for s in ferragens) / 1000 * DENS["aluminio"], 2)
# Celular: placa 15 a 30 g (HIPÓTESE, docs/03-video.md); câmeras de ~3 g segundo loja de peças (a principal é maior)
MASSAS = {
    "cube_g4": 6.8, "placa_celular": 22.0, "dissipador": 8.0, "camera_principal": 6.0, "camera_grande_angular": 3.0,
    "eu2": 8.0, "gps": 2.5, "placa_energia": 7.0, "placa_usb": 3.0,
    "antena_d": 1.5, "antena_e": 1.5, "bateria": 102.0,
    **{"motor_" + k: 9.1 for k in ANGULOS}, **{"helice_" + k: 2.5 for k in ANGULOS},
}
itens = [(massa[n], pecas[n].center(bd.CenterOf.MASS)) for n in massa]
itens += [(s.volume / 1000 * DENS["aluminio"], s.center(bd.CenterOf.MASS)) for s in ferragens]
for s in eletronica + bateria + motores + helices:
    itens.append((MASSAS[s.label], s.center(bd.CenterOf.BOUNDING_BOX)))
mt = sum(m for m, _ in itens)
g = [sum(m * getattr(c, ax) for m, c in itens) / mt for ax in ("X", "Y", "Z")]

(OUT / "reviews" / "massa_estimada.json").write_text(json.dumps({
    "cg_estimado": {"nivel": "ESTIMATIVA com massas de catálogo e HIPÓTESES (ver build.py)",
                    "massa_total_g": round(mt, 1), "bateria_y_mm": BATERIA_Y,
                    "x_mm": round(g[0], 1), "y_mm_atras_do_centro_dos_motores": round(CY - g[1], 1),
                    "z_mm_acima_do_plano_das_helices": round(g[2] - (Z_HELICE + HELICE_ESP / 2), 1)},
    "R_mm": round(R, 2), "lente_grande_angular_xyz_mm": [round(v, 1) for v in CAM_FRENTE],
    "linha_da_frente_das_helices_y_mm": round(eixo(ANGULOS["fd"], R)[1] + DISCO / 2, 1), "angulo_bracos_graus": round(ANG_BRACO, 2),
    "nivel": "ESTIMATIVA: volume x densidade típica; sem rebaixos do DXF, parafusos, fios nem eletrônica",
    "densidade_g_cm3": DENS, "massa_g": massa,
    "total_estrutura_g": round(sum(massa.values()), 1),
    "espacadores_aluminio_g": massa_ferr,
    "niveis_z_mm": {"braco": Z_BRACO, "meio": Z_MEIO, "cube": Z_CUBE, "placa_celular": Z_CELULAR, "dissipador": Z_DISSIP,
                     "moldura_camera": round(BLOCO_Z, 2), "placa_superior": Z_SUP,
                     "topo": Z_TOPO, "helice": Z_HELICE},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

centros = {}
for grupo in assembly.children:
    for s in grupo.children:
        b = s.bounding_box()
        centros[f"{grupo.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                              round((b.min.Z + b.max.Z) / 2, 3)]
print(json.dumps(centros, indent=1))
