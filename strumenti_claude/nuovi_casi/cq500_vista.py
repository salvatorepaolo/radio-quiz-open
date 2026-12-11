# cq500_vista.py: tavola delle fette di una serie CQ500 (finestra encefalo e, a richiesta, osso), per scegliere e verificare i casi
import sys, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; fin = sys.argv[3] if len(sys.argv) > 3 else '40,80'; wc, ww = [float(x) for x in fin.split(',')]
V = sorted([pydicom.dcmread(f) for f in glob.glob(d + '/*.dcm')], key=lambda x: float(x.ImagePositionPatient[2]))
x0 = V[0]; print(len(V), 'età', x0.get('PatientAge'), 'sesso', x0.get('PatientSex'), 'spessore', x0.get('SliceThickness'), 'pixel', x0.PixelSpacing, 'kernel', x0.get('ConvolutionKernel'), 'ImageType', list(x0.get('ImageType', [])), 'Burned', x0.get('BurnedInAnnotation'), 'Istituto', x0.get('InstitutionName'), 'Nome', x0.get('PatientName'))
sel = V[::max(1, len(V) // 24)][:24]; tiles = []
for i, x in enumerate(sel):
    hu = x.pixel_array * float(x.RescaleSlope) + float(x.RescaleIntercept)
    im = Image.fromarray(np.clip((hu - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)).resize((220, 220)); dd = ImageDraw.Draw(im); dd.text((3, 3), f'#{V.index(x) + 1} z{float(x.ImagePositionPatient[2]):.0f}', fill=255); tiles.append(np.array(im))
while len(tiles) % 6: tiles.append(np.zeros_like(tiles[0]))
Image.fromarray(np.vstack([np.hstack(tiles[i:i + 6]) for i in range(0, len(tiles), 6)])).save(out)
