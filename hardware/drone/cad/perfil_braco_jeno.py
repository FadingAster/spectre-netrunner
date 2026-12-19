# Perfil do braço de 3,5" do JeNo (rev. I do Spectre) para a estimativa de queda (scripts/spectre-queda.mjs).
# Lê o DXF original (spectre-rev-i/inputs), corta o braço em seções perpendiculares ao eixo e grava, para cada
# raio r medido do centro dos motores: largura sólida, centróide e momento de inércia no plano por mm de
# espessura. Também grava até onde a placa inferior e a placa do meio cobrem o braço (início do trecho livre).
# Uso (runtime do plugin): python perfil_braco_jeno.py <saida.json>
import json, math, sys
from pathlib import Path

import build123d as bd

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI / "spectre-rev-i" / "geometry"))
import jeno_dxf as J  # noqa: E402

ENTS = J.entidades(AQUI / "spectre-rev-i" / "inputs" / "JeNo3_ALL_VERSIONS_1.2.1.dxf")
CY = 2.77
BRACO_DESLOC = 49.78                      # r do centro = y local do braço + 49,78
A = math.atan2(20.23, 14.79)              # braço dianteiro direito, a partir da frente
JANELAS = {                               # mesmas janelas e origens do build.py da rev. I
    "braco": ((816, 836, -900, -803), (826.1, -851.7)),
    "placa_inferior": ((73, 127, -911, -780), (100.135, -845.8)),
    "placa_meio": ((479, 531, -866, -818), (504.9, -842.2 - CY)),
}
face = {k: J.face(ENTS, j, origem=o, tol=1e-2)[0] for k, (j, o) in JANELAS.items()}
DU, DR = 0.05, 0.25


def dentro(f, x, y):
    return f.is_inside(bd.Vector(x, y, 0))


secoes, cobre = [], {"placa_inferior": 0.0, "placa_meio": 0.0}
r = 18.0
while r <= 92.0:
    us = [i * DU for i in range(-260, 261)]
    sol = [u for u in us if dentro(face["braco"], u, r - BRACO_DESLOC)]
    if sol:
        b = len(sol) * DU
        uc = sum(sol) / len(sol)
        i_plano = sum((u - uc) ** 2 for u in sol) * DU + b * DU ** 2 / 12   # por mm de espessura
        secoes.append({"r": round(r, 2), "b": round(b, 3), "uc": round(uc, 3), "Ii_por_t": round(i_plano, 2)})
        for k in cobre:
            px = lambda u: (r * math.sin(A) + u * math.cos(A), CY + r * math.cos(A) - u * math.sin(A))
            if any(dentro(face[k], *px(u)) for u in sol[:: max(1, len(sol) // 40)]):
                cobre[k] = r
    r += DR

json.dump({"origem": "JeNo 3.5 v1.2.1 (WE are FPV, CC BY 4.0), DXF em spectre-rev-i/inputs",
           "r_motor": 80.67, "passo_r": DR, "passo_u": DU,
           "cobertura_ate_r": cobre, "secoes": secoes}, open(sys.argv[1], "w"), indent=0)
print(json.dumps({"cobertura_ate_r": cobre, "n": len(secoes),
                  "min_b_livre": min((s["b"], s["r"]) for s in secoes if max(cobre.values()) < s["r"] < 70)}))
