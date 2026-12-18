# cisti_pancreas.py (16/12/2026): caso SIMULATO di cisti pancreatica incidentale su TC normale (Pancreas-CT, CC BY).
# Uso: python cisti_pancreas.py anteprima PAZIENTE        -> PNG dei tre piani con il pancreas segmentato
#      python cisti_pancreas.py simula CARTELLA_CASO PAZIENTE Z Y X R  -> inserisce la cisti nei DICOM già anonimizzati
#        (Z indice di fetta dall'alto, Y/X pixel, R raggio medio in mm); scrive anche anteprime in _viste_1216
import sys, os, glob, json, numpy as np, pydicom
from scipy import ndimage as ndi
from PIL import Image
G = '/Volumes/Caloggero/_tcia_grezzi/referti_1216'; V = '/Volumes/Caloggero/_viste_1216'; os.makedirs(V, exist_ok=True)
def carica(d):
    fs = glob.glob(os.path.join(d, '**', '*.dcm'), recursive=True)
    ds = [pydicom.dcmread(f) for f in fs]; ds = [x for x in ds if 'ImagePositionPatient' in x and x.Modality == 'CT']
    ds.sort(key=lambda x: -float(x.ImagePositionPatient[2]))
    vol = np.stack([x.pixel_array.astype(np.float32) * float(x.RescaleSlope) + float(x.RescaleIntercept) for x in ds])
    return ds, vol
def maschera(paz, ds):
    f = glob.glob(os.path.join(G, 'pancreas_ct_seg', paz, '*.dcm'))[0]; s = pydicom.dcmread(f); px = s.pixel_array
    if px.ndim == 2: px = px[None]
    zs = [float(x.ImagePositionPatient[2]) for x in ds]; m = np.zeros((len(ds),) + px.shape[1:], bool)
    for k, fg in enumerate(s.PerFrameFunctionalGroupsSequence):
        z = float(fg.PlanePositionSequence[0].ImagePositionPatient[2]); i = int(np.argmin([abs(z - q) for q in zs])); m[i] |= px[k] > 0
    return m
def png(a, wc=40, ww=400): return Image.fromarray(np.clip((a - (wc - ww / 2)) / ww * 255, 0, 255).astype(np.uint8))
def tre(vol, z, y, x, dz, dy, nome, m=None):
    ax = png(vol[z]); co = png(vol[:, y, :]); co = co.resize((co.width, int(co.height * dz / dy)))
    out = Image.new('L', (ax.width + co.width, max(ax.height, co.height))); out.paste(ax, (0, 0)); out.paste(co, (ax.width, 0))
    out = out.convert('RGB')
    if m is not None:
        a = np.array(out); e = m[z] & ~ndi.binary_erosion(m[z]); a[:e.shape[0], :e.shape[1]][e] = [255, 60, 60]; out = Image.fromarray(a)
    out.save(os.path.join(V, nome)); print('salvata', nome)
if sys.argv[1] == 'anteprima':
    paz = sys.argv[2]; ds, vol = carica(os.path.join(G, 'pancreas_ct', paz)); m = maschera(paz, ds)
    dz = abs(float(ds[0].ImagePositionPatient[2]) - float(ds[1].ImagePositionPatient[2])); dy = float(ds[0].PixelSpacing[0])
    zz, yy, xx = np.nonzero(m); print(paz, 'fette', len(ds), 'dz', dz, 'px', dy, 'pancreas voxel', m.sum(), 'z', zz.min(), zz.max(), 'x', xx.min(), xx.max())
    # corpo: terzo centrale in x del pancreas
    x0, x1 = np.percentile(xx, [35, 65]); sel = (xx >= x0) & (xx <= x1); z, y, x = int(np.median(zz[sel])), int(np.median(yy[sel])), int(np.median(xx[sel]))
    print('centro proposto (corpo)', z, y, x, 'presente', bool(m[z, y, x]))
    tre(vol, z, y, x, dz, dy, f'pancreas_{paz}.png', m)
elif sys.argv[1] == 'simula':
    cart, paz, z, y, x, R = sys.argv[2], sys.argv[3], *map(float, sys.argv[4:8])
    fs = sorted(glob.glob(os.path.join(cart, '**', '*.dcm'), recursive=True)); ds = [pydicom.dcmread(f) for f in fs]
    ordine = sorted(range(len(ds)), key=lambda i: -float(ds[i].ImagePositionPatient[2])); ds2 = [ds[i] for i in ordine]; fs2 = [fs[i] for i in ordine]
    vol = np.stack([x_.pixel_array.astype(np.float32) * float(x_.RescaleSlope) + float(x_.RescaleIntercept) for x_ in ds2])
    dz = abs(float(ds2[0].ImagePositionPatient[2]) - float(ds2[1].ImagePositionPatient[2])); dy = float(ds2[0].PixelSpacing[0])
    rng = np.random.default_rng(1216); zi, yi, xi = int(z), int(y), int(x)
    # ellissoide leggermente irregolare (raggi R, 0.9R, 0.85R) con contorno lobulato appena accennato
    a, b, c = R, R * 0.9, R * 0.85
    Z, Y, X = np.ogrid[:vol.shape[0], :vol.shape[1], :vol.shape[2]]
    d = np.sqrt(((Z - zi) * dz / c) ** 2 + ((Y - yi) * dy / b) ** 2 + ((X - xi) * dy / a) ** 2)
    pert = ndi.gaussian_filter(rng.normal(size=vol.shape).astype(np.float32), (2, 6, 6)); pert /= pert.std() + 1e-6
    d = d + 0.04 * pert
    dentro = np.clip((1.0 - d) / 0.08 + 0.5, 0, 1)                      # bordo morbido (circa 1 mm)
    parete = np.exp(-((d - 1.0) / 0.05) ** 2) * 0.6                    # parete sottile appena più densa
    fondo = vol - ndi.gaussian_filter(vol, (0.7, 1.2, 1.2))            # rumore originale conservato
    liquido = 9 + 2.5 * ndi.gaussian_filter(rng.normal(size=vol.shape).astype(np.float32), (1, 2, 2))
    sim = vol * (1 - dentro) + (liquido + fondo) * dentro
    sim = sim * (1 - parete) + (55 + fondo) * parete * (d > 0.95)
    # Pancreas-CT ha l'asse delle righe invertito (IOP 1,0,0,0,-1,0): le fette si raddrizzano (righe capovolte)
    # e orientamento e posizione si aggiornano in modo coerente, cosi' il visualizzatore le mostra come una TC normale
    gira = [float(v) for v in ds2[0].ImageOrientationPatient] == [1, 0, 0, 0, -1, 0]
    cambiate = 0
    for k, (x_, f) in enumerate(zip(ds2, fs2)):
        if not gira and not np.any(dentro[k] > 0.01) and not np.any(parete[k] > 0.05): continue
        img = sim[k][::-1] if gira else sim[k]
        if gira:
            x_.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]; p0 = [float(v) for v in x_.ImagePositionPatient]
            x_.ImagePositionPatient = [p0[0], p0[1] - (x_.Rows - 1) * float(x_.PixelSpacing[0]), p0[2]]
        st = np.round((img - float(x_.RescaleIntercept)) / float(x_.RescaleSlope))
        info = np.iinfo(np.int16 if x_.PixelRepresentation == 1 else np.uint16); st = np.clip(st, info.min, info.max).astype(info.dtype)
        if x_.file_meta.TransferSyntaxUID.is_compressed: x_.decompress()
        x_.PixelData = st.tobytes(); x_.BitsAllocated = 16; x_.BitsStored = 16; x_.HighBit = 15
        x_.file_meta.TransferSyntaxUID = pydicom.uid.ExplicitVRLittleEndian
        if 'ImageType' not in x_: x_.ImageType = ['ORIGINAL', 'PRIMARY', 'AXIAL']
        if np.any(dentro[k] > 0.01) or np.any(parete[k] > 0.05):
            it = list(x_.ImageType); it[0] = 'DERIVED'; x_.ImageType = it; x_.DerivationDescription = 'Lesione simulata a scopo didattico (radio-quiz.it)'
        x_.save_as(f, enforce_file_format=True); cambiate += 1
    zz = np.nonzero((dentro > 0.5).any(axis=(1, 2)))[0]
    print('file modificati', cambiate, 'fette con la cisti', zz.min() + 1, '-', zz.max() + 1, '(numerazione dall\'alto, 1 = prima)', 'diametri mm', 2 * a, 2 * b, 2 * c)
    tre(sim[:, ::-1] if gira else sim, zi, (sim.shape[1] - 1 - yi) if gira else yi, xi, dz, dy, f'cisti_{paz}.png')
