"""AortaSeg-60 (Zenodo 18147026, CC0): MIP coronale e sagittale del contrasto per ogni esame di una categoria, per cercare
occlusioni o stenosi aorto-iliache. Uso: python aortaseg_mip.py Old"""
import sys, glob, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; cat = sys.argv[1]
tiles = []
for f in sorted(glob.glob(f'{D}{cat}_*/nifti/*_image.nii.gz')):
    im = nib.as_closest_canonical(nib.load(f)); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
    # canonico RAS: x 0 = sinistra paziente; y 0 = posteriore; z 0 = piedi
    a = np.clip(a, -200, 900)
    cor = a.max(axis=1).T[::-1, ::-1]   # righe dalla testa ai piedi, colonne: destra paziente a sinistra dell'immagine
    sag = a.max(axis=0).T[::-1]
    def png(x, asp):
        g = np.clip((x - 100) / 500 * 255, 0, 255).astype(np.uint8); t = Image.fromarray(g).convert('RGB')
        return t.resize((t.width, max(1, int(t.height * asp))))
    c = png(cor, sp[2] / sp[0]); s = png(sag, sp[2] / sp[1])
    h = 700; c = c.resize((int(c.width * h / c.height), h)); s = s.resize((int(s.width * h / s.height), h))
    t = Image.new('RGB', (c.width + s.width, h)); t.paste(c, (0, 0)); t.paste(s, (c.width, 0))
    n = f.split('/')[-1][:7]; ImageDraw.Draw(t).text((4, 4), f'{n} {a.shape} z {a.shape[2]*sp[2]:.0f} mm', fill=(255, 255, 0)); tiles.append(t)
    print(n, a.shape, [round(float(x), 2) for x in sp])
W = sum(t.width for t in tiles[:5]); H = 700 * ((len(tiles) + 4) // 5)
out = Image.new('RGB', (max(W, sum(t.width for t in tiles[5:]) or 1), H)); x = y = 0
for k, t in enumerate(tiles):
    if k and k % 5 == 0: x = 0; y += 700
    out.paste(t, (x, y)); x += t.width
out.save(f'/Volumes/Caloggero/_tmp_schermate/aortaseg_{cat}.png')
