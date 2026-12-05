# caso_197_dicom.py (5/12/2026): serie DICOM del caso 210 (sclerosi multipla, lesioni nuove al controllo) dal
# database Ljubljana long-MR-MS (Lesjak et al. 2016, CC BY), patient05: FLAIR del primo e del secondo studio (380 giorni),
# immagini grezze (defaced, non coregistrate), convertite da NIfTI con nifti2dcm.py come due studi. Solo sul Mac.
import json, os, subprocess, sys, shutil
SRC = '/Volumes/Caloggero/_tcia_grezzi/ms_lj/raw/patient05'; C = sys.argv[1]; PY = '../venv_idc/bin/python'
shutil.rmtree(f'{C}/serie', ignore_errors=True); os.makedirs(C, exist_ok=True)
serie = []
for n, (st, desc, eta, ore) in enumerate([('study1', 'Studio 1 · RM encefalo - FLAIR assiale (convertita da NIfTI)', 35, 0),
                                          ('study2', 'Studio 2 · RM encefalo - FLAIR assiale (convertita da NIfTI)', 36, 380 * 24)], 1):
    cart = f'{n:04d}_FLAIR'
    r = subprocess.run([PY, 'nifti2dcm.py', f'{SRC}/{st}_FLAIR.nii.gz', C, cart, '--modalita', 'MR', '--descrizione', desc,
                        '--fonte', f'Ljubljana long-MR-MS patient05 {st} FLAIR (CC BY)', '--numero', str(n)], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-500:])
    files = json.load(open(f'{C}/serie/{cart}/_files.json')); os.remove(f'{C}/serie/{cart}/_files.json')
    serie.append({'descrizione': desc, 'numero': n, 'eta': eta, 'ore': ore, 'files': files})
json.dump(serie, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
print('ok', [len(s['files']) for s in serie])
