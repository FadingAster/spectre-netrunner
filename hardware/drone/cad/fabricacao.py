# Pacote de orçamento/fabricação das peças de carbono a partir de uma entrega do plugin (rev. J em diante).
# Uso no WSL: <runtime>/bin/python fabricacao.py <entrega> <pasta de saída> ["Spectre rev. K"]
# Gera: dxf/ (uma peça por arquivo e uma prancha com todas), step/, stl/ e o PDF em escala 1:1.
import math
import shutil
import sys
from pathlib import Path

import build123d as bd
import ezdxf
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages

ENT, OUT = Path(sys.argv[1]), Path(sys.argv[2])
TITULO = sys.argv[3] if len(sys.argv) > 3 else "Spectre"
CREDITO = ('Adaptado do JeNo 3/3,5" v1.2.1 (nochamo e Jérôme "Jéjé FPV", WE are FPV), CC BY 4.0 '
           "(creativecommons.org/licenses/by/4.0). Com modificações.")
AVISO = "SOMENTE PARA ORÇAMENTO. Não cortar: faltam medidas das peças reais."

# Escareados: centros dos furos a escarear, em coordenadas da montagem (x, y).
CY = 2.77
M3_TOPO = [(sx * x, y) for sx in (-1, 1) for x, y in ((6.6, 34.32), (13.83, -19.3), (8.62, -57.47))]
M2_CUBE = [(sx * 13.0, CY + sy * 13.0) for sx in (-1, 1) for sy in (-1, 1)]
# arquivo STEP, nome, quantidade, espessura, (centros, Ø do escareado, texto)
PECAS = [
    ("placa_inferior", "Placa inferior", 1, 2.0, None),
    ("placa_meio", "Placa do meio", 1, 2.0, (M2_CUBE, 4.2, "4 furos Ø2,2 escareados a 90° até Ø4,2, na face de BAIXO (parafuso M2)")),
    ("placa_superior", "Placa superior", 1, 2.0, (M3_TOPO, 6.0, "6 furos M3 escareados a 90° até Ø6,0, na face de CIMA")),
    ("lateral_cam_d", "Lateral da câmera", 2, 2.5, None),
    ("chave", "Chave central", 1, 3.0, None),
    ("braco_fd", "Braço", 4, 4.0, None),
]
PECAS = [p for p in PECAS if (ENT / "components" / f"{p[0]}.step").exists()]   # a rev. K não tem laterais da câmera
TOTAL_PECAS = sum(p[2] for p in PECAS)
ESPESSURAS = sorted({p[3] for p in PECAS})
br = lambda v, n=1: f"{v:.{n}f}".replace(".", ",")


def contornos(arq, esp):
    """Contorno externo e furos da face maior, no plano XY. Confere espessura e volume da peça."""
    s = bd.import_step(str(ENT / "components" / f"{arq}.step"))
    s = s.solids()[0]
    f = s.faces().sort_by(bd.SortBy.AREA)[-1]
    if abs(s.volume - f.area * esp) > 1e-3 * s.volume:
        sys.exit(f"{arq}: não é uma placa plana de {esp} mm")
    n = f.normal_at()
    if abs(n.Z) > 0.9:                       # placas e braços: coordenadas da montagem, vista de cima
        pl = bd.Plane.XY.offset(f.center().Z)
    else:                                    # laterais da câmera: frente à direita, cima em cima
        pl = bd.Plane(origin=f.center(), x_dir=(0, 1, 0), z_dir=(1, 0, 0))
    g = pl.to_local_coords(f)
    if arq.startswith("braco"):              # braço na vertical
        ang = math.degrees(math.atan2(20.23, 14.79))
        g = bd.Rot(0, 0, ang) * bd.Pos(0, -CY, 0) * g
    return [g.outer_wire(), *g.inner_wires()], g.area


def segmentos(w):
    """Segmentos do contorno; um círculo partido em arcos volta a ser um círculo só."""
    ss = list(_segmentos(w))
    if len(ss) > 1 and all(s[0] == "A" and math.dist(s[1], ss[0][1]) < 1e-3 and abs(s[2] - ss[0][2]) < 1e-3 for s in ss) \
            and abs(w.length - 2 * math.pi * ss[0][2]) < 1e-2:
        return [("C", ss[0][1], ss[0][2])]
    return ss


def _segmentos(w):
    """Retas, arcos e círculos exatos de um contorno: ('L', a, b), ('C', c, r) ou ('A', c, r, a0, a1)."""
    for e in w.edges():
        tp = e.geom_type
        if tp == bd.GeomType.LINE:
            a, b = e.position_at(0), e.position_at(1)
            yield ("L", (a.X, a.Y), (b.X, b.Y))
        elif tp == bd.GeomType.CIRCLE:
            c, r = e.arc_center, e.radius
            if e.is_closed:
                yield ("C", (c.X, c.Y), r)
            else:
                a, m, b = (math.degrees(math.atan2(p.Y - c.Y, p.X - c.X)) % 360 for p in (e.position_at(t) for t in (0, .5, 1)))
                if (m - a) % 360 > (b - a) % 360:
                    a, b = b, a
                yield ("A", (c.X, c.Y), r, a, b)
        else:
            sys.exit(f"curva não suportada no DXF: {tp}")


def novo_dxf():
    d = ezdxf.new("R2010", units=4)
    d.header["$MEASUREMENT"] = 1
    for nome, cor in (("CORTE", 7), ("ESCAREADO", 1), ("TEXTO", 5)):
        d.layers.add(nome, color=cor)
    return d


def desenha(msp, fios, esc, dx=0.0, dy=0.0):
    for w in fios:
        for s in segmentos(w):
            if s[0] == "L":
                msp.add_line((s[1][0] + dx, s[1][1] + dy), (s[2][0] + dx, s[2][1] + dy), dxfattribs={"layer": "CORTE"})
            elif s[0] == "C":
                msp.add_circle((s[1][0] + dx, s[1][1] + dy), s[2], dxfattribs={"layer": "CORTE"})
            else:
                msp.add_arc((s[1][0] + dx, s[1][1] + dy), s[2], s[3], s[4], dxfattribs={"layer": "CORTE"})
    if esc:
        for x, y in esc[0]:
            msp.add_circle((x + dx, y + dy), esc[1] / 2, dxfattribs={"layer": "ESCAREADO"})


for d in ("dxf", "step", "stl"):
    shutil.rmtree(OUT / d, ignore_errors=True)
    (OUT / d).mkdir(parents=True)

dados, prancha, px = [], novo_dxf(), 0.0
for arq, nome, qtd, esp, esc in PECAS:
    fios, area = contornos(arq, esp)
    bb = bd.Compound(children=[bd.Face(fios[0])]).bounding_box()
    furos = [(s[1], 2 * s[2]) for w in fios[1:] for s in segmentos(w) if s[0] == "C"]
    if esc:
        for c in esc[0]:
            if not any(math.dist(c, f) < 0.15 for f, _ in furos):
                sys.exit(f"{arq}: escareado sem furo em {c}")
    raios = [s[2] for w in fios for s in segmentos(w) if s[0] == "A"]
    base = f"{arq.replace('_fd', '').replace('_d', '')}_{br(esp).replace(',0', '').replace(',', 'p')}mm_x{qtd}"
    dx = novo_dxf()
    desenha(dx.modelspace(), fios, esc)
    dx.saveas(OUT / "dxf" / f"{base}.dxf")
    shutil.copy(ENT / "components" / f"{arq}.step", OUT / "step" / f"{base}.step")
    for _ in range(qtd):
        desenha(prancha.modelspace(), fios, esc, px - bb.min.X, -bb.min.Y)
        prancha.modelspace().add_text(f"{nome} {br(esp)} mm", height=2.5, dxfattribs={"layer": "TEXTO"}).set_placement((px, -6))
        px += max(bb.size.X, 34) + 8
    dados.append(dict(arq=base, nome=nome, qtd=qtd, esp=esp, esc=esc, fios=fios, area=area, bb=bb, furos=furos,
                      corte=sum(w.length for w in fios), rmin=min(raios) if raios else None, vazados=len(fios) - 1))
prancha.saveas(OUT / "dxf" / "todas_as_pecas.dxf")
for s in (ENT / "print").glob("*.stl"):
    shutil.copy(s, OUT / "stl" / s.name)

# Conferência: relê cada DXF e compara a caixa e os círculos com o modelo
from ezdxf import bbox  # noqa: E402
for p in dados:
    d = ezdxf.readfile(OUT / "dxf" / f"{p['arq']}.dxf")
    ms = d.modelspace()
    b = bbox.extents(ms.query('*[layer=="CORTE"]'), fast=False)
    n = len(ms.query('CIRCLE[layer=="CORTE"]'))
    ok = abs(b.size.x - p["bb"].size.X) < 0.02 and abs(b.size.y - p["bb"].size.Y) < 0.02 and n == len(p["furos"])
    print(("ok  " if ok else "ERRO"), p["arq"], f"{b.size.x:.2f} x {b.size.y:.2f} mm", n, "furos redondos,", p["vazados"], "vazados no total, raio mín.",
          None if p["rmin"] is None else round(p["rmin"], 2), "corte/un", round(p["corte"]), "mm")
    # contornos fechados: cada ponta de reta ou arco encontra exatamente uma outra ponta
    pontas = []
    for e in ms.query('LINE ARC[layer=="CORTE"]'):
        pontas += [e.dxf.start, e.dxf.end] if e.dxftype() == "LINE" else [e.start_point, e.end_point]
    viz = [sorted(math.hypot(a.x - b.x, a.y - b.y) for j, b in enumerate(pontas) if j != i)[:2] for i, a in enumerate(pontas)]
    folga = max((v[0] for v in viz), default=0)
    print("     maior abertura entre pontas:", f"{folga:.4f} mm")
    if folga > 0.02 or any(v[1] < 0.02 for v in viz):
        sys.exit("contorno aberto ou com pontas repetidas")
    if not ok:
        sys.exit("DXF diferente do modelo")

# ------------------------------------------------------------------ PDF A4, peças em escala 1:1
MM = 1 / 25.4


def pagina(titulo, n, total):
    fig = plt.figure(figsize=(210 * MM, 297 * MM))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 210); ax.set_ylim(0, 297); ax.axis("off")
    ax.text(15, 282, titulo, fontsize=15, weight="bold")
    ax.text(195, 282, f"{TITULO} · {n}/{total}", fontsize=8, ha="right")
    ax.plot([15, 195], [278, 278], color="black", lw=.8)
    ax.text(15, 13, AVISO, fontsize=8, weight="bold", color="#b00020")
    ax.text(15, 8, CREDITO, fontsize=5.5, color="#444")
    return fig, ax


def cota(ax, a, b, txt, vert=False):
    ax.annotate("", a, b, arrowprops=dict(arrowstyle="<->", lw=.6, shrinkA=0, shrinkB=0))
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    ax.text(m[0] - 1.5 if vert else m[0], m[1] if vert else m[1] + 1.2, txt, fontsize=8, rotation=90 if vert else 0,
            ha="right" if vert else "center", va="center" if vert else "bottom")


TOTAL = len(dados) + 1
with PdfPages(OUT / "desenhos-1-para-1.pdf") as pdf:
    fig, ax = pagina("Orçamento: corte CNC em fibra de carbono", 1, TOTAL)
    y = 268
    for t in (f"Frame de drone FPV de 3,5 polegadas. Um jogo completo tem {TOTAL_PECAS} peças planas.",
              "Material: placa de fibra de carbono 3K (twill ou lisa), acabamento fosco ou acetinado.",
              "Processo: fresamento CNC. Medidas em milímetros. Tolerância desejada: ±0,1 mm."):
        ax.text(15, y, t, fontsize=10); y -= 6
    y -= 5
    cols = [(15, "Peça"), (62, "Qtd."), (76, "Espessura"), (100, "Tamanho"), (132, "Corte por peça"), (162, "Escareado")]
    for x, t in cols:
        ax.text(x, y, t, fontsize=9, weight="bold")
    ax.plot([15, 195], [y - 2, y - 2], color="black", lw=.6); y -= 8
    for p in dados:
        vals = [p["nome"], str(p["qtd"]), f"{br(p['esp'])} mm", f"{br(p['bb'].size.X)} × {br(p['bb'].size.Y)}",
                f"{br(p['corte'] / 1000, 2)} m", f"{len(p['esc'][0])} furos" if p["esc"] else "não"]
        for (x, _), t in zip(cols, vals):
            ax.text(x, y, t, fontsize=9)
        y -= 6.5
    y -= 5
    ax.text(15, y, "Favor cotar", fontsize=11, weight="bold"); y -= 7
    for t in (f"1. Um jogo completo ({TOTAL_PECAS} peças).",
              "2. Um jogo completo mais 4 braços de reserva.",
              "3. Se houver diferença, o preço sem os escareados.",
              "4. Frete, prazo e pedido mínimo."):
        ax.text(18, y, t, fontsize=10); y -= 6
    y -= 5
    ax.text(15, y, "Perguntas para o fornecedor", fontsize=11, weight="bold"); y -= 7
    rm = min(p["rmin"] for p in dados if p["rmin"])
    for t in (f"• O menor raio dos desenhos é {br(rm, 2)} mm. Qual é a menor fresa que vocês usam?",
              f"• Vocês têm todas as espessuras: {', '.join(br(e) for e in ESPESSURAS[:-1])} e {br(ESPESSURAS[-1])} mm?",
              "• As bordas vêm lixadas ou com leve chanfro?",
              "• Vocês aceitam DXF em milímetros? As camadas são CORTE e ESCAREADO."):
        ax.text(18, y, t, fontsize=10); y -= 6
    y -= 5
    ax.text(15, y, "Nas próximas páginas as peças estão em escala 1:1. Imprima em A4 a 100%, sem ajustar à página.", fontsize=9)
    pdf.savefig(fig); plt.close(fig)
    for i, p in enumerate(dados):
        fig, ax = pagina(p["nome"], i + 2, TOTAL)
        ax.text(15, 271, f"Quantidade: {p['qtd']}    Espessura: {br(p['esp'])} mm    Arquivo: dxf/{p['arq']}.dxf", fontsize=10)
        if p["esc"]:
            ax.text(15, 265, "Escareado (vermelho): " + p["esc"][2] + ".", fontsize=9, color="#b00020")
        bb = p["bb"]
        ox, oy = 75 - (bb.min.X + bb.max.X) / 2, 150 - (bb.min.Y + bb.max.Y) / 2
        for w in p["fios"]:
            for e in w.edges():
                k = 2 if e.geom_type == bd.GeomType.LINE else 60
                pts = [e.position_at(t / (k - 1)) for t in range(k)]
                ax.plot([v.X + ox for v in pts], [v.Y + oy for v in pts], color="black", lw=.7)
        if p["esc"]:
            for x, yy in p["esc"][0]:
                ax.add_patch(plt.Circle((x + ox, yy + oy), p["esc"][1] / 2, fill=False, color="#b00020", lw=.7))
        x0, x1, y0, y1 = bb.min.X + ox, bb.max.X + ox, bb.min.Y + oy, bb.max.Y + oy
        for x in (x0, x1): ax.plot([x, x], [y1 + 1, y1 + 8], color="gray", lw=.4)
        for yy in (y0, y1): ax.plot([x0 - 8, x0 - 1], [yy, yy], color="gray", lw=.4)
        cota(ax, (x0, y1 + 7), (x1, y1 + 7), br(bb.size.X, 2))
        cota(ax, (x0 - 7, y0), (x0 - 7, y1), br(bb.size.Y, 2), True)
        ax.text(128, 235, "Furos redondos", fontsize=10, weight="bold")
        ax.text(128, 229, "Ø (mm)", fontsize=8, weight="bold"); ax.text(145, 229, "Quantidade", fontsize=8, weight="bold")
        ds = {}
        for _, d in p["furos"]: ds[round(d, 1)] = ds.get(round(d, 1), 0) + 1
        yy = 223
        for d, n in sorted(ds.items()):
            ax.text(128, yy, br(d), fontsize=9); ax.text(145, yy, str(n), fontsize=9); yy -= 5.5
        if not ds:
            ax.text(128, yy, "nenhum", fontsize=9); yy -= 5.5
        ax.text(128, yy - 4, f"Outros recortes internos: {p['vazados'] - len(p['furos'])}", fontsize=9)
        ax.text(128, yy - 10, f"Menor raio: {br(p['rmin'], 2)} mm" if p["rmin"] else "", fontsize=9)
        ax.plot([128, 178], [40, 40], color="black", lw=1.2)
        for x in (128, 178): ax.plot([x, x], [38.5, 41.5], color="black", lw=1.2)
        ax.text(153, 34, "confira: esta barra mede 50 mm", fontsize=8, ha="center")
        pdf.savefig(fig)
        plt.close(fig)
