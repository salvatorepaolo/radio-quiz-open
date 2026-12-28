# cpr_stent.py: i tre vasi di un paziente distesi per intero con finestra larga e, sotto, profilo: densità al centro e al bordo (anello) ogni 0,5 mm.
# Uno stent è un tratto con bordo denso continuo e centro meno denso, con inizio e fine netti. Uso: python cpr_stent.py uscita.png 293 386 …
import sys, glob, zipfile, tempfile, numpy as np, nibabel as nib
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric, route_through_array
from PIL import Image, ImageDraw
Z = zipfile.ZipFile('/Volumes/Disco_dati/_grezzi_imagecasx/x.zip'); W = lambda a: np.uint8(np.clip((a + 100) / 1700, 0, 1) * 255); righe = []
for n in sys.argv[2:]:
    f = glob.glob(f'/Volumes/Disco_dati/_grezzi_imagecas/**/{n}.img.nii.gz', recursive=True)[0]; im = nib.as_closest_canonical(nib.load(f)); V = np.asarray(im.dataobj).astype('f4'); z = np.array(im.header.get_zooms()[:3])
    try: S = np.asarray(nib.as_closest_canonical(nib.load(Z.extract(f'ImageCAS-X_dataset/segmentations/{n}.coronary.nii.gz', tempfile.mkdtemp()))).dataobj); X = True
    except KeyError: S = np.asarray(nib.as_closest_canonical(nib.load(f.replace('.img.', '.label.'))).dataobj); X = False; print(n, 'senza ImageCAS-X')
    ao = nd.distance_transform_edt(nd.binary_opening(V[::4, ::4, ::4] > 200, iterations=3) == 0, z * 4)
    for nome, lab in ((('IVA', (1, 2)), ('CX', (1, 3)), ('CD', (9, 10))) if X else (('A', 1), ('B', 2))):
        if X: m = np.isin(S, lab); L, k = nd.label(m, np.ones((3, 3, 3))); 
        else: L, k = nd.label(S > 0, np.ones((3, 3, 3)))
        if not k: continue
        c = np.bincount(L.ravel())[1:]; o = np.argsort(-c); j = 0 if X else lab - 1
        if j >= len(o): continue
        m = L == 1 + o[j]; P = np.argwhere(m); lo = P.min(0) - 2; M = m[tuple(slice(a, b) for a, b in zip(lo, P.max(0) + 3))]; p = P - lo; e = nd.distance_transform_edt(M, z)
        da = ao[tuple(np.minimum(P // 4, np.array(ao.shape) - 1).T)]; a = p[np.argmin(da)]; D, _ = MCP_Geometric(np.where(M, 1., 1e5), sampling=tuple(z)).find_costs([tuple(a)]); D = D[tuple(p.T)]; b = p[np.argmax(np.where(D < 1e4, D, -1))]
        l = (np.array(route_through_array(np.where(M, 1 / (e + .2) ** 2, 1e5), tuple(a), tuple(b), fully_connected=True, geometric=True)[0]) + lo) * z; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; u = np.arange(0, min(s[-1], 130), .25)
        Q = nd.gaussian_filter1d(np.stack([np.interp(u, s, l[:, q]) for q in range(3)], 1), 5, axis=0, mode='nearest'); g = nd.gaussian_filter1d(np.gradient(Q, axis=0), 6, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]; v = np.cross(g[0], [.3, .2, 1.]); v /= np.linalg.norm(v); A = []
        for x in g: v = v - x * (v @ x); v /= np.linalg.norm(v); A.append(v.copy())
        A = np.array(A); C = np.cross(g, A); t = np.arange(-5, 5.01, .15); R = [nd.map_coordinates(V, ((Q[:, None] + t[None, :, None] * h[:, None]) / z).reshape(-1, 3).T, order=1).reshape(len(u), len(t)) for h in (A, C)]
        th = np.linspace(0, 2 * np.pi, 24, endpoint=False); rr = np.arange(0, 3, .15); pol = nd.map_coordinates(V, ((Q[:, None, None] + rr[None, None, :, None] * (np.cos(th)[None, :, None, None] * A[:, None, None] + np.sin(th)[None, :, None, None] * C[:, None, None])) / z).reshape(-1, 3).T, order=1).reshape(len(u), 24, len(rr))
        cen = pol[:, :, :3].mean((1, 2)); picco = pol[:, :, 4:14].max(2); anello = np.percentile(picco, 25, axis=1)   # anche il quarto meno denso del giro: una placca eccentrica non lo alza
        T = Image.new('L', (1700, 300)); 
        for q, r in enumerate(R): T.paste(Image.fromarray(W(r.T)).resize((len(u) * 3, 110)), (60, 4 + q * 114))
        d = ImageDraw.Draw(T); d.text((4, 40), f'{n}\n{nome}', fill=255); y = lambda h: 298 - np.clip(h, 0, 1600) / 1600 * 66
        for cu, col in ((nd.median_filter(cen, 5), 110), (nd.median_filter(anello, 5), 255)): d.line([(60 + i * 3, y(h)) for i, h in enumerate(cu)], fill=col, width=2)
        for mm in range(0, int(u[-1]), 10): d.line([(60 + mm * 12, 230), (60 + mm * 12, 236)], fill=200); 
        diff = nd.median_filter(anello - cen, 9); K, k = nd.label(diff > 80); lun = [(np.sum(K == i) * .25, round(np.where(K == i)[0][0] * .25), int(anello[K == i].mean()), int(cen[K == i].mean())) for i in range(1, k + 1)]; print(n, nome, 'tratti con anello (mm, inizio, HU anello, HU centro):', sorted(lun, reverse=True)[:3]); righe.append(T)
O = Image.new('L', (1700, 304 * len(righe)))
for i, r in enumerate(righe): O.paste(r, (0, i * 304))
O.save(sys.argv[1])
