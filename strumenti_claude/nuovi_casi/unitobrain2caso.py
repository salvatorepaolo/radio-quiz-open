# unitobrain2caso.py (6/12/2026): un paziente di UniToBrain (Zenodo 10.5281/zenodo.5109415, CC BY 4.0) in un caso del quiz:
# la perfusione TC grezza (tutte le fette per ogni istante) e le mappe di riferimento della collezione (CBF, CBV, MTT, TTP,
# software NLR). DICOM NUOVI scritti da zero: solo pixel e geometria, UID nuovi, nessun dato del paziente né della struttura
# (gli originali hanno data di nascita, data e ospedale). Il tempo resta come secondi dall'inizio dell'acquisizione
# (AcquisitionTime a partire da 00:00:00), perché lo strumento di perfusione ne ha bisogno: non identifica nessuno.
# Uso: python unitobrain2caso.py <cartella test/> <paziente es. MOL-003> <cartella del caso>
import sys, os, glob, json, numpy as np, pydicom
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
SRC, PAZ, C = sys.argv[1:4]
studio, fr = generate_uid(), generate_uid()
def scrivi(cart, nome, d, pix, slope, inter, descr, numero, serie_uid, n, sec, derivata, wc, ww):
    os.makedirs(f'{C}/serie/{cart}', exist_ok=True)
    fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = '1.2.840.10008.5.1.4.1.1.2'; fm.MediaStorageSOPInstanceUID = generate_uid(); fm.TransferSyntaxUID = ExplicitVRLittleEndian
    ds = FileDataset(None, {}, file_meta=fm, preamble=b'\0' * 128)
    ds.SOPClassUID = fm.MediaStorageSOPClassUID; ds.SOPInstanceUID = fm.MediaStorageSOPInstanceUID
    ds.StudyInstanceUID = studio; ds.SeriesInstanceUID = serie_uid; ds.FrameOfReferenceUID = fr
    ds.Modality = 'CT'; ds.PatientName = 'ANONIMO'; ds.PatientID = os.path.basename(os.path.normpath(C)); ds.PatientIdentityRemoved = 'YES'; ds.StudyDescription = 'TC encefalo'; ds.SeriesDescription = descr[:64]
    ds.SeriesNumber = numero; ds.InstanceNumber = n
    ds.ImageType = ['DERIVED', 'SECONDARY', 'AXIAL'] if derivata else ['DERIVED', 'PRIMARY', 'AXIAL']
    ds.DerivationDescription = f'UniToBrain {PAZ} (Zenodo 10.5281/zenodo.5109415, CC BY 4.0): pixel e geometria riscritti da radio-quiz.it, senza dati del paziente'
    ds.ImagePositionPatient = [float(x) for x in d.ImagePositionPatient]; ds.ImageOrientationPatient = [float(x) for x in d.ImageOrientationPatient]
    ds.PixelSpacing = [float(x) for x in d.PixelSpacing]; ds.SliceThickness = float(d.SliceThickness)
    ds.KVP = d.get('KVP', ''); ds.Manufacturer = str(d.get('Manufacturer', '')); ds.ManufacturerModelName = str(d.get('ManufacturerModelName', ''))
    if sec is not None:
        h, r = divmod(sec, 3600); m, s = divmod(r, 60); ds.AcquisitionTime = ds.ContentTime = f'{int(h):02d}{int(m):02d}{s:09.6f}'; ds.TemporalPositionIndex = int(n)
    ds.Rows, ds.Columns = pix.shape; ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'
    ds.BitsAllocated = 16; ds.BitsStored = 16; ds.HighBit = 15; ds.PixelRepresentation = 0
    ds.RescaleSlope = slope; ds.RescaleIntercept = inter; ds.WindowCenter = wc; ds.WindowWidth = ww
    ds.PixelData = pix.astype(np.uint16).tobytes(); ds.is_little_endian = True; ds.is_implicit_VR = False
    ds.save_as(f'{C}/serie/{cart}/{nome}', enforce_file_format=True); return f'serie/{cart}/{nome}'
serie = []
# 1) perfusione grezza
SORG = os.environ.get('SORGENTE', PAZ)   # es. MOL-003_Registered: le immagini già registrate dalla collezione (movimento corretto)
fs = sorted(glob.glob(f'{SRC}/{SORG}/*.dcm')); righe = []
for f in fs:
    d = pydicom.dcmread(f); t = str(d.ContentTime); righe.append((int(t[:2]) * 3600 + int(t[2:4]) * 60 + float(t[4:]), float(d.ImagePositionPatient[2]), d))
# l'ora del contenuto è quella della ricostruzione (secondi interi, 99 s in tutto), non dell'acquisizione: secondo il
# comunicato della collezione la perfusione dura 44,5 s con 89 volumi, cioè un volume ogni 0,5 s. Ordine dei volumi
# dall'ora del contenuto e dal numero dell'immagine; tempo = indice del volume × 0,5 s.
DT = float(os.environ.get('DT_VOLUME', '0.5'))
righe.sort(key=lambda r: (r[0], int(r[2].InstanceNumber)))
nz = len({round(r[1], 1) for r in righe}); su = generate_uid(); files = []; t0 = 0
righe = [((i // nz) * DT, z, d) for i, (t, z, d) in enumerate(righe)]
righe.sort(key=lambda r: (r[0], -r[1]))
for n, (t, z, d) in enumerate(righe, 1):
    hu = d.pixel_array.astype(np.float32) * float(d.RescaleSlope) + float(d.RescaleIntercept)
    files.append(scrivi('0001_perfusione', f'img_{n:05d}.dcm', d, np.clip(np.round(hu) + 1024, 0, 65535), 1, -1024, 'Perfusione TC sorgente (fette per ogni istante)', 1, su, n, t - t0, False, 40, 80))
serie.append({'descrizione': 'Perfusione TC: immagini sorgente (8 fette × 89 istanti' + (', allineate dalla collezione)' if SORG != PAZ else ')'), 'numero': 1, 'files': files})
# 2) mappe di riferimento della collezione (software NLR)
for k, (m, sl, nome, wc, ww) in enumerate([('NLR_CBF', 0.1, 'Mappa CBF di riferimento (mL/100 g/min, collezione)', 50, 100), ('NLR_CBV', 0.01, 'Mappa CBV di riferimento (mL/100 g, collezione)', 2.5, 5),
                                           ('NLR_MTT', 0.01, 'Mappa MTT di riferimento (s, collezione)', 7, 14), ('NLR_TTP', 0.01, 'Mappa TTP di riferimento (s, collezione)', 6, 12)], 2):
    su = generate_uid(); files = []
    for n, f in enumerate(sorted(glob.glob(f'{SRC}/{PAZ}_Registered_Filtered_3mm_20HU_Maps/{m}/*.dcm')), 1):
        d = pydicom.dcmread(f); v = d.pixel_array.astype(np.float32) * float(d.get('RescaleSlope', 1) or 1) + float(d.get('RescaleIntercept', 0) or 0)
        files.append(scrivi(f'{k:04d}_{m[4:]}', f'img_{n:05d}.dcm', d, np.clip(np.round(np.maximum(v, 0) / sl), 0, 65535), sl, 0, nome, k, su, n, None, True, wc, ww))
    serie.append({'descrizione': nome, 'numero': k, 'files': files})
json.dump(serie, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
print('ok', [len(s['files']) for s in serie], 'durata', round(max(r[0] for r in righe) - t0, 1), 's')
