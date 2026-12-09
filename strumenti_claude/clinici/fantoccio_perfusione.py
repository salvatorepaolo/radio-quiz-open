"""fantoccio_perfusione.py: caso di prova (solo locale) con una TC di perfusione sintetica dell'encefalo, per provare lo
strumento nel browser. 4 strati da 5 mm, 256×256, 40 tempi ogni 1,5 s, ora di acquisizione nell'intestazione.
Emisfero destro sano; nell'emisfero sinistro una zona di penombra (CBF 25, MTT 8 s, ritardo 8 s) con dentro un core
(CBF 8, MTT 8 s, ritardo 8 s). Arterie con l'AIF, seno sagittale con la VOF. Uso: python fantoccio_perfusione.py <cartella casi>"""
import json, os, sys, copy
import numpy as np, pydicom
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
OUT = sys.argv[1]; ID = 'caso-prova-perfusione'; C = os.path.join(OUT, ID); os.makedirs(os.path.join(C, 'serie', 's1_perf'), exist_ok=True)
rng = np.random.default_rng(3)
N, T, DT, SP, ST = 256, 40, 1.5, 0.9, 5.0
t = np.arange(T) * DT; fine = 0.1; tt = np.arange(0, t[-1] + fine, fine)
def gamma(x, t0, A, a=3, b=1.5): y = np.where(x > t0, A * np.clip(x - t0, 0, None) ** a * np.exp(-(x - t0) / b), 0); return y
aifF = gamma(tt, 8, 300 / (27 * np.exp(-3)) / 1.5 ** 3)
kH, rho = 0.55 / 0.75, 1.04
def tessuto(cbf, mtt, rit):
    k = cbf * rho / (6000 * kH); R = np.where(tt >= rit, np.exp(-(tt - rit) / mtt), 0)
    return np.convolve(aifF, R)[:len(tt)] * fine * k
curve = {'sano': tessuto(55, 4, 0), 'bianca': tessuto(22, 4.5, 0), 'pen': tessuto(25, 8, 8), 'core': tessuto(8, 8, 8),
         'vena': gamma(tt, 13, 300 / (27 * np.exp(-3)) / 2.2 ** 3 * 0.75, 3, 2.2), 'arteria': aifF}
idx = np.round(t / fine).astype(int)
y, x = np.mgrid[0:N, 0:N]; cx, cy = N / 2, N / 2
testa = ((x - cx) / 100) ** 2 + ((y - cy) / 120) ** 2
osso = (testa < 1) & (testa > 0.85); cervello = testa <= 0.85
ventr = (((x - cx) / 14) ** 2 + ((y - cy + 5) / 40) ** 2) < 1
bianca = cervello & (((x - cx) / 60) ** 2 + ((y - cy) / 80) ** 2 < 1) & ~ventr
sx = cervello & (x > cx + 6)   # emisfero sinistro del paziente = destra dell'immagine
pen = sx & (((x - cx - 50) / 38) ** 2 + ((y - cy + 10) / 55) ** 2 < 1)
core = sx & (((x - cx - 55) / 18) ** 2 + ((y - cy + 10) / 25) ** 2 < 1)
art = np.zeros_like(cervello)
for (ax, ay) in [(cx - 30, cy - 20), (cx + 30, cy - 20), (cx - 8, cy - 70), (cx + 8, cy - 70)]: art |= (x - ax) ** 2 + (y - ay) ** 2 <= 4
vena = (x - cx) ** 2 + (y - (cy + 112)) ** 2 <= 9
files = []; studio, serie, fr = generate_uid(), generate_uid(), generate_uid()
for s in range(4):
    for i in range(T):
        img = np.full((N, N), -1000.0)
        img[cervello] = 32; img[bianca] = 26; img[ventr] = 6; img[osso] = 900
        for nome, m in [('sano', cervello & ~bianca & ~ventr & ~pen), ('bianca', bianca & ~pen), ('pen', pen & ~core), ('core', core)]:
            img[m] += curve[nome][idx[i]]
        img[art] = 40 + curve['arteria'][idx[i]]; img[vena] = 40 + curve['vena'][idx[i]]
        img[cervello | osso] += rng.normal(0, 12, (N, N))[cervello | osso]
        px = np.clip(np.round(img) + 1024, 0, 65535).astype(np.uint16)
        fm = FileMetaDataset(); sop = generate_uid(); fm.MediaStorageSOPClassUID = '1.2.840.10008.5.1.4.1.1.2'; fm.MediaStorageSOPInstanceUID = sop
        fm.TransferSyntaxUID = ExplicitVRLittleEndian; fm.ImplementationClassUID = generate_uid()
        ds = FileDataset(None, {}, file_meta=fm, preamble=b'\0' * 128)
        ds.SOPClassUID = fm.MediaStorageSOPClassUID; ds.SOPInstanceUID = sop; ds.Modality = 'CT'; ds.ImageType = ['DERIVED', 'SECONDARY', 'AXIAL']
        ds.StudyInstanceUID = studio; ds.SeriesInstanceUID = serie; ds.FrameOfReferenceUID = fr; ds.SeriesNumber = 1; ds.InstanceNumber = s * T + i + 1
        ds.PatientName = 'PROVA'; ds.PatientID = ID; ds.SeriesDescription = 'Perfusione TC (fantoccio sintetico)'
        sec = 10 * 3600 + i * DT; ds.AcquisitionTime = f'{int(sec // 3600):02d}{int(sec % 3600 // 60):02d}{sec % 60:09.6f}'
        ds.ImagePositionPatient = [-cx * SP, -cy * SP, -s * ST]; ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]; ds.PixelSpacing = [SP, SP]; ds.SliceThickness = ST
        ds.Rows = ds.Columns = N; ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'; ds.BitsAllocated = 16; ds.BitsStored = 16; ds.HighBit = 15; ds.PixelRepresentation = 0
        ds.RescaleIntercept = -1024; ds.RescaleSlope = 1; ds.WindowCenter = 40; ds.WindowWidth = 80; ds.PixelData = px.tobytes()
        f = f'serie/s1_perf/img_{s:02d}_{i:03d}.dcm'; ds.save_as(os.path.join(C, f), enforce_file_format=True); files.append(f)
json.dump([{'descrizione': 'Perfusione TC (fantoccio sintetico)', 'numero': 1, 'files': files, 'data': '', 'eta': ''}], open(os.path.join(C, 'serie.json'), 'w'))
caso = {'id': ID, 'titolo': 'Prova perfusione', 'titolo_interno': 'Prova perfusione', 'distretto': 'Neuroradiologia', 'modalita': 'TC', 'visibile': True, 'difficolta': 'Base',
        'anamnesi': 'Fantoccio sintetico per provare lo strumento della perfusione.', 'domanda': 'Prova', 'opzioni': [{'testo': 'A', 'corretta': True}, {'testo': 'B', 'corretta': False}], 'spiegazione': 'Prova'}
json.dump(caso, open(os.path.join(C, 'caso.json'), 'w'), ensure_ascii=False)
print('fatto', len(files))
