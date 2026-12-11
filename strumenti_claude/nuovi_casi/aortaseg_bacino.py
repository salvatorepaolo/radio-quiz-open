"""AortaSeg-60: ingrandimento della parte centrale (aorta, iliache, femorali) da DA a A mm dai piedi, ogni PASSO mm.
Uso: python aortaseg_bacino.py Old_05 300 60 20"""
import sys, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; n = sys.argv[1]; da, a_, passo = map(float, sys.argv[2:5])
im = nib.as_closest_canonical(nib.load(f'{D}{n}/nifti/{n}_image.nii.gz')); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
q = a.shape[2] // 4; tb = (a[:, :, :q] < -500).mean() > (a[:, :, -q:] < -500).mean(); piedi = a.shape[2] - 1 if tb else 0; v = -1 if tb else 1
tiles = []; mm = da
while mm >= a_:
    z = int(piedi + v * mm / sp[2]); s = np.fliplr(np.rot90(a[:, :, z])); h, w = s.shape
    c = s[int(h * .15):int(h * .75), int(w * .12):int(w * .88)]
    t = Image.fromarray(np.clip((c + 100) / 600 * 255, 0, 255).astype(np.uint8)).convert('RGB').resize((390, 308))
    ImageDraw.Draw(t).text((3, 3), f'{n} {mm:.0f} mm (dx paz. = sx imm.)', fill=(255, 255, 0)); tiles.append(t); mm -= passo
out = Image.new('RGB', (390 * 4, 308 * ((len(tiles) + 3) // 4)))
for i, t in enumerate(tiles): out.paste(t, ((i % 4) * 390, (i // 4) * 308))
out.save(f'/Volumes/Caloggero/_tmp_schermate/bacino_{n}.png'); print(n, len(tiles))
