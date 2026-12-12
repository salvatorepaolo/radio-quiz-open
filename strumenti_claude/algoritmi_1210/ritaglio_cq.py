# ritaglio_cq.py: ingrandimenti di una regione su più fette (revisione radiologica dei casi CQ500)
# uso: ritaglio_cq.py cartella out.png wc,ww x0,y0,x1,y1 z1,z2,... [lato]
import sys, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
d, out, fin, box, zs = sys.argv[1:6]; lato = int(sys.argv[6]) if len(sys.argv) > 6 else 330
wc, ww = [float(x) for x in fin.split(',')]; x0, y0, x1, y1 = [int(x) for x in box.split(',')]
V = sorted([pydicom.dcmread(f) for f in glob.glob(d + '/*.dcm')], key=lambda x: float(x.ImagePositionPatient[2]))
tiles = []
for z in [float(z) for z in zs.split(',')]:
    x = min(V, key=lambda v: abs(float(v.ImagePositionPatient[2]) - z))
    hu = x.pixel_array * float(x.RescaleSlope) + float(x.RescaleIntercept)
    im = Image.fromarray(np.clip((hu[y0:y1, x0:x1] - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)).resize((lato, int(lato * (y1 - y0) / (x1 - x0))))
    ImageDraw.Draw(im).text((3, 3), f'#{V.index(x) + 1} z{float(x.ImagePositionPatient[2]):.0f}', fill=255); tiles.append(np.array(im))
while len(tiles) % 4: tiles.append(np.zeros_like(tiles[0]))
Image.fromarray(np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)])).save(out)
