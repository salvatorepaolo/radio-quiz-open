# valuta_isles.py (11/12/2026): validazione esterna della rete di perfusione su ISLES 2018 (Zenodo 10.5281/zenodo.17736412,
# CC BY 4.0 / ODbL 1.0; Cereda et al. 2016; Hakim et al. 2021). Il riferimento è il core disegnato sulla diffusione RM fatta entro
# 3 ore dalla TC (maschera OT), non le mappe di un altro software. Ingresso, tessuto, soglie e volumi come nel browser
# (web/perfusione-ia.js): riduzione intera a ~256, 89 tempi ogni 0,5 s, aumento di densità tagliato a −50/400 HU,
# tessuto 10-70 HU sulla prima immagine lontano da osso e aria; ipo = delay ≥ 3 s; core = CBF ≤ 30% del sano (delay < 2 s).
# Confronto anche con le mappe del software di ISLES (CBF, Tmax) e le soglie classiche (core = rCBF < 30%, Tmax > 6 s).
# Uso: python valuta_isles.py <cartella TRAINING> <cases.jsonl> <modello.pt[,altro.pt]> [uscita.tsv]   (DT=1 se manca nell'header)
import sys, os, glob, json, numpy as np, nibabel as nib, torch
sys.path.insert(0, os.path.dirname(__file__)); from rete import Rete, SCALA
R, J, PT = sys.argv[1:4]; OUT = sys.argv[4] if len(sys.argv) > 4 else None
def apri(f):
    st = torch.load(f, map_location='cpu'); n = Rete(tuple(st.get('canali', (32, 64, 128, 256))), st.get('globale', False), st.get('vicini', 0)); n.load_state_dict(st['rete']); n.eval(); return n, st
RETI = [apri(f) for f in PT.split(',')]; V = RETI[0][1].get('vicini', 0)
net = lambda t: sum(n(t) for n, _ in RETI) / len(RETI)
info = {}
for l in open(J):
    d = json.loads(l)
    if d['split'] == 'train': info[d['case_id']] = d   # i nomi case_N si ripetono tra training e test
def trova(c, mod):
    f = glob.glob(f'{c}/SMIR.Brain.XX.O.{mod}.*/*.nii*'); return f[0] if f else None
from scipy.ndimage import binary_dilation
def tessuto(f):
    brutto = binary_dilation((f > 150) | (f < -50), np.ones((5, 5), bool)); return (f >= 10) & (f <= 70) & ~brutto
def ingresso(v, t, r):   # v (T, H, W) HU, t tempi (s) → (89, h, w)
    T, H, W = v.shape; h, w = H // r, W // r
    v = v[:, :h * r, :w * r].reshape(T, h, r, w, r).mean((2, 4)); t = t - t[0]; G = np.arange(89) * 0.5
    j = np.clip(np.searchsorted(t, G, side='right') - 1, 0, T - 2); f = np.clip((G - t[j]) / np.maximum(t[j + 1] - t[j], 1e-6), 0, 1)[:, None, None]
    x = v[j] * (1 - f) + v[j + 1] * f; x[G >= t[-1]] = v[-1]; x = x - x[:3].mean(0, keepdims=True)
    return np.clip(x, -50, 400).astype(np.float32), v[0]
def dice(a, b): return 2 * (a & b).sum() / max(1, a.sum() + b.sum())
righe = []
for c in sorted(glob.glob(f'{R}/case_*'), key=lambda p: int(p.split('_')[-1])):
    cid = os.path.basename(c); o = trova(c, 'OT')
    if not o: continue
    img = nib.load(trova(c, 'CT_4DPWI')); a = np.asarray(img.dataobj, np.float32)   # (X, Y, Z, T)
    z = img.header.get_zooms(); dt = float(os.environ.get('DT', 0)) or (z[3] if len(z) > 3 and 0.2 < z[3] < 5 else 1.0)
    X, Y, Z, T = a.shape; r = max(1, round(max(X, Y) / 256)); t = np.arange(T) * dt
    ot = np.asarray(nib.load(o).dataobj) > 0
    cbfI = np.asarray(nib.load(trova(c, 'CT_CBF')).dataobj, np.float32); tmI = np.asarray(nib.load(trova(c, 'CT_Tmax')).dataobj, np.float32)
    ing, prime = [], []
    for k in range(Z):
        x, p = ingresso(np.transpose(a[:, :, k, :], (2, 1, 0)), t, r); ing.append(x); prime.append(p)   # (T, Y, X): righe = Y
    pred, tes = [], []
    for k in range(Z):
        inp = np.concatenate([ing[min(max(k + d, 0), Z - 1)] for d in range(-V, V + 1)], 0)
        h, w = inp.shape[1:]; h8, w8 = -(-h // 8) * 8, -(-w // 8) * 8; q = np.zeros((inp.shape[0], h8, w8), np.float32); q[:, :h, :w] = inp
        with torch.no_grad(): p = net(torch.from_numpy(q)[None])[0].numpy()[:, :h, :w] * SCALA[:, None, None]
        pred.append(p); tes.append(tessuto(prime[k]))
    pred = np.stack(pred); tes = np.stack(tes)          # (Z, 5, h, w), (Z, h, w)
    sani = pred[:, 0][tes & (pred[:, 2] < 2)]; sano = np.median(sani) if sani.size else np.nan
    ipo = tes & (pred[:, 2] >= 3); core = ipo & (pred[:, 0] <= 0.3 * sano)
    # riferimento e mappe di ISLES nello stesso spazio ridotto (Z, h, w)
    def rid(m, fun='max'):
        m = np.transpose(m, (2, 1, 0))[:, :h * r, :w * r].reshape(Z, h, r, w, r); return m.max((2, 4)) if fun == 'max' else m.mean((2, 4))
    otr = rid(ot.astype(np.float32), 'mean') >= 0.5; cbfr, tmr = rid(cbfI, 'mean'), rid(tmI, 'mean')
    tesI = cbfr > 0; sanoI = np.median(cbfr[tesI & (tmr < 4)]) if (tesI & (tmr < 4)).any() else np.nan
    coreI = tesI & (cbfr < 0.3 * sanoI); penI = tesI & (tmr > 6)
    vox = (z[0] * r) * (z[1] * r) * z[2] / 1000
    rr = dict(caso=cid, paziente=info.get(cid, {}).get('patient_id', ''), strati=Z, tempi=T, dt=dt, ot_mL=otr.sum() * vox,
              rete_core_mL=core.sum() * vox, rete_ipo_mL=ipo.sum() * vox, dice_rete=dice(core, otr),
              isles_core_mL=coreI.sum() * vox, isles_tmax6_mL=penI.sum() * vox, dice_isles=dice(coreI, otr), cbf_sano=sano)
    righe.append(rr); print('\t'.join(f'{v:.2f}' if isinstance(v, float) else str(v) for v in rr.values()), flush=True)
a = np.array([[r['ot_mL'], r['rete_core_mL'], r['dice_rete'], r['isles_core_mL'], r['dice_isles']] for r in righe])
print(f"casi {len(a)}: Dice medio rete {a[:,2].mean():.3f} (software ISLES rCBF<30% {a[:,4].mean():.3f}); correlazione volumi rete {np.corrcoef(a[:,0],a[:,1])[0,1]:.3f}, ISLES {np.corrcoef(a[:,0],a[:,3])[0,1]:.3f}; errore medio volume rete {np.abs(a[:,1]-a[:,0]).mean():.1f} mL, ISLES {np.abs(a[:,3]-a[:,0]).mean():.1f} mL")
if OUT: json.dump(righe, open(OUT, 'w'), indent=1, default=float)
