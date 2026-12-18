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
K, W, H = 5, 900, 760   # px/mm
cx, cy = W/2, H/2 + 10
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
for i in range(4):
    c = nos[f"ferragens/espacador_{i}"].center(); x, y = P(c.X, c.Y)
    d.ellipse([x-12, y-12, x+12, y+12], outline=(200,120,0), width=3)
titulo = sys.argv[3] if len(sys.argv) > 3 else "Spectre - planta"
d.text((10, 10), titulo + " (cinza: placa inferior; preto: bracos; verde: batente; vermelho: placa superior; laranja: espacadores; azul: helices)", fill="black")
d.text((10, 26), "frente para cima; escala 5 px/mm", fill="black")
img.save(out)
