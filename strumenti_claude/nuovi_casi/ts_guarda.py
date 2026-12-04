#!/usr/bin/env python3
"""Fogli di controllo per i candidati TotalSegmentator (vedi ts_scarica.py).
  ts_guarda.py calcolo <id>...     assiale e coronale sul calcolo più grande vicino al rene (finestra 40/400)
  ts_guarda.py fette <id> [z1 z2]  12 fette assiali dall'alto in basso (o tra z1 e z2), finestra 40/400
  ts_guarda.py coronale <id>       6 coronali distribuite, finestra 40/400
Uscita: /Volumes/Caloggero/_tcia_grezzi/totalseg/viste/<modo>_<id>.png, in convenzione radiologica (destra del paziente a sinistra)
"""
import os, sys
import numpy as np, nibabel as nib
from scipy import ndimage
from PIL import Image, ImageDraw

RAD = '/Volumes/Caloggero/_tcia_grezzi/totalseg'


def carica(sid):
    ct = nib.as_closest_canonical(nib.load(f'{RAD}/{sid}/ct.nii.gz'))
    return np.asanyarray(ct.dataobj).astype(np.float32), ct.header.get_zooms()[:3]


def maschera(sid, nome):
    p = f'{RAD}/{sid}/segmentations/{nome}.nii.gz'
    return np.asanyarray(nib.as_closest_canonical(nib.load(p)).dataobj) > 0 if os.path.exists(p) else None


def fin(m, c=40, w=400):
    return Image.fromarray((np.clip((m - (c - w / 2)) / w, 0, 1) * 255).astype(np.uint8))


def ass(a, z, k, lato=360):   # fetta assiale k: anteriore in alto, destra paziente a sinistra
    im = fin(np.fliplr(np.rot90(a[:, :, k]))); r = z[1] / z[0]   # convenzione radiologica: destra del paziente a sinistra
    return im.resize((lato, int(lato * im.height / im.width * r)))


def cor(a, z, j, lato=360):
    im = fin(np.fliplr(np.rot90(a[:, j, :]))); r = z[2] / z[0]
    return im.resize((lato, int(lato * im.height / im.width * r)))


def foglio(immagini, titoli, col=4):
    w = max(i.width for i in immagini); h = max(i.height for i in immagini) + 16
    out = Image.new('L', (w * col, h * ((len(immagini) + col - 1) // col)))
    d = ImageDraw.Draw(out)
    for n, (im, t) in enumerate(zip(immagini, titoli)):
        x, y = (n % col) * w, (n // col) * h; out.paste(im, (x, y + 16)); d.text((x + 3, y + 2), t, fill=255)
    return out


def main():
    modo, ids = sys.argv[1], sys.argv[2:]
    os.makedirs(f'{RAD}/viste', exist_ok=True)
    if modo == 'calcolo':
        for sid in ids:
            a, z = carica(sid); rene = (maschera(sid, 'kidney_left') | maschera(sid, 'kidney_right'))
            calc = (a > 350) & ndimage.binary_dilation(rene, iterations=3); lab, n = ndimage.label(calc)
            if not n: print(sid, 'nessun calcolo'); continue
            s = ndimage.sum(calc, lab, range(1, n + 1)); i = int(np.argmax(s)) + 1; c = [int(round(v)) for v in ndimage.center_of_mass(lab == i)]
            hu = float(a[lab == i].max()); vol = s[i - 1] * np.prod(z)
            ims = [ass(a, z, c[2]), cor(a, z, c[1]), ass(a, z, min(a.shape[2] - 1, c[2] + int(15 / z[2]))), ass(a, z, max(0, c[2] - int(15 / z[2])))]
            tit = [f'{sid} assiale (calcolo {vol:.0f} mm3, max {hu:.0f} HU)', 'coronale', 'assiale +15 mm', 'assiale -15 mm']
            foglio(ims, tit).save(f'{RAD}/viste/calcolo_{sid}.png'); print(sid, c, round(vol), round(hu), 'lato', 'destro' if c[0] > a.shape[0] / 2 else 'sinistro')
    elif modo == 'fette':
        sid = ids[0]; a, z = carica(sid)
        z1, z2 = (int(ids[1]), int(ids[2])) if len(ids) > 2 else (a.shape[2] - 1, 0)
        ks = np.linspace(max(z1, z2), min(z1, z2), 12).astype(int)
        foglio([ass(a, z, k, 300) for k in ks], [f'{sid} z={k}' for k in ks]).save(f'{RAD}/viste/fette_{sid}.png'); print('ok', a.shape)
    elif modo == 'coronale':
        sid = ids[0]; a, z = carica(sid)
        js = np.linspace(a.shape[1] * .3, a.shape[1] * .7, 6).astype(int)
        foglio([cor(a, z, j, 300) for j in js], [f'{sid} y={j}' for j in js], col=3).save(f'{RAD}/viste/coronale_{sid}.png'); print('ok', a.shape)


if __name__ == '__main__':
    main()
