# caso_216_dicom.py (10/12/2026): serie DICOM del caso 216 (sclerosi multipla, controllo senza lesioni nuove) da MSValid
# (Università di Catania, Ospedale Garibaldi; Zenodo 10875606, CC BY 4.0), paziente P1: FLAIR del 2° e del 3° studio
# (stesso protocollo, 1 mm × 3 mm), immagini non coregistrate, convertite da NIfTI con nifti2dcm.py come due studi.
import json, os, subprocess, sys, shutil
SRC = '/Volumes/Caloggero/strumenti_claude/fonti_casi/msvalid/MSValid/P1'; C = sys.argv[1]; PY = '../venv_idc/bin/python'
shutil.rmtree(f'{C}/serie', ignore_errors=True); os.makedirs(C, exist_ok=True)
serie = []
for n, (t, desc) in enumerate([('T2', 'Studio 1 · RM encefalo - FLAIR assiale (esame precedente, convertita da NIfTI)'),
                               ('T3', 'Studio 2 · RM encefalo - FLAIR assiale (esame attuale, convertita da NIfTI)')], 1):
    cart = f'{n:04d}_FLAIR'
    r = subprocess.run([PY, 'nifti2dcm.py', f'{SRC}/{t}/P1_{t}_FLAIR.nii.gz', C, cart, '--modalita', 'MR', '--descrizione', desc,
                        '--fonte', f'MSValid P1 {t} FLAIR (CC BY 4.0)', '--numero', str(n)], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-500:])
    files = json.load(open(f'{C}/serie/{cart}/_files.json')); os.remove(f'{C}/serie/{cart}/_files.json')
    serie.append({'descrizione': desc, 'numero': n, 'files': files})
json.dump(serie, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
print('ok', [len(s['files']) for s in serie])
