"""Spectre rev. A: modelo 3D de ENVELOPES do Wide X (build123d).

Uso (pelo builder do Physical Engineering): build.py <diretório de saída>

Eixos: x = lateral (direita +), y = longitudinal (frente +), z = para cima, em mm.
Origem: centro do frame, face inferior da placa inferior (z = 0).
Mesma convenção de scripts/spectre-geometria.mjs.

Nível de evidência de cada cota em PARAMETROS (comentário ao lado). Tudo que não é
CATÁLOGO é HIPÓTESE de estudo ou DECISÃO do autor; peças ainda não medidas.
Os sólidos são envelopes para folgas e campo de visão, não peças de fabricação.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd

OUT = Path(sys.argv[1])

# ------------------------------------------------------------------ parâmetros
AROS = False                   # DECISÃO do autor 18/12/2026: aros retirados do Spectre (massa). Geometria mantida para reavaliar.
# ESTIMATIVA: R mín. do Wide X em spectre-geometria.mjs (18/12/2026): 80,6 sem aros, 92,0 com aros.
# 80,7 arredonda para cima, para manter 3 mm entre hélices vizinhas.
R = 92.0 if AROS else 80.7
ANGULOS = {"fd": 55, "td": 125, "te": 235, "fe": 305}   # Wide X, graus a partir da frente, horário (DECISÃO 18/12)
DISCO = 89.5                   # CATÁLOGO: Gemfan 3520-3, maior diâmetro entre as hélices candidatas
HELICE_ESP = 6.0               # HIPÓTESE: espessura do envelope da hélice girando
ARO_FOLGA, ARO_LARG, ARO_ALT = 4.0, 2.5, 8.0   # HIPÓTESE: folga radial, largura e altura da faixa do aro
ARO_ABA_ESP = 2.0              # HIPÓTESE: aba do aro entre motor e braço (DECISÃO 18/12: fixação nos parafusos do motor)
MOTOR_D, MOTOR_H = 18.25, 18.5  # CATÁLOGO: DarwinFPV 1504
PLACA_INF, BRACO_ESP, PLACA_FIX, PLACA_SUP = 2.0, 4.0, 2.0, 2.0   # HIPÓTESE: espessuras de carbono
BRACO_LARG, BRACO_PAD, BRACO_RAIZ = 14.0, 24.0, 18.0   # HIPÓTESE: largura, diâmetro da ponta, raio da raiz
CORPO_X, CORPO_Y = (-24.0, 24.0), (-60.0, 32.5)        # HIPÓTESE: contorno das placas inferior e de fixação
SUP_X, SUP_Y = (-18.5, 18.5), (-56.0, 33.0)            # HIPÓTESE; largura reduzida de ±22 para ±18,5 na rev. A (folga das hélices)
CUBE = (33.2, 33.2, 8.0)       # CATÁLOGO 33,2 × 33,2; altura instalada HIPÓTESE
MC800S = (38.0, 38.0, 10.0)    # HIPÓTESE: placa do processador (medir)
EU2 = (32.0, 32.0, 12.0)       # CATÁLOGO 32 × 32 × 3,4; dissipador e ventoinha HIPÓTESE (+8,6)
EU2_Y = -37.0                  # HIPÓTESE: posição traseira
GPS = (12.0, 16.0, 4.5)        # CATÁLOGO Flywoo GM10 Nano V3.1
GPS_Y = -48.0                  # HIPÓTESE
BATERIA = (37.0, 65.0, 37.0)   # DECISÃO 18/12: baia para LiPo 850 e 18650 4S1P 2×2
# Câmera (sensor separado por flat, informado pelo autor em 18/12/2026). Cotas HIPÓTESE.
CAM_PLACA = (20.0, 4.0, 20.0)  # placa do sensor (x, profundidade, z)
CAM_SUPORTE = (14.0, 6.0, 14.0)  # suporte M12
CAM_LENTE_D, CAM_LENTE_L = 14.0, 12.0  # lente de 2,8 mm
CAM_INCL = 20.0                # HIPÓTESE: inclinação para cima
CAM_FRENTE = (0.0, 54.0, 24.0)  # HIPÓTESE: centro da face frontal da lente
NARIZ_Y = (32.5, 54.5)         # HIPÓTESE: módulo do nariz de spectre-geometria.mjs
# Campo de visão (lente retilínea 2,8 mm na largura do IMX415: ~90° H; 5,60 × 3,18 mm ativos)
FOV = {
    "2p8mm": (90.0, 2 * math.degrees(math.atan(1.59 / 2.8))),   # ESTIMATIVA retilínea
    "2p1mm": (129.0, 129.0 * 9 / 16),                            # ESTIMATIVA: 129° H da ficha Commonlands, V por proporção f-θ
}
FOV_ALCANCE = 160.0

DENS = {"carbono": 1.6, "petg": 1.27}   # g/cm³, valores típicos (HIPÓTESE)

# Níveis em z
Z_BRACO = PLACA_INF
Z_FIX = Z_BRACO + BRACO_ESP
Z_ABA = Z_FIX                       # aba do aro apoiada no braço
Z_MOTOR = Z_ABA + (ARO_ABA_ESP if AROS else 0.0)
Z_HELICE = Z_MOTOR + MOTOR_H + 1.0  # base do envelope da hélice
Z_ARO = Z_HELICE + HELICE_ESP / 2 - ARO_ALT / 2
Z_CUBE = Z_FIX + PLACA_FIX + 2.0    # amortecedores de 2 mm
Z_MC = Z_CUBE + CUBE[2] + 3.0
Z_SUP = Z_MC + MC800S[2] + 2.0
Z_TOPO = Z_SUP + PLACA_SUP


def caixa(nome, dx, dy, dz, cx, cy, z0, cor):
    s = bd.Pos(cx, cy, z0 + dz / 2) * bd.Box(dx, dy, dz)
    s.label, s.color = nome, bd.Color(cor)
    return s


def placa(nome, xs, ys, z0, esp, cor):
    return caixa(nome, xs[1] - xs[0], ys[1] - ys[0], esp, sum(xs) / 2, sum(ys) / 2, z0, cor)


def motor_xy(a):
    return R * math.sin(math.radians(a)), R * math.cos(math.radians(a))


def braco(nome, a):
    x, y = motor_xy(a)
    comp = R - BRACO_RAIZ
    barra = bd.Pos(0, BRACO_RAIZ + comp / 2, BRACO_ESP / 2) * bd.Box(BRACO_LARG, comp, BRACO_ESP)
    ponta = bd.Pos(0, R, BRACO_ESP / 2) * bd.Cylinder(BRACO_PAD / 2, BRACO_ESP)
    s = bd.Pos(0, 0, Z_BRACO) * bd.Rot(0, 0, -a) * (barra + ponta)
    s.label, s.color = nome, bd.Color(0.15, 0.15, 0.17)
    return s


def aro_local():
    """Aro centrado no eixo do motor (origem), aba em z = 0. Faixa aberta por cima e por baixo."""
    ri = DISCO / 2 + ARO_FOLGA
    re = ri + ARO_LARG
    z_faixa = Z_ARO - Z_ABA
    faixa = bd.Pos(0, 0, z_faixa + ARO_ALT / 2) * (bd.Cylinder(re, ARO_ALT) - bd.Cylinder(ri, ARO_ALT))
    furo_motor = bd.Cylinder(3.0, ARO_ABA_ESP * 3)
    aba = bd.Pos(0, 0, ARO_ABA_ESP / 2) * (bd.Cylinder(BRACO_PAD / 2, ARO_ABA_ESP) - furo_motor)
    corpo = faixa + aba
    for ang in (0, 120, 240):   # 0° = para fora, ao longo do braço
        raio = bd.Pos(0, (BRACO_PAD / 2 - 1 + ri + 1) / 2, ARO_ABA_ESP / 2) * bd.Box(4, ri - BRACO_PAD / 2 + 2, ARO_ABA_ESP)
        poste = bd.Pos(0, ri + ARO_LARG / 2, z_faixa / 2 + 0.5) * bd.Box(4, ARO_LARG, z_faixa + 1)
        corpo = corpo + bd.Rot(0, 0, -ang) * (raio + poste)
    return corpo


def no_motor(forma, a, z0):
    x, y = motor_xy(a)
    return bd.Pos(x, y, z0) * bd.Rot(0, 0, -a) * forma


def camera():
    """Sensor + suporte + lente ao longo de +y, face da lente na origem; inclinada e posicionada."""
    lente = bd.Pos(0, -CAM_LENTE_L / 2, 0) * bd.Rot(90, 0, 0) * bd.Cylinder(CAM_LENTE_D / 2, CAM_LENTE_L)
    sup = bd.Pos(0, -CAM_LENTE_L - CAM_SUPORTE[1] / 2, 0) * bd.Box(*CAM_SUPORTE)
    plc = bd.Pos(0, -CAM_LENTE_L - CAM_SUPORTE[1] - CAM_PLACA[1] / 2, 0) * bd.Box(*CAM_PLACA)
    s = bd.Pos(*CAM_FRENTE) * bd.Rot(CAM_INCL, 0, 0) * (lente + sup + plc)
    s.label, s.color = "camera", bd.Color(0.1, 0.1, 0.1)
    return s


def fov(h_graus, v_graus):
    th, tv = math.tan(math.radians(h_graus / 2)), math.tan(math.radians(v_graus / 2))
    z0 = 0.2
    base = bd.Plane.XY.offset(z0) * bd.Rectangle(2 * z0 * th, 2 * z0 * tv)
    topo = bd.Plane.XY.offset(FOV_ALCANCE) * bd.Rectangle(2 * FOV_ALCANCE * th, 2 * FOV_ALCANCE * tv)
    piramide = bd.loft([base, topo])
    return bd.Pos(*CAM_FRENTE) * bd.Rot(CAM_INCL, 0, 0) * bd.Rot(-90, 0, 0) * piramide


def nariz():
    lat = [bd.Pos(sx * 14.0, sum(NARIZ_Y) / 2, 2 + 16) * bd.Box(2, NARIZ_Y[1] - NARIZ_Y[0], 32) for sx in (-1, 1)]
    base = bd.Pos(0, NARIZ_Y[0] + 4, 1) * bd.Box(30, 8, 2)   # base recuada: visão inferior livre
    s = lat[0] + lat[1] + base
    s.label, s.color = "suporte_nariz", bd.Color(0.2, 0.2, 0.22)
    return s


def solto(s):
    """Cópia sem vínculo com a montagem (o build123d não exporta um filho já montado)."""
    ss = [bd.Solid(x.wrapped) for x in s.solids()]
    return ss[0] if len(ss) == 1 else bd.Compound(ss)


def grupo(nome, filhos):
    return bd.Compound(children=filhos, label=nome)


# ------------------------------------------------------------------ montagem
estrutura = [
    placa("placa_inferior", CORPO_X, CORPO_Y, 0, PLACA_INF, (0.15, 0.15, 0.17)),
    *[braco("braco_" + k, a) for k, a in ANGULOS.items()],
    placa("placa_fixacao", CORPO_X, CORPO_Y, Z_FIX, PLACA_FIX, (0.18, 0.18, 0.2)),
    placa("placa_superior", SUP_X, SUP_Y, Z_SUP, PLACA_SUP, (0.18, 0.18, 0.2)),
    nariz(),
]
AL = aro_local()
aros = []
for k, a in (ANGULOS.items() if AROS else []):
    s = no_motor(AL, a, Z_ABA)
    s.label, s.color = "aro_" + k, bd.Color(0.95, 0.85, 0.1, 0.85)
    aros.append(s)
motores, helices = [], []
for k, a in ANGULOS.items():
    m = no_motor(bd.Pos(0, 0, MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H), a, Z_MOTOR)
    m.label, m.color = "motor_" + k, bd.Color(0.55, 0.55, 0.6)
    motores.append(m)
    h = no_motor(bd.Pos(0, 0, HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), a, Z_HELICE)
    h.label, h.color = "helice_" + k, bd.Color(0.3, 0.6, 1.0, 0.35)
    helices.append(h)
eletronica = [
    caixa("cube_g4", *CUBE, 0, 0, Z_CUBE, (0.1, 0.4, 0.8)),
    caixa("mc800s", *MC800S, 0, 0, Z_MC, (0.1, 0.6, 0.3)),
    caixa("eu2", *EU2, 0, EU2_Y, Z_FIX + PLACA_FIX + 1.0, (0.7, 0.3, 0.1)),
    caixa("gps", *GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    camera(),
]
bateria = [caixa("bateria", *BATERIA, 0, 0, Z_TOPO, (0.8, 0.1, 0.2))]

assembly = bd.Compound(label="spectre", children=[
    grupo("estrutura", estrutura), *([grupo("aros", aros)] if AROS else []), grupo("propulsao", motores + helices),
    grupo("eletronica", eletronica), grupo("bateria", bateria)])

(OUT / "components").mkdir(parents=True)
(OUT / "print").mkdir()
(OUT / "features").mkdir()
(OUT / "reviews").mkdir()
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)

# Peça impressa: suporte do nariz (componente instalado e STL na pose de instalação).
nz = solto(estrutura[-1])
bd.export_step(nz, OUT / "components" / "suporte_nariz.step")
bb = nz.bounding_box()
bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * nz,
              OUT / "print" / "suporte_nariz.stl")
if AROS:
    # Aro dianteiro direito: componente instalado e STL com a faixa na mesa (rot. 180° em X).
    aro_fd = solto(aros[0])
    bd.export_step(aro_fd, OUT / "components" / "aro_fd.step")
    impresso = bd.Rot(180, 0, 0) * aro_fd
    bb = impresso.bounding_box()
    impresso = bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * impresso
    bd.export_stl(impresso, OUT / "print" / "aro_fd.stl")

# Volumes de verificação do campo de visão (não fazem parte da montagem nem da BOM).
obst = bd.Compound([solto(s) for s in [*aros, *helices, *motores, *[s for s in estrutura if s.label.startswith("braco")]]],
                   label="obstaculos")
bd.export_step(obst, OUT / "features" / "obstaculos_visao.step")
for nome, (h, v) in FOV.items():
    p = fov(h, v)
    p.label = "fov_" + nome
    bd.export_step(p, OUT / "features" / f"fov_{nome}.step")

# Massa estimada dos sólidos modelados (envelopes; eletrônica e bateria não entram).
material = {"placa_inferior": "carbono", "placa_fixacao": "carbono", "placa_superior": "carbono",
            "suporte_nariz": "petg", **{"braco_" + k: "carbono" for k in ANGULOS},
            **({"aro_" + k: "petg" for k in ANGULOS} if AROS else {})}
pecas = {s.label: s for s in estrutura + aros}
massa = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items()}
(OUT / "reviews" / "massa_estimada.json").write_text(json.dumps({
    "aros": AROS, "R_mm": R,
    "nivel": "ESTIMATIVA: volume dos envelopes x densidade típica; sem furos, parafusos nem fios",
    "densidade_g_cm3": DENS, "massa_g": massa,
    "total_estrutura_g": round(sum(v for n, v in massa.items() if not n.startswith("aro")), 1),
    "total_aros_g": round(sum(v for n, v in massa.items() if n.startswith("aro")), 1),
    "niveis_z_mm": {"braco": Z_BRACO, "aba_aro": Z_ABA, "motor": Z_MOTOR, "helice": Z_HELICE, "aro": Z_ARO,
                     "cube": Z_CUBE, "mc800s": Z_MC, "placa_superior": Z_SUP, "topo": Z_TOPO},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# Centros das caixas envolventes, para conferir o assembly.json.
centros = {}
for g in assembly.children:
    for s in g.children:
        b = s.bounding_box()
        centros[f"{g.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                          round((b.min.Z + b.max.Z) / 2, 3)]
print(json.dumps(centros, indent=1))
