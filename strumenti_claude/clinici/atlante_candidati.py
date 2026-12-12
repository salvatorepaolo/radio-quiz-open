"""atlante_candidati.py: per ogni sesso ed età fino a 5 radiografie candidate (PA, senza fratture) in fogli di provini
numerati, per scegliere a vista quelle che mostrano bene carpo ed epifisi. Uso: python atlante_candidati.py <csv> <cartella>
Scrive candidati.json (codici) e fogli provini_M.jpg / provini_F.jpg."""
import csv, io, json, os, sys
from collections import defaultdict
import numpy as np
from PIL import Image, ImageDraw
from remotezip import RemoteZip
CSV, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
ZIP = ['https://ndownloader.figshare.com/files/34268828', 'https://ndownloader.figshare.com/files/34268849',
       'https://ndownloader.figshare.com/files/34268864', 'https://ndownloader.figshare.com/files/34268891']
righe = list(csv.DictReader(open(CSV, encoding='utf-8-sig')))
ko = {(r['patient_id'], r['study_number']) for r in righe if any((r.get(c) or '').strip() for c in ('ao_classification', 'cast', 'diagnosis_uncertain', 'osteopenia', 'fracture_visible', 'metal'))}
cand = [r for r in righe if r['projection'] == '1' and (r['patient_id'], r['study_number']) not in ko]
ETA = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
scelte = {}
for s in ('M', 'F'):
    usati = set()
    for e in ETA:
        tol = 0.15 if e < 3 else 0.3
        c = sorted([r for r in cand if r['gender'] == s and abs(float(r['age']) - e) <= tol], key=lambda r: (r['laterality'] != 'L', abs(float(r['age']) - e)))
        lista = []
        for r in c:
            if r['patient_id'] in usati: continue
            lista.append(r); usati.add(r['patient_id'])
            if len(lista) == 5: break
        scelte[(s, e)] = lista
nomi = {}
for u in ZIP:
    with RemoteZip(u) as z:
        for n in z.namelist():
            if n.lower().endswith('.png'): nomi[os.path.basename(n)[:-4]] = (u, n)
per_zip = defaultdict(list)
for k, lista in scelte.items():
    for i, r in enumerate(lista):
        if r['filestem'] in nomi: u, n = nomi[r['filestem']]; per_zip[u].append((k, i, r, n))
mini = {}
for u, lista in per_zip.items():
    with RemoteZip(u) as z:
        for k, i, r, n in lista:
            a = np.array(Image.open(io.BytesIO(z.read(n)))).astype(np.float32)
            if a.ndim == 3: a = a[..., 0]
            lo, hi = np.percentile(a, [0.5, 99.5]); b = np.clip((a - lo) / max(1, hi - lo) * 255, 0, 255).astype(np.uint8)
            im = Image.fromarray(b); im.thumbnail((180, 240)); mini[(k, i)] = (im, r)
codici = {}
for s in ('M', 'F'):
    W, H = 5 * 190 + 60, len(ETA) * 250
    foglio = Image.new('L', (W, H), 30); d = ImageDraw.Draw(foglio)
    for y, e in enumerate(ETA):
        d.text((4, y * 250 + 110), f'{e}', fill=255)
        for i in range(5):
            if ((s, e), i) not in mini: continue
            im, r = mini[((s, e), i)]; foglio.paste(im, (60 + i * 190, y * 250 + 5))
            d.text((60 + i * 190, y * 250 + 228), f'{i} {r["age"]} {r["laterality"]}', fill=255)
            codici[f'{s}|{e}|{i}'] = r['filestem']
    foglio.save(os.path.join(OUT, f'provini_{s}.jpg'), quality=80)
json.dump(codici, open(os.path.join(OUT, 'candidati.json'), 'w'), indent=0)
print('fatto', len(mini))
