# foglio_dicom.py <cartella serie> <png> [passo] [wc ww]: un'immagine ogni «passo» della serie DICOM, con il numero
import sys, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
f = sorted(glob.glob(sys.argv[1] + '/*.dcm')); passo = int(sys.argv[3]) if len(sys.argv) > 3 else 10
wc, ww = (float(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (100, 700)
sel = list(range(0, len(f), passo)); T = 220; col = 6; rig = (len(sel) + col - 1) // col
out = Image.new('L', (T * col, T * rig))
for n, i in enumerate(sel):
    d = pydicom.dcmread(f[i]); a = d.pixel_array * float(getattr(d, 'RescaleSlope', 1)) + float(getattr(d, 'RescaleIntercept', 0))
    im = Image.fromarray((np.clip((a - (wc - ww / 2)) / ww, 0, 1) * 255).astype(np.uint8)).resize((T, T))
    ImageDraw.Draw(im).text((4, 4), str(i + 1), fill=255); out.paste(im, ((n % col) * T, (n // col) * T))
out.save(sys.argv[2])
