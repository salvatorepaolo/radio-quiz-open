#!/usr/bin/env python3
"""img2us.py (5/12/2026): ecografie 2D in BMP/PNG/JPEG di collezioni aperte -> DICOM US (Ultrasound Image Storage).
Come eco2d/png2us.py, ma tiene il colore (RGB) nelle immagini con Doppler a colori; le altre restano in scala di grigi.
Pixel invariati, nessun ricampionamento, nessuna spaziatura (le misure si leggono sui calibri e sulla scala in cm dell'ecografo).
Uso: converti(cartella_casi, caso, [(file, descrizione)], serie_descr, studio_descr, sesso, eta_anni, fonte_breve, parte)"""
import os, json
import numpy as np
from PIL import Image
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
US = '1.2.840.10008.5.1.4.1.1.6.1'

def a_colori(rgb):
    """vero se ci sono pixel colorati (Doppler), non solo grigio con piccole dominanti"""
    a = rgb.astype(np.int16); sat = a.max(-1) - a.min(-1)
    return (sat > 60).sum() > 200

def converti(cartella, caso, immagini, serie_descr, studio_descr, sesso, eta, fonte_breve, parte='ABDOMEN'):
    base = os.path.join(cartella, caso)
    cart = f'0001_{serie_descr.replace(" ", "_")}'
    os.makedirs(os.path.join(base, 'serie', cart), exist_ok=True)
    study, series = generate_uid(prefix=None), generate_uid(prefix=None)
    files, rapporto = [], []
    for k, (src, descr) in enumerate(immagini):
        rgb = np.array(Image.open(src).convert('RGB'))
        colore = a_colori(rgb)
        a = rgb if colore else np.array(Image.open(src).convert('L'))
        fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = US
        sop = generate_uid(prefix=None); fm.MediaStorageSOPInstanceUID = sop; fm.TransferSyntaxUID = ExplicitVRLittleEndian
        fm.ImplementationClassUID = generate_uid(prefix=None)
        ds = FileDataset(None, {}, file_meta=fm, preamble=b'\0' * 128)
        ds.SpecificCharacterSet = 'ISO_IR 100'
        ds.ImageType = ['DERIVED', 'SECONDARY']; ds.SOPClassUID = US; ds.SOPInstanceUID = sop
        ds.Modality = 'US'; ds.StudyDescription = studio_descr; ds.SeriesDescription = serie_descr
        ds.BodyPartExamined = parte
        ds.DerivationDescription = f'Convertita da {os.path.splitext(src)[1][1:].upper()} della collezione {fonte_breve}: non e un DICOM originale; pixel invariati'
        ds.ImageComments = (descr + ' - ' if descr else '') + f'immagine convertita in DICOM ({fonte_breve})'
        ds.PatientName = f'ANONIMO^{caso}'; ds.PatientID = caso; ds.PatientIdentityRemoved = 'YES'
        ds.DeidentificationMethod = f'Collezione pubblica {fonte_breve}, nessun dato personale'
        if sesso: ds.PatientSex = sesso
        if eta is not None: ds.PatientAge = f'{int(eta):03d}Y'
        ds.StudyInstanceUID = study; ds.SeriesInstanceUID = series
        ds.SeriesNumber = 1; ds.InstanceNumber = k + 1
        ds.Rows, ds.Columns = a.shape[:2]
        if colore:
            ds.SamplesPerPixel = 3; ds.PhotometricInterpretation = 'RGB'; ds.PlanarConfiguration = 0
        else:
            ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'
            ds.WindowCenter = '128'; ds.WindowWidth = '256'
        ds.BitsAllocated = 8; ds.BitsStored = 8; ds.HighBit = 7; ds.PixelRepresentation = 0
        ds.PixelData = np.ascontiguousarray(a, dtype=np.uint8).tobytes()
        fn = f'img_{k + 1:05d}.dcm'; ds.save_as(os.path.join(base, 'serie', cart, fn), enforce_file_format=True)
        files.append(f'serie/{cart}/{fn}'); rapporto.append(f'{os.path.basename(src)} {a.shape[1]}x{a.shape[0]}{" RGB" if colore else ""}')
    json.dump([{'descrizione': serie_descr + ' (convertita in DICOM)', 'numero': 1, 'files': files}], open(os.path.join(base, 'serie.json'), 'w'), ensure_ascii=False, indent=1)
    print(caso, ', '.join(rapporto))
