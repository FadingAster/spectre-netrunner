# Planta (vista de cima) das placas, braços, espaçadores e discos das hélices de uma entrega do plugin.
# Uso no WSL: <runtime>/bin/python planta_png.py <entrega>/assembly.step <saida.png> ["título"]
import sys, build123d as bd
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
a = bd.import_step(src)
def walk(s, path=""):
    for c in getattr(s, "children", []) or []:
        p = f"{path}/{c.label}" if path else c.label
        yield p, c
        yield from walk(c, p)
nos = dict(walk(a))
K, W, H = 5, 900, 1160   # px/mm (rev. E: altura para o módulo traseiro e as antenas)
cx, cy = W/2, 515
img = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(img)
P = lambda x, y: (cx + K*x, cy - K*y)
def contorno(no, cor, largura):
    topo = nos[no].faces().sort_by(bd.Axis.Z)[-1]
    for e in topo.edges():
        pts = [P(v.X, v.Y) for v in (e.position_at(t/40) for t in range(41))]
        d.line(pts, fill=cor, width=largura)
for k in ("fd","td","te","fe"):
    m = nos[f"propulsao/helice_{k}"].center()
    r = 89.5/2*K; x, y = P(m.X, m.Y)
    d.ellipse([x-r, y-r, x+r, y+r], outline=(150,190,240), width=2)
contorno("estrutura/placa_inferior", (120,120,120), 3)
for k in ("fd","td","te","fe"): contorno(f"estrutura/braco_{k}", (0,0,0), 3)
if "estrutura/batente_central" in nos:
    contorno("estrutura/batente_central", (0,140,90), 3)
contorno("estrutura/placa_superior", (200,40,40), 2)
def caixa_bb(no, cor, largura):
    b = nos[no].bounding_box(); d.rectangle([P(b.min.X, b.max.Y), P(b.max.X, b.min.Y)], outline=cor, width=largura)
def arestas(no, cor, largura):
    for e in nos[no].edges():
        d.line([P(v.X, v.Y) for v in (e.position_at(t/20) for t in range(21))], fill=cor, width=largura)
extras = []
if "eletronica/reg_5v" in nos:   # rev. E
    for k in ("reg_5v", "reg_12v"): caixa_bb(f"eletronica/{k}", (230,140,0), 2)
    for k in ("antena_d", "antena_e"): arestas(f"eletronica/{k}", (220,40,150), 2)
    extras.append("amarelo: reguladores; rosa: antenas")
if "eletronica/placa_celular" in nos:   # rev. L
    caixa_bb("eletronica/placa_celular", (0,140,90), 3)
    caixa_bb("eletronica/dissipador", (150,150,150), 2)
    for k in ("camera_principal", "camera_grande_angular"): caixa_bb(f"eletronica/{k}", (30,90,170), 2)
    for k in ("placa_energia", "placa_usb"): caixa_bb(f"eletronica/{k}", (230,140,0), 2)
    for k in ("antena_d", "antena_e"): arestas(f"eletronica/{k}", (220,40,150), 2)
    fatia = nos["estrutura/nariz"] & (bd.Pos(0, 0, 3) * bd.Box(400, 400, 0.2))
    for f in fatia.faces():
        if f.normal_at().Z > 0.9:
            for e in f.edges():
                d.line([P(q.X, q.Y) for q in (e.position_at(t/20) for t in range(21))], fill=(230,170,0), width=2)
    extras.append("verde: placa do celular; cinza claro: dissipador; azul escuro: cameras; amarelo: placa de energia e USB; ouro: base do nariz")
for i in [i for i in range(8) if f"ferragens/espacador_{i}" in nos]:
    c = nos[f"ferragens/espacador_{i}"].center(); x, y = P(c.X, c.Y)
    d.ellipse([x-12, y-12, x+12, y+12], outline=(200,120,0), width=3)
if "capa/capa" in nos:   # rev. G
    cp = nos["capa/capa"]; zt = cp.bounding_box().max.Z
    for f in cp.faces():
        if abs(f.center().Z - zt) < 0.01:
            for e in f.edges():
                d.line([P(v.X, v.Y) for v in (e.position_at(t/20) for t in range(21))], fill=(0,170,190), width=2)
    caixa_bb("capa/capota_cauda", (220,30,150), 2)
    extras.append("ciano: capa; magenta: capota da cauda")
if "capa/capa_d" in nos:   # rev. H: 2 metades; corte a 25 mm de altura (paredes) e borda do ombro
    for nome in ("capa/capa_d", "capa/capa_e"):
        fatia = nos[nome] & (bd.Pos(0, 0, 25) * bd.Box(400, 400, 0.2))
        for f in fatia.faces():
            if f.normal_at().Z > 0.9:
                for e in f.edges():
                    d.line([P(v.X, v.Y) for v in (e.position_at(t/20) for t in range(21))], fill=(0,170,190), width=2)
    caixa_bb("capa/capota_cauda", (220,30,150), 2)
    extras.append("ciano: capa (corte a 25 mm); magenta: capota da cauda")
if "estrutura/mochila" in nos:   # rev. J; corte a 25 mm de altura (bolsos e anéis) e luvas das antenas
    for z, cor in ((25, (0,170,190)), (6, (150,215,225))):
        fatia = nos["estrutura/mochila"] & (bd.Pos(0, 0, z) * bd.Box(400, 400, 0.2))
        for f in fatia.faces():
            if f.normal_at().Z > 0.9:
                for e in f.edges():
                    d.line([P(v.X, v.Y) for v in (e.position_at(t/20) for t in range(21))], fill=cor, width=2)
    extras.append("ciano: mochila (cortes a 6 e 25 mm)")
titulo = sys.argv[3] if len(sys.argv) > 3 else "Spectre - planta"
d.text((10, 10), titulo + " (cinza: placa inferior; preto: bracos; verde: batente; vermelho: placa superior; laranja: espacadores; azul: helices)", fill="black")
d.text((10, 26), "frente para cima; escala 5 px/mm" + ("; " + "; ".join(extras) if extras else ""), fill="black")
img.save(out)
