# ictus_mosaico.py CASO nome: per ogni strato della perfusione TC basale, CBF, CBV, Tmax affiancati (righe = strati)
import sys, json, numpy as np, pydicom
from PIL import Image, ImageDraw
c = sys.argv[1]; B = f'/Volumes/Caloggero/piattaforma-quiz/casi-free/{c}/'; S = json.load(open(B + 'serie.json'))
def leggi(si, i):
    d = pydicom.dcmread(B + S[si]['files'][i]); return d.pixel_array.astype(np.float32) * float(d.get('RescaleSlope', 1)) + float(d.get('RescaleIntercept', 0))
n = len(S[1]['files']); col = [(1, 'TC', lambda a: (a - 15) / 40), (2, 'CBF', None), (3, 'CBV', None), (5, 'Tmax', lambda a: a / 12)]
righe = []
for i in range(2, n - 1):
    tiles = []
    for si, nome, f in col:
        a = leggi(si, i)
        if f is None: lo, hi = np.percentile(a[a > 0], [2, 98]) if (a > 0).any() else (0, 1); v = (a - lo) / (hi - lo + 1e-6)
        else: v = f(a)
        im = Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).resize((180, 180)).convert('RGB'); ImageDraw.Draw(im).text((3, 3), f'{nome} {i}', fill=(255, 255, 0)); tiles.append(im)
    r = Image.new('RGB', (720, 180)); [r.paste(t, (k * 180, 0)) for k, t in enumerate(tiles)]; righe.append(r)
o = Image.new('RGB', (720 * 2, 180 * ((len(righe) + 1) // 2)))
for k, r in enumerate(righe): o.paste(r, ((k % 2) * 720, (k // 2) * 180))
o.save(f'/Volumes/Caloggero/_viste_1216/{sys.argv[2]}.png'); print(n)
