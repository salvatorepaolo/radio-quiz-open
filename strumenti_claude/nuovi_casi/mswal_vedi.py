"""Fogli di lettura per i candidati MSWAL: per ogni calcolo, fetta assiale con il calcolo (finestra addome e osso) e
fette dei reni (idronefrosi?). Uso: python mswal_vedi.py 0167 0374 ..."""
import sys, nibabel as nib, numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/mswal/'
def png(a, wc, ww): return Image.fromarray(np.clip((a - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)).convert('RGB')
for c in sys.argv[1:]:
    im = nib.as_closest_canonical(nib.load(f'{D}imagesTr/MSWAL_{c}_0000.nii.gz')); a = np.asarray(im.dataobj).astype(np.float32)
    lb = np.asarray(nib.as_closest_canonical(nib.load(f'{D}labelsTr/MSWAL_{c}.nii.gz')).dataobj)
    print(c, a.shape, im.header.get_zooms(), 'HU', a.min(), a.max())
    lab, n = ndimage.label(lb == 2); tiles = []
    for i in range(1, n + 1):
        idx = np.argwhere(lab == i)
        if len(idx) < 10: continue
        x, y, z = idx.mean(0).astype(int)
        for zz in (z,):
            s = np.rot90(a[:, :, zz]);  # RAS canonico: rot90 → anteriore in alto, sinistra paziente a destra immagine
            t = png(s, 40, 400); d = ImageDraw.Draw(t); W = s.shape[1]
            xx, yy = x, a.shape[1] - 1 - y
            d.rectangle([xx - 14, yy - 14, xx + 14, yy + 14], outline=(255, 0, 0)); d.text((4, 4), f'{c} calcolo {i} z{zz} HUmax {int(a[tuple(idx.T)].max())}', fill=(255, 255, 0))
            tiles.append(t.resize((400, 400)))
    # reni: 6 fette nella metà superiore della parte addominale (sopra il calcolo più alto)
    zs = np.linspace(a.shape[2] * 0.45, a.shape[2] * 0.85, 8).astype(int)
    for zz in zs:
        t = png(np.rot90(a[:, :, zz]), 40, 400); ImageDraw.Draw(t).text((4, 4), f'z{zz}', fill=(255, 255, 0)); tiles.append(t.resize((300, 300)))
    Wd = 1600; Hh = 400 + 300 * 2
    W = Image.new('RGB', (Wd, Hh)); k = 0
    for t in tiles[:-8]:
        W.paste(t, (k * 400, 0)); k += 1
    for j, t in enumerate(tiles[-8:]): W.paste(t, ((j % 4) * 300 + 400 * 0, 400 + (j // 4) * 300))
    W.save(f'/Volumes/Caloggero/_tmp_schermate/mswal_{c}.png')
