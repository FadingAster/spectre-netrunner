"""Leitura do DXF do JeNo 3/3,5" (WE are FPV, CC BY 4.0) para faces do build123d.

Só lê LINE, ARC, CIRCLE e LWPOLYLINE (com bulge) de uma camada, dentro de uma janela,
e monta as faces fechadas: o maior contorno vira a borda da peça e os demais, furos.
"""
import math
import build123d as bd


def entidades(caminho):
    t = open(caminho, encoding="utf-8", errors="ignore").read().splitlines()
    pares = [(t[i].strip(), t[i + 1].strip()) for i in range(0, len(t) - 1, 2)]
    ents, cur = [], None
    for c, v in pares:
        if c == "0":
            if cur:
                ents.append(cur)
            cur = {"tipo": v, "g": []}
        elif cur is not None:
            cur["g"].append((c, v))
    if cur:
        ents.append(cur)
    return ents


def _v(e, k, n=0):
    vals = [float(v) for c, v in e["g"] if c == k]
    return vals[n] if len(vals) > n else None


def _pontos_polilinha(e):
    """Vértices (x, y, bulge) de uma LWPOLYLINE, na ordem do arquivo."""
    vs = []
    for c, v in e["g"]:
        if c == "10":
            vs.append([float(v), None, 0.0])
        elif c == "20":
            vs[-1][1] = float(v)
        elif c == "42" and vs:
            vs[-1][2] = float(v)
    fechada = int(next((v for c, v in e["g"] if c == "70"), "0")) & 1
    return vs, fechada


def _arco_bulge(a, b, bulge):
    if abs(bulge) < 1e-9:
        return bd.Edge.make_line((a[0], a[1]), (b[0], b[1]))
    dx, dy = b[0] - a[0], b[1] - a[1]
    corda = math.hypot(dx, dy)
    s = bulge * corda / 2      # flecha: positiva = arco anti-horário, meio do arco à direita da corda
    mx, my = (a[0] + b[0]) / 2 + s * dy / corda, (a[1] + b[1]) / 2 - s * dx / corda
    return bd.Edge.make_three_point_arc((a[0], a[1]), (mx, my), (b[0], b[1]))


def _dentro(pts, janela):
    x0, x1, y0, y1 = janela
    return all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in pts)


def arestas(ents, janela, camadas=("Calque1",), origem=(0.0, 0.0), estica=None):
    """estica = (y_corte, dy), em coordenadas locais: o que está acima de y_corte sobe dy.
    Só retas podem cruzar o corte; arco cruzando o corte é erro (ficaria deformado)."""
    ox, oy = origem

    def T(x, y):
        x, y = x - ox, y - oy
        if estica and y > estica[0]:
            y += estica[1]
        return x, y

    def lado(ys):
        if not estica:
            return
        if min(ys) - oy < estica[0] < max(ys) - oy:
            raise ValueError(f"arco cruza o corte y = {estica[0]}")
    saida = []
    for e in ents:
        camada = next((v for c, v in e["g"] if c == "8"), "")
        if camada not in camadas:
            continue
        tipo = e["tipo"]
        if tipo == "LINE":
            a, b = (_v(e, "10"), _v(e, "20")), (_v(e, "11"), _v(e, "21"))
            if _dentro([a, b], janela) and math.dist(a, b) > 1e-6:
                saida.append(bd.Edge.make_line(T(*a), T(*b)))
        elif tipo in ("ARC", "CIRCLE"):
            cx, cy, r = _v(e, "10"), _v(e, "20"), _v(e, "40")
            if not _dentro([(cx - r, cy - r), (cx + r, cy + r)], janela):
                continue
            lado([cy - r, cy + r]) if tipo == "CIRCLE" else None
            if tipo == "ARC":
                a0, a1 = _v(e, "50"), _v(e, "51")
                a1 = a1 if a1 > a0 else a1 + 360
                lado([cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / 32)) for k in range(33)])
            px, py = T(cx, cy)
            pl = bd.Plane.XY.move(bd.Location((px, py, 0)))
            if tipo == "CIRCLE":
                saida.append(bd.Edge.make_circle(r, pl))
            else:
                a0, a1 = _v(e, "50"), _v(e, "51")
                saida.append(bd.Edge.make_circle(r, pl, start_angle=a0, end_angle=a1 if a1 > a0 else a1 + 360))
        elif tipo == "LWPOLYLINE":
            vs, fechada = _pontos_polilinha(e)
            if not _dentro([(x, y) for x, y, _ in vs], janela):
                continue
            seq = vs + ([vs[0]] if fechada else [])
            for p, q in zip(seq, seq[1:]):
                if math.dist(p[:2], q[:2]) > 1e-6:
                    if abs(p[2]) > 1e-9:
                        lado([p[1], q[1]])
                    saida.append(_arco_bulge(T(p[0], p[1]), T(q[0], q[1]), p[2]))
    return saida


def face(ents, janela, camadas=("Calque1",), origem=(0.0, 0.0), tol=1e-3, estica=None):
    """Face da peça: o maior laço fechado é a borda; os laços dentro dele são furos."""
    fios = bd.Wire.combine(arestas(ents, janela, camadas, origem, estica), tol=tol)
    fechados = [w for w in fios if w.is_closed]
    abertos = [w for w in fios if not w.is_closed]
    if abertos:
        raise ValueError(f"{len(abertos)} contorno(s) aberto(s) na janela {janela}")
    fechados.sort(key=lambda w: bd.Face(w).area, reverse=True)
    borda = bd.Face(fechados[0])
    furos = [w for w in fechados[1:] if borda.is_inside(w.bounding_box().center())]
    return bd.Face(fechados[0], furos), len(furos)
