# anteprima_nifti.py <nii> <png> [k1,k2,...] [wc ww]: fette assiali e una coronale centrale per guardare un volume NIfTI
import sys, numpy as np, nibabel as nib
from PIL import Image
im = nib.as_closest_canonical(nib.load(sys.argv[1])); d = np.asarray(im.dataobj).astype(np.float32)
ks = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else [d.shape[2] // 2]
wc, ww = (float(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (np.percentile(d, 99) / 2, np.percentile(d, 99))
f = lambda a: (np.clip((a - (wc - ww / 2)) / ww, 0, 1) * 255).astype(np.uint8)
zx, zy, zz = im.header.get_zooms()[:3]
tiles = [Image.fromarray(f(np.rot90(d[:, :, k]))).resize((320, 320)) for k in ks]
cor = np.rot90(d[:, d.shape[1] // 2 + int(sys.argv[6]) if len(sys.argv) > 6 else d.shape[1] // 2, :])
c = Image.fromarray(f(cor)).resize((320, max(80, int(320 * cor.shape[0] * zz / (cor.shape[1] * zx)))))
W = 320 * (len(tiles) + 1); H = max(320, c.height); out = Image.new('L', (W, H))
for i, t in enumerate(tiles): out.paste(t, (320 * i, 0))
out.paste(c, (320 * len(tiles), 0)); out.save(sys.argv[2])
