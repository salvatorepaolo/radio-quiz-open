# tavola_nii.py: tavola di fette assiali di una TC NIfTI (revisione delle basi per i casi simulati)
# uso: tavola_nii.py ct.nii.gz out.png wc,ww [z0,z1] [n]
import sys, numpy as np, nibabel as nib
from PIL import Image, ImageDraw
im = nib.as_closest_canonical(nib.load(sys.argv[1])); a = np.asanyarray(im.dataobj).transpose(2, 1, 0)[:, ::-1, :]; wc, ww = [float(x) for x in sys.argv[3].split(',')]
z0, z1 = (int(v) for v in sys.argv[4].split(',')) if len(sys.argv) > 4 else (0, a.shape[0] - 1); n = int(sys.argv[5]) if len(sys.argv) > 5 else 24
print(a.shape, im.header.get_zooms())
tiles = []
for z in np.linspace(z0, z1, n).astype(int):
    s = np.clip((a[z] - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)
    t = Image.fromarray(s).resize((220, int(220 * s.shape[0] / s.shape[1]))); ImageDraw.Draw(t).text((2, 2), f'z{z}', fill=255); tiles.append(np.array(t))
while len(tiles) % 6: tiles.append(np.zeros_like(tiles[0]))
Image.fromarray(np.vstack([np.hstack(tiles[i:i + 6]) for i in range(0, len(tiles), 6)])).save(sys.argv[2])
