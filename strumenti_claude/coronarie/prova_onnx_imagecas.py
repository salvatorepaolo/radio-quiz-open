# Prova della rete delle coronarie (ONNX) su casi ImageCAS con la segmentazione di riferimento: Dice, con e senza la
# riduzione del rumore TV (Chambolle) usata in addestramento. Riproduce la preparazione del codice originale
# (RAS, 1 mm, ritaglio del corpo > −500 HU con margine 8, finestra −260…760 → 0…1), finestre 96³ sovrapposte al 50%
# con la media dei logit, softmax, soglia 0,5. Uso: prova_onnx_imagecas.py N.img.nii.gz [...]
import sys, time, numpy as np, nibabel as nib, onnxruntime as ort
from nibabel.processing import resample_to_output
from skimage.restoration import denoise_tv_chambolle
M = '/Volumes/Disco_dati/_modelli_coronarie/coronarie_unet.onnx'
o = ort.SessionOptions(); o.intra_op_num_threads = 6
S = ort.InferenceSession(M, o, providers=['CPUExecutionProvider'])
P = 96
def prepara(img, tv=True):
    img = nib.as_closest_canonical(img); img = resample_to_output(img, (1, 1, 1), order=1)
    a = img.get_fdata().astype(np.float32)
    m = a > -500; idx = np.argwhere(m); lo = np.maximum(idx.min(0) - 8, 0); hi = np.minimum(idx.max(0) + 9, a.shape)
    c = a[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]
    x = np.clip((c + 260) / 1020, 0, 1).astype(np.float32)
    if tv: x = denoise_tv_chambolle(x, weight=0.06, max_num_iter=20).astype(np.float32)
    return x, img, lo, hi
def finestre(x):
    sh = x.shape; pad = [max(0, P - s) for s in sh]; xp = np.pad(x, [(0, p) for p in pad]) if any(pad) else x
    acc = np.zeros((2,) + xp.shape, np.float32); cnt = np.zeros(xp.shape, np.float32); st = P // 2
    pos = [sorted(set(list(range(0, max(1, s - P + 1), st)) + [max(0, s - P)])) for s in xp.shape]
    n = 0
    for i in pos[0]:
        for j in pos[1]:
            for k in pos[2]:
                y = S.run(None, {'ct': xp[None, None, i:i+P, j:j+P, k:k+P]})[0][0]
                acc[:, i:i+P, j:j+P, k:k+P] += y; cnt[i:i+P, j:j+P, k:k+P] += 1; n += 1
    lg = acc / np.maximum(cnt, 1); e = np.exp(lg - lg.max(0)); pr = e[1] / e.sum(0)
    return pr[:sh[0], :sh[1], :sh[2]], n
for f in sys.argv[1:]:
    img = nib.load(f); lab = nib.load(f.replace('.img.', '.label.'))
    for tv in (True, False):
        t = time.time(); x, imr, lo, hi = prepara(img, tv); pr, n = finestre(x); m = pr >= 0.5
        L = resample_to_output(nib.as_closest_canonical(lab), (1, 1, 1), order=0).get_fdata()[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]] > 0.5
        d = 2 * (m & L).sum() / max(1, m.sum() + L.sum())
        print(f'{f.split("/")[-1]} TV={tv} forma={x.shape} finestre={n} Dice={d:.3f} voxel rete={int(m.sum())} riferimento={int(L.sum())} {time.time() - t:.0f} s', flush=True)
