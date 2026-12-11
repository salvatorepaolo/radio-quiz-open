"""AortaSeg-60: sezioni assiali ogni PASSO mm nella parte inferiore del volume (aorta addominale → cosce), convenzione radiologica.
Uso: python aortaseg_segui.py Old_07 [passo_mm] [quanti_mm]"""
import sys, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; n = sys.argv[1]; passo = float(sys.argv[2]) if len(sys.argv) > 2 else 25; tot = float(sys.argv[3]) if len(sys.argv) > 3 else 450
im = nib.as_closest_canonical(nib.load(f'{D}{n}/nifti/{n}_image.nii.gz')); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
q = a.shape[2] // 4; testa_in_basso = (a[:, :, :q] < -500).mean() > (a[:, :, -q:] < -500).mean()
piedi = a.shape[2] - 1 if testa_in_basso else 0; verso = -1 if testa_in_basso else 1   # dai piedi verso la testa
tiles = []
for k in range(int(tot / passo)):
    z = int(piedi + verso * k * passo / sp[2])
    if not 0 <= z < a.shape[2]: break
    s = np.fliplr(np.rot90(a[:, :, z]))
    t = Image.fromarray(np.clip((s - (150 - 350)) / 700 * 255, 0, 255).astype(np.uint8)).convert('RGB').resize((300, 300))
    ImageDraw.Draw(t).text((3, 3), f'{n} z{z} ({k*passo:.0f} mm dai piedi)', fill=(255, 255, 0)); tiles.append(t)
tiles = tiles[::-1]; c = 6; out = Image.new('RGB', (300 * c, 300 * ((len(tiles) + c - 1) // c)))
for i, t in enumerate(tiles): out.paste(t, ((i % c) * 300, (i // c) * 300))
out.save(f'/Volumes/Caloggero/_tmp_schermate/segui_{n}.png'); print(n, a.shape, sp, 'testa in basso', testa_in_basso, len(tiles))
