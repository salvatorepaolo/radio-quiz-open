# scheda_paziente.py (26/12/2026): le tre coronarie distese (due piani a 90°) con i segmenti di ImageCAS-X, per scegliere i casi.
# Uso: python scheda_paziente.py <cartella uscita> 398 599 ...   Scala: 5 mm per tacca; sotto, densità del lume e calcio
import sys, glob, zipfile, os, numpy as np, nibabel as nib, tempfile
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric, route_through_array
from PIL import Image, ImageDraw
G = '/Volumes/Disco_dati/_grezzi_imagecas/'; Z = zipfile.ZipFile('/Volumes/Disco_dati/_grezzi_imagecasx/x.zip'); O = sys.argv[1] + '/'
SEZ = os.environ.get('SEZIONI')   # es. IVA:32:52 → sezioni perpendicolari 9×9 mm ogni mm, finestra larga, in s<paziente>.png
W = lambda a, c=300, w=1100: np.uint8(np.clip((a - (c - w / 2)) / w, 0, 1) * 255)
for n in map(int, sys.argv[2:]):
    f = glob.glob(G + f'**/{n}.img.nii.gz', recursive=True)[0]; im = nib.load(f); ori = nib.orientations.io_orientation(im.affine); V = np.asarray(nib.as_closest_canonical(im).dataobj).astype('f4')
    z = np.array(nib.as_closest_canonical(im).header.get_zooms()[:3]); t = tempfile.mkdtemp(); s = Z.extract(f'ImageCAS-X_dataset/segmentations/{n}.coronary.nii.gz', t); S = np.asarray(nib.as_closest_canonical(nib.load(s)).dataobj); N = V.shape[2]; righe = []
    B = nd.gaussian_filter(V[::2, ::2], (1, 1, 0)); d = np.array([np.abs(B[:, :, k + 1] - B[:, :, k]).mean() for k in range(N - 1)]); r = d / nd.median_filter(d, 15)
    print(n, V.shape, z.round(2), 'gradini?', [(int(N - k - 1), round(float(r[k]), 2)) for k in np.argsort(-r)[:3]])
    sangue = nd.binary_opening(V[::4, ::4, ::4] > 200, iterations=3); ao = nd.distance_transform_edt(~sangue, z * 4)
    for nome, lab in (('IVA', (1, 2)), ('CX', (1, 3)), ('CD', (9, 10))):
        m = np.isin(S, lab); L, k = nd.label(m, np.ones((3, 3, 3)))
        if not k: print('  ', nome, 'assente'); continue
        m = L == 1 + np.argmax(np.bincount(L.ravel())[1:]); P = np.argwhere(m); o = P.min(0) - 2; M = m[tuple(slice(a, b) for a, b in zip(o, P.max(0) + 3))]; p = P - o; e = nd.distance_transform_edt(M, z)
        q = np.minimum(P // 4, np.array(ao.shape) - 1); da = ao[tuple(q.T)]; T = S[tuple(P.T)] == 1; da = np.where(T, da, 1e9) if nome != 'CD' and T.any() else da; a = p[np.argmin(da)]
        D, _ = MCP_Geometric(np.where(M, 1., 1e5), sampling=tuple(z)).find_costs([tuple(a)]); D = D[tuple(p.T)]; b = p[np.argmax(np.where(D < 1e4, D, -1))]
        c = (np.array(route_through_array(np.where(M, 1 / (e + .2) ** 2, 1e5), tuple(a), tuple(b), fully_connected=True, geometric=True)[0]) + o) * z
        l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.arange(0, l[-1], .3); c = nd.gaussian_filter1d(c, 3, axis=0, mode='nearest'); Q = np.stack([np.interp(u, l, c[:, j]) for j in range(3)], 1)
        g = nd.gaussian_filter1d(np.gradient(Q, axis=0), 5, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]; v = np.cross(g[0], [.3, .2, 1.]); v /= np.linalg.norm(v); A = []
        for x in g: v = v - x * (v @ x); v /= np.linalg.norm(v); A.append(v.copy())
        A = np.array(A); C = np.cross(g, A); w = np.arange(-6, 6.01, .2); R = [nd.map_coordinates(V, ((Q[:, None] + w[None, :, None] * h[:, None]) / z).reshape(-1, 3).T, order=1).reshape(len(u), len(w)) for h in (A, C)]
        if SEZ and SEZ.split(':')[0] == nome:
            y0, y1 = map(int, SEZ.split(':')[1:]); q = np.arange(-4.5, 4.51, .15); qx, qy = np.meshgrid(q, q); T_ = []
            for y in range(y0, y1):
                i = int(y / .3); X = Q[i] + qx[..., None] * A[i] + qy[..., None] * C[i]; h = Image.fromarray(W(nd.map_coordinates(V, (X / z).reshape(-1, 3).T, order=1).reshape(qx.shape), 450, 1300)).resize((230, 230), Image.BICUBIC); ImageDraw.Draw(h).text((3, 3), f'{y} mm img {N - Q[i, 2] / z[2]:.0f}', fill=255); T_.append(np.asarray(h))
            while len(T_) % 7: T_.append(np.zeros((230, 230), 'uint8'))
            Image.fromarray(np.vstack([np.hstack(T_[j:j + 7]) for j in range(0, len(T_), 7)])).save(O + f's{n}.png')
        if os.environ.get('PUNTI'): print('   ', nome, 'mm:img/col/riga', ' '.join(f'{y}:{N - Q[int(y / .3), 2] / z[2]:.0f}/{V.shape[0] - 1 - Q[int(y / .3), 0] / z[0]:.0f}/{V.shape[1] - 1 - Q[int(y / .3), 1] / z[1]:.0f}' for y in range(0, int(l[-1]), 4)))
        lume = nd.map_coordinates(nd.gaussian_filter(V, .5), (Q / z).T, order=1); mx = np.maximum(R[0][:, 20:41].max(1), R[1][:, 20:41].max(1)); base = np.median(lume[:100]); ca = mx > base + 200
        gr, nc = nd.label(ca); foc = [(round(float(u[x[0]].start if False else u[x[0].start])), round(float(u[min(len(u) - 1, x[0].stop)])), int(mx[x[0]].max()), int(N - Q[x[0].start, 2] / z[2])) for x in nd.find_objects(gr) if x[0].stop - x[0].start > 3]
        area = np.array([((R[0][i] > (base - 50) / 2).sum() + (R[1][i] > (base - 50) / 2).sum()) for i in range(0)]); print(f'   {nome} {l[-1]:.0f} mm img {N - Q[0, 2] / z[2]:.0f}-{N - Q[-1, 2] / z[2]:.0f} lume {base:.0f} calcio (da, a mm, picco, img) {foc}')
        H = Image.new('L', (1700, 2 * 150 + 18)); dr = ImageDraw.Draw(H); L_ = min(1700, int(len(u) * 4.2)); sc = L_ / len(u) / .3
        for j, x in enumerate(R): H.paste(Image.fromarray(W(x).T).resize((L_, 150), Image.BICUBIC), (0, 18 + j * 150))
        dr.text((3, 3), f'{n} {nome}', fill=255)
        for y in range(5, int(l[-1]), 5): dr.line((y * sc, 14 if y % 10 else 9, y * sc, 18), fill=255); (y % 10 == 0) and dr.text((y * sc + 2, 3), f'{y} (i{N - Q[int(y / .3), 2] / z[2]:.0f})', fill=255) if y % 20 == 0 else None
        righe.append(np.asarray(H))
    Image.fromarray(np.vstack(righe)).save(O + f'p{n}.png')
