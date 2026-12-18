import glob, os, numpy as np
from PIL import Image, ImageDraw
D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/arplaq'
righe = []
for m in glob.glob(os.path.join(D, '*_labeled.png')):
    n = os.path.basename(m).split('_')[0]; a = np.array(Image.open(m).convert('L')) > 127
    if a.sum(): righe.append((int(a.sum()), n))
righe.sort(reverse=True); print(len(righe), 'con placca;', righe[:15])
tiles = []
for area, n in righe[:12]:
    im = Image.open(os.path.join(D, n + '.png')).convert('RGB').resize((300, 300)); mk = Image.open(os.path.join(D, n + '_labeled.png')).convert('L').resize((300, 300))
    e = np.array(mk) > 127; from scipy import ndimage as ndi; bordo = e & ~ndi.binary_erosion(e)
    a = np.array(im); a[bordo] = [255, 60, 60]; im = Image.fromarray(a); ImageDraw.Draw(im).text((6, 6), f'{n} ({area})', fill=(255, 255, 0)); tiles.append(im)
out = Image.new('RGB', (1200, 900))
for i, t in enumerate(tiles): out.paste(t, ((i % 4) * 300, (i // 4) * 300))
out.save('/Volumes/Caloggero/_viste_1216/carotidi_mosaico.png'); print('salvato')
