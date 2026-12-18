# fette_caso.py CASO SERIE "i,j,k" wc ww nome [box x0,y0,x1,y1]: fette di un caso (indice del visualizzatore, da 0) affiancate
import sys, json, numpy as np, pydicom
from PIL import Image, ImageDraw
c, si, idx, wc, ww, nome = sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3].split(',')], float(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
box = [int(v) for v in sys.argv[7].split(',')] if len(sys.argv) > 7 else None
B = f'/Volumes/Caloggero/piattaforma-quiz/casi-free/{c}/'; s = json.load(open(B + 'serie.json'))[si]; T = []
for i in idx:
    d = pydicom.dcmread(B + s['files'][i]); a = d.pixel_array.astype(np.float32) * float(d.get('RescaleSlope', 1)) + float(d.get('RescaleIntercept', 0))
    im = Image.fromarray(np.clip((a - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)).convert('RGB'); dr = ImageDraw.Draw(im)
    if box: dr.rectangle(box, outline=(255, 0, 0))
    dr.text((4, 4), str(i), fill=(255, 255, 0)); T.append(im)
print(T[0].size)
W, H = T[0].size; col = min(3, len(T)); o = Image.new('RGB', (W * col, H * ((len(T) + col - 1) // col)))
for k, t in enumerate(T): o.paste(t, ((k % col) * W, (k // col) * H))
o.save(f'/Volumes/Caloggero/_viste_1216/{nome}.png')
