"""Spectre rev. D: nariz no padrão FPV e passagem dos fios (build123d).

Uso (pelo builder do Physical Engineering): build.py <diretório de saída>

Eixos: x = lateral (direita +), y = longitudinal (frente +), z = para cima, em mm.
Origem: centro do frame, face inferior da placa inferior (z = 0).
Mesma convenção de scripts/spectre-geometria.mjs e da rev. A.

Mudanças da rev. D em relação à rev. C:
- suporte de câmera no padrão FPV "micro" (gaiola de 19 mm entre duas laterais), com pivô M2
  e rasgo em arco para inclinação de 0° a 50°; referência a 30° com a lente de 2,1 mm;
- base do nariz presa sob os espaçadores dianteiros e no calço dianteiro (espaçadores de 23 mm);
- 2 pares de rasgos de abraçadeira em cada braço para os fios do motor.

Mudanças da rev. C em relação à rev. B (achados de scripts/spectre-queda.mjs):
- placa de fixação de 2,5 mm (era 2 mm): a aba deve aguentar mais que o braço;
- batente central de carbono de 4 mm entre as placas, com entalhes para uma lingueta na raiz
  de cada braço (folga de 0,15 mm), para travar o giro do braço no plano;
- parafuso externo da junta de 39 para 43 mm do centro;
- parafusos M2 da Cube atravessam placa de fixação, batente e placa inferior.

Mudanças da rev. B em relação à rev. A (envelopes):
- junta braço-corpo com 2 parafusos M3 por braço, entre placa inferior e placa de fixação;
- placas com abas sobre a raiz dos braços, recortes de alívio e furação;
- ponta do braço com a furação M2 9 × 9 mm do motor e furo central;
- quatro espaçadores M3 de 25 mm e calços de 4 mm entre as placas;
- furação M2 26 × 26 mm da Cube na placa de fixação;
- rasgos para duas cintas de bateria na placa superior.

Nível de evidência de cada cota no comentário ao lado. Eletrônica, bateria e hélices
continuam como envelopes. Furos e recortes são de estudo, não desenho de fabricação.
"""
import json
import math
import sys
from pathlib import Path

import build123d as bd

OUT = Path(sys.argv[1])

# ------------------------------------------------------------------ parâmetros
# DECISÃO do autor 18/12/2026: folga de ~6 mm entre hélices vizinhas (era 3 mm na rev. A, R = 80,7).
# R = (89,5 + 6) / (2 sen 35°) = 83,25 → 83,3 mm.
R = 83.3
ANGULOS = {"fd": 55, "td": 125, "te": 235, "fe": 305}   # Wide X, graus a partir da frente, horário (DECISÃO 18/12)
DISCO = 89.5                   # CATÁLOGO: Gemfan 3520-3, maior diâmetro entre as hélices candidatas
HELICE_ESP = 6.0               # HIPÓTESE: espessura do envelope da hélice girando
MOTOR_D, MOTOR_H = 18.25, 18.5  # CATÁLOGO: DarwinFPV 1504
MOTOR_FUROS = 9.0              # CATÁLOGO: furação 9 × 9 mm, M2
PLACA_INF, PLACA_FIX, PLACA_SUP = 2.0, 2.5, 2.0   # HIPÓTESE; placa de fixação de 2,5 mm na rev. C (queda: 3 mm sobrava)
BRACO_ESP = 4.0                # DECISÃO do autor 18/12/2026: braços de 4 mm
BRACO_LARG, BRACO_PAD = 14.0, 24.0   # HIPÓTESE: largura e diâmetro da ponta
BRACO_RAIZ = 22.0              # HIPÓTESE: raio da ponta interna do braço (livra os furos da Cube)
JUNTA_R = (27.0, 43.0)         # HIPÓTESE: raios dos 2 parafusos M3 da junta (externo de 39 para 43 na rev. C)
ABA_R, ABA_LARG = (15.0, 43.0), 16.0   # HIPÓTESE: aba das placas sobre a raiz do braço (≥ 6 mm de material em volta dos furos M3)
M3_FURO, M2_FURO = 3.2, 2.2    # folga para parafusos M3 e M2 (DECISÃO 18/12: M3 na estrutura, M2 em motor e Cube)
EIXO_FURO = 5.0                # HIPÓTESE: alívio para o eixo e a trava do motor
CORPO_X, CORPO_Y = (-20.0, 20.0), (-62.0, 32.5)        # HIPÓTESE: contorno central (±24 na rev. A, estreitado por massa)
SUP_X, SUP_Y = (-18.5, 18.5), (-56.0, 33.0)            # rev. A: ±18,5 mm pela folga das hélices
ESPACADORES = [(sx * 14.0, sy * 22.5) for sx in (-1, 1) for sy in (-1, 1)]   # HIPÓTESE: fora da MC800S
# Calços de 4 mm entre as placas: sob os espaçadores e mais 2 no eixo (frente e trás), para amarrar
# as placas (DECISÃO do autor 18/12/2026).
CALCOS = ESPACADORES + [(0.0, 28.0), (0.0, -57.0)]
ESPACADOR_D = 5.0              # HIPÓTESE: espaçador de alumínio M3
CUBE_FUROS = 26.0              # CATÁLOGO: furação 26 × 26 mm (M2 a conferir na placa)
CUBE = (33.2, 33.2, 8.0)       # CATÁLOGO 33,2 × 33,2; altura instalada HIPÓTESE
MC800S = (38.0, 38.0, 10.0)    # HIPÓTESE: placa do processador (medir)
EU2 = (32.0, 32.0, 12.0)       # CATÁLOGO 32 × 32 × 3,4; dissipador e ventoinha HIPÓTESE (+8,6)
EU2_Y = -42.0                  # HIPÓTESE: recuado 5 mm em relação à rev. A para livrar os espaçadores
GPS = (12.0, 16.0, 4.5)        # CATÁLOGO Flywoo GM10 Nano V3.1
GPS_Y = -48.0                  # HIPÓTESE
BATERIA = (37.0, 65.0, 37.0)   # DECISÃO 18/12: baia para LiPo 850 e 18650 4S1P 2×2
# Batente central (rev. C): carbono de 4 mm, mesma chapa dos braços. HIPÓTESE.
LINGUETA = (8.0, 5.0)          # largura e comprimento da lingueta (8 mm: cisalhamento de ~104 MPa na queda)
FOLGA_BATENTE = 0.15           # folga de corte entre braço e batente, por lado
BATENTE_FURO = 8.0             # furo central (passagem de fios)
CINTA_RASGOS = [(sx * 14.0, sy * 9.5) for sx in (-1, 1) for sy in (-1, 1)]   # HIPÓTESE: 2 cintas
CINTA_RASGO = (2.5, 15.0)      # HIPÓTESE: rasgo para cinta de até 15 mm
# Recortes de alívio (HIPÓTESE): (cx, cy, largura x, comprimento y), cantos arredondados
# Placa inferior: sem furos da Cube, aceita recortes maiores. O traseiro fica sob o EU2 (entrada de ar).
ALIVIO_INF = [(0, 0, 16, 20), (0, -40, 22, 24)]   # central reduzido na rev. C: furos da Cube passam pela placa
# Placa de fixação: o recorte central livra os furos M2 da Cube (26 × 26 mm).
ALIVIO_FIX = [(0, 0, 16, 20), (0, -40, 22, 24)]
ALIVIO_SUP = [(0, -33, 16, 10), (0, 0, 16, 12), (0, 24, 16, 10)]
# Câmera (sensor separado por flat, informado pelo autor em 18/12/2026). Cotas HIPÓTESE.
# Rev. D: gaiola no padrão FPV "micro" (19 mm de largura), impressa, com a placa do sensor e o
# suporte M12 dentro. Lente grande-angular de 2,1 mm (PROPOSTA; comprimento HIPÓTESE, conferir).
GAIOLA = (19.0, 14.0, 19.0)    # largura x, profundidade, altura (HIPÓTESE até medir o sensor)
CAM_LENTE_D, CAM_LENTE_L = 14.0, 16.0
CAM_INCL = 30.0                # referência: inclinação típica de freestyle; ajuste de 0° a 50°
INCL_FAIXA = (0.0, 50.0)
LENTE_REF = (0.0, 60.0, 32.0)  # frente da lente a 30° (scripts/spectre-visao.mjs: hélices ~0,3% da imagem)
_alc = GAIOLA[1] / 2 + CAM_LENTE_L   # do pivô (centro da gaiola) à frente da lente
PIVO = (0.0, LENTE_REF[1] - _alc * math.cos(math.radians(CAM_INCL)), LENTE_REF[2] - _alc * math.sin(math.radians(CAM_INCL)))
CAM_FRENTE = LENTE_REF
TRAVA_R = 6.0                  # raio do parafuso de trava (rasgo em arco) a partir do pivô
LATERAL_ESP = 2.5              # HIPÓTESE: laterais impressas em TPU ou PETG
NARIZ_BASE_Y = (19.0, 32.5)    # base presa sob os espaçadores dianteiros e no calço dianteiro
NARIZ_BASE_ESP = 2.0
LATERAL_Y0 = 26.0              # início das laterais: à frente dos espaçadores dianteiros e da MC800S
ABRACADEIRA_R = (62.0, 68.0)   # rasgos para abraçadeira dos fios do motor (fora do trecho mais carregado)
ABRACADEIRA = (1.5, 3.0, 3.5)  # largura, comprimento, distância do eixo do braço
FOV = {
    "2p8mm": (90.0, 2 * math.degrees(math.atan(1.59 / 2.8))),   # ESTIMATIVA retilínea
    "2p1mm": (129.0, 129.0 * 9 / 16),                            # ESTIMATIVA (Commonlands; V por proporção f-θ)
}
FOV_ALCANCE = 160.0

DENS = {"carbono": 1.6, "petg": 1.27, "aluminio": 2.7}   # g/cm³, valores típicos (HIPÓTESE)

# Níveis em z
Z_BRACO = PLACA_INF
Z_FIX = Z_BRACO + BRACO_ESP
Z_MOTOR = Z_FIX
Z_HELICE = Z_MOTOR + MOTOR_H + 1.0
Z_CUBE = Z_FIX + PLACA_FIX + 2.0    # amortecedores de 2 mm
Z_MC = Z_CUBE + CUBE[2] + 3.0
Z_SUP = Z_MC + MC800S[2] + 2.0
Z_EU2 = Z_FIX + PLACA_FIX + 3.0     # HIPÓTESE: 3 mm acima da placa (porca do calço traseiro e ar por baixo)
Z_TOPO = Z_SUP + PLACA_SUP

PRETO, CINZA = (0.15, 0.15, 0.17), (0.18, 0.18, 0.2)


def rotulo(s, nome, cor):
    s.label, s.color = nome, bd.Color(*cor) if isinstance(cor, tuple) else bd.Color(cor)
    return s


def caixa(nome, dx, dy, dz, cx, cy, z0, cor):
    return rotulo(bd.Pos(cx, cy, z0 + dz / 2) * bd.Box(dx, dy, dz), nome, cor)


def eixo(a, r):
    return r * math.sin(math.radians(a)), r * math.cos(math.radians(a))


def cilindros(pontos, d, z0, h):
    """União de cilindros verticais de diâmetro d, de z0 a z0 + h."""
    return [bd.Pos(x, y, z0 + h / 2) * bd.Cylinder(d / 2, h) for x, y in pontos]


def furos_junta():
    return [eixo(a, r) for a in ANGULOS.values() for r in JUNTA_R]


def alivios(lista, z0, h):
    return [bd.Pos(cx, cy, z0 + h / 2) * bd.extrude(bd.RectangleRounded(w, l, 3.0), h / 2, both=True)
            for cx, cy, w, l in lista]


def placa_corpo(nome, z0, esp, extra_furos, recortes):
    """Placa inferior ou de fixação: retângulo central + abas sobre a raiz dos braços."""
    base = bd.Pos((CORPO_X[0] + CORPO_X[1]) / 2, (CORPO_Y[0] + CORPO_Y[1]) / 2, z0 + esp / 2) * bd.Box(
        CORPO_X[1] - CORPO_X[0], CORPO_Y[1] - CORPO_Y[0], esp)
    for a in ANGULOS.values():
        comp = ABA_R[1] - ABA_R[0]
        aba = bd.Pos(0, ABA_R[0] + comp / 2, 0) * bd.Box(ABA_LARG, comp, esp)
        ponta = bd.Pos(0, ABA_R[1], 0) * bd.Cylinder(ABA_LARG / 2, esp)
        base = base + bd.Pos(0, 0, z0 + esp / 2) * bd.Rot(0, 0, -a) * (aba + ponta)
    furos = cilindros(furos_junta() + CALCOS, M3_FURO, z0 - 1, esp + 2) + extra_furos
    for f in furos + alivios(recortes, z0 - 1, esp + 2):
        base = base - f
    return rotulo(base, nome, PRETO)


def braco(nome, a):
    comp = R - BRACO_RAIZ
    corpo = bd.Pos(0, BRACO_RAIZ + comp / 2, 0) * bd.Box(BRACO_LARG, comp, BRACO_ESP)
    corpo = corpo + bd.Pos(0, R, 0) * bd.Cylinder(BRACO_PAD / 2, BRACO_ESP)
    corpo = corpo + bd.Pos(0, BRACO_RAIZ - LINGUETA[1] / 2, 0) * bd.Box(LINGUETA[0], LINGUETA[1], BRACO_ESP)
    for r in ABRACADEIRA_R:
        for sx in (-1, 1):
            corpo = corpo - bd.Pos(sx * ABRACADEIRA[2], r, 0) * bd.Box(ABRACADEIRA[0], ABRACADEIRA[1], BRACO_ESP + 2)
    m = MOTOR_FUROS / 2
    for x, y, d in [(0, r, M3_FURO) for r in JUNTA_R] + [(sx * m, R + sy * m, M2_FURO) for sx in (-1, 1) for sy in (-1, 1)] + [(0, R, EIXO_FURO)]:
        corpo = corpo - bd.Pos(x, y, 0) * bd.Cylinder(d / 2, BRACO_ESP + 2)
    s = bd.Pos(0, 0, Z_BRACO + BRACO_ESP / 2) * bd.Rot(0, 0, -a) * corpo
    return rotulo(s, nome, PRETO)


def batente():
    """Estrela de 4 pontas entre as placas; cada ponta termina na raiz do braço, com entalhe para a lingueta."""
    alcance = BRACO_RAIZ - FOLGA_BATENTE
    corpo = None
    for a in ANGULOS.values():
        ponta = bd.Rot(0, 0, -a) * bd.Pos(0, alcance / 2, 0) * bd.Box(BRACO_LARG, alcance, BRACO_ESP)
        corpo = ponta if corpo is None else corpo + ponta
    for a in ANGULOS.values():
        prof = LINGUETA[1] + FOLGA_BATENTE
        ent = bd.Pos(0, BRACO_RAIZ - LINGUETA[1] - FOLGA_BATENTE + (prof + 1.0) / 2, 0) * bd.Box(
            LINGUETA[0] + 2 * FOLGA_BATENTE, prof + 1.0, BRACO_ESP + 2)
        corpo = corpo - bd.Rot(0, 0, -a) * ent
    corpo = corpo - bd.Cylinder(BATENTE_FURO / 2, BRACO_ESP + 2)
    for x, y in [(sx * CUBE_FUROS / 2, sy * CUBE_FUROS / 2) for sx in (-1, 1) for sy in (-1, 1)]:
        corpo = corpo - bd.Pos(x, y, 0) * bd.Cylinder(M2_FURO / 2, BRACO_ESP + 2)
    return rotulo(bd.Pos(0, 0, Z_BRACO + BRACO_ESP / 2) * corpo, "batente_central", PRETO)


def placa_superior():
    sx, sy = SUP_X[1] - SUP_X[0], SUP_Y[1] - SUP_Y[0]
    p = bd.Pos(sum(SUP_X) / 2, sum(SUP_Y) / 2, Z_SUP + PLACA_SUP / 2) * bd.Box(sx, sy, PLACA_SUP)
    for f in cilindros(ESPACADORES, M3_FURO, Z_SUP - 1, PLACA_SUP + 2) + alivios(ALIVIO_SUP, Z_SUP - 1, PLACA_SUP + 2):
        p = p - f
    for x, y in CINTA_RASGOS:
        p = p - bd.Pos(x, y, Z_SUP + PLACA_SUP / 2) * bd.Box(CINTA_RASGO[0], CINTA_RASGO[1], PLACA_SUP + 2)
    return rotulo(p, "placa_superior", CINZA)


def tubo(nome, x, y, z0, h, cor=(0.75, 0.3, 0.3)):
    s = bd.Pos(x, y, z0 + h / 2) * (bd.Cylinder(ESPACADOR_D / 2, h) - bd.Cylinder(M3_FURO / 2 - 0.1, h))
    return rotulo(s, nome, cor)


def camera_local():
    """Gaiola + lente ao longo de +y, pivô (centro da gaiola) na origem."""
    gaiola = bd.Box(*GAIOLA)
    lente = bd.Pos(0, GAIOLA[1] / 2 + CAM_LENTE_L / 2, 0) * bd.Rot(90, 0, 0) * bd.Cylinder(CAM_LENTE_D / 2, CAM_LENTE_L)
    return gaiola + lente


def camera(incl=CAM_INCL):
    return bd.Pos(*PIVO) * bd.Rot(incl, 0, 0) * camera_local()


def fov(h_graus, v_graus):
    th, tv = math.tan(math.radians(h_graus / 2)), math.tan(math.radians(v_graus / 2))
    z0 = 0.2
    base = bd.Plane.XY.offset(z0) * bd.Rectangle(2 * z0 * th, 2 * z0 * tv)
    topo = bd.Plane.XY.offset(FOV_ALCANCE) * bd.Rectangle(2 * FOV_ALCANCE * th, 2 * FOV_ALCANCE * tv)
    return bd.Pos(*CAM_FRENTE) * bd.Rot(CAM_INCL, 0, 0) * bd.Rot(-90, 0, 0) * bd.loft([base, topo])


def nariz():
    """Base presa no corpo + duas laterais com pivô e rasgo em arco (padrão FPV micro 19 mm)."""
    z_base = Z_FIX + PLACA_FIX
    by = NARIZ_BASE_Y
    base = bd.Pos(0, sum(by) / 2, z_base + NARIZ_BASE_ESP / 2) * bd.Box(35.0, by[1] - by[0], NARIZ_BASE_ESP)
    for x, y in [p for p in CALCOS if p[1] > 0]:
        base = base - bd.Pos(x, y, z_base) * bd.Cylinder(M3_FURO / 2, 10)
    xl = GAIOLA[0] / 2 + 0.5 + LATERAL_ESP / 2
    topo = PIVO[2] + 11.0
    frente = PIVO[1] + 11.0
    lat = []
    for sx in (-1, 1):
        p = bd.Pos(sx * xl, (LATERAL_Y0 + frente) / 2, (z_base + topo) / 2) * bd.Box(LATERAL_ESP, frente - LATERAL_Y0, topo - z_base)
        p = p - bd.Pos(sx * xl, PIVO[1], PIVO[2]) * bd.Rot(0, 90, 0) * bd.Cylinder(M2_FURO / 2, LATERAL_ESP + 2)
        for i in range(0, 51):   # rasgo em arco: trava a 6 mm do pivô, atrás e abaixo, de 0° a 50°
            t = math.radians(INCL_FAIXA[0] + (INCL_FAIXA[1] - INCL_FAIXA[0]) * i / 50)
            y, z = PIVO[1] - TRAVA_R * math.cos(t), PIVO[2] - TRAVA_R * math.sin(t)
            p = p - bd.Pos(sx * xl, y, z) * bd.Rot(0, 90, 0) * bd.Cylinder(M2_FURO / 2, LATERAL_ESP + 2)
        lat.append(p)
    # Recorte na base à frente para a visão inferior (base só sob o corpo).
    return rotulo(base + lat[0] + lat[1], "suporte_nariz", (0.2, 0.2, 0.22))


def solto(s):
    """Cópia sem vínculo com a montagem (o build123d não exporta um filho já montado)."""
    ss = [bd.Solid(x.wrapped) for x in s.solids()]
    return ss[0] if len(ss) == 1 else bd.Compound(ss)


# ------------------------------------------------------------------ montagem
furos_cube = cilindros([(sx * CUBE_FUROS / 2, sy * CUBE_FUROS / 2) for sx in (-1, 1) for sy in (-1, 1)],
                       M2_FURO, Z_FIX - 1, PLACA_FIX + 2)
estrutura = [
    placa_corpo("placa_inferior", 0, PLACA_INF, cilindros([(sx * CUBE_FUROS / 2, sy * CUBE_FUROS / 2) for sx in (-1, 1) for sy in (-1, 1)], M2_FURO, -1, PLACA_INF + 2), ALIVIO_INF),
    batente(),
    *[braco("braco_" + k, a) for k, a in ANGULOS.items()],
    placa_corpo("placa_fixacao", Z_FIX, PLACA_FIX, furos_cube, ALIVIO_FIX),
    placa_superior(),
    nariz(),
]
ferragens = [tubo(f"calco_{i}", x, y, Z_BRACO, BRACO_ESP) for i, (x, y) in enumerate(CALCOS)]
ferragens += [tubo(f"espacador_{i}", x, y, Z_FIX + PLACA_FIX + (NARIZ_BASE_ESP if y > 0 else 0.0),
                   Z_SUP - Z_FIX - PLACA_FIX - (NARIZ_BASE_ESP if y > 0 else 0.0))
              for i, (x, y) in enumerate(ESPACADORES)]
motores, helices = [], []
for k, a in ANGULOS.items():
    x, y = eixo(a, R)
    motores.append(rotulo(bd.Pos(x, y, Z_MOTOR + MOTOR_H / 2) * bd.Cylinder(MOTOR_D / 2, MOTOR_H), "motor_" + k, (0.55, 0.55, 0.6)))
    helices.append(rotulo(bd.Pos(x, y, Z_HELICE + HELICE_ESP / 2) * bd.Cylinder(DISCO / 2, HELICE_ESP), "helice_" + k, (0.3, 0.6, 1.0, 0.35)))
eletronica = [
    caixa("cube_g4", *CUBE, 0, 0, Z_CUBE, (0.1, 0.4, 0.8)),
    caixa("mc800s", *MC800S, 0, 0, Z_MC, (0.1, 0.6, 0.3)),
    caixa("eu2", *EU2, 0, EU2_Y, Z_EU2, (0.7, 0.3, 0.1)),
    caixa("gps", *GPS, 0, GPS_Y, Z_TOPO, (0.9, 0.9, 0.9)),
    rotulo(camera(), "camera", (0.1, 0.1, 0.1)),
]
bateria = [caixa("bateria", *BATERIA, 0, 0, Z_TOPO, (0.8, 0.1, 0.2))]

assembly = bd.Compound(label="spectre", children=[
    bd.Compound(children=estrutura, label="estrutura"), bd.Compound(children=ferragens, label="ferragens"),
    bd.Compound(children=motores + helices, label="propulsao"),
    bd.Compound(children=eletronica, label="eletronica"), bd.Compound(children=bateria, label="bateria")])

for d in ("components", "print", "features", "reviews"):
    (OUT / d).mkdir(parents=True)
bd.export_step(assembly, OUT / "assembly.step")
bd.export_gltf(assembly, OUT / "assembly.glb", binary=True)

# Peças com arquivo próprio: suporte do nariz (impresso), braço fd e placas (corte CNC).
pecas = {s.label: s for s in estrutura}
nz = solto(pecas["suporte_nariz"])
bd.export_step(nz, OUT / "components" / "suporte_nariz.step")
bb = nz.bounding_box()
bd.export_stl(bd.Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * nz,
              OUT / "print" / "suporte_nariz.stl")
for nome in ("braco_fd", "placa_inferior", "placa_fixacao", "placa_superior", "batente_central"):
    bd.export_step(solto(pecas[nome]), OUT / "components" / f"{nome}.step")

# Volumes de verificação do campo de visão (fora da montagem e da BOM).
obst = bd.Compound([solto(s) for s in [*helices, *motores, *[s for s in estrutura if s.label.startswith("braco")]]],
                   label="obstaculos")
bd.export_step(obst, OUT / "features" / "obstaculos_visao.step")
for nome, (h, v) in FOV.items():
    p = fov(h, v)
    p.label = "fov_" + nome
    bd.export_step(p, OUT / "features" / f"fov_{nome}.step")

# Curso da câmera de 0° a 50° (passos de 5°) contra as peças fixas à frente e acima dela.
curso = camera(INCL_FAIXA[0])
for i in range(1, 11):
    curso = curso + camera(INCL_FAIXA[0] + (INCL_FAIXA[1] - INCL_FAIXA[0]) * i / 10)
curso.label = "camera_curso"
bd.export_step(curso, OUT / "features" / "camera_curso.step")
nomes_fixos = {"placa_superior", "placa_fixacao", "mc800s", "cube_g4", "bateria"}
fixos = [s for s in estrutura + eletronica + bateria + ferragens
         if s.label in nomes_fixos or s.label.startswith("espacador") or s.label.startswith("calco")]
bd.export_step(bd.Compound([solto(s) for s in fixos], label="frente_fixa"), OUT / "features" / "frente_fixa.step")

# Massa estimada (volume × densidade típica). Eletrônica, bateria e parafusos não entram.
material = {"placa_inferior": "carbono", "placa_fixacao": "carbono", "placa_superior": "carbono", "batente_central": "carbono",
            "suporte_nariz": "petg", **{"braco_" + k: "carbono" for k in ANGULOS}}
massa = {n: round(pecas[n].volume / 1000 * DENS[m], 2) for n, m in material.items()}
massa_ferr = round(sum(s.volume for s in ferragens) / 1000 * DENS["aluminio"], 2)
(OUT / "reviews" / "massa_estimada.json").write_text(json.dumps({
    "R_mm": R,
    "nivel": "ESTIMATIVA: volume x densidade típica; sem parafusos, porcas, fios nem eletrônica",
    "densidade_g_cm3": DENS, "massa_g": massa,
    "total_estrutura_g": round(sum(massa.values()), 1),
    "espacadores_e_calcos_aluminio_g": massa_ferr,
    "niveis_z_mm": {"braco": Z_BRACO, "fixacao": Z_FIX, "motor": Z_MOTOR, "helice": Z_HELICE,
                     "cube": Z_CUBE, "mc800s": Z_MC, "placa_superior": Z_SUP, "topo": Z_TOPO},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

centros = {}
for g in assembly.children:
    for s in g.children:
        b = s.bounding_box()
        centros[f"{g.label}/{s.label}"] = [round((b.min.X + b.max.X) / 2, 3), round((b.min.Y + b.max.Y) / 2, 3),
                                          round((b.min.Z + b.max.Z) / 2, 3)]
print(json.dumps(centros, indent=1))
