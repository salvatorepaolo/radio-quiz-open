# ms_prova.py (4/12/2026): casi provvisori di MSValid (CC BY 4.0) per cercare le lesioni nuove con il visualizzatore:
# per ogni paziente il FLAIR del primo e dell'ultimo controllo, convertiti in DICOM come due studi. Solo sul Mac.
import json, os, subprocess, sys, shutil
SRC = '../fonti_casi/msvalid/MSValid'; OUT = 'ms'; PY = '../venv_idc/bin/python'
coppie = {'P13': ('T1', 'T4'), 'P20': ('T1', 'T4'), 'P21': ('T1', 'T3'), 'P4': ('T1', 'T3'), 'P33': ('T1', 'T2'), 'P35': ('T1', 'T2'), 'P5': ('T1', 'T2'), 'P8': ('T1', 'T2')}
for p, (a, b) in coppie.items():
    caso = f'{OUT}/caso-ms-{p.lower()}'; shutil.rmtree(caso, ignore_errors=True); os.makedirs(caso)
    serie = []
    for n, (t, desc) in enumerate([(a, 'Studio 1 · gen 2022 · RM encefalo FLAIR'), (b, 'Studio 2 · gen 2024 · RM encefalo FLAIR')], 1):
        cart = f'{n:04d}_FLAIR'
        r = subprocess.run([PY, 'nifti2dcm.py', f'{SRC}/{p}/{t}/{p}_{t}_FLAIR.nii.gz', caso, cart, '--modalita', 'MR', '--descrizione', desc, '--fonte', f'MSValid {p} {t}', '--numero', str(n)], capture_output=True, text=True)
        if r.returncode: print(p, t, r.stderr[-300:]); break
        files = json.load(open(f'{caso}/serie/{cart}/_files.json')); os.remove(f'{caso}/serie/{cart}/_files.json')
        serie.append({'descrizione': desc, 'numero': n, 'files': files})
    json.dump(serie, open(f'{caso}/serie.json', 'w'), ensure_ascii=False)
    json.dump({'titolo': f'MS {p}', 'visibile': True, 'serie_iniziale': 1, 'modalita': 'RM', 'sezioni': [{'nome': 'x'}], 'opzioni': [{'testo': 'x', 'corretta': True, 'tipo': 'principale', 'sezione': 0}], 'spiegazione': 'prova'}, open(f'{caso}/caso.json', 'w'))
    print(p, a, b, [len(s['files']) for s in serie], flush=True)
