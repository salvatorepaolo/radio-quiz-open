# prepara_ts.py SOGGETTO CARTELLA_TS CARTELLA_LAVORO [maschera ...] (10/12): come encefalo_basi/prepara.py, per qualsiasi
# TC TotalSegmentator e qualsiasi maschera. Volume LPS v[k,riga,colonna]: k dai piedi alla testa, colonna 0 = destra del
# paziente, riga 0 = anteriore. Scrive <s>_v.npy, <s>_<maschera>.npy, <s>_pos.npy, <s>_geo.json (per scrivi_dicom.py).
import sys, json, nibabel as nib, numpy as np
s, T, W = sys.argv[1:4]; masch = sys.argv[4:]
im = nib.as_closest_canonical(nib.load(f'{T}/{s}_ct.nii.gz')); a = im.get_fdata().astype(np.float32)
def lps(x): return np.ascontiguousarray(np.transpose(x[::-1, ::-1, :], (2, 1, 0)))
np.save(f'{W}/{s}_v.npy', lps(a))
for m in masch: np.save(f'{W}/{s}_{m}.npy', lps(nib.as_closest_canonical(nib.load(f'{T}/{s}_{m}.nii.gz')).get_fdata() > 0.5))
A = im.affine; nI, nJ, nK = a.shape
pos = [[-r[0], -r[1], r[2]] for r in (A @ [nI - 1, nJ - 1, k, 1] for k in range(nK))]
lv = lambda x: np.array([-x[0], -x[1], x[2]]); cd = lv(-A[:3, 0]); rd = lv(-A[:3, 1])
json.dump({'iop': list(cd / np.linalg.norm(cd)) + list(rd / np.linalg.norm(rd)), 'ps': [float(np.linalg.norm(rd)), float(np.linalg.norm(cd))], 'st': float(np.linalg.norm(A[:3, 2]))}, open(f'{W}/{s}_geo.json', 'w'))
np.save(f'{W}/{s}_pos.npy', np.array(pos)); print(s, lps(a).shape, np.abs(np.diag(A))[:3])
