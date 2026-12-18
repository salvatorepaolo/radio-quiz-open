# camus_misure.py: volumi del VS (area-lunghezza e Simpson biplano approssimato) e accorciamento per settori dai contorni CAMUS (gt: 1 = cavità VS)
import numpy as np, sys, gzip, struct, os
class _G:
    def __init__(s, p):
        b = gzip.open(p).read(); dim = struct.unpack("<8h", b[40:56]); dt = struct.unpack("<h", b[70:72])[0]; pd = struct.unpack("<8f", b[76:108]); off = int(struct.unpack("<f", b[108:112])[0])
        tipi = {2: np.uint8, 4: np.int16, 8: np.int32, 16: np.float32, 64: np.float64, 512: np.uint16}
        s.dataobj = np.frombuffer(b[off:], dtype=tipi[dt], count=int(np.prod(dim[1:1 + dim[0]]))).reshape(dim[1:1 + dim[0]], order="F"); s.z = pd[1:4]
    @property
    def header(s): return s
    def get_zooms(s): return s.z
class nib:
    load = _G
P = os.path.expanduser('~/mnt/Volumes--Caloggero') + '/_tcia_grezzi/referti_1216/camus/patient0038/patient0038_'
def maschere(v):
    g = nib.load(P + f'{v}_half_sequence_gt.nii.gz'); a = np.asarray(g.dataobj); sp = g.header.get_zooms()[:2]
    return (a[..., 0] == 1), (a[..., -1] == 1), sp
def dischi(m, sp, n=20):
    ys, xs = np.nonzero(m); pts = np.c_[xs * sp[0], ys * sp[1]]   # asse: dal punto più lontano dalla base (apice) al centro della base (approssimato con PCA)
    c = pts.mean(0); u, s, vt = np.linalg.svd(pts - c, full_matrices=False); ax = vt[0]; proj = (pts - c) @ ax; L = proj.max() - proj.min()
    perp = (pts - c) @ vt[1]; ds = []
    for k in range(n):
        lo = proj.min() + L * k / n; hi = lo + L / n; sel = (proj >= lo) & (proj < hi)
        ds.append(perp[sel].max() - perp[sel].min() if sel.any() else 0)
    return np.array(ds), L
r = {}
for v in ('4CH', '2CH'):
    ed, es, sp = maschere(v); r[v] = (dischi(ed, sp), dischi(es, sp))
    print(v, 'pixel', sp, 'area ED cm2', round(ed.sum() * sp[0] * sp[1] / 100, 1), 'ES', round(es.sum() * sp[0] * sp[1] / 100, 1))
for t, nome in ((0, 'ED'), (1, 'ES')):
    (d4, L4), (d2, L2) = r['4CH'][t], r['2CH'][t]; L = max(L4, L2); V = np.pi / 4 * np.sum(d4 * d2) * (L / 20) / 1000
    print(nome, 'Simpson biplano ml', round(V), 'L mm', round(L))
# accorciamento dei diametri per terzi (basale, medio, apicale) nelle due viste
for v in ('4CH', '2CH'):
    (de, Le), (ds, Ls) = r[v]
    for nome, sl in (('terzo A', slice(0, 7)), ('terzo B', slice(7, 14)), ('terzo C', slice(14, 20))):
        print(v, nome, 'diametro ED', round(de[sl].mean(), 1), 'ES', round(ds[sl].mean(), 1), 'accorciamento %', round(100 * (1 - ds[sl].mean() / de[sl].mean())))
