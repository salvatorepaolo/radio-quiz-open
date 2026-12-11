"""Cerca nei labelsTr di MSWAL (CC BY-NC 4.0, solo sito gratuito) i calcoli (etichetta 2) e ne descrive le componenti:
volume, posizione (frazione dell'altezza del volume, 0 = basso), distanza dalla linea mediana. Serve a trovare calcoli dell'uretere."""
import glob, json, nibabel as nib, numpy as np
from scipy import ndimage
R = []
for f in sorted(glob.glob('/Volumes/Caloggero/_nuovi_grezzi/mswal/labelsTr/*.nii.gz')):
    try: im = nib.load(f); a = np.asarray(im.dataobj)
    except Exception as e: continue
    sp = im.header.get_zooms(); m = a == 2
    if not m.any(): continue
    lab, n = ndimage.label(m); nx = a.shape[0]
    comps = []
    for i in range(1, n + 1):
        idx = np.argwhere(lab == i); v = len(idx) * sp[0] * sp[1] * sp[2]
        if v < 15: continue
        c = idx.mean(0); comps.append({'mm3': round(v), 'z': round(c[2] / a.shape[2], 2), 'dx_mm': round(abs(c[0] - nx / 2) * sp[0]), 'diam_mm': round((np.ptp(idx, 0) + 1).max() * max(sp[:2]), 1)})
    if comps: R.append({'caso': f.split('/')[-1][:11], 'forma': a.shape, 'sp': [round(float(s), 2) for s in sp], 'calcoli': comps})
json.dump(R, open('/Volumes/Caloggero/_nuovi_grezzi/mswal/calcoli.json', 'w'), indent=1)
print(len(R), 'casi con calcoli')
# candidati uretere: componente vicina alla linea mediana (< 60 mm) e sotto il terzo superiore, e pochi calcoli
for r in R:
    u = [c for c in r['calcoli'] if c['dx_mm'] < 60 and c['diam_mm'] >= 3]
    if u and len(r['calcoli']) <= 4: print(r['caso'], r['forma'], r['sp'], r['calcoli'])
