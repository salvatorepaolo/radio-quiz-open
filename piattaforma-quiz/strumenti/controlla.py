#!/usr/bin/env python3
"""Controllo automatico dei casi prima della pubblicazione (lo lancia pubblica.command).
Errori (bloccano la pubblicazione): dati del paziente o della struttura nei DICOM, file mancanti, JSON rotti.
Avvisi: testi segnaposto, metodica non coerente con le serie, distretti diversi nello stesso caso, immagini doppie.
uso: python3 controlla.py [cartella casi]   (codice di uscita 2 se ci sono errori)"""
import json, os, re, sys, glob, hashlib, collections
base = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'casi')
try:
    import pydicom
except ImportError:
    pydicom = None
MOD = {'CR': 'RX', 'DX': 'RX', 'CT': 'TC', 'MR': 'RM', 'US': 'Ecografia', 'MG': 'Mammografia', 'PT': 'PET', 'NM': 'PET', 'SM': 'Vetrini', 'XA': 'Angiografia'}
# 10/12/2026 (decisione dell'utente: «la data deve restare»): come anonimizza.py dal 7/12, la data e l'ora dell'esame
# (StudyDate, StudyTime e le altre di DATE_TENUTE) restano e non sono errori; la data di nascita è ammessa solo come AAAA0101
PHI = ['InstitutionName', 'InstitutionAddress', 'ReferringPhysicianName', 'OperatorsName', 'PerformingPhysicianName',
       'AccessionNumber', 'PatientAddress', 'OtherPatientIDs', 'PatientWeight', 'StationName', 'PatientTelephoneNumbers']
NASCITA_OK = re.compile(r'^(18|19|20)\d{2}0101$')
errori, avvisi = collections.defaultdict(list), collections.defaultdict(list)
# StudyDescription: testo libero dell'ospedale. Restano solo i valori già controllati a mano; anonimizza.py ora lo toglie.
_vf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'descrizioni_studio_verificate.json')
STUDIO_OK = set(json.load(open(_vf))['valori']) if os.path.exists(_vf) else set()
for cdir in sorted(glob.glob(os.path.join(base, 'caso-*'))):
    c = os.path.basename(cdir)
    if not os.path.exists(f'{cdir}/serie.json'):
        continue
    try:
        s = json.load(open(f'{cdir}/serie.json')); j = json.load(open(f'{cdir}/caso.json'))
    except Exception as e:
        errori[c].append(f'JSON non leggibile: {e}'); continue
    for x in s:
        for f in x['files']:
            if not os.path.exists(f'{cdir}/{f}'):
                errori[c].append(f'file mancante {f}'); break
    op = j.get('opzioni', [])
    if any('da compilare' in o.get('testo', '').lower() for o in op) or 'DA COMPILARE' in j.get('anamnesi', ''):
        (errori if j.get('visibile') else avvisi)[c].append('testi segnaposto «da compilare»' + (' in un caso VISIBILE' if j.get('visibile') else ''))
    if j.get('commentato'):   # 26/12: caso commentato, senza domande: serve la spiegazione
        if len(j.get('spiegazione', '').strip()) < 20: (errori if j.get('visibile') else avvisi)[c].append('caso commentato senza spiegazione')
    elif len(op) < 2 or not any(o.get('corretta') for o in op):
        (errori if j.get('visibile') else avvisi)[c].append('servono almeno 2 opzioni e una corretta')
    distr = lambda r: r.split(' ', 1)[-1]   # «TC torace» e «RX torace» sono lo stesso distretto
    if len({distr(x['regione']) for x in s if x.get('regione')}) > 1:
        avvisi[c].append('distretti diversi nello stesso caso: ' + ', '.join(sorted({x['regione'] for x in s if x.get('regione')})))
    # vetrini in altri formati (SVS, NDPI, MRXS, CZI, iSyntax, …): preparati con prepara_vetrino.py; si ricontrolla che
    # etichetta e panoramica siano azzerate e che nei metadati non ci siano date, codici o nomi
    for x in s:
        if x.get('tipo') == 'vetrino' and x['files'] and not x['files'][0].lower().endswith('.dcm'):
            try:
                import prepara_vetrino
                for v in dict.fromkeys(prepara_vetrino.controlla(f"{cdir}/{x['files'][0]}")): errori[c].append(f"vetrino {x['files'][0]}: {v} (usa strumenti/prepara_vetrino.py)")
            except SystemExit as e: errori[c].append(f"vetrino {x['files'][0]}: {e}")
            except Exception as e: errori[c].append(f"vetrino {x['files'][0]} non controllabile: {e}")
    if pydicom is None:
        continue
    mods = collections.Counter(); hashes = collections.defaultdict(list)
    for x in s:
        campione = x['files'] if len(x['files']) <= 6 else [x['files'][0], x['files'][len(x['files']) // 2], x['files'][-1]]
        for f in campione:
            try:
                d = pydicom.dcmread(f'{cdir}/{f}', stop_before_pixels=x.get('tipo') == 'vetrino')   # vetrini: GB di tessere, basta l'intestazione
            except Exception:
                continue
            mods[MOD.get(str(d.get('Modality', '')), str(d.get('Modality', '')))] += 1
            if not str(d.get('PatientName', '')).startswith('ANONIMO'):
                errori[c].append(f'nome paziente non anonimo in {f}')
            sd = str(d.get('StudyDescription', '') or '').strip()
            if sd and sd not in STUDIO_OK:
                errori[c].append(f'StudyDescription non verificata in {f}: «{sd[:40]}» (toglierla o, se solo tecnica, aggiungerla a strumenti/descrizioni_studio_verificate.json)')
            for t in PHI:
                v = d.get(t)
                if v not in (None, '') and str(v).strip():
                    errori[c].append(f'{t} presente in {f}')
            nasc = str(d.get('PatientBirthDate', '') or '').strip()
            if nasc and not NASCITA_OK.match(nasc):
                errori[c].append(f'PatientBirthDate completa in {f} (ammessa solo AAAA0101)')
            if len(x['files']) <= 6 and 'PixelData' in d:
                hashes[hashlib.md5(d.PixelData).hexdigest()].append(f)
    m = {'Medicina nucleare': 'PET', 'PET-TC': 'PET'}.get(j.get('modalita', ''), j.get('modalita', ''))
    if m and mods and m not in mods:
        avvisi[c].append(f'metodica «{j.get("modalita")}» ma le serie sono {", ".join(mods)}')
    d = [v for v in hashes.values() if len(v) > 1]
    if d:
        avvisi[c].append(f'{len(d)} immagini identiche ripetute')
    # copie «… 2» create dalla sincronizzazione (iCloud/Dropbox): doppioni non usati, vanno tolti
    dop = [os.path.relpath(os.path.join(r, x), cdir) for r, ds, fs in os.walk(cdir) for x in ds + fs if re.search(r' \d+(\.\w+)?$', x)]
    if dop:
        avvisi[c].append(f'{len(dop)} copie doppie della sincronizzazione (es. «{dop[0]}»): cancellarle')
for titolo, diz in (('ERRORI', errori), ('Avvisi', avvisi)):
    if diz:
        print(f'{titolo}:')
        for c, l in diz.items():
            for v in dict.fromkeys(l):
                print(f'  {c}: {v}')
if pydicom is None:
    print('(pydicom non installato: controllo dei DICOM saltato — installalo con: python3 -m pip install --user pydicom)')
print(f'Controllo: {sum(len(v) for v in errori.values())} errori, {sum(len(v) for v in avvisi.values())} avvisi.')
sys.exit(2 if errori else 0)
