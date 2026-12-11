# coppie.py: fette corrispondenti (per posizione relativa) di due o più serie affiancate, per la revisione dei casi
# uso: coppie.py out.png wc,ww|auto frazioni(0-1, separate da virgole) serie1 serie2 ...
import sys, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
out, fin, fr = sys.argv[1:4]; dirs = sys.argv[4:]; L = 300
def carica(d):
    V = [pydicom.dcmread(f) for f in glob.glob(d + '/*') if not f.endswith('.json')]
    return sorted(V, key=lambda x: float(x.ImagePositionPatient[2]))
S = [carica(d) for d in dirs]; righe = []
for f in [float(x) for x in fr.split(',')]:
    r = []
    for V in S:
        x = V[min(len(V) - 1, int(f * len(V)))]
        a = x.pixel_array * float(getattr(x, 'RescaleSlope', 1)) + float(getattr(x, 'RescaleIntercept', 0))
        if fin == 'auto': lo, hi = np.percentile(a, 1), np.percentile(a, 99.5)
        else: wc, ww = [float(v) for v in fin.split(',')]; lo, hi = wc - ww / 2, wc + ww / 2
        im = Image.fromarray(np.clip((a - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8)).resize((L, int(L * a.shape[0] / a.shape[1])))
        ImageDraw.Draw(im).text((3, 3), f'#{V.index(x) + 1}/{len(V)} z{float(x.ImagePositionPatient[2]):.0f}', fill=255); r.append(np.array(im))
    h = max(t.shape[0] for t in r); r = [np.pad(t, ((0, h - t.shape[0]), (0, 0))) for t in r]; righe.append(np.hstack(r))
w = max(t.shape[1] for t in righe); Image.fromarray(np.vstack([np.pad(t, ((0, 0), (0, w - t.shape[1]))) for t in righe])).save(out)
