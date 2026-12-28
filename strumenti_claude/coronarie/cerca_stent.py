# cerca_stent.py (27/12/2026): cerca stent coronarici nelle TC di ImageCAS già scaricate. Uno stent è un tubo molto denso, lungo oltre 8 mm, largo 2-6,
# con l'interno meno denso delle maglie. Le calcificazioni sono più corte, piene e irregolari. Dà una graduatoria, da guardare a occhio.
import glob, sys, os, numpy as np, nibabel as nib
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
def uno(f):
    n = os.path.basename(f).split('.')[0]
    try:
        im = nib.load(f); V = np.asarray(im.dataobj).astype('f4'); z = np.array(im.header.get_zooms()[:3]); L = np.asarray(nib.load(f.replace('.img.', '.label.')).dataobj) > 0
        P = np.argwhere(L); a = np.maximum(P.min(0) - 8, 0); b = P.max(0) + 9; s = tuple(slice(x, y) for x, y in zip(a, b)); V = V[s]; L = L[s]
        lume = float(np.median(V[L])); D = nd.distance_transform_edt(~L, z) < 2; T = max(lume + 300, 750); M = D & (V > T); K, k = nd.label(nd.binary_dilation(M, iterations=1), np.ones((3, 3, 3))); out = []
        for i, sl in enumerate(nd.find_objects(K), 1):
            m = (K[sl] == i) & M[sl]; q = np.argwhere(m) * z
            if len(q) < 40: continue
            c = q - q.mean(0); w, v = np.linalg.eigh(np.cov(c.T)); t = c @ v[:, 2]; lun = np.ptp(t); r = np.hypot(c @ v[:, 0], c @ v[:, 1])
            if lun < 8: continue
            # asse curvo: centro per tratti di 1,5 mm; densità al centro contro quella delle maglie
            cent, bordo, largh = [], [], []
            for x in np.arange(t.min(), t.max(), 1.5):
                g = (t >= x) & (t < x + 1.5)
                if g.sum() < 4: continue
                o = q[g].mean(0); vox = np.round(o / z).astype(int) + [y.start for y in sl]; cent.append(V[tuple(np.minimum(vox, np.array(V.shape) - 1))]); bordo.append(np.percentile(V[sl][m][g], 80)); largh.append(2 * np.percentile(np.linalg.norm((q[g] - o) - np.outer((q[g] - o) @ v[:, 2], v[:, 2]), axis=1), 80))
            if len(cent) < 5: continue
            cavo = float(np.mean(np.array(cent) < np.array(bordo) - 150)); cont = len(cent) * 1.5 / lun; larg = float(np.median(largh)); reg = float(np.std(largh) / max(larg, .1)); media = float(np.median(bordo))
            out.append((round(cavo * cont * min(lun, 25) / 25, 3), round(float(lun), 1), round(float(np.median(largh)), 1), round(cavo, 2), round(cont, 2), int(V[sl][m].max()), int(lume), (P.min(0) * 0 + a + [y.start for y in sl] + [int(x) for x in (np.array(m.shape) / 2)]).tolist(), round(reg, 2), int(media), z.round(3).tolist()))
        return n, sorted(out, reverse=True)[:2]
    except Exception as e: return n, str(e)
if __name__ == '__main__':
    F = sorted(glob.glob('/Volumes/Disco_dati/_grezzi_imagecas/**/*.img.nii.gz', recursive=True)); R = []
    with ProcessPoolExecutor(4) as ex:
        for n, o in ex.map(uno, F):
            if isinstance(o, str): print('ERR', n, o, flush=True)
            for x in o if not isinstance(o, str) else []: R.append((x[0], n, x))
    for x in sorted(R, reverse=True)[:25]: print(x[1], 'punti %s lungo %s mm largo %s cavo %s continuo %s max %s lume %s centro %s irregolare %s maglie %s voxel %s' % x[2])
    print('FINE', len(F))
