# simula.py CARTELLA_LAVORO (10/12): stravaso attivo di mezzo di contrasto SIMULATO dentro un ematoma vero della coscia
# destra, su angio-TC TotalSegmentator s0774 (uomo di 76 anni, «ct angiography pelvis-leg», patologia «bleeding»,
# CC BY 4.0). Lo spot è una nube irregolare (circa 2,5 × 2,5 × 3,5 cm) con densità vicina a quella delle arterie al centro
# e sfumata ai margini, dentro l'ematoma del compartimento anterolaterale; rumore come quello dell'esame.
import sys, json, numpy as np
from scipy import ndimage as ndi
W = sys.argv[1]; s = 's0774'
v = np.load(f'{W}/{s}_v.npy'); K, R, C = v.shape; rng = np.random.default_rng(774)
c0 = np.array([392, 96, 56])                                      # k, riga, colonna (colonna bassa = destra del paziente)
zz, rr, cc = np.ogrid[:K, :R, :C]
d = np.sqrt(((zz - c0[0]) / 12.0) ** 2 + ((rr - c0[1]) / 9.0) ** 2 + ((cc - c0[2]) / 9.0) ** 2)
box = (slice(c0[0] - 20, c0[0] + 21), slice(c0[1] - 15, c0[1] + 16), slice(c0[2] - 15, c0[2] + 16))
forma = np.zeros(v.shape, np.float32); n = ndi.gaussian_filter(rng.normal(0, 1, v[box].shape), 2.0); n /= n.std()
forma[box] = np.clip(1.15 - d[box] + 0.35 * n, 0, None)          # nube irregolare
forma = ndi.gaussian_filter(forma, 0.8); forma /= forma.max()
spot = forma > 0.25
tessuto = (v > 10) & (v < 120)                                     # solo dentro i tessuti molli (non osso, non grasso)
spot &= tessuto
sd = float(np.std(v[c0[0] - 5:c0[0] + 5, 140:160, 20:40][(v[c0[0] - 5:c0[0] + 5, 140:160, 20:40] > 20) & (v[c0[0] - 5:c0[0] + 5, 140:160, 20:40] < 90)]))
hu = 70 + 260 * np.clip((forma - 0.25) / 0.75, 0, 1) ** 0.7       # 70 HU ai margini, ~330 al centro
rum = ndi.gaussian_filter(rng.normal(0, 1, v.shape), 0.6); rum = rum / rum.std() * sd
out = v.copy(); out[spot] = np.maximum(v[spot], (hu + rum)[spot])
np.save(f'{W}/{s}_spot.npy', out.astype(np.float32))
info = {'spot_ml': round(spot.sum() * 1.5 ** 3 / 1000, 1), 'centro_krc': c0.tolist(), 'rumore': round(sd, 1), 'hu_max': int(out[spot].max()), 'k': [int(np.where(spot)[0].min()), int(np.where(spot)[0].max())]}
json.dump(info, open(f'{W}/{s}_spot.json', 'w')); print(info)
