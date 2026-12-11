# Mosaico assiale di un volume AMOS (orientamento radiologico) per la revisione.
import sys, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
f, out, passo = sys.argv[1], sys.argv[2], int(sys.argv[3]); wc, ww = (40, 400) if len(sys.argv) < 5 else map(int, sys.argv[4].split(','))
z0 = int(sys.argv[5]) if len(sys.argv) > 5 else 0; z1 = int(sys.argv[6]) if len(sys.argv) > 6 else None
im = nib.as_closest_canonical(nib.load(f)); a = np.asarray(im.dataobj); print(a.shape, im.header.get_zooms())
zs = list(range(a.shape[2] - 1 - z0, (a.shape[2] - 1 - z1) if z1 else -1, -passo)); T = []
for z in zs:
    s = a[:, :, z].T[::-1, ::-1]  # righe = 511-y, colonne = 511-x
    t = Image.fromarray(np.clip((s - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)).resize((256, 256)); ImageDraw.Draw(t).text((3, 3), f'z{z} img{a.shape[2]-z}', fill=255); T.append(t)
W = Image.new('L', (256 * 6, 256 * ((len(T) + 5) // 6)))
for k, t in enumerate(T): W.paste(t, ((k % 6) * 256, (k // 6) * 256))
W.save(out)
