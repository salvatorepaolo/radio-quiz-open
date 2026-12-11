# Perfusione TC con IA: valutazione sui pazienti di validazione con le soglie per le mappe «delay time» (Lin et al.,
# Radiology 2016: ipoperfusione = delay ≥ 3 s, core = rCBF ≤ 30% dentro il delay ≥ 3 s): volumi e Dice rispetto alle mappe
# di riferimento di UniToBrain, ed errore medio assoluto per mappa. Uso: python valuta.py <cartella dati> <modello.pt>
import sys, os, glob, numpy as np, torch
sys.path.insert(0, os.path.dirname(__file__)); from rete import Rete, SCALA
D, pt = sys.argv[1], sys.argv[2]; VAL = os.environ.get('VALIDA', 'MOL-002,MOL-003,MOL-004,MOL-005,MOL-059,MOL-163,MOL-164,MOL-165,MOL-175').split(',')
# 11/12: più file separati da virgola = media delle mappe dei modelli (ensemble); devono avere gli stessi «vicini»
def apri(f):
    st = torch.load(f, map_location='cpu'); n = Rete(tuple(st.get('canali', (32, 64, 128, 256))), st.get('globale', False), st.get('vicini', 0)); n.load_state_dict(st['rete']); n.eval(); return n, st
RETI = [apri(f) for f in pt.split(',')]; st = RETI[0][1]; assert len({r[1].get('vicini', 0) for r in RETI}) == 1
net = lambda t: sum(n(t) for n, _ in RETI) / len(RETI)
# 7/12: PROTOCOLLO_TEST=dt,durata (es. 2,40) valuta su un protocollo simulato diverso (stessa interpolazione del browser)
PROT_T = os.environ.get('PROTOCOLLO_TEST')
def prot_test(x):
    dt, dur = (float(q) for q in PROT_T.split(',')); G = np.arange(x.shape[1]) * 0.5; t = np.arange(0, dur + 1e-6, dt); t = t[t <= G[-1]]
    # interpolazione lineare sui tempi del protocollo, poi di nuovo sulla griglia di 0,5 s (ultimo valore ripetuto)
    j = np.minimum((t / 0.5).astype(int), len(G) - 2); f = (t / 0.5 - j)[None, :, None, None]
    cam = x[:, j] * (1 - f) + x[:, j + 1] * f
    k = np.maximum(np.minimum(np.searchsorted(t, G, side='right') - 1, len(t) - 2), 0); g = np.clip((G - t[k]) / (t[k + 1] - t[k]), 0, 1)[None, :, None, None]
    r = cam[:, k] * (1 - g) + cam[:, k + 1] * g; r[:, G >= t[-1]] = cam[:, -1:]
    return np.clip(r - r[:, :3].mean(1, keepdims=True), -50, 400).astype(np.float32)
def classi(y, m):
    cbf, cbv, tmax = y[:, 0], y[:, 1], y[:, 2]; t = m > 0
    sano = np.median(cbf[t & (tmax < 2)]) if (t & (tmax < 2)).any() else np.nan
    ipo = t & (tmax >= 3); core = ipo & (cbf <= 0.3 * sano)
    return ipo, core, sano
def dice(a, b): return 2 * (a & b).sum() / max(1, a.sum() + b.sum())
vox = (0.488281 * 2) ** 2 * 5 / 1000   # mL per voxel 256×256, strato 5 mm
print('paziente  ipo_rif  ipo_IA  dice_ipo  core_rif  core_IA  dice_core  rCBF_sano(rif/IA)')
tot = []
for p in VAL:
    d = f'{D}/{p}'
    if not os.path.exists(f'{d}/m.npy'): continue
    x = np.load(f'{d}/x.npy').astype(np.float32); y = np.load(f'{d}/y.npy').astype(np.float32); m = np.load(f'{d}/m.npy')
    V = st.get('vicini', 0)
    if PROT_T: x = prot_test(x)
    inp = lambda s: np.concatenate([x[min(max(s + d, 0), len(x) - 1)] for d in range(-V, V + 1)], 0)[None]
    with torch.no_grad(): pr = np.concatenate([net(torch.from_numpy(inp(s))).numpy() for s in range(len(x))]) * SCALA[None, :, None, None]
    ir, cr, sr = classi(y, m); ii, ci, si = classi(pr, m)
    r = (p, ir.sum() * vox, ii.sum() * vox, dice(ir, ii), cr.sum() * vox, ci.sum() * vox, dice(cr, ci), sr, si); tot.append(r)
    print('%s  %6.1f  %6.1f  %5.2f  %6.1f  %6.1f  %5.2f  %5.1f/%5.1f' % r)
a = np.array([t[1:] for t in tot], float)
print('correlazione volumi ipo %.3f core %.3f; dice medio ipo %.2f core %.2f' % (np.corrcoef(a[:, 0], a[:, 1])[0, 1], np.corrcoef(a[:, 3], a[:, 4])[0, 1], a[:, 2].mean(), a[:, 5].mean()))
