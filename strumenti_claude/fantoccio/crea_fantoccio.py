# Fantoccio DICOM con distanze, densità e lati noti (29/12/2026): serve a controllare che le misure del visualizzatore siano GIUSTE.
# Coordinate del paziente LPS in mm (x+ sinistra, y+ dietro, z+ testa). Uso: venv_idc/bin/python crea_fantoccio.py <cartella>
import os, sys, shutil, numpy as np, pydicom
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
OUT = sys.argv[1]; shutil.rmtree(OUT, ignore_errors=True)
SFERE = [((60, 0, 20), 15, 100), ((-60, 0, -20), 15, -100)]                      # sinistra e testa: +100 HU; destra e piedi: −100 HU
PALLINE = [(-40, 30, 0), (40, 30, 0), (-40, -30, 0), (-40, 30, 40)]            # P1-P2 80 mm, P1-P3 60, P2-P3 100, P1-P4 40 (lungo z)
def hu(p):
    x, y, z = p; v = np.full(x.shape, -1000.0); v[((x / 110) ** 2 + (y / 80) ** 2 <= 1)] = 0
    for c, r, h in SFERE: v[(x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 <= r * r] = h
    v[(abs(x) <= 5) & (abs(y + 60) <= 5)] = 1000                                 # asta d'osso davanti
    for c in PALLINE: v[(x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 <= 9] = 2000
    return v
def base(mod, sop, studio, serie, n, desc, st):
    d = Dataset(); m = FileMetaDataset(); m.TransferSyntaxUID = ExplicitVRLittleEndian; m.MediaStorageSOPClassUID = sop; d.SOPClassUID = sop
    d.SOPInstanceUID = generate_uid(); m.MediaStorageSOPInstanceUID = d.SOPInstanceUID; d.file_meta = m
    d.PatientName = 'FANTOCCIO'; d.PatientID = 'F'; d.PatientSex = 'O'; d.StudyInstanceUID = studio; d.SeriesInstanceUID = serie; d.Modality = mod; d.StudyDate = '20260101'
    d.SeriesDescription = desc; d.StudyDescription = 'Fantoccio'; d.SeriesNumber = 1; d.InstanceNumber = n; d.SamplesPerPixel = 1; d.PhotometricInterpretation = 'MONOCHROME2'
    d.BitsAllocated = 16; d.BitsStored = st; d.HighBit = st - 1; d.PixelRepresentation = 0; return d
def salva(d, nome, i): os.makedirs(f'{OUT}/{nome}', exist_ok=True); d.save_as(f'{OUT}/{nome}/{i:04d}.dcm', enforce_file_format=True)
CT = '1.2.840.10008.5.1.4.1.1.2'
def ct(nome, riga, col, passo, centri, cols=320, rows=220, sc=.8, sr=1.2, sp=2.5, slope=1, inter=-1024, segno=0, inverti=False, togli=()):
    riga, col, passo = map(lambda v: np.array(v, float), (riga, col, passo)); st, se = generate_uid(), generate_uid(); FOR = generate_uid()
    for i, t in enumerate(centri):
        if i in togli: continue
        o = passo * t - riga * sc * (cols - 1) / 2 - col * sr * (rows - 1) / 2; C, R = np.meshgrid(np.arange(cols), np.arange(rows))
        v = hu([o[k] + riga[k] * C * sc + col[k] * R * sr for k in range(3)]); d = base('CT', CT, st, se, (len(centri) - i if inverti else i + 1), nome, 16)
        d.Rows, d.Columns = rows, cols; d.PixelSpacing = [sr, sc]; d.SliceThickness = sp; d.ImagePositionPatient = [round(float(a), 5) for a in o]; d.ImageOrientationPatient = [round(float(a), 6) for a in (*riga, *col)]
        d.FrameOfReferenceUID = FOR; d.RescaleSlope, d.RescaleIntercept, d.RescaleType = slope, inter, 'HU'; d.WindowCenter, d.WindowWidth = 40, 400; d.PixelRepresentation = segno; d.KVP = 120
        d.PixelData = np.round((v - inter) / slope).astype(np.int16 if segno else np.uint16).tobytes(); salva(d, nome, i if not inverti else (i * 5) % len(centri))
Z = np.arange(-60, 60.1, 2.5)
ct('assiale', (1, 0, 0), (0, 1, 0), (0, 0, 1), Z)
ct('scala2_segno', (1, 0, 0), (0, 1, 0), (0, 0, 1), Z, slope=2, inter=-24, segno=1)
ct('testa_piedi', (1, 0, 0), (0, 1, 0), (0, 0, 1), Z, inverti=True)
ct('sagittale', (0, 1, 0), (0, 0, -1), (1, 0, 0), np.arange(-120, 120.1, 2.5), cols=260, rows=120)
ct('coronale', (1, 0, 0), (0, 0, -1), (0, 1, 0), np.arange(-90, 90.1, 2.5), cols=320, rows=120)
a = np.deg2rad(15); ct('gantry15', (1, 0, 0), (0, np.cos(a), -np.sin(a)), (0, 0, 1), Z)
ct('prono', (-1, 0, 0), (0, -1, 0), (0, 0, 1), Z)
ct('buco', (1, 0, 0), (0, 1, 0), (0, 0, 1), Z, togli=(28, 29, 30, 31))
# TC «enhanced»: un file solo con tutti i fotogrammi, geometria nei gruppi funzionali
def multi(nome):
    st, se = generate_uid(), generate_uid(); d = base('CT', '1.2.840.10008.5.1.4.1.1.2.1', st, se, 1, nome, 16); cols, rows, sc, sr = 320, 220, .8, 1.2; strati = []; per = []
    C, R = np.meshgrid(np.arange(cols), np.arange(rows)); ox, oy = -sc * (cols - 1) / 2, -sr * (rows - 1) / 2
    for z in Z:
        strati.append(np.round(hu((ox + C * sc, oy + R * sr, np.full(C.shape, z))) + 1024).astype(np.uint16)); p = Dataset(); q = Dataset(); q.ImagePositionPatient = [ox, oy, float(z)]; p.PlanePositionSequence = [q]; per.append(p)
    s = Dataset(); m = Dataset(); m.PixelSpacing = [sr, sc]; m.SliceThickness = 2.5; s.PixelMeasuresSequence = [m]; o = Dataset(); o.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]; s.PlaneOrientationSequence = [o]
    v = Dataset(); v.RescaleSlope, v.RescaleIntercept, v.RescaleType = 1, -1024, 'HU'; s.PixelValueTransformationSequence = [v]; w = Dataset(); w.WindowCenter, w.WindowWidth = 40, 400; s.FrameVOILUTSequence = [w]
    d.SharedFunctionalGroupsSequence = [s]; d.PerFrameFunctionalGroupsSequence = per; d.NumberOfFrames = len(Z); d.Rows, d.Columns = rows, cols; d.FrameOfReferenceUID = generate_uid(); d.PixelData = np.stack(strati).tobytes(); salva(d, nome, 0)
multi('multiframe')
DX = '1.2.840.10008.5.1.4.1.1.1.1'
def rx(nome, sp=None, imager=None, mono1=False, ingr=None):
    d = base('DX', DX, generate_uid(), generate_uid(), 1, nome, 12); d.Rows, d.Columns = 500, 400; v = np.full((500, 400), 1000, np.uint16)
    v[100:400, 50:350] = 2500; v[199:202, 99:102] = 4000; v[199:202, 299:302] = 4000; v[299:302, 99:102] = 4000         # pallini: 200 colonne, 100 righe
    if mono1: d.PhotometricInterpretation = 'MONOCHROME1'
    if sp: d.PixelSpacing = [sp, sp]
    if imager: d.ImagerPixelSpacing = [imager, imager]
    if ingr: d.EstimatedRadiographicMagnificationFactor = ingr
    d.WindowCenter, d.WindowWidth = 2048, 4096; d.BodyPartExamined = 'CHEST'; d.ViewPosition = 'PA'; d.PatientOrientation = ['L', 'F']; d.PixelData = v.tobytes(); salva(d, nome, 0)
rx('rx_calibrata', sp=.2); rx('rx_detettore', imager=.2); rx('rx_mono1', sp=.2, mono1=True); rx('rx_senza')
d = base('US', '1.2.840.10008.5.1.4.1.1.6.1', generate_uid(), generate_uid(), 1, 'eco', 8); d.BitsAllocated = 8; d.Rows, d.Columns = 400, 600; v = np.zeros((400, 600), np.uint8); v[50:350, 100:500] = 90
v[99:102, 199:202] = 255; v[99:102, 399:402] = 255; v[299:302, 199:202] = 255; d.PixelData = v.tobytes(); r = Dataset()
r.RegionSpatialFormat, r.RegionDataType, r.RegionFlags, r.RegionLocationMinX0, r.RegionLocationMinY0, r.RegionLocationMaxX1, r.RegionLocationMaxY1 = 1, 1, 0, 100, 50, 499, 349
r.PhysicalUnitsXDirection = r.PhysicalUnitsYDirection = 3; r.PhysicalDeltaX, r.PhysicalDeltaY = .025, .025; d.SequenceOfUltrasoundRegions = [r]; salva(d, 'eco', 0)
print(sorted(os.listdir(OUT)))
