# scarica.py (3/12/2026): riferimento indipendente per il volume dei noduli. Scarica da TCIA (API pubblica NBIA, licenza
# CC BY 3.0) alcune TC di LIDC-IDRI e prepara una cartella di casi per il simulatore, con i volumi dei radiologi
# (mediana dei lettori, Cornell «Nodule Size List» 3.2, list3.2.csv). Solo per le prove sul Mac: nulla si pubblica.
# Uso: venv_idc/bin/python scarica.py [numero di TC]
import csv, io, json, os, sys, zipfile, urllib.request, numpy as np, pydicom
QUI = os.path.dirname(os.path.abspath(__file__)); CASI = os.path.join(QUI, 'casi'); API = 'https://services.cancerimagingarchive.net/nbia-api/services/v1/'
N = int(sys.argv[1]) if len(sys.argv) > 1 else 25
SALTA = {'0107', '0123', '0146', '0340', '0566', '0572', '0672', '0979'}   # note di Cornell: fette doppie o mancanti
righe = [r for r in csv.reader(open(os.path.join(QUI, 'list3.2.csv'))) if r and r[0].isdigit()]
per = {}
for r in righe:
    try: v = float(r[3])
    except ValueError: continue
    if 30 <= v <= 20000 and r[0] not in SALTA: per.setdefault((r[0], r[1]), []).append({'x': int(r[5]), 'y': int(r[6]), 'fetta': int(r[7]), 'volume': v, 'diametro': float(r[4])})
os.makedirs(CASI, exist_ok=True); fatti = 0; rif = {}
for (caso, scan), nod in sorted(per.items()):
    if fatti >= N: break
    cid = f'caso-lidc-{caso}'; dest = os.path.join(CASI, cid)
    try:
        if not os.path.exists(os.path.join(dest, 'serie.json')):
            serie = json.load(urllib.request.urlopen(f'{API}getSeries?Collection=LIDC-IDRI&PatientID=LIDC-IDRI-{caso}', timeout=60))
            s = [x for x in serie if x.get('Modality') == 'CT' and str(x.get('SeriesNumber')) == scan]
            if len(s) != 1: print(cid, 'serie non trovata', scan); continue
            z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(f"{API}getImage?SeriesInstanceUID={s[0]['SeriesInstanceUID']}", timeout=600).read()))
            os.makedirs(os.path.join(dest, 'serie/ct'), exist_ok=True); im = []
            for n in z.namelist():
                if not n.endswith('.dcm'): continue
                b = z.read(n); ds = pydicom.dcmread(io.BytesIO(b), stop_before_pixels=True)
                im.append((float(ds.ImagePositionPatient[2]), b))
            im.sort(key=lambda t: t[0]); files = []
            for i, (_, b) in enumerate(im):
                f = f'serie/ct/img_{i + 1:05d}.dcm'; open(os.path.join(dest, f), 'wb').write(b); files.append(f)
            json.dump([{'descrizione': f'TC torace LIDC {caso}', 'numero': int(scan), 'files': files}], open(os.path.join(dest, 'serie.json'), 'w'))
            json.dump({'titolo': f'LIDC {caso} (prova volumi)', 'visibile': True, 'sezioni': [{'nome': 'Torace'}], 'opzioni': [{'testo': 'Nodulo', 'corretta': True, 'tipo': 'principale', 'sezione': 0}], 'spiegazione': 'Prova.'},
                      open(os.path.join(dest, 'caso.json'), 'w'))
        files = json.load(open(os.path.join(dest, 'serie.json')))[0]['files']
        # «slice no.» di Cornell: si prova l'ordine crescente e decrescente e si tiene quello con tessuto denso sul centro dei noduli
        vol = lambda i: pydicom.dcmread(os.path.join(dest, files[i]))
        def hu(i, x, y):
            d = vol(i); a = d.pixel_array.astype(float) * float(d.RescaleSlope) + float(d.RescaleIntercept)
            return float(np.median(a[max(0, y - 1):y + 2, max(0, x - 1):x + 2]))
        punti = {o: [hu(n['fetta'] - 1 if o == 'su' else len(files) - n['fetta'], n['x'], n['y']) for n in nod if 0 < n['fetta'] <= len(files)] for o in ('su', 'giu')}
        o = max(punti, key=lambda k: sum(v > -500 for v in punti[k]))
        lista = [{**n, 'idx': n['fetta'] - 1 if o == 'su' else len(files) - n['fetta'], 'hu': round(h)} for n, h in zip(nod, punti[o])]
        rif[cid] = {'ordine': o, 'noduli': lista}; fatti += 1
        json.dump(rif, open(os.path.join(QUI, 'riferimento.json'), 'w'), indent=1)
        print(cid, len(files), 'immagini', o, [(round(n['volume']), n['hu']) for n in lista], flush=True)
    except Exception as e: print(cid, 'errore', e, flush=True)
json.dump(rif, open(os.path.join(QUI, 'riferimento.json'), 'w'), indent=1)
print('fatto', fatti)
