"""Pés de pouso do Spectre (estudo de 29/12/2026, com a opção "--tele" do build).

Uma sela de TPU encaixa no braço, antes do motor, e um anel embaixo dela trabalha de mola. Uma abraçadeira de 2,5 mm passa
por dentro do anel e por cima do braço, onde também segura os fios do motor. Só serve para o pouso: não protege o motor.
Desenho nosso. Coordenadas do braço: d ao longo dele, a partir do parafuso de dentro; z = 0 embaixo do braço."""
import math

import build123d as bd

ALTURA = 12.0                                   # do braço até o chão
D_MEIO, COMP = 72.0, 12.0                       # a parte reta do braço, antes de alargar para o motor
FOLGA, PAREDE, PISO, ABA = 0.15, 1.5, 1.6, 1.0  # aba: morde 1 mm por cima do braço, de cada lado
ANEL_L, ANEL_E = 10.0, 2.4                      # largura e parede do anel
E_TPU = 30.0                                    # MPa, TPU 95A deformando pouco (HIPÓTESE)


def caixa(x0, x1, y0, y1, z0, z1):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(x1 - x0, y1 - y0, z1 - z0)


def pe(perfil, braco_e):
    """perfil: [(d, meia largura)] do braço. Devolve a peça nas coordenadas do braço."""
    def meia(d):
        for (a, wa), (b, wb) in zip(perfil, perfil[1:]):
            if a <= d <= b:
                return wa + (wb - wa) * (d - a) / (b - a)
        raise ValueError(d)
    a, b = D_MEIO - COMP / 2, D_MEIO + COMP / 2

    def faixa(extra, z0, z1, sobra=0.0):
        wa, wb = meia(a) + extra, meia(b) + extra
        f = bd.make_face(bd.Polyline((a - sobra, -wa), (b + sobra, -wb), (b + sobra, wb), (a - sobra, wa), close=True))
        return bd.Pos(0, 0, z0) * bd.extrude(f, z1 - z0, dir=(0, 0, 1))
    topo = braco_e + FOLGA
    s = faixa(FOLGA + PAREDE, -PISO, topo + 1.2) - faixa(FOLGA, 0.0, topo, 1) - faixa(-ABA, topo - 1, topo + 5, 1)
    r = (ALTURA + 1.0) / 2                      # o anel entra no piso da sela e perde 1 mm embaixo, para apoiar numa face plana
    anel = bd.Cylinder(r, ANEL_L) - bd.Cylinder(r - ANEL_E, ANEL_L + 2)
    anel = bd.Pos(D_MEIO, 0, -r) * bd.Rot(90, 0, 0) * anel
    return s + (anel & caixa(0, 200, -50, 50, -ALTURA, -0.3))


def amassa(massa_g, v):
    """Quanto o pé afunda (mm) ao descer a v m/s nos quatro pés: anel fino, 0,149 F R^3 / (E I). ESTIMATIVA."""
    r, i = (ALTURA + 1.0) / 2 - ANEL_E / 2, ANEL_L * ANEL_E ** 3 / 12
    k = E_TPU * i / (0.149 * r ** 3)            # N/mm
    return math.sqrt(massa_g / 1000 * v * v / 4 * 1000 / k), k
