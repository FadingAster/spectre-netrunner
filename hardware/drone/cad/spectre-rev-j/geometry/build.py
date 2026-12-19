"""Spectre rev. J: rev. I sem a cauda; mochila de TPU nos espaçadores traseiros (reguladores e antenas).

Base: JeNo 3/3,5" v1.2.1 da WE are FPV (nochamo e Jérôme "Jéjé FPV"),
https://github.com/WE-are-FPV/JeNo-3-3.5, licença CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). As peças de carbono saem do DXF original
(inputs/), camada de corte. Mudanças feitas aqui (ver handoff.md):
  1. espaçadores do corpo mais altos (Cube + MC800S empilhadas) e placas laterais da câmera alongadas;
  2. espaçadores do meio recuados para livrar a MC800S;
  3. furação de 26 x 26 na placa do meio (Cube);
  4. sem cauda: mochila de TPU presa nos dois espaçadores traseiros (como os suportes de TPU do JeNo),
     com os dois reguladores em pé (12 V na frente, 5 V atrás) e as duas antenas do EU2 em "V";
  5. berço impresso do EU2;
  6. câmera em gaiola micro de 19 mm entre as placas laterais.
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
    "lateral_cam": ((1096, 1152, 172, 222), (1124.0, 197.0)),
}
ESP = {"placa_inferior": 2.0, "placa_meio": 2.0, "chave": 3.0, "braco": 4.0, "placa_superior": 2.0, "lateral_cam": 2.5}
# Braços: radiais a partir de (0, CY). Furo da porca de pressão a 25,06 mm (20,23; 14,79), 53,83° da frente.
ANG_BRACO = math.degrees(math.atan2(20.23, 14.79))
ANGULOS = {"fd": ANG_BRACO, "td": 180 - ANG_BRACO, "te": 180 + ANG_BRACO, "fe": 360 - ANG_BRACO}
BRACO_DESLOC = 49.78           # r = y local do braço + 49,78 (furo M3 em -24,72 -> 25,06; eixo em 30,89 -> 80,67)
R = 30.89 + BRACO_DESLOC       # centro -> eixo do motor: 80,67 mm
ESPACADORES_JENO = [(-6.6, 34.32), (6.6, 34.32), (-13.83, -16.62), (13.83, -16.62), (-8.62, -57.47), (8.62, -57.47)]

# ------------------------------------------------------------------ mudanças (rev. I)
Y_ESPACADOR_MEIO = -19.3       # mudança 2: era -16,62; livra a MC800S (0,57 mm) e deixa o EU2 atrás
ESPACADORES = [(x, Y_ESPACADOR_MEIO if abs(y + 16.62) < 0.01 else y) for x, y in ESPACADORES_JENO]
BOSS_R = 4.05                  # material em volta do furo M3 movido; 4,1 invadia 0,006 mm dos furos Ø1,6 vizinhos
CUBE_FUROS = 26.0              # mudança 3: era 25,5 (CATÁLOGO da Cube: 26 x 26, M2 a conferir)
M2_FURO, M3_FURO = 2.2, 3.2
ESPACADOR_D = 5.0              # alumínio M3 (o JeNo recomenda Ø5)

DISCO = 89.5                   # CATÁLOGO: Gemfan 3520-3
HELICE_ESP = 6.0               # HIPÓTESE: espessura do envelope da hélice girando
MOTOR_D, MOTOR_H = 18.25, 18.5  # CATÁLOGO: DarwinFPV 1504

CUBE = (33.2, 33.2, 8.0)       # CATÁLOGO 33,2 x 33,2; altura instalada HIPÓTESE
MC800S = (38.0, 38.0, 10.0)    # 38 x 38 informado pelo autor (19/12/2026); altura HIPÓTESE (medir)
EU2 = (32.0, 32.0, 12.0)       # CATÁLOGO 32 x 32 x 3,4; dissipador e ventoinha HIPÓTESE
EU2_Y = -38.385                # centrado entre os espaçadores do meio (borda y -21.8) e os traseiros (borda y -54.97)
BERCO = (1.0, 1.2, 3.0, 0.3)   # mudança 5: base, parede, altura da parede, folga em volta da placa (HIPÓTESE)
BERCO_FUROS = [(sx * 10.0, y) for sx in (-1, 1) for y in (-26.58, -46.58)]   # furação 20 x 20 do JeNo (VTX)
GPS = (12.0, 16.0, 4.5)        # CATÁLOGO Flywoo GM10 Nano V3.1
GPS_Y = -47.5                  # avançado para ficar a >= 10 mm do regulador de 12 V
BATERIA = (37.0, 65.0, 37.0)   # DECISÃO 18/12: baia para LiPo 850 e 18650 4S1P 2x2
BATERIA_Y = 16.0               # ESTIMATIVA: posição na placa de cima que centra o CG (ajustar após pesar)

# Níveis em z (mudança 1: corpo de 31 mm em vez de 20)
Z_BRACO = ESP["placa_inferior"]                 # 2
Z_MEIO = Z_BRACO + ESP["braco"]                 # 6
Z_CUBE = Z_MEIO + ESP["placa_meio"] + 2.0       # amortecedores de 2 mm -> 10
Z_MC = Z_CUBE + CUBE[2] + 3.0                   # 21
Z_SUP = Z_MC + MC800S[2] + 2.0                  # 33 (no JeNo: 22)
Z_TOPO = Z_SUP + ESP["placa_superior"]
Z_MOTOR = Z_MEIO
Z_HELICE = Z_MOTOR + MOTOR_H + 1.0
ALONGA = Z_SUP - 22.0                           # 11 mm a mais nas placas laterais da câmera

# Placas laterais da câmera (freestyle M3, 25°). Mapeamento do desenho para a montagem:
# x local -> y = 48,87 - x (lingueta traseira no rasgo da placa de cima, y = 31,0);
# y local -> z = y + 16,23 (base das linguetas de baixo na face de cima da placa de baixo).
LAT_Y0, LAT_Z0, LAT_X = 48.87, 16.23, 11.3
LAT_CORTE = -12.715            # única faixa sem arcos entre os arredondamentos das linguetas (até -12,739) e o furo da câmera (-12,69)
CAM_INCL = 25.0                # fixo pelas placas laterais do JeNo
CAM_CENTRO = (LAT_Y0 + 11.03, 2.70 + LAT_Z0 + ALONGA)   # centro dos 4 furos da câmera no desenho
GAIOLA = (19.0, 14.0, 19.0)    # mudança 6: gaiola micro de 19 mm (HIPÓTESE até medir o sensor)
CAM_LENTE_D, CAM_LENTE_L = 14.0, 16.0
FOV = {
    "2p8mm": (90.0, 2 * math.degrees(math.atan(1.59 / 2.8))),
    "2p1mm": (129.0, 129.0 * 9 / 16),
}
FOV_ALCANCE = 160.0

# Mochila de TPU (mudança 4): abraça os espaçadores traseiros acima do EU2 e tem um bolso aberto em cima
# para os reguladores em pé, logo atrás deles. As antenas saem de luvas nos cantos de cima.
# Sob a placa de cima o regulador de 5 V (35 mm) ficaria a 2,87 mm da hélice traseira: não cabe ali.
REG5 = (35.0, 5.5, 24.0)       # CATÁLOGO Matek BEC12S-PRO (35 x 24 x 5,5), em pé
REG12 = (23.0, 10.0, 23.0)     # CATÁLOGO Pololu S13V25F12, em pé (23 x 23 x 10)
MOCHILA_PAREDE, MOCHILA_FOLGA, MOCHILA_PISO = 1.2, 0.3, 1.2   # parede também divide os bolsos
MOCHILA_Z0 = 2.5               # 0,5 mm acima da placa de baixo (fica presa nos espaçadores)
MOCHILA_FRENTE = 2.1           # parede da frente, atrás dos espaçadores (o anel fica dentro dela)
MOCHILA_ANEL = (4.3, 16.0)     # raio externo do anel e z de início (acima do EU2, z = 15)
MOCHILA_MOLDURA = 3.0          # janelas de ventilação e alívio deixam 3 mm de moldura
LUVA = (8.0, 8.0)              # diâmetro externo e comprimento da luva de cada antena
ANTENA_D, ANTENA_L = 5.0, 40.0
ANTENA_BASE = (13.5, -68.0, 29.0)   # x, y, z da boca da luva
ANTENA_ABRE, ANTENA_TRAS = 45.0, 30.0
ANTENA_INICIO = 4.0

DENS = {"carbono": 1.6, "petg": 1.27, "aluminio": 2.7, "tpu": 1.21}
PRETO, CINZA = (0.15, 0.15, 0.17), (0.18, 0.18, 0.2)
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
MEIO_JENO = [(-13.83, -16.62), (13.83, -16.62)]
NOVOS_MEIO = [(x, Y_ESPACADOR_MEIO) for x in (-13.83, 13.83)]


def placa_inferior():
    p = placa("placa_inferior", 0.0, sem_furos=MEIO_JENO, bosses=[(x, y, BOSS_R) for x, y in NOVOS_MEIO],
              furos=[(x, y, M3_FURO) for x, y in NOVOS_MEIO])
    return rotulo(p, "placa_inferior", PRETO)


def placa_meio():
    cube_jeno = [(sx * 12.75, CY + sy * 12.75) for sx in (-1, 1) for sy in (-1, 1)]
    p = placa("placa_meio", Z_MEIO, sem_furos=cube_jeno,
              furos=[(sx * CUBE_FUROS / 2, CY + sy * CUBE_FUROS / 2, M2_FURO) for sx in (-1, 1) for sy in (-1, 1)])
    # passagem dos espaçadores do meio (a placa do meio fica no caminho deles depois do recuo)
    for x, y in NOVOS_MEIO:
        p = p - bd.Pos(x, y, Z_MEIO + 1) * bd.Cylinder(ESPACADOR_D / 2 + 0.5, 4)
    return rotulo(p, "placa_meio", PRETO)


def placa_superior():
    mov = [(x, y) for x, y in MEIO_JENO]
    p = placa("placa_superior", Z_SUP, sem_furos=mov, bosses=[(x, y, BOSS_R) for x, y in NOVOS_MEIO],
              furos=[(x, y, M3_FURO) for x, y in NOVOS_MEIO])
    return rotulo(p, "placa_superior", CINZA)


def braco(nome, a):
    s = bd.Pos(0, BRACO_DESLOC, Z_BRACO) * bd.extrude(face_jeno("braco"), ESP["braco"], dir=(0, 0, 1))
    return rotulo(bd.Pos(0, CY, 0) * bd.Rot(0, 0, -a) * s, nome, PRETO)


def chave():
    return rotulo(bd.Pos(0, 0, Z_BRACO) * bd.extrude(face_jeno("chave"), ESP["chave"], dir=(0, 0, 1)), "chave", PRETO)


def lateral_cam(sx):
    f = face_jeno("lateral_cam", estica=(LAT_CORTE, ALONGA))
    pl = bd.Plane(origin=(LAT_X + ESP["lateral_cam"] / 2, LAT_Y0, LAT_Z0), x_dir=(0, -1, 0), z_dir=(-1, 0, 0))
    s = bd.extrude(pl * f, ESP["lateral_cam"])
    if sx < 0:
        s = s.mirror(bd.Plane.YZ)
    return rotulo(s, "lateral_cam_d" if sx > 0 else "lateral_cam_e", PRETO)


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


# ------------------------------------------------------------------ câmera e campo de visão
def bolsos():
    """(y da frente, profundidade, largura, altura) dos bolsos do 12 V e do 5 V, de frente para trás."""
    y = ESPACADORES[-1][1] - ESPACADOR_D / 2 - MOCHILA_FRENTE
    out = []
    for reg in (REG12, REG5):
        b = (reg[0] + 2 * MOCHILA_FOLGA, reg[1] + 2 * MOCHILA_FOLGA)
        out.append((y, b[1], b[0], reg[2]))
        y -= b[1] + MOCHILA_PAREDE
    return out


def reg_caixa(i):
    y, prof, _, _ = bolsos()[i]
    return (0.0, y - prof / 2, MOCHILA_Z0 + MOCHILA_PISO)


def mochila():
    x0, yr = abs(ESPACADORES[-1][0]), ESPACADORES[-1][1]
    yf = yr - ESPACADOR_D / 2                                  # face de trás dos espaçadores
    s, vaos = None, []
    for i, (y, prof, larg, alt) in enumerate(bolsos()):
        y0 = yf if i == 0 else y + MOCHILA_PAREDE              # cada bloco leva a parede da frente
        y1 = y - prof - (MOCHILA_PAREDE if i == len(bolsos()) - 1 else 0)
        z1 = MOCHILA_Z0 + MOCHILA_PISO + alt
        b = bd.Pos(0, (y0 + y1) / 2, (MOCHILA_Z0 + z1) / 2) * bd.Box(larg + 2 * MOCHILA_PAREDE, y0 - y1, z1 - MOCHILA_Z0)
        s = b if s is None else s + b
        vaos.append(bd.Pos(0, y - prof / 2, MOCHILA_Z0 + MOCHILA_PISO + 50) * bd.Box(larg, prof, 100))
        m, zj = MOCHILA_MOLDURA, MOCHILA_Z0 + MOCHILA_PISO + alt / 2
        if prof - 2 * m > 1:                                    # janelas laterais
            vaos.append(bd.Pos(0, y - prof / 2, zj) * bd.Box(60, prof - 2 * m, alt - 2 * m))
        if i == len(bolsos()) - 1:                              # janela de trás
            vaos.append(bd.Pos(0, y1, zj) * bd.Box(larg - 2 * m, 10, alt - 2 * m))
    z1 = MOCHILA_Z0 + MOCHILA_PISO + REG12[2]
    hz = z1 - MOCHILA_ANEL[1]
    for sx in (-1, 1):
        s = s + bd.Pos(sx * x0, yr, MOCHILA_ANEL[1] + hz / 2) * bd.Cylinder(MOCHILA_ANEL[0], hz)
        s = s + ao_longo(sx, LUVA[1], LUVA[0], -1.0)
    for v in vaos:
        s = s - v
    for sx in (-1, 1):
        s = s - ao_longo(sx, 30.0, ANTENA_D, -2.0)               # furo da luva (antena justa)
        s = s - bd.Pos(sx * x0, yr, 20) * bd.Cylinder(ESPACADOR_D / 2, 60)
    return rotulo(s, "mochila", (0.1, 0.85, 0.85))


def camera_local():
    gaiola = bd.Box(*GAIOLA)
    lente = bd.Pos(0, GAIOLA[1] / 2 + CAM_LENTE_L / 2, 0) * bd.Rot(90, 0, 0) * bd.Cylinder(CAM_LENTE_D / 2, CAM_LENTE_L)
    return gaiola + lente


def camera():
    return bd.Pos(0, *CAM_CENTRO) * bd.Rot(CAM_INCL, 0, 0) * camera_local()


_alc = GAIOLA[1] / 2 + CAM_LENTE_L
CAM_FRENTE = (0.0, CAM_CENTRO[0] + _alc * math.cos(math.radians(CAM_INCL)),
              CAM_CENTRO[1] + _alc * math.sin(math.radians(CAM_INCL)))


def fov(h_graus, v_graus):
    th, tv = math.tan(math.radians(h_graus / 2)), math.tan(math.radians(v_graus / 2))
    z0 = 0.2
    base = bd.Plane.XY.offset(z0) * bd.Rectangle(2 * z0 * th, 2 * z0 * tv)
    topo = bd.Plane.XY.offset(FOV_ALCANCE) * bd.Rectangle(2 * FOV_ALCANCE * th, 2 * FOV_ALCANCE * tv)
    return bd.Pos(*CAM_FRENTE) * bd.Rot(CAM_INCL, 0, 0) * bd.Rot(-90, 0, 0) * bd.loft([base, topo])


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
             placa_meio(), placa_superior(), lateral_cam(1), lateral_cam(-1), berco_eu2(), mochila()]
ferragens = [tubo(f"espacador_{i}", x, y, Z_BRACO, Z_SUP - Z_BRACO) for i, (x, y) in enumerate(ESPACADORES)]
motores, helices = [], []
for k, a in ANGULOS.items():
    x, y = eixo(a, R)
    motores.append(rotulo(bd.Pos(x, y, Z_MOTOR + MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H), "motor_" + k, (0.55, 0.55, 0.6)))
    helices.append(rotulo(bd.Pos(x, y, Z_HELICE + HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), "helice_" + k, (0.3, 0.6, 1.0, 0.35)))
eletronica = [
    caixa("cube_g4", *CUBE, 0, CY, Z_CUBE, (0.1, 0.4, 0.8)),
    caixa("mc800s", *MC800S, 0, CY, Z_MC, (0.1, 0.6, 0.3)),
    caixa("eu2", *EU2, 0, EU2_Y, Z_BRACO + BERCO[0], (0.7, 0.3, 0.1)),
    caixa("gps", *GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    rotulo(camera(), "camera", (0.1, 0.1, 0.1)),
    caixa("reg_5v", *REG5, *reg_caixa(1), (0.95, 0.6, 0.1)),
    caixa("reg_12v", *REG12, *reg_caixa(0), (0.95, 0.8, 0.2)),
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
for nome in ("berco_eu2", "mochila"):
    nz = solto(pecas[nome])
    bd.export_step(nz, OUT / "components" / f"{nome}.step")
    bb = nz.bounding_box()
    bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * nz, OUT / "print" / f"{nome}.stl")
for nome in ("placa_inferior", "placa_meio", "placa_superior", "chave", "braco_fd", "lateral_cam_d", "lateral_cam_e"):
    bd.export_step(solto(pecas[nome]), OUT / "components" / f"{nome}.step")

obst = bd.Compound([solto(s) for s in [*helices, *motores, *[s for s in estrutura if s.label.startswith(("braco", "lateral_cam"))]]],
                   label="obstaculos")
bd.export_step(obst, OUT / "features" / "obstaculos_visao.step")
for nome, (h, v) in FOV.items():
    p = fov(h, v)
    p.label = "fov_" + nome
    bd.export_step(p, OUT / "features" / f"fov_{nome}.step")

# Massa e CG estimados
material = {**{s.label: "carbono" for s in estrutura}, "berco_eu2": "petg", "mochila": "tpu"}
massa = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items()}
massa_ferr = round(sum(s.volume for s in ferragens) / 1000 * DENS["aluminio"], 2)
MASSAS = {
    "cube_g4": 6.8, "mc800s": 10.0, "eu2": 8.0, "gps": 2.5, "camera": 6.0, "reg_5v": 5.0, "reg_12v": 3.8,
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
    "R_mm": round(R, 2), "angulo_bracos_graus": round(ANG_BRACO, 2),
    "nivel": "ESTIMATIVA: volume x densidade típica; sem rebaixos do DXF, parafusos, fios nem eletrônica",
    "densidade_g_cm3": DENS, "massa_g": massa,
    "total_estrutura_g": round(sum(massa.values()), 1),
    "espacadores_aluminio_g": massa_ferr,
    "niveis_z_mm": {"braco": Z_BRACO, "meio": Z_MEIO, "cube": Z_CUBE, "mc800s": Z_MC, "placa_superior": Z_SUP,
                     "topo": Z_TOPO, "helice": Z_HELICE, "alongamento_laterais_cam": ALONGA},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

centros = {}
for grupo in assembly.children:
    for s in grupo.children:
        b = s.bounding_box()
        centros[f"{grupo.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                              round((b.min.Z + b.max.Z) / 2, 3)]
print(json.dumps(centros, indent=1))
