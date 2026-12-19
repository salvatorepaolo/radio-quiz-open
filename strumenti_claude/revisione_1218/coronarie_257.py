# Revisione 18/12 del caso 257 (ImageCAS 99): calcio vicino alle coronarie, profilo del raggio lungo la linea centrale
# della segmentazione degli autori, MIP mascherate per la lettura visiva. Uso: ~/.radioquiz-ia/venv/bin/python coronarie_257.py
import numpy as np, SimpleITK as sitk
from scipy import ndimage as ndi
from skimage.morphology import skeletonize
from PIL import Image
D = '/Volumes/Disco_dati/_grezzi_imagecas/1-200/'; OUT = '/Users/salvatorepaolobuemi/Documents/Caloggero/_revisione/'
im = sitk.ReadImage(D + '99.img.nii.gz'); lb = sitk.ReadImage(D + '99.label.nii.gz')
a = sitk.GetArrayFromImage(im).astype(np.int16); m = sitk.GetArrayFromImage(lb) > 0
sp = np.array(im.GetSpacing())[::-1]; print('forma', a.shape, 'passo zyx', sp.round(3))
lum = a[m]; print('lume HU mediana %d, p5 %d, p95 %d' % (np.median(lum), np.percentile(lum, 5), np.percentile(lum, 95)))
# componenti: di solito sinistra e destra
cc, n = ndi.label(m); sz = ndi.sum(m, cc, range(1, n + 1)); ordine = np.argsort(sz)[::-1]
print('componenti', n, 'volumi mm3', (sz[ordine[:4]] * sp.prod()).round(0))
# calcio: voxel oltre soglia (lume p95 + 150) entro 2 mm dalla segmentazione, fuori dal lume segmentato
soglia = max(650, np.percentile(lum, 99) + 100)
vic = ndi.binary_dilation(m, iterations=int(round(2 / sp.min()))) & ~m
calc = vic & (a > soglia); cl, nc = ndi.label(calc)
print('soglia calcio', int(soglia), 'HU; gruppi', nc)
for i in range(1, nc + 1):
    v = (cl == i).sum() * sp.prod()
    if v < 1: continue
    z, y, x = np.argwhere(cl == i).mean(0).round().astype(int)
    print('  calcio %d: %.1f mm3, max %d HU, centro z%d y%d x%d, componente %d' % (i, v, a[cl == i].max(), z, y, x, cc[tuple(np.argwhere(cl == i)[0])] or -1))
# raggio lungo lo scheletro: minimi locali rispetto ai vicini
dt = ndi.distance_transform_edt(m, sampling=sp); sk = skeletonize(m)
pts = np.argwhere(sk); r = dt[sk]
print('punti dello scheletro', len(pts), 'raggio mediano %.2f mm' % np.median(r))
from scipy.spatial import cKDTree
T = cKDTree(pts * sp)
sospetti = []
for i, p in enumerate(pts):
    if r[i] < 0.6: continue
    idx = T.query_ball_point(p * sp, 8.0)   # vicini entro 8 mm lungo il vaso (circa)
    rr = r[idx]
    rif = np.percentile(rr, 90)
    if rif > 1.0 and r[i] / rif < 0.55 and r[i] == rr.min():
        sospetti.append((1 - r[i] / rif, tuple(p), r[i], rif))
sospetti.sort(reverse=True)
print('restringimenti del lume segmentato (diametro ridotto > 45% rispetto ai vicini):')
for s in sospetti[:12]: print('  %.0f%%  z%d y%d x%d  raggio %.2f / rif %.2f mm' % (s[0] * 100, *s[1], s[2], s[3]))
# MIP mascherate (lume + 3 mm), finestra 0-1200 HU
vm = ndi.binary_dilation(m, iterations=int(round(3 / sp.min())))
b = np.where(vm, a, -200).astype(np.float32)
for ax, nome in ((0, 'assiale'), (1, 'coronale'), (2, 'sagittale')):
    p = b.max(ax); g = np.clip((p + 100) / 1300 * 255, 0, 255).astype(np.uint8)
    if ax: g = g[::-1]
    sc = (sp[[1, 2]] if ax == 0 else sp[[0, 2]] if ax == 1 else sp[[0, 1]])
    h, w = g.shape; img = Image.fromarray(g).resize((int(w * sc[1] / sp.min() * 1.0), int(h * sc[0] / sp.min() * 1.0)))
    img.save(OUT + '257_mip_%s.png' % nome)
np.save('/tmp/257_calc.npy', calc)
print('fatto')
