"""AortaSeg-60: MIP coronale «senza ossa» dell'aorta addominale e delle iliache. Lastra in senso antero-posteriore attorno
all'aorta segmentata (TotalSegmentator, nella collezione), testa in alto (dove c'è più aria = polmoni), dal tronco celiaco in giù.
Uso: python aortaseg_mip2.py Old"""
import sys, glob, nibabel as nib, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'; cat = sys.argv[1]; tiles = []
for f in sorted(glob.glob(f'{D}{cat}_*/nifti/*_image.nii.gz')):
    n = f.split('/')[-1][:len(cat) + 3]
    im = nib.as_closest_canonical(nib.load(f)); a = np.asarray(im.dataobj, dtype=np.float32); sp = im.header.get_zooms()
    sg = np.asarray(nib.as_closest_canonical(nib.load(f.replace('/nifti/', '/segmentation/').replace('_image', '_segmentation'))).dataobj) > 0
    # testa in alto: metà con più aria nei polmoni (HU < -500 dentro il corpo)
    zq = a.shape[2] // 4; aria = [(a[:, :, :zq] < -500).mean(), (a[:, :, -zq:] < -500).mean()]
    if aria[0] > aria[1]: a = a[:, :, ::-1]; sg = sg[:, :, ::-1]
    zs = np.where(sg.any(axis=(0, 1)))[0]; ys = np.where(sg.any(axis=(0, 2)))[0]
    # parte addominale: dalla metà inferiore dell'aorta segmentata alla fine dell'esame
    zlo = 0; zhi = int(zs.min() + (zs.max() - zs.min()) * 0.55)   # z basso = piedi in RAS
    # lastra AP: attorno all'aorta addominale
    sub = sg[:, :, zs.min():zhi]; yy = np.where(sub.any(axis=(0, 2)))[0]
    y0 = max(0, yy.min() - int(10 / sp[1])); y1 = min(a.shape[1], yy.max() + int(25 / sp[1]))
    v = np.clip(a[:, y0:y1, zlo:zhi], -100, 800); v[v > 650] = 650   # osso e calcificazioni appiattiti
    cor = v.max(axis=1).T[::-1, ::-1]
    g = np.clip((cor - 120) / 450 * 255, 0, 255).astype(np.uint8); t = Image.fromarray(g).convert('RGB')
    t = t.resize((t.width, int(t.height * sp[2] / sp[0]))); h = 640; t = t.resize((int(t.width * h / t.height), h))
    ImageDraw.Draw(t).text((4, 4), f'{n} AP {y0}-{y1}', fill=(255, 255, 0)); tiles.append(t); print(n, 'aria', [round(x, 3) for x in aria], 'z', zlo, zhi)
W = sum(t.width for t in tiles[:5]); out = Image.new('RGB', (max(W, sum(t.width for t in tiles[5:])), 640 * ((len(tiles) + 4) // 5))); x = y = 0
for k, t in enumerate(tiles):
    if k and k % 5 == 0: x = 0; y += 640
    out.paste(t, (x, y)); x += t.width
out.save(f'/Volumes/Caloggero/_tmp_schermate/aortaseg2_{cat}.png')
