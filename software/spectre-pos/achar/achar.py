"""Spectre: acha objetos nas imagens que chegam pela entrada.  achar.py <pasta do programa> <pedaços por imagem> [processadores]

Entrada: os pedaços de cada imagem, um depois do outro, 512 x 512 em RGB de 8 bits. Saída: uma linha de JSON por imagem, com
[pedaço, objeto (número do COCO), nota, x, y, largura, altura]; as medidas vão de 0 a 1 dentro do pedaço.
Quem chama só fecha a entrada depois da última resposta: se ela fechar antes, é para parar.
"""
import json, os, select, sys
P, N, FIOS = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 6
sys.path.insert(0, os.path.join(P, 'ort'))
import numpy as np, onnxruntime as ort

LADO, MINIMO = 512, .3
MEDIA, DESVIO = (np.array(v, np.float32).reshape(3, 1, 1) for v in ((.485, .456, .406), (.229, .224, .225)))
o = ort.SessionOptions(); o.intra_op_num_threads = FIOS; o.log_severity_level = 3
s = ort.InferenceSession(os.path.join(P, 'baixado', 'rfdetr-small.onnx'), o, providers=['CPUExecutionProvider'])
olho = select.poll(); olho.register(0, 0)   # só avisa quando a entrada fecha
diz = lambda x: print(json.dumps(x, separators=(',', ':')), flush=True)
diz({'pronto': 1})
while len(b := sys.stdin.buffer.read(N * LADO * LADO * 3)) == N * LADO * LADO * 3:
    r = []
    for i, p in enumerate(np.frombuffer(b, np.uint8).reshape(N, LADO, LADO, 3)):
        if olho.poll(0): sys.exit()
        a = (p.transpose(2, 0, 1).astype(np.float32) / 255 - MEDIA) / DESVIO
        nota, caixa = s.run(['logits', 'pred_boxes'], {'pixel_values': a[None]})
        nota = 1 / (1 + np.exp(-nota[0])); c = nota.argmax(1); v = nota[np.arange(len(c)), c]
        for q in np.flatnonzero(v >= MINIMO):
            x, y, w, h = caixa[0, q]; r.append([i, int(c[q]), round(float(v[q]), 3), *(round(float(z), 4) for z in (x - w / 2, y - h / 2, w, h))])
    diz(r)
