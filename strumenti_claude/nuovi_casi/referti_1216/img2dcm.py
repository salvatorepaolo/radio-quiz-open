# img2dcm.py (16/12/2026): immagini 2D (PNG o fotogrammi NIfTI) -> serie DICOM in scala di grigi per un caso di casi-free.
# Le immagini restano quelle della collezione (solo portate a 8 bit); intestazione minima, senza dati del paziente;
# ImageComments e DerivationDescription dichiarano la conversione. Uso come modulo: crea_caso(cid, studi) con
# studi = [{'descr_studio', 'serie': [{'nome', 'descr', 'frames': [np.uint8 2D], 'spacing': (r, c) | None, 'fps': float | None}]}]
import os, json, numpy as np, pydicom
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
CF = '/Volumes/Caloggero/piattaforma-quiz/casi-free/'
SOP = {'US': '1.2.840.10008.5.1.4.1.1.6.1', 'MR': '1.2.840.10008.5.1.4.1.1.4', 'CT': '1.2.840.10008.5.1.4.1.1.2'}
def crea_caso(cid, studi, modalita='US', parte='', eta='', sesso='', commento='', posizioni=None):
    voci = []; n = 0
    for st in studi:
        study = generate_uid(prefix=None)
        for se in st['serie']:
            series = generate_uid(prefix=None); cart = f'{n:04d}_{se["nome"]}'; os.makedirs(os.path.join(CF, cid, 'serie', cart), exist_ok=True); files = []
            for i, a in enumerate(se['frames']):
                a = np.ascontiguousarray(a); sop = generate_uid(prefix=None)
                fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = SOP[modalita]; fm.MediaStorageSOPInstanceUID = sop; fm.TransferSyntaxUID = ExplicitVRLittleEndian; fm.ImplementationClassUID = generate_uid(prefix=None)
                d = Dataset(); d.file_meta = fm; d.is_little_endian = True; d.is_implicit_VR = False
                d.SOPClassUID = SOP[modalita]; d.SOPInstanceUID = sop; d.Modality = modalita; d.ImageType = ['DERIVED', 'SECONDARY']
                d.PatientName = f'ANONIMO^{cid}'; d.PatientID = cid; d.PatientIdentityRemoved = 'YES'; d.DeidentificationMethod = 'Collezione pubblica anonima + whitelist radio-quiz'
                if eta: d.PatientAge = eta
                if sesso: d.PatientSex = sesso
                d.BodyPartExamined = parte; d.StudyDescription = st['descr_studio'][:64]; d.SeriesDescription = se['descr'][:64]
                d.StudyInstanceUID = study; d.SeriesInstanceUID = series; d.SeriesNumber = n; d.InstanceNumber = i + 1
                d.FrameOfReferenceUID = study + '.1' if len(study) < 60 else generate_uid(prefix=None)
                d.ImageComments = commento[:10240]; d.DerivationDescription = 'Immagini convertite in DICOM da un altro formato: non sono DICOM originali (radio-quiz.it)'
                d.BurnedInAnnotation = 'NO'; d.SamplesPerPixel = 1; d.PhotometricInterpretation = 'MONOCHROME2'
                d.Rows, d.Columns = a.shape; d.BitsAllocated = 16 if a.dtype != np.uint8 else 8; d.BitsStored = d.BitsAllocated; d.HighBit = d.BitsAllocated - 1; d.PixelRepresentation = 1 if a.dtype == np.int16 else 0
                if se.get('spacing'):
                    d.PixelSpacing = [float(se['spacing'][0]), float(se['spacing'][1])]
                if posizioni is not None and se.get('pos') is not None:
                    d.ImageOrientationPatient = se['iop']; d.ImagePositionPatient = list(map(float, se['pos'][i])); d.SliceThickness = se.get('spessore', 1.0)
                if se.get('fps'): d.CineRate = int(round(se['fps'])); d.FrameTime = 1000.0 / se['fps']
                if modalita == 'MR' or a.dtype != np.uint8: d.RescaleIntercept = 0; d.RescaleSlope = 1
                d.WindowCenter = float(np.percentile(a, 50) if a.dtype != np.uint8 else 127); d.WindowWidth = float(max(1, np.percentile(a, 99.5) - np.percentile(a, 0.5)) if a.dtype != np.uint8 else 255)
                d.PixelData = a.tobytes()
                f = os.path.join('serie', cart, f'img_{i + 1:05d}.dcm'); d.save_as(os.path.join(CF, cid, f), enforce_file_format=True); files.append(f)
            voci.append({'descrizione': se['descr'], 'numero': n, 'files': files}); n += 1
    json.dump(voci, open(os.path.join(CF, cid, 'serie.json'), 'w'), ensure_ascii=False, indent=1)
    return voci
