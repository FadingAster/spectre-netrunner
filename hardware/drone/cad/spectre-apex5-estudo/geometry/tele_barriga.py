"""Teleobjetiva do Xiaomi 12 Pro embaixo do drone, olhando para o chão (estudo de 29/12/2026, opção "--tele" do build).

A placa do meio fica 8 mm acima do fundo do frame na parte de trás: a câmera entra nesse vão, inclinada 15 graus para a frente.
Proteção: janela PLANA de 1 mm. Um domo pequeno funcionaria como lente e borraria a imagem de uma câmera com zoom.
Medidas da câmera: lado e flat por foto de loja; altura HIPÓTESE. z = 0 na face de cima da placa de baixo."""
import math

import build123d as bd

Y, Z_TETO, Z_FUNDO = -49.5, 5.5, -2.5          # embaixo do EU2, na furação 20 x 20 da traseira; vão do frame
CAM = (11.0, 11.0, 7.5)                        # envelope; pela foto ela parece ter ~9 mm de lado; altura HIPÓTESE (medir)
CAM_TOPO = Z_TETO - 0.2                        # 0,2 mm de espuma contra a placa
LENTE_R, DIAG = 3.5, 48.5                      # vidro da frente (HIPÓTESE); diagonal de 48 mm equivalentes
FOLGA, PAREDE, DEGRAU = 0.3, 1.6, 0.8
JANELA, JANELA_E, RECUO = 12.4, 1.0, 0.6       # quadrada; policarbonato ou vidro, recuada 0,6 mm
ABERTURA = 10.4
CABO_L, CABO_E = 8.0, 0.3                      # largura medida na foto de cabos prontos de 24 e 34 vias: ~7,8 mm
Y_DESCE = -31.5                                # desce entre a pilha e o EU2 e passa no furo que a placa do meio já tem
Z_BAIXO = 3.4
FUROS = [(sx * 10.0, y) for sx in (-1, 1) for y in (-39.5, -59.5)]


def cx(x0, x1, y0, y1, z0, z1):
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(x1 - x0, y1 - y0, z1 - z0)


def cil(x, y, r, z0, z1):
    return bd.Pos(x, y, (z0 + z1) / 2) * bd.Cylinder(r, z1 - z0)


INCL = 15.0                                    # para a frente: o drone abaixa o nariz para andar, e a câmera fica perto do prumo
_a = math.radians(INCL)
Z_MEIO_CAM = CAM_TOPO - CAM[2] / 2 * math.cos(_a) - CAM[1] / 2 * math.sin(_a)      # a quina da frente encosta no teto do vão
# daqui para baixo, z medido no eixo da câmera, a partir do meio dela
LENTE = -CAM[2] / 2
JAN = LENTE - DEGRAU
FIM = JAN - JANELA_E - RECUO
LADO = JANELA / 2 + 0.1 + PAREDE
Z_FIM = Z_MEIO_CAM + FIM * math.cos(_a) - LADO * math.sin(_a)                      # ponto mais baixo do suporte


def inclina(s):
    return bd.Pos(0, Y, Z_MEIO_CAM) * bd.Rot(INCL, 0, 0) * s


def suporte():
    """TPU: cinta em volta da câmera, degrau com a janela por baixo e uma aba que segura os dois conectores encaixados."""
    m, j = CAM[0] / 2 + FOLGA, JANELA / 2 + 0.1
    s = inclina(cx(-LADO, LADO, -LADO, LADO, FIM, 9.0)) & cx(-50, 50, -100, 0, -50, Z_TETO - 0.05)
    s = s + cx(-13, 13, -62.0, -37.2, Z_TETO - 2.05, Z_TETO - 0.05)
    s = s + (cx(-6.2, 6.2, Y + 6.5, -30.3, 1.4, Z_TETO - 0.05) - cx(-5.0, 5.0, Y + 5.0, -30.0, 2.6, Z_TETO + 1))
    s = s - inclina(cx(-m, m, -m, m, LENTE, 20.0) + cx(-j, j, -j, j, FIM - 5, JAN) + cil(0, 0, ABERTURA / 2, JAN - 1, LENTE + 1))
    s = s - cx(-5.0, 5.0, Y + 3.0, -30.0, 2.6, Z_TETO + 1)
    for x, y in FUROS:
        s = s - cil(x, y, 1.1, 0, Z_TETO + 1)
    return s


def camera():
    s = inclina(bd.Box(*CAM))
    return s + cx(-3.5, 3.5, Y + 4.0, -33.0, 4.35, 4.65) + cx(-4.2, 4.2, -36.0, -33.0, Z_BAIXO + 0.02, 4.7)


def janela():
    a = JANELA / 2
    return inclina(cx(-a, a, -a, a, JAN - JANELA_E, JAN - 0.02))


def cabo(con, z_cel):
    """Fita de 8 mm do conector da placa do celular até o da câmera. O conector fica de lado: a fita sai em x e dobra a 45 graus no meio."""
    x, y = con
    za, zb, m, e = z_cel - 1.3, z_cel - 2.1, CABO_L / 2, CABO_E
    s = cx(x - 1.3, x + 1.3, y - m, y + m, za - 0.01, z_cel - 0.05) + cx(-m, x + 1.3, y - m, y + m, za - e, za)
    s = s + cx(-m, m, y - m, y + m, zb - e, za - e + 0.01) + cx(-m, m, Y_DESCE - e / 2, y + m, zb - e, zb)
    s = s + cx(-m, m, Y_DESCE - e / 2, Y_DESCE + e / 2, Z_BAIXO - e, zb) + cx(-m, m, -36.0, Y_DESCE + e / 2, Z_BAIXO - e, Z_BAIXO)
    linha = abs(x) + (y - Y_DESCE) + (zb - Z_BAIXO) + (za - zb) + (Y_DESCE + 34.5)
    return s, linha


def campo(alcance=150.0, dz=0.0):
    t = math.tan(math.radians(DIAG / 2))
    return bd.Pos(0, 0, dz) * inclina(bd.Pos(0, 0, LENTE) * bd.Rot(180, 0, 0) * bd.Solid.make_cone(LENTE_R, LENTE_R + alcance * t, alcance))
