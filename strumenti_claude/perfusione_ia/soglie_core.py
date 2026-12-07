# 7/12/2026: regole del core per la deconvoluzione del visualizzatore, confrontate con il core delle mappe di riferimento
# di UniToBrain (soglie di Lin 2016 sul delay time: rCBF ≤ 30% dentro delay ≥ 3 s) sui 9 pazienti di validazione
import numpy as np
D = '/Volumes/Disco_dati/_perfusione_ia'; P = 'MOL-002 MOL-003 MOL-004 MOL-005 MOL-059 MOL-163 MOL-164 MOL-165 MOL-175'.split()
vox = (0.977 ** 2) * 5 / 1000
def dice(a, b): return 2 * (a & b).sum() / max(1, a.sum() + b.sum())
regole = {
 'vecchia: rCBF<30% o (Tmax>6 e CBV<2)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < 2)),
 'nuova: rCBF<30%': lambda c, v, t, s, vs: c < .3 * s,
 'rCBF<30% e Tmax>6': lambda c, v, t, s, vs: (c < .3 * s) & (t > 6),
 'rCBF<30% o (Tmax>6 e CBV<1,5)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < 1.5)),
 'rCBF<30% o (Tmax>6 e rCBV<40%)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < .4 * vs)),
 'rCBF<30% o (Tmax>6 e rCBV<50%)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < .5 * vs)),
 'rCBF<30% o (Tmax>6 e rCBV<60%)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < .6 * vs)),
 'rCBF<30% o (Tmax>6 e rCBV<70%)': lambda c, v, t, s, vs: (c < .3 * s) | ((t > 6) & (v < .7 * vs)),
 'rCBF<38%': lambda c, v, t, s, vs: c < .38 * s,
}
ris = {k: [] for k in regole}
for p in P:
    y = np.load(f'{D}/dati_reg/{p}/y.npy').astype(np.float32); m = np.load(f'{D}/dati_reg/{p}/m.npy') > 0
    o = np.fromfile(f'{D}/soglie/{p}.out', np.float32).reshape(8, 4, 256, 256); t, c, v = o[:, 0], o[:, 1], o[:, 2]; ts = o[:, 3] > 0
    s = float(open(f'{D}/soglie/{p}.sano').read()); vs = np.median(v[ts & (t < 4)])
    sr = np.median(y[:, 0][m & (y[:, 2] < 2)]); rc = m & (y[:, 2] >= 3) & (y[:, 0] <= .3 * sr)
    for k, f in regole.items():
        cc = ts & f(c, v, t, s, vs); ris[k].append((rc.sum() * vox, cc.sum() * vox, dice(rc, cc)))
print('regola | Dice medio core | volume medio rif / regola (mL) | errore assoluto medio (mL)')
for k, l in ris.items():
    a = np.array(l); print(f'{k:42s} {a[:, 2].mean():.2f}   {a[:, 0].mean():6.1f} / {a[:, 1].mean():6.1f}   {np.abs(a[:, 0] - a[:, 1]).mean():6.1f}')
print('per paziente (rif, vecchia, solo rCBF, rCBV<60%):', [(p, round(ris[list(regole)[0]][i][0], 1), round(ris[list(regole)[0]][i][1], 1), round(ris[list(regole)[1]][i][1], 1), round(ris['rCBF<30% o (Tmax>6 e rCBV<60%)'][i][1], 1)) for i, p in enumerate(P)])
