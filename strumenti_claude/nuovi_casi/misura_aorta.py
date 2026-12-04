# misura_aorta.py (4/12/2026): per ogni TC di AortaSeg-60 (CC0) il diametro dell'aorta fetta per fetta dalla maschera
# di TotalSegmentator: diametro massimo (equivalente all'area e asse maggiore) nel tratto toracico e addominale.
# Serve a scegliere i casi di aneurisma e a scrivere la risposta attesa; i numeri vanno controllati sulle immagini.
import sys, glob, os, json, numpy as np, nibabel as nib
from scipy import ndimage as ndi
out = {}
for d in sorted(glob.glob(os.path.join(sys.argv[1], '*_[0-9][0-9]'))):
    n = os.path.basename(d); im = nib.load(f'{d}/nifti/{n}_image.nii.gz'); sg = nib.load(f'{d}/segmentation/{n}_segmentation.nii.gz')
    m = np.asarray(sg.dataobj) > 0; zx, zy, zz = [float(x) for x in sg.header.get_zooms()[:3]]
    ax = nib.aff2axcodes(sg.affine); righe = []
    for k in range(m.shape[2]):
        s = m[:, :, k]
        if s.sum() < 20: continue
        lab, nl = ndi.label(s); 
        for j in range(1, nl + 1):
            c = lab == j; a = c.sum() * zx * zy
            if a < 50: continue
            ii, jj = np.nonzero(c); cx, cy = ii.mean(), jj.mean()
            # asse maggiore: estensione massima su 18 direzioni
            p = np.stack([(ii - cx) * zx, (jj - cy) * zy], 1); mx = 0
            for t in np.linspace(0, np.pi, 18, endpoint=False):
                pr = p @ np.array([np.cos(t), np.sin(t)]); mx = max(mx, pr.max() - pr.min())
            righe.append((k, round(2 * np.sqrt(a / np.pi), 1), round(mx, 1), round(cx), round(cy)))
    z = im.affine @ np.array([0, 0, 1, 0]); 
    out[n] = {'forma': im.shape, 'pixel': [round(zx, 2), round(zy, 2), round(zz, 2)], 'assi': ax, 'righe': righe}
    top = sorted(righe, key=lambda r: -r[1])[:3]
    print(n, im.shape, [round(zx, 2), round(zy, 2), round(zz, 2)], ax, 'diametro equivalente massimo:', top, flush=True)
json.dump(out, open('aorta_misure.json', 'w'))
