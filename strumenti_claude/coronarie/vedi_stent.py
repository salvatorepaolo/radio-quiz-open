# vedi_stent.py: foglio dei candidati di cerca_stent.py. Per ognuno: due sezioni lungo l'asse (28 × 10 mm) e 12 perpendicolari ogni 1,6 mm, finestra −100…1600 HU
# Uso: python vedi_stent.py uscita.png [quanti] [n1,n2,… solo questi pazienti]
import glob, json, sys, numpy as np, nibabel as nib
from scipy import ndimage as nd
from PIL import Image, ImageDraw
R = [json.loads(l) for l in open('/Volumes/Disco_dati/_grezzi_imagecas/stent.jsonl')]; solo = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
# ORDINE=cavo (predefinito) oppure regolare: tratti dritti, larghezza costante e molto densi, come uno stent sottile che la TC non separa dal lume
import os
P = (lambda o: o[0]) if os.environ.get('ORDINE', 'cavo') == 'cavo' else (lambda o: round((o[9] - o[6] - 300) / 1000 * min(o[1], 25) / 25 * max(0, 1 - 2 * o[8]) * (2 <= o[2] <= 5), 3))
DA = int(os.environ.get('DA', 0))
C = sorted([(P(o), n, o) for n, oo in R if not isinstance(oo, str) for o in oo if o[1] < 60 and (not solo or n in solo)], reverse=True)[DA:][:int(sys.argv[2]) if len(sys.argv) > 2 else 12]; fogli = []
W = lambda a: np.uint8(np.clip((a + 100) / 1700, 0, 1) * 255)
for p, n, o in C:
    f = glob.glob(f'/Volumes/Disco_dati/_grezzi_imagecas/**/{n}.img.nii.gz', recursive=True)[0]; im = nib.load(f); V = np.asarray(im.dataobj).astype('f4'); z = np.array(im.header.get_zooms()[:3]); L = np.asarray(nib.load(f.replace('.img.', '.label.')).dataobj) > 0
    h = np.round(18 / z).astype(int); s = tuple(slice(max(0, a - b), a + b) for a, b in zip(o[7], h)); v = V[s]; M = (nd.distance_transform_edt(~L[s], z) < 2) & (v > max(o[6] + 300, 750)); K, k = nd.label(nd.binary_dilation(M), np.ones((3, 3, 3)))
    if not k: continue
    i = np.argmax(np.bincount(K.ravel())[1:]) + 1; q = np.argwhere((K == i) & M) * z; c = q.mean(0); w, e = np.linalg.eigh(np.cov((q - c).T)); g, t = np.arange(-14, 14, .1), np.arange(-5, 5, .1); T = Image.new('L', (1000, 470))
    for j, b in enumerate((e[:, 1], e[:, 0])): G = c + g[:, None, None] * e[:, 2] + t[None, :, None] * b; T.paste(Image.fromarray(W(nd.map_coordinates(v, (G / z).reshape(-1, 3).T, order=1).reshape(G.shape[:2]))).resize((165, 462)), (j * 170, 0))
    for j, x in enumerate(np.arange(12) * 1.6 - 8.8): G = c + x * e[:, 2] + t[:, None, None] * e[:, 1] + t[None, :, None] * e[:, 0]; T.paste(Image.fromarray(W(nd.map_coordinates(v, (G / z).reshape(-1, 3).T, order=1).reshape(G.shape[:2]))).resize((140, 140)), (350 + (j % 4) * 145, (j // 4) * 145))
    ImageDraw.Draw(T).text((355, 445), f'{n}  punti {p}  {o[1]} x {o[2]} mm  cavo {o[3]}  irr {o[8]}  max {o[5]}', fill=255); fogli.append(T)
O = Image.new('L', (2000, 475 * ((len(fogli) + 1) // 2)))
for i, t in enumerate(fogli): O.paste(t, ((i % 2) * 1000, (i // 2) * 475))
O.save(sys.argv[1])
