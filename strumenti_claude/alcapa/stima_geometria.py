# ImageALCAPA non riporta la spaziatura (pixdim 1/1/1). Stima del rapporto z/xy: nella parte orizzontale dell'arco aortico
# (etichetta 4) lo spessore verticale (in fette) deve corrispondere a quello antero-posteriore (in pixel).
# Stima della scala assoluta: diametro trasverso del torace in pixel. Uso: stima_geometria.py 13
import sys, numpy as np, SimpleITK as sitk
from scipy import ndimage as ndi
D = '/Volumes/Disco_dati/_grezzi_alcapa/'; n = sys.argv[1]
a = sitk.GetArrayFromImage(sitk.ReadImage(D + n + '_image.nii')).astype(np.int16) - 1024
l = sitk.GetArrayFromImage(sitk.ReadImage(D + n + '_label.nii'))
ao = l == 4; zz = np.where(ao.any((1, 2)))[0]
print('aorta da fetta', zz.min(), 'a', zz.max(), '(direzione z da verificare)')
# diametro dell'aorta discendente: fette basse con un solo componente piccolo e rotondo lontano dal cuore
diam = []
for z in zz:
    c, k = ndi.label(ao[z])
    for i in range(1, k + 1):
        s = (c == i); A = s.sum(); ys, xs = np.where(s)
        h, w = np.ptp(ys) + 1, np.ptp(xs) + 1
        if 80 < A < 4000 and 0.75 < h / w < 1.33: diam.append((z, 2 * np.sqrt(A / np.pi)))
d = np.array([x[1] for x in diam]); print('sezioni rotonde dell aorta: diametro mediano %.1f px (n %d)' % (np.median(d), len(d)))
# arco: colonna con estensione verticale dell'aorta in una sezione sagittale-coronale: per ogni (y,x) quante fette
sag = ao.sum(0)   # quante fette di aorta per ogni pixel (y,x)
# parte orizzontale: pixel dove l'aorta ha una sola fascia verticale breve
cand = []
for y in range(ao.shape[1]):
    for x in range(ao.shape[2]):
        col = ao[:, y, x]
        if col.sum() == 0: continue
        r = np.where(col)[0]
        if np.ptp(r) + 1 == col.sum(): cand.append(col.sum())   # un solo tratto continuo
cand = np.array(cand)
print('spessore verticale dei tratti (fette): p50 %.1f p90 %.1f' % (np.percentile(cand, 50), np.percentile(cand, 90)))
corpo = a > -400; larg = [np.ptp(np.where(corpo[z].any(0))[0]) for z in range(0, a.shape[0], 20) if corpo[z].any()]
print('larghezza del corpo (px) per fetta:', larg)
