# ImageALCAPA (18/12): geometria, HU, etichette e contatti della coronaria sinistra con aorta e arteria polmonare.
# Uso: ~/.radioquiz-ia/venv/bin/python esamina.py 13
import sys, numpy as np, SimpleITK as sitk
from scipy import ndimage as ndi
D = '/Volumes/Disco_dati/_grezzi_alcapa/'; n = sys.argv[1]
im = sitk.ReadImage(D + n + '_image.nii'); lb = sitk.ReadImage(D + n + '_label.nii')
print('spacing', im.GetSpacing(), 'size', im.GetSize(), 'dir', [round(x, 2) for x in im.GetDirection()], 'origin', im.GetOrigin())
print('label uguale geometria', im.GetSize() == lb.GetSize() and np.allclose(im.GetOrigin(), lb.GetOrigin()))
a = sitk.GetArrayFromImage(im); l = sitk.GetArrayFromImage(lb).astype(np.int16)
print('HU p1/p50/p99/max', np.percentile(a, [1, 50, 99]).round(), a.max())
sp = np.array(im.GetSpacing())[::-1]
for v in np.unique(l):
    if v == 0: continue
    m = l == v; z, y, x = np.argwhere(m).mean(0).round().astype(int)
    print('etichetta', v, 'vol mL %.1f' % (m.sum() * sp.prod() / 1000), 'HU mediana', int(np.median(a[m])), 'centro z%d y%d x%d' % (z, y, x))
# contatti tra etichette (6-connessi)
def contatto(p, q):
    mp = l == p; dq = ndi.binary_dilation(l == q)
    return int((mp & dq).sum())
vals = [v for v in np.unique(l) if v]
print('contatti (voxel):')
for i in vals:
    print(' ', i, {j: contatto(i, j) for j in vals if j != i and contatto(i, j)})
