# Perfusione TC con IA: valutazione sui pazienti di validazione con le soglie per le mappe «delay time» (Lin et al.,
# Radiology 2016: ipoperfusione = delay ≥ 3 s, core = rCBF ≤ 30% dentro il delay ≥ 3 s): volumi e Dice rispetto alle mappe
# di riferimento di UniToBrain, ed errore medio assoluto per mappa. Uso: python valuta.py <cartella dati> <modello.pt>
import sys, os, glob, numpy as np, torch
sys.path.insert(0, os.path.dirname(__file__)); from rete import Rete, SCALA
D, pt = sys.argv[1], sys.argv[2]; VAL = os.environ.get('VALIDA', 'MOL-002,MOL-003,MOL-004,MOL-005,MOL-059,MOL-163,MOL-164,MOL-165,MOL-175').split(',')
st = torch.load(pt, map_location='cpu'); net = Rete(tuple(st.get('canali', (32, 64, 128, 256))), st.get('globale', False)); net.load_state_dict(st['rete']); net.eval()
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
    with torch.no_grad(): pr = np.concatenate([net(torch.from_numpy(x[s:s + 1]))[0:1].numpy() for s in range(len(x))]) * SCALA[None, :, None, None]
    ir, cr, sr = classi(y, m); ii, ci, si = classi(pr, m)
    r = (p, ir.sum() * vox, ii.sum() * vox, dice(ir, ii), cr.sum() * vox, ci.sum() * vox, dice(cr, ci), sr, si); tot.append(r)
    print('%s  %6.1f  %6.1f  %5.2f  %6.1f  %6.1f  %5.2f  %5.1f/%5.1f' % r)
a = np.array([t[1:] for t in tot], float)
print('correlazione volumi ipo %.3f core %.3f; dice medio ipo %.2f core %.2f' % (np.corrcoef(a[:, 0], a[:, 1])[0, 1], np.corrcoef(a[:, 3], a[:, 4])[0, 1], a[:, 2].mean(), a[:, 5].mean()))
