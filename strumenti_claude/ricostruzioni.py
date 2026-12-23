#!/usr/bin/env python3
"""ricostruzioni.py: sagittale e coronale centrali (o a una colonna/riga data) di una serie di un caso, con numeri di immagine
sull'asse verticale. Uso: ricostruzioni.py <caso> <uscita.png> [--serie N] [--fin wc,ww] [--col C] [--riga R] [--mip mm]"""
import json, argparse, numpy as np, pydicom
from PIL import Image, ImageDraw
p = argparse.ArgumentParser(); p.add_argument('caso'); p.add_argument('out'); p.add_argument('--serie', type=int)
p.add_argument('--fin', default='400,1800'); p.add_argument('--col', type=int); p.add_argument('--riga', type=int); p.add_argument('--mip', type=float, default=0)
a = p.parse_args()
c = json.load(open(f'{a.caso}/caso.json')); s = json.load(open(f'{a.caso}/serie.json'))
si = a.serie if a.serie is not None else (c.get('vista') or {}).get('serie', c.get('serie_iniziale', 0)) or 0
fs = s[si]['files']; d0 = pydicom.dcmread(f'{a.caso}/{fs[0]}')
v = np.stack([pydicom.dcmread(f'{a.caso}/{f}').pixel_array.astype(np.float32) for f in fs]) * float(getattr(d0, 'RescaleSlope', 1) or 1) + float(getattr(d0, 'RescaleIntercept', 0) or 0)
ps = [float(x) for x in d0.PixelSpacing]; dz = abs(float(pydicom.dcmread(f'{a.caso}/{fs[1]}').ImagePositionPatient[2]) - float(d0.ImagePositionPatient[2])) if len(fs) > 1 else 1
wc, ww = [float(x) for x in a.fin.split(',')]
f = lambda x: Image.fromarray((np.clip((x - (wc - ww / 2)) / ww, 0, 1) * 255).astype(np.uint8))
col = a.col if a.col is not None else v.shape[2] // 2; riga = a.riga if a.riga is not None else v.shape[1] // 2
k = max(0, int(a.mip / ps[1] / 2))
sag = v[:, :, max(0, col - k):col + k + 1].max(2) if k else v[:, :, col]
cor = v[:, max(0, riga - k):riga + k + 1, :].max(1) if k else v[:, riga, :]
S = f(sag).resize((int(sag.shape[1] * ps[0]), int(sag.shape[0] * dz))); C = f(cor).resize((int(cor.shape[1] * ps[1]), int(cor.shape[0] * dz)))
sc = 700 / max(S.height, 1); S = S.resize((int(S.width * sc), 700)); C = C.resize((int(C.width * sc), 700))
out = Image.new('L', (S.width + C.width + 60, 720)); out.paste(S, (40, 20)); out.paste(C, (S.width + 60, 20)); d = ImageDraw.Draw(out)
for n in range(0, len(fs), max(1, len(fs) // 20)): d.text((2, 20 + int(n / len(fs) * 700)), str(n + 1), fill=255)
d.text((40, 2), f'sagittale col {col}', fill=255); d.text((S.width + 60, 2), f'coronale riga {riga}', fill=255)
out.save(a.out); print(s[si]['descrizione'], v.shape, ps, dz)
