# Validazione del caso 258 (18/12): fogli di fette assiali in convenzione radiologica, ritagliate sulla radice dei grossi vasi
# (con e senza contorni), e fette medio-ventricolari per le dimensioni delle camere. Uso: valida.py
import numpy as np, nibabel as nib
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
D = '/Volumes/Disco_dati/_grezzi_alcapa/'; OUT = '/Users/salvatorepaolobuemi/Documents/Caloggero/_revisione/'
a = np.asarray(nib.load(D + '13_image.nii').dataobj).astype(np.float32) - 1024
l = np.asarray(nib.load(D + '13_label.nii').dataobj).astype(np.int16)
col = {2: (255, 0, 0), 3: (0, 120, 255), 4: (255, 0, 255), 5: (0, 255, 255), 6: (0, 255, 0), 7: (255, 255, 0)}
rad = lambda s: s.T[::-1, ::-1]
g = lambda x, wc=300, ww=900: np.clip((x - wc + ww / 2) / ww * 255, 0, 255).astype(np.uint8)
def foglio(zs, cx, cy, half, nome, contorni, lato=300):
    T = []
    for z in zs:
        im = Image.fromarray(g(rad(a[:, :, z]))).convert('RGB')
        if contorni:
            lab = rad(l[:, :, z])
            for v, c in col.items():
                b = lab == v; e = b & ~ndi.binary_erosion(b)
                for y, x in np.argwhere(e): im.putpixel((int(x), int(y)), c)
        X, Y = 511 - cx, 511 - cy
        im = im.crop((X - half, Y - half, X + half, Y + half)).resize((lato, lato), Image.LANCZOS)
        ImageDraw.Draw(im).text((3, 3), str(z), fill=(255, 255, 0)); T.append(im)
    k = 6; r = (len(T) + k - 1) // k; F = Image.new('RGB', (k * lato, r * lato))
    for i, t in enumerate(T): F.paste(t, ((i % k) * lato, (i // k) * lato))
    F.save(OUT + nome); print(OUT + nome)
ao = np.argwhere(l == 4); cx, cy = int(np.median(ao[:, 0])), int(np.median(ao[:, 1]))
foglio(list(range(134, 170, 3)), cx, cy, 85, '258_radice_senza.png', False)
foglio(list(range(134, 170, 3)), cx, cy, 85, '258_radice_con.png', True)
v = np.argwhere(np.isin(l, [1, 2, 3])); hx, hy = int(np.median(v[:, 0])), int(np.median(v[:, 1]))
foglio(list(range(60, 132, 8)), hx, hy, 150, '258_ventricoli_con.png', True)
sp = 0.33 * 0.33 * 0.5 / 1000
for k, nome in ((1, 'miocardio'), (2, 'VS'), (3, 'VD'), (6, 'coronaria sin'), (7, 'coronaria dx')): print(nome, 'mL stimati %.1f' % ((l == k).sum() * sp))
