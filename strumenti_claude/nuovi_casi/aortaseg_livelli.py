"""AortaSeg-60: per ogni esame, sezioni assiali a distanze fisse sotto la biforcazione aortica (fine della segmentazione
dell'aorta): iliache comuni, esterne, femorali comuni, femorali superficiali. Convenzione radiologica (destra paziente a sinistra).
Uso: python aortaseg_livelli.py Old"""
import sys, glob, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; cat = sys.argv[1]; righe = []
LIV = [(-20, 'iliache comuni'), (-60, 'iliache est.'), (-110, 'femorali com.'), (-170, 'fem. sup.')]
for f in sorted(glob.glob(f'{D}{cat}_*/nifti/*_image.nii.gz')):
    n = f.split('/')[-1][:len(cat) + 3]
    im = nib.as_closest_canonical(nib.load(f)); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
    sg = np.asarray(nib.as_closest_canonical(nib.load(f.replace('/nifti/', '/segmentation/').replace('_image', '_segmentation'))).dataobj) > 0
    zs = np.where(sg.any(axis=(0, 1)))[0]
    # quale estremo della segmentazione è la biforcazione: quello dove l'aorta è più vicina alla colonna e più piccola;
    # usiamo l'estremo vicino al bacino = quello vicino all'estremo del volume con meno aria
    q = a.shape[2] // 4; testa_in_basso = (a[:, :, :q] < -500).mean() > (a[:, :, -q:] < -500).mean()
    zb = zs.max() if testa_in_basso else zs.min(); verso = 1 if testa_in_basso else -1   # verso dei piedi
    riga = []
    for mm, nome in LIV:
        z = int(zb + verso * (-mm) / sp[2])
        if not 0 <= z < a.shape[2]: riga.append(None); continue
        s = np.fliplr(np.rot90(a[:, :, z]))
        t = Image.fromarray(np.clip((s - (150 - 350)) / 700 * 255, 0, 255).astype(np.uint8)).convert('RGB').resize((320, 320))
        ImageDraw.Draw(t).text((3, 3), f'{n} {nome} {mm} mm', fill=(255, 255, 0)); riga.append(t)
    righe.append(riga); print(n, 'biforcazione z', zb, 'testa in basso', testa_in_basso)
out = Image.new('RGB', (320 * 4, 320 * len(righe)))
for i, r in enumerate(righe):
    for j, t in enumerate(r):
        if t: out.paste(t, (j * 320, i * 320))
out.save(f'/Volumes/Caloggero/_tmp_schermate/aortaseg_livelli_{cat}.png')
