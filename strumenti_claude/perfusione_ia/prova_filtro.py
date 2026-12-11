# Le immagini dei casi e degli esami degli utenti non sono filtrate come quelle di addestramento (Registered_Filtered_3mm_20HU,
# filtro che conserva i bordi). Prova: dalle immagini «Registered» di un paziente di validazione, ridotte a 256, con un
# filtro bilaterale (spaziale σs pixel, intensità σr HU) prima della rete; confronto con la rete sulle immagini filtrate
# della collezione e con le mappe di riferimento. Uso: python prova_filtro.py <cartella Registered> <cartella dati paziente> <modello.pt>
import sys, os, glob, numpy as np, pydicom, torch
sys.path.insert(0, os.path.dirname(__file__)); from rete import Rete, SCALA
R, P, pt = sys.argv[1:4]
st = torch.load(pt, map_location='cpu'); net = Rete(tuple(st.get('canali', (32, 64, 128, 256))), st.get('globale', False)); net.load_state_dict(st['rete']); net.eval()
per = {}
for x in sorted(glob.glob(f'{R}/*.dcm')):
    d = pydicom.dcmread(x); per.setdefault(round(float(d.SliceLocation), 2), []).append((int(d.AcquisitionNumber), d.pixel_array.astype(np.float32) * float(d.RescaleSlope) + float(d.RescaleIntercept)))
zs = sorted(per); X = np.stack([np.stack([a for _, a in sorted(per[z], key=lambda t: t[0])]) for z in zs])
X = X.reshape(*X.shape[:-2], 256, 2, 256, 2).mean(axis=(-3, -1))
def bil(img, ss, sr, r):
    out = np.zeros_like(img); w = np.zeros_like(img)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            sh = np.roll(np.roll(img, dy, -2), dx, -1); k = np.exp(-(dy * dy + dx * dx) / (2 * ss ** 2)) * np.exp(-((sh - img) ** 2) / (2 * sr ** 2)); out += k * sh; w += k
    return out / w
Xf = np.load(f'{P}/x.npy').astype(np.float32); Y = np.load(f'{P}/y.npy').astype(np.float32); M = np.load(f'{P}/m.npy') > 0
def rete(x):
    with torch.no_grad(): return np.concatenate([net(torch.from_numpy(x[s:s + 1].astype(np.float32)))[0:1].numpy() for s in range(len(x))]) * SCALA[None, :, None, None]
def ipo(y): return (y[:, 2] > float(os.environ.get('SOGLIA', 6))) & M
def dice(a, b): return 2 * (a & b).sum() / max(1, a.sum() + b.sum())
pf = rete(Xf); print('filtrate della collezione: dice Tmax>6 con riferimento %.2f, MAE CBF %.1f' % (dice(ipo(pf), ipo(Y)), np.abs(pf[:, 0] - Y[:, 0])[M].mean()))
for nome, f in [('senza filtro', lambda a: a), ('bil 1,5 px 20 HU', lambda a: bil(a, 1.5, 20, 3)), ('bil 1 px 20 HU', lambda a: bil(a, 1.0, 20, 2)), ('bil 1,5 px 40 HU', lambda a: bil(a, 1.5, 40, 3))]:
    x = f(X.copy()); x = x - x[:, :3].mean(1, keepdims=True); x = np.clip(x, -50, 400)
    p = rete(x); print('%-18s dice Tmax>6 rif %.2f, con le filtrate %.2f; MAE CBF %.1f; diff ingresso %.2f HU' % (nome, dice(ipo(p), ipo(Y)), dice(ipo(p), ipo(pf)), np.abs(p[:, 0] - Y[:, 0])[M].mean(), np.abs(x - Xf).mean(1)[M].mean()))
