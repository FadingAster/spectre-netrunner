# Pacote de orçamento do Spectre rev. M (base JeNo 5.1) a partir de uma entrega do plugin.
# Uso no WSL: <runtime>/bin/python fabricacao_jeno51.py <entrega> <STEP original do JeNo 5.1> <pasta de saída>
# Carbono: as 2 placas modificadas saem da entrega (components/); placa do meio, chave e braços são do JeNo 5.1 sem
# mudança e saem do STEP original (mesmos índices do build.py). Impressão: as STL de print/ da entrega.
import math
import shutil
import sys
import textwrap
from pathlib import Path

import build123d as bd
import ezdxf
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages

ENT, JENO, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
TITULO = "Spectre rev. M"
CREDITO = ('Adaptado do JeNo 5.1 v1.6.0 (nochamo e Jérôme "Jéjé FPV", WE are FPV), CC BY 4.0 '
           "(creativecommons.org/licenses/by/4.0). Placas de baixo e de cima modificadas; as outras sem mudança.")
AVISO = "SOMENTE PARA ORÇAMENTO. Não cortar nem imprimir: faltam medidas das peças reais (placa do celular, câmeras)."

SOL = bd.import_step(str(JENO)).solids()
IDX = {"placa_meio": 0, "chave": 1, "braco": 2}         # como no build.py
ESPACADORES = [(-16.5, 51.3), (16.5, 51.3), (-30.0, -3.0), (30.0, -3.0), (-11.5, -69.3), (11.5, -69.3)]
br = lambda v, n=1: f"{v:.{n}f}".replace(".", ",")


def da_entrega(nome):
    return bd.import_step(str(ENT / "components" / f"{nome}.step")).solids()[0]


def do_jeno(nome):
    return bd.Solid(SOL[IDX[nome]].wrapped)


# arquivo, nome, quantidade, espessura, sólido, acabamento (texto), marcas:
#   None, ("ESCAREADO", centros, Ø) definido aqui, ou "modelo:ESCAREADO"/"modelo:REBAIXO" lido do STEP original
PECAS = [
    ("placa_baixo", "Placa de baixo (modificada)", 1, 2.5, da_entrega("placa_baixo"), "bordas lixadas", None),
    ("placa_cima", "Placa de cima (modificada)", 1, 3.0, da_entrega("placa_cima"), "bordas lixadas",
     ("ESCAREADO", ESPACADORES, 6.0)),
    ("placa_meio", "Placa do meio (JeNo 5.1, sem mudança)", 1, 2.5, do_jeno("placa_meio"), "bordas lixadas",
     "modelo:ESCAREADO"),
    ("chave", "Chave central (JeNo 5.1, sem mudança)", 1, 6.0, do_jeno("chave"),
     "chanfro de 1 mm nas bordas, como no desenho original", None),
    ("braco", "Braço (JeNo 5.1, sem mudança)", 4, 6.0, do_jeno("braco"),
     "chanfro de 1 mm nos dois lados, como no STEP e no desenho original", "modelo:REBAIXO"),
]
# Rebaixo da porca de pressão do braço, do desenho original: Ø6,4 com 2,5 mm e Ø4,3 até 4 mm de profundidade.
REBAIXO = ((6.4, 2.5), (4.3, 4.0))
TOTAL_PECAS = sum(p[2] for p in PECAS)
IMPRESSAS = [("nariz", "Nariz das câmeras", 1, "TPU 95A"), ("cauda", "Cauda das antenas", 1, "TPU 95A"),
             ("bandeja", "Bandeja da placa do celular", 1, "PETG"), ("apoio_bandeja_1", "Tubo de apoio da bandeja", 2, "PETG"),
             ("berco_eu2", "Berço do rádio de vídeo", 1, "PETG")]


def fatia(s, z):
    """Face de baixo de uma fatia fina do sólido na altura z."""
    c = s & bd.Box(600, 600, 0.002).moved(bd.Location((0, 0, z)))
    return min(c.faces().filter_by(bd.Axis.Z), key=lambda f: f.center().Z)


def circulos(f):
    return [((e.arc_center.X, e.arc_center.Y), 2 * e.radius) for w in f.inner_wires() for e in w.edges()
            if e.geom_type == bd.GeomType.CIRCLE and e.is_closed]


def contornos(nome, s, esp):
    """Contorno de corte = fatia de maior área (fora de chanfros e rebaixos). Também acha os furos que abrem
    na face de cima ou de baixo (escareado ou rebaixo do modelo). Braço girado para ficar em pé."""
    bb = s.bounding_box()
    if abs(bb.size.Z - esp) > 0.05:
        sys.exit(f"{nome}: espessura {bb.size.Z:.2f} mm, esperado {esp}")
    z0 = bb.min.Z
    if nome == "braco":
        g = fatia(s, z0 + esp / 2)
        ang = min((a / 4 for a in range(0, 720)), key=lambda a: (bd.Rot(0, 0, a) * g).bounding_box().size.X)
        s = bd.Rot(0, 0, ang) * s
    g = max((fatia(s, z0 + esp * t / 20) for t in range(1, 20)), key=lambda f: f.area)
    abre = {}
    for lado, z in (("CIMA", bb.max.Z - 0.01), ("BAIXO", z0 + 0.01)):
        for c, d in circulos(fatia(s, z)):
            base = [d0 for c0, d0 in circulos(g) if math.dist(c, c0) < 0.05]
            if base and d > base[0] + 0.3:
                abre.setdefault(lado, []).append((c, round(d, 1), round(base[0], 2)))
    g = bd.Plane.XY.offset(g.center().Z).to_local_coords(g)
    return [g.outer_wire(), *g.inner_wires()], g.area, s.volume / (g.area * esp), abre


def segmentos(w):
    ss = list(_segmentos(w))
    if len(ss) > 1 and all(s[0] == "A" and math.dist(s[1], ss[0][1]) < 1e-3 and abs(s[2] - ss[0][2]) < 1e-3 for s in ss) \
            and abs(w.length - 2 * math.pi * ss[0][2]) < 1e-2:
        return [("C", ss[0][1], ss[0][2])]
    return ss


def _segmentos(w):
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
        else:                                   # curva livre (contorno do JeNo): polilinha fina
            pts = [e.position_at(t / 40) for t in range(41)]
            for p, q in zip(pts, pts[1:]):
                yield ("L", (p.X, p.Y), (q.X, q.Y))


def novo_dxf():
    d = ezdxf.new("R2010", units=4)
    d.header["$MEASUREMENT"] = 1
    for nome, cor in (("CORTE", 7), ("ESCAREADO", 1), ("REBAIXO", 3), ("TEXTO", 5)):
        d.layers.add(nome, color=cor)
    return d


def desenha(msp, fios, marcas, dx=0.0, dy=0.0):
    for w in fios:
        for s in segmentos(w):
            if s[0] == "L":
                msp.add_line((s[1][0] + dx, s[1][1] + dy), (s[2][0] + dx, s[2][1] + dy), dxfattribs={"layer": "CORTE"})
            elif s[0] == "C":
                msp.add_circle((s[1][0] + dx, s[1][1] + dy), s[2], dxfattribs={"layer": "CORTE"})
            else:
                msp.add_arc((s[1][0] + dx, s[1][1] + dy), s[2], s[3], s[4], dxfattribs={"layer": "CORTE"})
    for camada, (x, y), d in marcas:
        msp.add_circle((x + dx, y + dy), d / 2, dxfattribs={"layer": camada})


def grupos(lst):
    g = {}
    for _, d, d0 in lst:
        g[(d0, d)] = g.get((d0, d), 0) + 1
    return sorted(g.items(), key=lambda kv: -kv[0][0])


for d in ("dxf", "step", "stl"):
    shutil.rmtree(OUT / d, ignore_errors=True)
    (OUT / d).mkdir(parents=True)

dados, prancha, px = [], novo_dxf(), 0.0
for arq, nome, qtd, esp, sol, acab, esp_marcas in PECAS:
    fios, area, cheio, abre = contornos(arq, sol, esp)
    bb = bd.Compound(children=[bd.Face(fios[0])]).bounding_box()
    furos = [(s[1], 2 * s[2]) for w in fios[1:] for s in segmentos(w) if s[0] == "C"]
    marcas, txt = [], ""
    if isinstance(esp_marcas, tuple):              # escareado definido aqui: confere que cada centro tem furo
        camada, cs, d = esp_marcas
        lst = []
        for c in cs:
            f = [f for f in furos if math.dist(c, f[0]) < 0.15]
            if not f:
                sys.exit(f"{arq}: escareado sem furo em {c}")
            lst.append((c, d, round(f[0][1], 2)))
        abre = {"CIMA": lst}
    elif esp_marcas is None and abre:
        sys.exit(f"{arq}: o modelo tem furos escareados ou rebaixados que o pacote não descreve: {abre}")
    if esp_marcas:
        camada = esp_marcas[0] if isinstance(esp_marcas, tuple) else esp_marcas.split(":")[1]
        partes = []
        for lado, lst in abre.items():
            if camada == "ESCAREADO":
                marcas += [(camada, c, d) for c, d, _ in lst]
                partes += [f"{n} furo{'s' if n > 1 else ''} Ø{br(d0)} escareado{'s' if n > 1 else ''} a 90° até Ø{br(d)}"
                           for (d0, d), n in grupos(lst)]
            else:
                marcas += [(camada, c, d) for c, _, _ in lst for d, _ in REBAIXO]
                partes += [f"{len(lst)} furo Ø{br(lst[0][2])} com rebaixo Ø{br(REBAIXO[0][0])} × {br(REBAIXO[0][1])} mm e "
                           f"Ø{br(REBAIXO[1][0])} até {br(REBAIXO[1][1])} mm de fundo (porca de pressão)"]
            txt = f"{' e '.join(partes)}, na face de {lado}"
    raios = [s[2] for w in fios for s in segmentos(w) if s[0] == "A"]
    base = f"{arq}_{br(esp).replace(',0', '').replace(',', 'p')}mm_x{qtd}"
    print(base, "|", txt or "sem escareado nem rebaixo")
    dx = novo_dxf()
    desenha(dx.modelspace(), fios, marcas)
    dx.saveas(OUT / "dxf" / f"{base}.dxf")
    bd.export_step(sol, str(OUT / "step" / f"{base}.step"))
    for _ in range(qtd):
        desenha(prancha.modelspace(), fios, marcas, px - bb.min.X, -bb.min.Y)
        prancha.modelspace().add_text(f"{nome.split(' (')[0]} {br(esp)} mm", height=2.5, dxfattribs={"layer": "TEXTO"}).set_placement((px, -6))
        px += max(bb.size.X, 44) + 8
    dados.append(dict(arq=base, nome=nome, qtd=qtd, esp=esp, marcas=marcas, txt=txt, acab=acab, fios=fios, area=area, bb=bb,
                      furos=furos, corte=sum(w.length for w in fios), rmin=min(raios) if raios else None,
                      vazados=len(fios) - 1, cheio=cheio))
prancha.saveas(OUT / "dxf" / "todas_as_pecas.dxf")

# Um arquivo por espessura com todas as cópias (para sites que cotam por arquivo, quantidade 1). Só a camada CORTE.
POR_ESP = OUT / "dxf" / "por_espessura"
POR_ESP.mkdir()
for esp in sorted({p["esp"] for p in dados}):
    doc, x, n, nf = novo_dxf(), 0.0, 0, 0
    for p in (p for p in dados if p["esp"] == esp):
        for _ in range(p["qtd"]):
            desenha(doc.modelspace(), p["fios"], [], x - p["bb"].min.X, -p["bb"].min.Y)   # só CORTE: site automático corta toda linha
            x += p["bb"].size.X + 10
            n += 1
            nf += len(p["furos"])
    arq = POR_ESP / f"espessura_{br(esp).replace(',0', '').replace(',', 'p')}mm_{n}_pecas.dxf"
    doc.saveas(arq)
    lido = len(ezdxf.readfile(arq).modelspace().query('CIRCLE[layer=="CORTE"]'))
    if lido != nf:
        sys.exit(f"{arq.name}: {lido} furos no DXF, esperado {nf}")
    print("ok  ", arq.name, f"largura {x - 10:.1f} mm,", nf, "furos redondos")
for arq, *_ in IMPRESSAS:
    shutil.copy(ENT / "print" / f"{arq}.stl", OUT / "stl" / f"{arq}.stl")

# Conferência: relê cada DXF, compara caixa e furos e procura contorno aberto
from ezdxf import bbox  # noqa: E402
for p in dados:
    ms = ezdxf.readfile(OUT / "dxf" / f"{p['arq']}.dxf").modelspace()
    b = bbox.extents(ms.query('*[layer=="CORTE"]'), fast=False)
    n = len(ms.query('CIRCLE[layer=="CORTE"]'))
    ok = abs(b.size.x - p["bb"].size.X) < 0.05 and abs(b.size.y - p["bb"].size.Y) < 0.05 and n == len(p["furos"])
    pontas = []
    for e in ms.query('LINE ARC[layer=="CORTE"]'):
        pontas += [e.dxf.start, e.dxf.end] if e.dxftype() == "LINE" else [e.start_point, e.end_point]
    viz = [sorted(math.hypot(a.x - c.x, a.y - c.y) for j, c in enumerate(pontas) if j != i)[:1] for i, a in enumerate(pontas)]
    folga = max((v[0] for v in viz), default=0)
    print(("ok  " if ok and folga < 0.02 else "ERRO"), p["arq"], f"{b.size.x:.2f} x {b.size.y:.2f} mm", n, "furos redondos,",
          p["vazados"], "recortes, abertura máx.", f"{folga:.4f}", "mm, volume/placa cheia", f"{p['cheio']:.3f}")
    if not ok or folga > 0.02:
        sys.exit("DXF diferente do modelo ou contorno aberto")

# ------------------------------------------------------------------ PDF A4, peças em escala 1:1
MM = 1 / 25.4


def pagina(titulo, n, total):
    fig = plt.figure(figsize=(210 * MM, 297 * MM))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 210); ax.set_ylim(0, 297); ax.axis("off")
    ax.text(15, 282, titulo, fontsize=15, weight="bold")
    ax.text(195, 282, f"{TITULO} · {n}/{total}", fontsize=8, ha="right")
    ax.plot([15, 195], [278, 278], color="black", lw=.8)
    ax.text(15, 13, AVISO, fontsize=7.5, weight="bold", color="#b00020")
    ax.text(15, 8, CREDITO, fontsize=5.5, color="#444")
    return fig, ax


def cota(ax, a, b, txt, vert=False):
    ax.annotate("", a, b, arrowprops=dict(arrowstyle="<->", lw=.6, shrinkA=0, shrinkB=0))
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    ax.text(m[0] - 1.5 if vert else m[0], m[1] if vert else m[1] + 1.2, txt, fontsize=8, rotation=90 if vert else 0,
            ha="right" if vert else "center", va="center" if vert else "bottom")


TOTAL = len(dados) + 2
with PdfPages(OUT / "desenhos-1-para-1.pdf") as pdf:
    fig, ax = pagina("Orçamento: corte CNC em fibra de carbono", 1, TOTAL)
    y = 268
    for t in (f"Frame de drone FPV de 5 polegadas. Um jogo completo tem {TOTAL_PECAS} peças planas.",
              "Material: placa de fibra de carbono 3K (twill ou lisa), acabamento fosco ou acetinado.",
              "Processo: fresamento CNC. Medidas em milímetros. Tolerância desejada: ±0,1 mm."):
        ax.text(15, y, t, fontsize=10); y -= 6
    y -= 5
    cols = [(15, "Peça"), (88, "Qtd."), (100, "Espessura"), (122, "Tamanho"), (152, "Corte por peça")]
    for x, t in cols:
        ax.text(x, y, t, fontsize=9, weight="bold")
    ax.plot([15, 195], [y - 2, y - 2], color="black", lw=.6); y -= 8
    for p in dados:
        vals = [p["nome"], str(p["qtd"]), f"{br(p['esp'])} mm", f"{br(p['bb'].size.X)} × {br(p['bb'].size.Y)}", f"{br(p['corte'] / 1000, 2)} m"]
        for (x, _), t in zip(cols, vals):
            ax.text(x, y, t, fontsize=8.5)
        y -= 6.5
    y -= 4
    ax.text(15, y, "Acabamento", fontsize=11, weight="bold"); y -= 6.5
    for p in dados:
        for k, t in enumerate(textwrap.wrap(f"• {p['nome'].split(' (')[0]}: " + "; ".join(x for x in (p["txt"], p["acab"]) if x) + ".", 118)):
            ax.text(18 if k == 0 else 20, y, t, fontsize=7.5); y -= 4.3
    ax.text(18, y, "• Os rebaixos decorativos de 0,5 mm do desenho original do JeNo não são necessários.", fontsize=7.5); y -= 8
    ax.text(15, y, "Favor cotar", fontsize=11, weight="bold"); y -= 7
    for t in (f"1. Um jogo completo ({TOTAL_PECAS} peças).",
              "2. Um jogo completo mais 4 braços de reserva.",
              "3. Se houver diferença, o preço sem escareados, chanfros e rebaixo da porca.",
              "4. Frete, prazo e pedido mínimo."):
        ax.text(18, y, t, fontsize=10); y -= 6
    y -= 4
    ax.text(15, y, "Perguntas para o fornecedor", fontsize=11, weight="bold"); y -= 7
    rm = min(p["rmin"] for p in dados if p["rmin"])
    for t in (f"• O menor raio dos desenhos é {br(rm, 2)} mm. Qual é a menor fresa que vocês usam?",
              "• Vocês têm placa de 2,5, 3 e 6 mm?",
              "• Vocês aceitam DXF em milímetros? Camadas: CORTE, ESCAREADO e REBAIXO (só nos braços).",
              "• Placa do meio, chave e braços são do JeNo 5.1 original: github.com/WE-are-FPV/JeNo-5.1"):
        ax.text(18, y, t, fontsize=9.5); y -= 6
    ax.text(15, 22, "Nas próximas páginas as peças estão em escala 1:1. Imprima em A4 a 100%, sem ajustar à página.", fontsize=9)
    pdf.savefig(fig); plt.close(fig)
    for i, p in enumerate(dados):
        fig, ax = pagina(p["nome"], i + 2, TOTAL)
        ax.text(15, 271, f"Quantidade: {p['qtd']}    Espessura: {br(p['esp'])} mm    Arquivo: dxf/{p['arq']}.dxf", fontsize=10)
        yy = 265
        for t in textwrap.wrap((("Em vermelho: " + p["txt"] + ". ") if p["txt"] else "") + "Acabamento: " + p["acab"] + ".", 120):
            ax.text(15, yy, t, fontsize=7.5, color="#b00020" if p["txt"] else "black"); yy -= 4.3
        bb = p["bb"]
        ox, oy = 70 - (bb.min.X + bb.max.X) / 2, 145 - (bb.min.Y + bb.max.Y) / 2
        for w in p["fios"]:
            for e in w.edges():
                k = 2 if e.geom_type == bd.GeomType.LINE else 60
                pts = [e.position_at(t / (k - 1)) for t in range(k)]
                ax.plot([v.X + ox for v in pts], [v.Y + oy for v in pts], color="black", lw=.6)
        for _, (x, yy), d in p["marcas"]:
            ax.add_patch(plt.Circle((x + ox, yy + oy), d / 2, fill=False, color="#b00020", lw=.7))
        x0, x1, y0, y1 = bb.min.X + ox, bb.max.X + ox, bb.min.Y + oy, bb.max.Y + oy
        for x in (x0, x1): ax.plot([x, x], [y1 + 1, y1 + 8], color="gray", lw=.4)
        for yy in (y0, y1): ax.plot([x0 - 8, x0 - 1], [yy, yy], color="gray", lw=.4)
        cota(ax, (x0, y1 + 7), (x1, y1 + 7), br(bb.size.X, 2))
        cota(ax, (x0 - 7, y0), (x0 - 7, y1), br(bb.size.Y, 2), True)
        ax.text(140, 235, "Furos redondos", fontsize=10, weight="bold")
        ax.text(140, 229, "Ø (mm)", fontsize=8, weight="bold"); ax.text(160, 229, "Quantidade", fontsize=8, weight="bold")
        ds = {}
        for _, d in p["furos"]: ds[round(d, 1)] = ds.get(round(d, 1), 0) + 1
        yy = 223
        for d, n in sorted(ds.items()):
            ax.text(140, yy, br(d), fontsize=9); ax.text(160, yy, str(n), fontsize=9); yy -= 5.5
        ax.text(140, yy - 4, f"Outros recortes: {p['vazados'] - len(p['furos'])}", fontsize=9)
        ax.text(140, yy - 10, f"Menor raio: {br(p['rmin'], 2)} mm" if p["rmin"] else "", fontsize=9)
        ax.plot([140, 190], [40, 40], color="black", lw=1.2)
        for x in (140, 190): ax.plot([x, x], [38.5, 41.5], color="black", lw=1.2)
        ax.text(165, 34, "confira: esta barra mede 50 mm", fontsize=8, ha="center")
        pdf.savefig(fig); plt.close(fig)
    fig, ax = pagina("Orçamento: impressão 3D", TOTAL, TOTAL)
    y = 268
    for t in ("TPU 95A azul-escuro; PETG com cor a combinar. Arquivos STL em milímetros, na pasta stl/.",
              "Sugestão: 3 paredes, 30 a 40% de preenchimento; a bandeja e os tubos podem ser 100%."):
        ax.text(15, y, t, fontsize=10); y -= 6
    y -= 5
    for x, t in ((15, "Peça"), (95, "Qtd."), (110, "Material"), (140, "Tamanho (mm)")):
        ax.text(x, y, t, fontsize=9, weight="bold")
    ax.plot([15, 195], [y - 2, y - 2], color="black", lw=.6); y -= 8
    for arq, nome, qtd, mat in IMPRESSAS:
        b = bd.import_step(str(ENT / "components" / f"{arq}.step")).bounding_box()
        for x, t in ((15, f"{nome} ({arq}.stl)"), (95, str(qtd)), (110, mat), (140, f"{br(b.size.X)} × {br(b.size.Y)} × {br(b.size.Z)}")):
            ax.text(x, y, t, fontsize=8.5)
        y -= 6.5
    y -= 5
    ax.text(15, y, "Favor cotar as peças juntas, com frete e prazo.", fontsize=10)
    pdf.savefig(fig); plt.close(fig)
print("pacote em", OUT)
