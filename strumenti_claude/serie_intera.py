#!/usr/bin/env python3
"""serie_intera.py: tutte le immagini di una serie di un caso, in fogli da 42 miniature (6 x 7), con numero d'immagine.
Uso: serie_intera.py <cartella caso> <uscita prefisso> [--serie N] [--passo K] [--fin wc,ww] [--lato 210]"""
import json, sys, argparse
import numpy as np, pydicom
from PIL import Image, ImageDraw
p = argparse.ArgumentParser(); p.add_argument('caso'); p.add_argument('out'); p.add_argument('--serie', type=int, default=None)
p.add_argument('--passo', type=int, default=1); p.add_argument('--fin', default=None); p.add_argument('--lato', type=int, default=210)
p.add_argument('--da', type=int, default=1); p.add_argument('--a', type=int, default=None)
a = p.parse_args()
c = json.load(open(f'{a.caso}/caso.json')); s = json.load(open(f'{a.caso}/serie.json'))
si = a.serie if a.serie is not None else (c.get('vista') or {}).get('serie', c.get('serie_iniziale', 0)) or 0
files = s[si]['files']; fin = a.fin or (f"{c['vista']['wc']},{c['vista']['ww']}" if (c.get('vista') or {}).get('ww') else None)
ids = list(range(a.da - 1, a.a or len(files), a.passo))
L = a.lato; H = L + 14; col = 7
for k in range(0, len(ids), 42):
    g = ids[k:k + 42]; out = Image.new('L', (L * col, H * ((len(g) + col - 1) // col))); d = ImageDraw.Draw(out)
    for n, i in enumerate(g):
        ds = pydicom.dcmread(f'{a.caso}/{files[i]}'); x = ds.pixel_array.astype(np.float32)
        if x.ndim == 3: x = x[..., 0] if x.shape[-1] in (3, 4) else x[x.shape[0] // 2]
        x = x * float(getattr(ds, 'RescaleSlope', 1) or 1) + float(getattr(ds, 'RescaleIntercept', 0) or 0)
        if fin: wc, ww = [float(v) for v in fin.split(',')]; lo, hi = wc - ww / 2, wc + ww / 2
        else: lo, hi = np.percentile(x, [1, 99.5])
        im = Image.fromarray((np.clip((x - lo) / max(hi - lo, 1e-6), 0, 1) * 255).astype(np.uint8)); im.thumbnail((L, L))
        X, Y = (n % col) * L, (n // col) * H; out.paste(im, (X + (L - im.width) // 2, Y + 14)); d.text((X + 3, Y + 1), f'img {i + 1}', fill=255)
    out.save(f'{a.out}_{k // 42}.jpg', quality=88)
print(s[si]['descrizione'], len(files), 'fogli', (len(ids) + 41) // 42)
