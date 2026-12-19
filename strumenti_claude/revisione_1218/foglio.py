# foglio di contatto delle immagini di un caso (revisione 18/12): uso foglio.py <caso> <serie_idx> <da> <a> <out.jpg> [colonne] [lato]
import sys, json, os, numpy as np, pydicom
from PIL import Image, ImageDraw
caso, si, da, a, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
col = int(sys.argv[6]) if len(sys.argv) > 6 else 4; lato = int(sys.argv[7]) if len(sys.argv) > 7 else 420
B = '/Volumes/Caloggero/piattaforma-quiz/casi-free/' + caso
S = json.load(open(B + '/serie.json'))[si]['files'][da - 1:a]
tiles = []
for k, f in enumerate(S):
    d = pydicom.dcmread(os.path.join(B, f)); x = d.pixel_array
    if x.ndim == 3 and x.shape[-1] in (3, 4): im = Image.fromarray(x[..., :3].astype(np.uint8))
    else:
        x = x.astype(float) * float(getattr(d, 'RescaleSlope', 1)) + float(getattr(d, 'RescaleIntercept', 0))
        lo, hi = np.percentile(x, [1, 99.5]); im = Image.fromarray(np.clip((x - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8)).convert('RGB')
    im.thumbnail((lato, lato)); t = Image.new('RGB', (lato, lato)); t.paste(im, ((lato - im.width) // 2, (lato - im.height) // 2))
    ImageDraw.Draw(t).text((4, 4), str(da + k), fill=(255, 255, 0)); tiles.append(t)
r = (len(tiles) + col - 1) // col; F = Image.new('RGB', (col * lato, r * lato))
for i, t in enumerate(tiles): F.paste(t, ((i % col) * lato, (i // col) * lato))
F.save(out, quality=88); print(out, len(tiles))
