# Perfusione TC con IA (6/12/2026): prepara i dati di UniToBrain (Perlo et al. 2022, CC BY 4.0, doi:10.5281/zenodo.5109415)
# per addestrare una rete che dalle immagini sorgente calcola le mappe CBF, CBV, Tmax (Delay), MTT, TTP.
# Per ogni paziente con 89 volumi: immagini registrate e filtrate (cartella *_Registered_Filtered_3mm_20HU) e mappe
# di riferimento (*_Maps/NLR_*), ridotte a 256x256. Uscita: <uscita>/<paziente>.npz con
#   x  (fette, 89, 256, 256) float16: HU meno la media dei primi 3 volumi (aumento di densità), in HU
#   y  (fette, 5, 256, 256) float16: CBF mL/100g/min, CBV mL/100g, Delay s, MTT s, TTP s
#   m  (fette, 256, 256) uint8: encefalo (dove le mappe sono calcolate)
# (salvati come .npy separati, letti con mmap durante l'addestramento: 100 pazienti non stanno in memoria)
# Uso: python prepara.py <cartella con le cartelle MOL-xxx_*> <uscita>
# Con MAPPE=<cartella> le immagini sono le *_Registered (non filtrate, come quelle reali) e le mappe si cercano là.
import sys, os, glob, numpy as np, pydicom
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
MAPPE = ['NLR_CBF', 'NLR_CBV', 'NLR_Delay', 'NLR_MTT', 'NLR_TTP']
def hu(d): return d.pixel_array.astype(np.float32) * float(getattr(d, 'RescaleSlope', 1) or 1) + float(getattr(d, 'RescaleIntercept', 0) or 0)
def riduci(a): return a.reshape(*a.shape[:-2], a.shape[-2] // 2, 2, a.shape[-1] // 2, 2).mean(axis=(-3, -1))
fatti = 0
MDIR = os.environ.get('MAPPE')
for cart in sorted(glob.glob(f'{SRC}/MOL-*_Registered' if MDIR else f'{SRC}/MOL-*_Registered_Filtered_3mm_20HU')):
    paz = os.path.basename(cart).split('_')[0]; dst = f'{OUT}/{paz}'
    if os.path.exists(f'{dst}/m.npy'): continue
    mp = f'{MDIR}/{os.path.basename(cart)}_Filtered_3mm_20HU_Maps' if MDIR else cart + '_Maps'
    if not all(os.path.isdir(f'{mp}/{m}') for m in MAPPE): print(paz, 'mappe mancanti'); continue
    f = sorted(glob.glob(f'{cart}/*.dcm'))
    if len(f) % 89: print(paz, 'immagini', len(f), 'non multiple di 89'); continue
    per = {}
    for x in f:
        d = pydicom.dcmread(x)
        if d.Rows != 512 or d.Columns != 512: break
        per.setdefault(round(float(d.SliceLocation), 2), []).append((int(d.AcquisitionNumber), hu(d)))
    else:
        zs = sorted(per)
        if any(len(per[z]) != 89 for z in zs): print(paz, 'volumi per fetta', {z: len(per[z]) for z in zs}); continue
        X = np.stack([np.stack([a for _, a in sorted(per[z], key=lambda t: t[0])]) for z in zs])   # (fette, 89, 512, 512)
        X = riduci(X); X = X - X[:, :3].mean(1, keepdims=True)
        Y = []
        for m in MAPPE:
            g = sorted(glob.glob(f'{mp}/{m}/*.dcm')); dd = [pydicom.dcmread(x) for x in g]
            if len(dd) != len(zs): break
            dd.sort(key=lambda d: float(d.SliceLocation))
            Y.append(np.stack([hu(d) for d in dd]))
        else:
            Y = np.stack(Y, 1)                                    # (fette, 5, 512, 512)
            M = (Y[:, 0] > 0) | (Y[:, 1] > 0) | (Y[:, 3] > 0)
            Y = riduci(np.clip(Y, 0, None)); M = riduci(M.astype(np.float32)) > 0.5
            os.makedirs(dst, exist_ok=True); np.save(f'{dst}/x.npy', np.clip(X, -50, 400).astype(np.float16)); np.save(f'{dst}/y.npy', Y.astype(np.float16)); np.save(f'{dst}/z.npy', np.array(zs, np.float32)); np.save(f'{dst}/m.npy', M.astype(np.uint8))
            fatti += 1; print(paz, X.shape, 'encefalo', int(M.sum()), flush=True)
            continue
        print(paz, 'mappe incomplete')
        continue
    print(paz, 'matrice diversa da 512')
print('fatti', fatti)
