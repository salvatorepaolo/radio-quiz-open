# Origine delle coronarie in ImageALCAPA: fette assiali in convenzione radiologica (anteriore in alto, destra del paziente a
# sinistra dell'immagine) attorno al punto di contatto LCA-polmonare e RCA-aorta, con contorni. Etichette: 1 miocardio,
# 2 VS, 3 VD, 4 aorta, 5 arteria polmonare, 6 coronaria sinistra, 7 coronaria destra (ricavate dall'anatomia il 18/12).
import sys, numpy as np, nibabel as nib
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
D = '/Volumes/Disco_dati/_grezzi_alcapa/'; n = sys.argv[1]; OUT = '/Users/salvatorepaolobuemi/Documents/Caloggero/_revisione/'
a = np.asarray(nib.load(D + n + '_image.nii').dataobj).astype(np.float32) - 1024
l = np.asarray(nib.load(D + n + '_label.nii').dataobj).astype(np.int16)
col = {4: (255, 0, 255), 5: (0, 255, 255), 6: (0, 255, 0), 7: (255, 255, 0)}
def rad(s): return s.T[::-1, ::-1]   # array[:,:,z].T ha la colonna in alto: ruotato di 180° = convenzione radiologica
def g(x, wc=250, ww=800): return np.clip((x - wc + ww / 2) / ww * 255, 0, 255).astype(np.uint8)
def contatto(p, q): return np.argwhere((l == p) & ndi.binary_dilation(l == q))
for p, q, nome in ((6, 5, 'LCA-polmonare'), (6, 4, 'LCA-aorta'), (7, 4, 'RCA-aorta'), (7, 5, 'RCA-polmonare')):
    c = contatto(p, q); print(nome, len(c), 'fette', (c[:, 2].min(), c[:, 2].max()) if len(c) else '-')
c = contatto(6, 5); z0 = int(np.median(c[:, 2])); cy, cx = np.median(c[:, 1]), np.median(c[:, 0])
c7 = contatto(7, 4); z7 = int(np.median(c7[:, 2]))
tiles = []
for z in (z0 - 4, z0, z0 + 4, z7):
    s = g(rad(a[:, :, z])); lab = rad(l[:, :, z]); im = Image.fromarray(s).convert('RGB')
    for v, cc in col.items():
        b = lab == v; e = b & ~ndi.binary_erosion(b)
        for y, x in np.argwhere(e): im.putpixel((int(x), int(y)), cc)
    # ritaglio attorno al cuore
    Y, X = 511 - int(cy), 511 - int(cx); im = im.crop((max(0, X - 130), max(0, Y - 130), X + 130, Y + 130)).resize((390, 390))
    ImageDraw.Draw(im).text((4, 4), 'fetta %d' % z, fill=(255, 255, 255)); tiles.append(im)
F = Image.new('RGB', (390 * len(tiles), 390))
for i, t in enumerate(tiles): F.paste(t, (390 * i, 0))
F.save(OUT + 'alcapa%s_origine.png' % n); print('z0', z0, 'z7', z7)
# calibro delle coronarie (raggio massimo dalla trasformata di distanza, in voxel)
for v in (6, 7):
    dt = ndi.distance_transform_edt(l == v); print('coronaria', v, 'raggio max %.1f vox, p90 %.1f' % (dt.max(), np.percentile(dt[dt > 0], 90)))
