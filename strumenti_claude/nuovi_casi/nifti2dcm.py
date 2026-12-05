# nifti2dcm.py (4/12/2026): converte un volume NIfTI assiale in una serie DICOM per il visualizzatore.
# Geometria dall'affine (RAS → LPS del DICOM), convenzione radiologica (righe dall'anteriore al posteriore, colonne da
# destra a sinistra), fette dalla testa ai piedi, eventuale media di più fette (--strato N). TC: HU conservate
# (uint16 = HU+1024, intercetta −1024). RM: valori riscalati in uint16. UID nuovi, nessun dato personale,
# ImageType DERIVED e DerivationDescription con la fonte: le immagini non sono DICOM originali.
# Uso: python nifti2dcm.py <nii> <cartella caso> <sottocartella serie> --modalita CT|MR --descrizione "..." --fonte "..."
#      [--strato N] [--studio UID --for UID --numero N] [--z0 K --z1 K] [--finestra wc,ww]
import argparse, os, json, numpy as np, nibabel as nib, pydicom
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
p = argparse.ArgumentParser(); p.add_argument('nii'); p.add_argument('caso'); p.add_argument('cartella')
p.add_argument('--modalita', default='CT'); p.add_argument('--descrizione', required=True); p.add_argument('--fonte', required=True)
p.add_argument('--strato', type=int, default=1); p.add_argument('--studio'); p.add_argument('--for_', dest='for_'); p.add_argument('--numero', type=int, default=1)
p.add_argument('--z0', type=int); p.add_argument('--z1', type=int); p.add_argument('--finestra'); p.add_argument('--studio_descr', default=''); p.add_argument('--inverti_z', action='store_true')
p.add_argument('--mappa', action='store_true', help='mappa parametrica (es. perfusione TC): classe della --modalita, valore = pixel / --scala (RescaleSlope)')
p.add_argument('--riduci', type=int, default=1, help='riduce la matrice nel piano di questo fattore (media a blocchi), per serie leggere')
p.add_argument('--scala', type=float, help='RM: fattore fisso al posto del riscalamento automatico (ADC in mm²/s: 1e6 → valori in 10⁻⁶ mm²/s)')
a = p.parse_args()
im = nib.as_closest_canonical(nib.load(a.nii)); A = im.affine
d = np.asarray(im.dataobj).astype(np.float32)
# alcune collezioni hanno l'asse z dell'intestazione rovesciato rispetto all'anatomia (cuore sotto i reni): --inverti_z
if a.inverti_z: d = d[:, :, ::-1]
if a.riduci > 1:
    r = a.riduci; d = d[:d.shape[0] // r * r, :d.shape[1] // r * r]
    d = d.reshape(d.shape[0] // r, r, d.shape[1] // r, r, d.shape[2]).mean(axis=(1, 3))
    A = A.copy(); A[:3, 3] += (r - 1) / 2 * (A[:3, 0] + A[:3, 1]); A[:3, 0] *= r; A[:3, 1] *= r
nx, ny, nz = d.shape
# direzioni degli assi del volume nello spazio del paziente (LPS); anche i volumi obliqui
M = np.diag([-1.0, -1.0, 1.0]); vi, vj, vk = (M @ A[:3, 0], M @ A[:3, 1], M @ A[:3, 2])
dx, dy, dz = float(np.linalg.norm(vi)), float(np.linalg.norm(vj)), float(np.linalg.norm(vk))
IOP = [*(-vi / dx), *(-vj / dy)]
z0 = a.z0 if a.z0 is not None else 0; z1 = a.z1 if a.z1 is not None else nz
gruppi = [list(range(k, min(k + a.strato, z1))) for k in range(z0, z1, a.strato)]
gruppi = [g for g in gruppi if len(g) == a.strato or len(gruppi) == 1][::-1]          # dalla testa ai piedi
ct = a.modalita == 'CT' and not a.mappa
if a.mappa: scala = a.scala or 10
elif not ct:
    alto = np.percentile(d[d > 0], 99.9) if (d > 0).any() else 1; scala = a.scala or 3000 / max(alto, 1e-6)
out = os.path.join(a.caso, 'serie', a.cartella); os.makedirs(out, exist_ok=True)
studio, serie, fr = a.studio or generate_uid(), generate_uid(), a.for_ or generate_uid()
classe = '1.2.840.10008.5.1.4.1.1.2' if a.modalita == 'CT' else '1.2.840.10008.5.1.4.1.1.4'
files = []
for n, g in enumerate(gruppi, 1):
    sl = d[:, :, g].mean(axis=2)
    pix = sl[::-1, ::-1].T                                  # righe: anteriore→posteriore; colonne: destra→sinistra
    px = (np.clip(np.round(pix) + 1024, 0, 65535) if ct else np.clip(np.round(pix * scala), 0, 65535)).astype(np.uint16)
    kc = (g[0] + g[-1]) / 2
    ipp = M @ (A @ np.array([nx - 1, ny - 1, kc, 1.0]))[:3]   # primo pixel (alto a sinistra) in LPS
    fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = classe; sop = generate_uid(); fm.MediaStorageSOPInstanceUID = sop
    fm.TransferSyntaxUID = ExplicitVRLittleEndian; fm.ImplementationClassUID = generate_uid()
    ds = FileDataset(None, {}, file_meta=fm, preamble=b'\0' * 128)
    ds.SpecificCharacterSet = 'ISO_IR 192'; ds.ImageType = ['DERIVED', 'SECONDARY', 'AXIAL']
    ds.SOPClassUID = classe; ds.SOPInstanceUID = sop; ds.Modality = a.modalita
    if a.studio_descr: ds.StudyDescription = a.studio_descr     # solo descrizioni tecniche verificate (strumenti/controlla.py)
    ds.SeriesDescription = a.descrizione
    ds.DerivationDescription = (f'Convertita da NIfTI: {a.fonte}. Non e un DICOM originale')[:1024]
    ds.ImageComments = 'Immagine convertita da NIfTI in DICOM per scopi didattici'
    ds.PatientName = 'ANONIMO'; ds.PatientID = os.path.basename(os.path.normpath(a.caso)); ds.PatientIdentityRemoved = 'YES'
    ds.DeidentificationMethod = 'Collezione pubblica, nessun dato personale'; ds.PatientPosition = 'HFS'
    ds.SliceThickness = f'{dz * len(g):.2f}'; ds.SpacingBetweenSlices = f'{dz * a.strato:.2f}'
    ds.StudyInstanceUID = studio; ds.SeriesInstanceUID = serie; ds.FrameOfReferenceUID = fr
    ds.SeriesNumber = a.numero; ds.InstanceNumber = n
    ds.ImagePositionPatient = [f'{v:.3f}' for v in ipp]; ds.ImageOrientationPatient = [f'{v:.6f}' for v in IOP]; ds.SliceLocation = f'{float(ipp[2]):.3f}'
    ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'; ds.Rows, ds.Columns = px.shape
    ds.PixelSpacing = [f'{dy:.6f}', f'{dx:.6f}']
    ds.BitsAllocated = 16; ds.BitsStored = 16; ds.HighBit = 15; ds.PixelRepresentation = 0
    if ct: ds.RescaleIntercept = -1024; ds.RescaleSlope = 1; ds.RescaleType = 'HU'
    if a.mappa: ds.RescaleIntercept = 0; ds.RescaleSlope = f'{1 / scala:.10g}'; ds.RescaleType = 'US'
    if a.finestra: wc, ww = a.finestra.split(','); ds.WindowCenter = wc; ds.WindowWidth = ww
    ds.PixelData = px.tobytes()
    fn = f'img_{n:05d}.dcm'; ds.save_as(os.path.join(out, fn), enforce_file_format=True); files.append(f'serie/{a.cartella}/{fn}')
print(json.dumps({'cartella': a.cartella, 'files': len(files), 'studio': studio, 'for': fr, 'pixel': [dx, dy], 'strato': dz * a.strato}))
json.dump(files, open(os.path.join(out, '_files.json'), 'w'))
