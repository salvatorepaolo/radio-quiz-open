# simula.py CARTELLA_LAVORO (10/12): sinusite mascellare acuta destra su TC del massiccio facciale TotalSegmentator
# s1406 (uomo di 47 anni, «ct gesichtshead», CC BY 4.0): ispessimento della mucosa lungo le pareti (circa 3 mm), livello
# idroaereo orizzontale (paziente supino: liquido posteriore) con circa metà del seno pieno, qualche bolla nel
# secreto. Il seno sinistro resta normale. Rumore come quello dell'esame. Output: s1406_sin.npy, json con i volumi.
import sys, json, numpy as np
from scipy import ndimage as ndi
W = sys.argv[1]; s = 's1406'
v = np.load(f'{W}/{s}_v.npy'); K, R, C = v.shape; rng = np.random.default_rng(1406)
box = np.zeros_like(v, bool); box[11:32, 26:59, 22:49] = True        # seno mascellare destro (colonna 0 = destra)
aria = (v < -500) & box
lab, n = ndi.label(aria); S = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
S = ndi.binary_closing(S, iterations=1) & box
# rumore dell'esame: deviazione standard in una zona omogenea del cervello
enc = v[55:62, 40:70, 40:75]; sd = float(np.std(enc[(enc > -20) & (enc < 90)])); print('rumore', round(sd, 1))
dist = ndi.distance_transform_edt(S)
mucosa = S & (dist <= 2.2)                                           # ~3 mm lungo le pareti
resto = S & ~mucosa
righe = np.where(resto)[1]; livello = int(np.percentile(righe, 48))  # metà posteriore piena di liquido
liquido = resto & (np.arange(R)[None, :, None] >= livello)
# qualche bolla vicino al livello (secreto «schiumoso»)
bolle = np.zeros_like(S)
zz, rr, cc = np.where(liquido & (np.abs(np.arange(R)[None, :, None] - livello) <= 3))
for i in rng.choice(len(zz), size=min(5, len(zz)), replace=False): bolle[zz[i], rr[i], cc[i]] = True
bolle = ndi.binary_dilation(bolle, iterations=1) & liquido
target = np.where(mucosa, 32.0, np.where(liquido, 18.0, np.nan)); target[bolle] = np.nan
nuovo = mucosa | (liquido & ~bolle)
rum = ndi.gaussian_filter(rng.normal(0, 1, v.shape), 0.6); rum = rum / rum.std() * sd
out = v.copy(); out[nuovo] = (target + rum)[nuovo]
# bordo del livello e delle pareti con volume parziale (1 voxel)
peso = ndi.gaussian_filter(nuovo.astype(float), 0.7); bordo = (peso > 0.05) & (peso < 0.95) & S & ~nuovo & ~bolle
out[bordo] = (peso * (25 + rum) + (1 - peso) * v)[bordo]
np.save(f'{W}/{s}_sin.npy', out.astype(np.float32))
vx = 1.5 ** 3 / 1000
info = {'seno_ml': round(S.sum() * vx, 1), 'mucosa_ml': round(mucosa.sum() * vx, 1), 'liquido_ml': round(liquido.sum() * vx, 1), 'riga_livello': livello, 'k': [int(np.where(S)[0].min()), int(np.where(S)[0].max())]}
json.dump(info, open(f'{W}/{s}_sin.json', 'w')); print(info)
