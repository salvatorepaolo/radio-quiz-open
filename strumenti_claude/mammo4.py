# mammo4.py CASO nome: le 4 proiezioni di un caso di screening affiancate (RCC LCC / RMLO LMLO), finestra dai percentili
import sys, json, numpy as np, pydicom
from PIL import Image
c = sys.argv[1]; B = f'/Volumes/Caloggero/piattaforma-quiz/casi-free/{c}/'
s = json.load(open(B + 'serie.json')); T = []
for x in s:
    a = pydicom.dcmread(B + x['files'][0]).pixel_array.astype(np.float32)
    lo, hi = np.percentile(a[a > a.min()], [2, 99.8]) if (a > a.min()).any() else (a.min(), a.max())
    im = Image.fromarray(np.clip((a - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8)); im.thumbnail((700, 900)); T.append(im)
W = max(t.width for t in T); H = max(t.height for t in T); o = Image.new('L', (W * 2, H * 2))
for i, t in enumerate(T): o.paste(t, ((i % 2) * W, (i // 2) * H))
o.save(f'/Volumes/Caloggero/_viste_1216/{sys.argv[2]}.png'); print([x['descrizione'] for x in s])
