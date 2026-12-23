# NIfTI di ImageCAS → volume come volumeDi dell'app (LPS, dati [k][j][i] Int16) + etichetta Uint8, per prova_js.mjs
import sys, json, os, numpy as np, nibabel as nib
os.makedirs('/tmp/imagecas_raw', exist_ok=True)
D = '/Volumes/Disco_dati/_grezzi_imagecas/1-200/'
for c in sys.argv[1:]:
    img = nib.load(f'{D}{c}.img.nii.gz'); a = np.asarray(img.dataobj).astype(np.int16); A = img.affine
    lab = (np.asarray(nib.load(f'{D}{c}.label.nii.gz').dataobj) > 0).astype(np.uint8)
    flip = np.diag([-1, -1, 1])                              # RAS → LPS
    M = flip @ A[:3, :3]; o = flip @ A[:3, 3]
    sp = [float(np.linalg.norm(M[:, i])) for i in range(3)]; assi = [list(M[:, i] / sp[i]) for i in range(3)]
    W, H, N = a.shape
    a.transpose(2, 1, 0).tofile(f'/tmp/imagecas_raw/{c}.img.raw'); lab.transpose(2, 1, 0).tofile(f'/tmp/imagecas_raw/{c}.label.raw')
    json.dump({'W': W, 'H': H, 'N': N, 'assi': assi, 'sp': sp, 'origine': list(o)}, open(f'/tmp/imagecas_raw/{c}.json', 'w'))
    print(c, a.shape, sp)
