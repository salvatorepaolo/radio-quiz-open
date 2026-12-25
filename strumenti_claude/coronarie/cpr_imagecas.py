# cpr_imagecas.py (25/12/2026): distende la discendente anteriore e la coronaria destra dei pazienti ImageCAS (percorso nella
# segmentazione degli autori) e ne stampa densità e distanza dal grasso. Uso: python cpr_imagecas.py <cartella uscita> 93 95 96
import sys, numpy as np, nibabel as nib
from scipy import ndimage as nd
from skimage.graph import route_through_array
from PIL import Image, ImageDraw
B = '/Volumes/Disco_dati/_grezzi_imagecas/1-200/'; O = sys.argv[1] + '/'
W = lambda a, c, w: np.uint8(np.clip((a - (c - w / 2)) / w, 0, 1) * 255)
def percorso(L, a, b):
    o = [max(0, x.min() - 2) for x in np.where(L)]; S = L[tuple(slice(k, None) for k in o)]
    d = nd.distance_transform_edt(S); c = np.where(S, 1 / (d + .3) ** 2, 1e4)
    p, _ = route_through_array(c, tuple(np.array(a) - o), tuple(np.array(b) - o), fully_connected=True, geometric=True); return np.array(p) + o
for i in map(int, sys.argv[2:]):
    im = nib.as_closest_canonical(nib.load(B + f'{i}.img.nii.gz')); V = np.asarray(im.dataobj).astype('float32'); z = np.array(im.header.get_zooms()[:3])
    L = np.asarray(nib.as_closest_canonical(nib.load(B + f'{i}.label.nii.gz')).dataobj) > 0; nz = V.shape[2]
    lab, n = nd.label(L, np.ones((3, 3, 3))); v = nd.sum(L, lab, range(1, n + 1)); due = np.argsort(-v)[:2] + 1
    cx = {k: np.argwhere(lab == k)[:, 0].mean() for k in due}; sin, des = min(cx, key=cx.get), max(cx, key=cx.get)   # RAS: x cresce verso destra
    for nome, k in (('IVA', sin), ('CD', des)):
        c = np.argwhere(lab == k); m = np.array([256, 256, 0])
        # ostio: punto più vicino al centro dell'aorta (verso l'altra coronaria); fine IVA: punto più anteriore in basso; fine CD: il più basso
        altra = np.argwhere(lab == (des if k == sin else sin)); alt = altra[np.argmax(altra[:, 2])]
        cand = c[c[:, 2] > np.percentile(c[:, 2], 70)]; a = cand[np.argmax(cand[:, 0])] if k == sin else cand[np.argmin(cand[:, 0])]
        f = c[np.argmax(c[:, 1] - .8 * c[:, 2] * z[2] / z[0])] if k == sin else c[np.argmin(c[:, 2])]
        p = percorso(lab == k, a, f).astype(float); mm = p * z; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mm, axis=0), axis=1))]
        u = np.arange(0, s[-1], .4); q = np.stack([np.interp(u, s, nd.gaussian_filter1d(mm[:, j], 6)) for j in range(3)], 1)
        t = np.gradient(nd.gaussian_filter1d(q, 4, axis=0), axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
        n1 = np.cross(t[0], [0, 0, 1.]); n1 /= np.linalg.norm(n1); N = []
        for r in t: n1 = n1 - r * (n1 @ r); n1 /= np.linalg.norm(n1); N.append(n1.copy())
        N = np.array(N); M = np.cross(t, N); w = np.arange(-9, 9.01, .25); R = []
        for g in (N, M): P = (q[:, None] + w[None, :, None] * g[:, None]) / z; R.append(nd.map_coordinates(V, P.reshape(-1, 3).T, order=1).reshape(len(u), len(w)))
        th = np.linspace(0, 2 * np.pi, 24, endpoint=False)
        def anello(r): P = (q[:, None] + r * (np.cos(th)[None, :, None] * N[:, None] + np.sin(th)[None, :, None] * M[:, None])) / z; return nd.map_coordinates(V, P.reshape(-1, 3).T, order=1).reshape(len(u), 24)
        fuori = np.median(np.maximum(anello(3.5), -150), 1); lume = nd.map_coordinates(V, (q / z).T, order=1); mx = nd.maximum_filter(np.maximum(R[0][:, 28:45], R[1][:, 28:45]), 1).max(1)
        print(f'{i} {nome} lunghezza {s[-1]:.0f} mm, da img {nz - a[2]} a {nz - f[2]}')
        for g in range(0, len(u), 12): print(f'   {u[g]:5.0f} mm img {nz - q[g, 2] / z[2]:.0f} col {511 - q[g, 0] / z[0]:.0f} riga {511 - q[g, 1] / z[1]:.0f} lume {lume[g:g + 12].mean():.0f} max {mx[g:g + 12].max():.0f} intorno {fuori[g:g + 12].mean():.0f}')
        I = [Image.fromarray(W(r, 250, 900)[:, ::-1].T).resize((min(1900, int(len(u) * 5)), 330)) for r in R]; H = Image.new('L', (I[0].width, 670)); H.paste(I[0], (0, 0)); H.paste(I[1], (0, 340)); ImageDraw.Draw(H).text((5, 5), f'{i} {nome}', fill=255); H.save(O + f'cpr{i}_{nome}.png')
