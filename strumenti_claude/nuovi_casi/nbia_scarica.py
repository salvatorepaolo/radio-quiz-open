# nbia_scarica.py (5/12/2026): scarica serie pubbliche da TCIA (NBIA, senza accesso) in <dest>/<paziente>/<descrizione>_<n>/
# Uso: python3 nbia_scarica.py <serie.json> <dest> <paziente> [filtro descrizione, regex]
import json, sys, re, os, io, zipfile, urllib.request
N = 'https://services.cancerimagingarchive.net/nbia-api/services/v1'
serie, dest, paz = sys.argv[1], sys.argv[2], sys.argv[3]; filtro = re.compile(sys.argv[4] if len(sys.argv) > 4 else '.', re.I)
for x in json.load(open(serie)):
    if x['PatientID'] != paz or x.get('Modality') not in ('CT', 'MR') or not filtro.search(x.get('SeriesDescription') or ''): continue
    nome = re.sub(r'[^A-Za-z0-9]+', '_', x.get('SeriesDescription') or 'serie')[:40] + f"_{x.get('SeriesNumber', 0)}_{x['StudyInstanceUID'][-6:]}"
    out = os.path.join(dest, paz, nome); 
    if os.path.isdir(out) and os.listdir(out): print('già', nome); continue
    os.makedirs(out, exist_ok=True)
    b = urllib.request.urlopen(f"{N}/getImage?SeriesInstanceUID={x['SeriesInstanceUID']}", timeout=600).read()
    zipfile.ZipFile(io.BytesIO(b)).extractall(out); print(nome, len(os.listdir(out)), 'file', round(len(b) / 1e6), 'MB', flush=True)
