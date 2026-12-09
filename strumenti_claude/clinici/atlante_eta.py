"""atlante_eta.py (5/12/2026): atlante di confronto per l'età ossea dalle radiografie del polso di GRAZPEDWRI-DX
(Nagy et al., Sci Data 2022; figshare 10.6084/m9.figshare.14825193, CC BY 4.0).
Per sesso e per età (1-17 anni) sceglie una proiezione postero-anteriore senza fratture, gessi, mezzi di sintesi,
osteopenia né diagnosi dubbia (in tutto lo studio), scarica solo quel file dagli zip con richieste parziali (remotezip),
lo porta a 8 bit (percentili 0,5-99,5) e lo salva in JPEG alto 640 px. Uso: python atlante_eta.py <dataset.csv> <cartella web>"""
import csv, io, json, os, sys
from collections import defaultdict
import numpy as np
from PIL import Image
from remotezip import RemoteZip

CSV, WEB = sys.argv[1], sys.argv[2]
OUT = os.path.join(WEB, 'atlante-eta-ossea'); os.makedirs(OUT, exist_ok=True)
ZIP = ['https://ndownloader.figshare.com/files/34268828', 'https://ndownloader.figshare.com/files/34268849',
       'https://ndownloader.figshare.com/files/34268864', 'https://ndownloader.figshare.com/files/34268891']
righe = list(csv.DictReader(open(CSV, encoding='utf-8-sig')))
studio_ko = set()
for r in righe:
    if any((r.get(c) or '').strip() for c in ('ao_classification', 'cast', 'diagnosis_uncertain', 'osteopenia', 'fracture_visible', 'metal')):
        studio_ko.add((r['patient_id'], r['study_number']))
cand = [r for r in righe if r['projection'] == '1' and (r['patient_id'], r['study_number']) not in studio_ko]
print('candidati', len(cand))
# scelta fatta a vista sui fogli di provini (atlante_candidati.py): indice del candidato per sesso ed età
SCELTE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eta_scelte.json')))
CODICI = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eta_candidati', 'candidati.json')))
per_stem = {r['filestem']: r for r in righe}
scelte = []
for sesso, d in SCELTE.items():
    for e, i in d.items():
        e = float(e); e = int(e) if e == int(e) else e
        stem = CODICI.get(f'{sesso}|{e}|{i}')
        if not stem: print('manca', sesso, e, i); continue
        scelte.append((sesso, e, per_stem[stem]))
print('scelte', len(scelte))
nomi = {}
for u in ZIP:
    with RemoteZip(u) as z:
        for n in z.namelist():
            if n.lower().endswith('.png'): nomi[os.path.basename(n)[:-4]] = (u, n)
print('immagini negli zip', len(nomi))
indice = {'fonte': 'GRAZPEDWRI-DX (Nagy et al., Scientific Data 2022)', 'licenza': 'CC BY 4.0', 'doi': '10.6084/m9.figshare.14825193', 'immagini': []}
per_zip = defaultdict(list)
for sesso, e, r in scelte:
    if r['filestem'] not in nomi: print('non trovata', r['filestem']); continue
    u, n = nomi[r['filestem']]; per_zip[u].append((sesso, e, r, n))
for u, lista in per_zip.items():
    with RemoteZip(u) as z:
        for sesso, e, r, n in lista:
            a = np.array(Image.open(io.BytesIO(z.read(n)))).astype(np.float32)
            if a.ndim == 3: a = a[..., 0]
            lo, hi = np.percentile(a, [0.5, 99.5]); b = np.clip((a - lo) / max(1, hi - lo) * 255, 0, 255).astype(np.uint8)
            im = Image.fromarray(b); h = 640; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
            f = f'{sesso}_{str(e).replace(".", "_")}.jpg'; im.save(os.path.join(OUT, f), quality=82, optimize=True)
            indice['immagini'].append({'file': f, 'sesso': sesso, 'eta': float(r['age']), 'lato': r['laterality'], 'origine': r['filestem']})
            print(f, r['age'], r['laterality'])
indice['immagini'].sort(key=lambda x: (x['sesso'], x['eta']))
json.dump(indice, open(os.path.join(OUT, 'indice.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('fatto', len(indice['immagini']))
