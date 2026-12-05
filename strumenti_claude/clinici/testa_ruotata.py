"""testa_ruotata.py (5/12/2026): caso di prova (solo locale) con una TC dell'encefalo vera (caso 182) ruotata dentro
il volume di angoli noti, per provare l'orientamento automatico (OMP) e le serie dai piani obliqui come su un paziente
con la testa storta. La geometria DICOM resta assiale: è il contenuto a essere ruotato.
Uso: python testa_ruotata.py <casi-free> <cartella casi di prova> [imbardata] [rollio] [beccheggio] (gradi)"""
import json, os, sys, copy
import numpy as np, pydicom
from pydicom.uid import generate_uid
from scipy.ndimage import affine_transform
CASI, OUT = sys.argv[1], sys.argv[2]
yaw, roll, pitch = [float(x) for x in (sys.argv[3:6] + ['14', '9', '-12'][len(sys.argv[3:6]):])]
s = json.load(open(os.path.join(CASI, 'caso-tcia-182', 'serie.json')))[0]
ds = [pydicom.dcmread(os.path.join(CASI, 'caso-tcia-182', f)) for f in s['files']]
ds.sort(key=lambda d: float(d.ImagePositionPatient[2]))
vol = np.stack([d.pixel_array.astype(np.float32) * float(d.RescaleSlope) + float(d.RescaleIntercept) for d in ds])   # z, y, x
sp = [float(ds[1].ImagePositionPatient[2]) - float(ds[0].ImagePositionPatient[2]), float(ds[0].PixelSpacing[0]), float(ds[0].PixelSpacing[1])]
# rotazioni in mm attorno al centro del volume: imbardata (asse z), rollio (asse y antero-posteriore), beccheggio (asse x)
a, b, c = np.radians([yaw, roll, pitch])
Rz = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])        # ordine (z, y, x): ruota y-x
Ry = np.array([[np.cos(b), 0, -np.sin(b)], [0, 1, 0], [np.sin(b), 0, np.cos(b)]])        # ruota z-x
Rx = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])        # ruota z-y
R = Rz @ Ry @ Rx
S = np.diag(sp); M = np.linalg.inv(S) @ R.T @ S                  # da coordinate di uscita (indici) a ingresso
centro = (np.array(vol.shape) - 1) / 2; off = centro - M @ centro
rot = affine_transform(vol, M, offset=off, order=1, cval=-1024)
C = os.path.join(OUT, 'caso-prova-testa-ruotata'); os.makedirs(os.path.join(C, 'serie', 's1'), exist_ok=True)
studio, serie, fr = generate_uid(), generate_uid(), generate_uid(); files = []
for k, d0 in enumerate(ds):
    d = copy.deepcopy(d0); px = np.clip(np.round(rot[k]) + 1024, 0, 4095).astype(np.uint16)
    d.RescaleIntercept = -1024; d.RescaleSlope = 1; d.PixelRepresentation = 0; d.BitsStored = 12; d.HighBit = 11; d.BitsAllocated = 16
    d.PixelData = px.tobytes(); d.file_meta.TransferSyntaxUID = pydicom.uid.ExplicitVRLittleEndian
    d.StudyInstanceUID = studio; d.SeriesInstanceUID = serie; d.FrameOfReferenceUID = fr; d.SOPInstanceUID = generate_uid(); d.file_meta.MediaStorageSOPInstanceUID = d.SOPInstanceUID
    d.SeriesDescription = f'TC encefalo ruotata (prova: imbardata {yaw:g}°, rollio {roll:g}°, beccheggio {pitch:g}°)'; d.InstanceNumber = k + 1
    f = f'serie/s1/img_{k:04d}.dcm'; d.save_as(os.path.join(C, f), enforce_file_format=True); files.append(f)
json.dump([{'descrizione': ds[0].get('SeriesDescription', 'TC encefalo'), 'numero': 1, 'files': files, 'data': '', 'eta': ''}], open(os.path.join(C, 'serie.json'), 'w'))
caso = json.load(open(os.path.join(CASI, 'caso-tcia-182', 'caso.json')))
caso.update({'id': 'caso-prova-testa-ruotata', 'titolo': 'Prova testa ruotata', 'titolo_interno': 'Prova testa ruotata', 'visibile': True, 'disposizione': None, 'riquadri': None})
json.dump(caso, open(os.path.join(C, 'caso.json'), 'w'), ensure_ascii=False)
json.dump({'imbardata': yaw, 'rollio': roll, 'beccheggio': pitch, 'R_zyx': R.tolist()}, open(os.path.join(C, 'rotazione.json'), 'w'))
print('fatto', len(files), 'strati; spaziatura', sp)
