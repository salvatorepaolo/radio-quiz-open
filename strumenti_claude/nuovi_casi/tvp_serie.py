# tvp_serie.py (10/12/2026): casi ThrombUS+ 223-225 dopo anonimizza.py: i 4 filmati di compressione di una gamba
# diventano 4 serie dello stesso esame (stesso StudyInstanceUID), in ordine dall'inguine al ginocchio, con il nome del
# punto di compressione. Il riconoscimento del punto si fa confrontando il primo fotogramma con gli originali.
import pydicom, glob, json, os, numpy as np, shutil
from pydicom.uid import generate_uid
G = '/Volumes/Caloggero/_nuovi_grezzi/thrombus/'; C = '/Volumes/Caloggero/piattaforma-quiz/casi-free/'
M = {'223': 'GR1-0004_R', '224': 'GR1-0162_L', '225': 'GR1-0001_R'}
NOMI = {'CFV': 'Vena femorale comune, all\'inguine', 'GS': 'Giunzione safeno-femorale', 'FV': 'Vena femorale, a metà coscia', 'PV': 'Vena poplitea, dietro il ginocchio'}
ORD = ['CFV', 'GS', 'FV', 'PV']
gray = lambda a: a.mean(axis=2) if a.ndim == 3 else a
for n, src in M.items():
    orig = {}
    for f in glob.glob(G + src + '/*.dcm'):
        x = pydicom.dcmread(f); orig[os.path.basename(f).split('_')[0]] = gray(x.pixel_array[0]).astype(float)
    base = C + f'caso-tcia-{n}/'; S = json.load(open(base + 'serie.json')); studio = generate_uid(); nuove = {}
    lato = 'destra' if src.endswith('_R') else 'sinistra'
    for s in S:
        b = gray(pydicom.dcmread(base + s['files'][0]).pixel_array).astype(float)
        sito = min(orig, key=lambda k: np.abs(orig[k] - b).mean() if orig[k].shape == b.shape else 1e9)
        k = ORD.index(sito) + 1; vecchia = os.path.dirname(s['files'][0]); nuova = f'serie/{k:04d}_{sito}'
        os.rename(base + vecchia, base + nuova)
        files = [nuova + '/' + os.path.basename(f) for f in s['files']]
        for f in files:
            d = pydicom.dcmread(base + f); d.StudyInstanceUID = studio; d.SeriesNumber = k; d.SeriesDescription = f'{NOMI[sito]} ({lato}), compressione'
            d.save_as(base + f)   # niente StudyDescription: controlla.py accetta solo descrizioni verificate
        nuove[k] = {**s, 'descrizione': f'{NOMI[sito]} ({lato}): compressione con la sonda', 'numero': k, 'files': files}
    json.dump([nuove[k] for k in sorted(nuove)], open(base + 'serie.json', 'w'), ensure_ascii=False, indent=1)
    print(n, [nuove[k]['descrizione'] for k in sorted(nuove)])
