# fette.py CARTELLA REGEX_SERIE "i,j,k" nome [colonne] : fette scelte (1 = prima in ordine di posizione) affiancate a piena risoluzione
import sys, os, re, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
d, rx, idx, nome = sys.argv[1], re.compile(sys.argv[2], re.I), [int(x) for x in sys.argv[3].split(',')], sys.argv[4]; col = int(sys.argv[5]) if len(sys.argv) > 5 else 3
l = []
for f in glob.glob(os.path.join(d, '**', '*.dcm'), recursive=True):
    x = pydicom.dcmread(f, stop_before_pixels=True)
    if rx.fullmatch(str(x.get('SeriesDescription', ''))): l.append((f, x))
iop = np.array(l[0][1].ImageOrientationPatient, float); n = np.cross(iop[:3], iop[3:])
l.sort(key=lambda t: float(np.dot(n, np.array(t[1].ImagePositionPatient, float))))
print(len(l), 'immagini; spessore', l[0][1].get('SliceThickness'), 'pixel', l[0][1].get('PixelSpacing'), 'righe', l[0][1].Rows)
tiles = []
for i in idx:
    a = pydicom.dcmread(l[i - 1][0]).pixel_array.astype(np.float32); lo, hi = np.percentile(a, [1, 99.5]); a = np.clip((a - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8)
    im = Image.fromarray(a).convert('RGB'); s = 480 / max(im.size); im = im.resize((int(im.width * s), int(im.height * s)))
    dr = ImageDraw.Draw(im); dr.text((6, 6), f'{i}', fill=(255, 255, 0))
    for k in range(0, im.width, 48): dr.line([(k, im.height - 6), (k, im.height)], fill=(0, 255, 0))
    tiles.append(im)
W = max(t.width for t in tiles); H = max(t.height for t in tiles); out = Image.new('RGB', (W * col, H * ((len(tiles) + col - 1) // col)))
for i, t in enumerate(tiles): out.paste(t, ((i % col) * W, (i // col) * H))
out.save(f'/Volumes/Caloggero/_viste_1216/{nome}.png'); print('salvata', nome, 'scala', 1 / s)
