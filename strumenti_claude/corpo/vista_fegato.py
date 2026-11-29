#!/usr/bin/env python3
"""Immagine di controllo: fegato (etichetta TotalSegmentator, contorno) e segmenti di Couinaud (colori) su tre strati assiali e uno coronale.
    vista_fegato.py caso-tcia-041 [serie] uscita.png"""
import sys, os, json, gzip, glob
import numpy as np
from PIL import Image, ImageDraw
CASI = "/Volumes/Caloggero/piattaforma-quiz/casi-free"
caso, usc = sys.argv[1], sys.argv[-1]
pj = [p for p in sorted(glob.glob(f"{CASI}/{caso}/ia/*.json")) if "segmenti_fegato" in json.load(open(p))][0]
geo = json.load(open(pj)); W, H, N = geo["dim"]
lab = np.frombuffer(gzip.open(pj[:-5] + ".lab.gz").read(), np.uint8).reshape(N, H, W)
fs = np.frombuffer(gzip.open(os.path.join(os.path.dirname(pj), geo["segmenti_fegato"])).read(), np.uint8).reshape(N, H, W)
liv = lab == {v: int(k) for k, v in geo["etichette"].items()}["liver"]
COL = [(0, 0, 0), (204, 121, 167), (86, 180, 233), (0, 158, 115), (240, 228, 66), (0, 114, 178), (213, 94, 0), (230, 159, 0), (120, 200, 80)]
zs = np.nonzero(liv.any((1, 2)))[0]; zf = np.nonzero((fs > 0).any((1, 2)))[0]
print(f"{caso}: fegato negli strati {zs.min()}-{zs.max()} di {N}; segmenti negli strati {zf.min() if len(zf) else '-'}-{zf.max() if len(zf) else '-'}; "
      f"voxel fegato {liv.sum()}, con segmento {(liv & (fs > 0)).sum()}, segmenti presenti {sorted(set(np.unique(fs).tolist()) - {0})}")
quadri = []
for z in np.linspace(zs.min(), zs.max(), 5)[1:4].astype(int):
    img = np.zeros((H, W, 3), np.uint8); img[liv[z]] = (70, 70, 70)
    for k in range(1, 9): img[fs[z] == k] = COL[k]
    quadri.append(Image.fromarray(img).resize((W * 2, H * 2), Image.NEAREST))
y = int(np.nonzero(liv.any((0, 2)))[0].mean())
cor = np.zeros((N, W, 3), np.uint8); cor[liv[:, y, :]] = (70, 70, 70)
for k in range(1, 9): cor[fs[:, y, :] == k] = COL[k]
sp = geo["sp"]; cor = Image.fromarray(cor[::-1]).resize((W * 2, max(1, int(N * 2 * sp[2] / sp[0]))), Image.NEAREST)
out = Image.new("RGB", (sum(q.width for q in quadri) + cor.width, max(max(q.height for q in quadri), cor.height)), (20, 20, 20))
x = 0
for q in quadri + [cor]: out.paste(q, (x, 0)); x += q.width
ImageDraw.Draw(out).text((8, 8), f"{caso}: grigio = fegato senza segmento", fill=(255, 255, 255))
out.save(usc)
