"""AortaSeg-60: una riga per esame, sezioni assiali ogni 35 mm negli ultimi 350 mm verso i piedi (aorta sottorenale → cosce)."""
import sys, glob, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; cat = sys.argv[1]; T = 210; righe = []
for f in sorted(glob.glob(f'{D}{cat}_*/nifti/*_image.nii.gz')):
    n = f.split('/')[-1][:len(cat) + 3]
    im = nib.as_closest_canonical(nib.load(f)); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
    q = a.shape[2] // 4; tb = (a[:, :, :q] < -500).mean() > (a[:, :, -q:] < -500).mean()
    piedi = a.shape[2] - 1 if tb else 0; v = -1 if tb else 1; r = []
    for k in range(10, -1, -1):
        z = int(piedi + v * k * 35 / sp[2])
        if not 0 <= z < a.shape[2]: continue
        s = np.fliplr(np.rot90(a[:, :, z])); t = Image.fromarray(np.clip((s + 200) / 700 * 255, 0, 255).astype(np.uint8)).convert('RGB').resize((T, T))
        ImageDraw.Draw(t).text((2, 2), f'{n} {k*35}', fill=(255, 255, 0)); r.append(t)
    righe.append(r); print(n, flush=True)
out = Image.new('RGB', (T * 11, T * len(righe)))
for i, r in enumerate(righe):
    for j, t in enumerate(r): out.paste(t, (j * T, i * T))
out.save(f'/Volumes/Caloggero/_tmp_schermate/righe_{cat}.png')
