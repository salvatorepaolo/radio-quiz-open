# genera.py (3/12/2026): caso sintetico per provare «Lesioni nuove» (confronto con il precedente in RM encefalo).
# Due studi FLAIR inventati (nessun paziente): il precedente spostato di 2 mm e con intensità diversa, l'attuale con
# due lesioni nuove (8 e 5 mm) e una vecchia presente in entrambi. Uso: venv_idc/bin/python genera.py <cartella casi>
import sys, os, json, shutil, numpy as np, pydicom
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian, MRImageStorage
OUT = os.path.join(sys.argv[1], 'caso-prova-lesioni'); shutil.rmtree(OUT, ignore_errors=True)
N, R, C, PASSO = 40, 160, 160, 3.0
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:R, 0:C]
def volume(spost, scala, nuove):
    v = np.zeros((N, R, C), np.float32)
    for z in range(N):
        zz = (z - N / 2) / (N / 2 * 0.95)
        if abs(zz) >= 1: continue
        k = np.sqrt(1 - zz ** 2)
        cerv = ((xx - 80 - spost) / (60 * k)) ** 2 + ((yy - 80) / (70 * k)) ** 2 <= 1
        sl = np.where(cerv, 400.0, 0.0)
        sl += np.where(cerv, 60 * np.sin(xx / 9.0) * np.cos(yy / 11.0), 0)   # «struttura» per la coregistrazione
        for (cx, cy, cz, r) in [(80, 105, 20, 4)] + nuove:                 # lesione vecchia + nuove
            rz = max(1.0, r / PASSO)
            if abs(z - cz) <= rz: sl[(xx - cx - spost) ** 2 + (yy - cy) ** 2 <= (r * np.sqrt(max(0, 1 - ((z - cz) / (rz + 0.5)) ** 2))) ** 2] = 800
        v[z] = sl * scala + rng.normal(0, 8, (R, C))
    return np.clip(v, 0, 4000).astype(np.uint16)
studi = [('Studio 1 · gen 2024 · RM encefalo FLAIR', volume(2, 0.9, [])),
         ('Studio 2 · gen 2025 · RM encefalo FLAIR', volume(0, 1.0, [(55, 70, 18, 4), (105, 62, 26, 2.5)]))]
serie = []
for i, (desc, vol) in enumerate(studi):
    st, se, fo = generate_uid(), generate_uid(), generate_uid()
    cart = f'serie/{i + 1:04d}_FLAIR'; os.makedirs(os.path.join(OUT, cart)); files = []
    for z in range(N):
        ds = Dataset(); ds.file_meta = FileMetaDataset()
        ds.file_meta.MediaStorageSOPClassUID = MRImageStorage; ds.file_meta.MediaStorageSOPInstanceUID = generate_uid(); ds.file_meta.TransferSyntaxUID = ExplicitVRLittleEndian
        ds.SOPClassUID = MRImageStorage; ds.SOPInstanceUID = ds.file_meta.MediaStorageSOPInstanceUID
        ds.Modality = 'MR'; ds.PatientName = 'Anonimo'; ds.PatientID = 'PROVA'; ds.StudyInstanceUID = st; ds.SeriesInstanceUID = se; ds.FrameOfReferenceUID = fo
        ds.SeriesDescription = 'FLAIR'; ds.SeriesNumber = i + 1; ds.InstanceNumber = z + 1
        ds.ImagePositionPatient = [-80.0, -80.0, z * PASSO]; ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
        ds.PixelSpacing = [1.0, 1.0]; ds.SliceThickness = PASSO; ds.Rows = R; ds.Columns = C
        ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'; ds.BitsAllocated = 16; ds.BitsStored = 16; ds.HighBit = 15; ds.PixelRepresentation = 0
        ds.RescaleSlope = 1; ds.RescaleIntercept = 0; ds.PixelData = vol[z].tobytes()
        f = f'{cart}/img_{z + 1:05d}.dcm'; ds.save_as(os.path.join(OUT, f), enforce_file_format=True); files.append(f)
    serie.append({'descrizione': desc, 'numero': i + 1, 'files': files})
json.dump(serie, open(os.path.join(OUT, 'serie.json'), 'w'), ensure_ascii=False, indent=1)
json.dump({'titolo': 'Prova: RM encefalo di controllo', 'visibile': True, 'serie_iniziale': 1, 'sezioni': [{'nome': 'Encefalo'}],
           'opzioni': [{'testo': 'Nuove lesioni della sostanza bianca', 'corretta': True, 'tipo': 'principale', 'sezione': 0},
                       {'testo': 'Quadro stabile', 'corretta': False, 'sezione': 0}], 'spiegazione': 'Caso sintetico di prova.'},
          open(os.path.join(OUT, 'caso.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', OUT)
