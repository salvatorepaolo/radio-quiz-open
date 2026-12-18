# vedi_serie.py CARTELLA [regex] : elenco delle serie DICOM (descrizione, n, modalità, data) e mosaico delle serie che corrispondono
import sys, os, re, glob, numpy as np, pydicom
from PIL import Image, ImageDraw
d = sys.argv[1]; rx = re.compile(sys.argv[2], re.I) if len(sys.argv) > 2 else None; nome = sys.argv[3] if len(sys.argv) > 3 else 'mosaico'
serie = {}
for f in glob.glob(os.path.join(d, '**', '*.dcm'), recursive=True):
    x = pydicom.dcmread(f, stop_before_pixels=True)
    serie.setdefault(x.SeriesInstanceUID, []).append((f, x))
righe = []
for uid, l in serie.items():
    x = l[0][1]; righe.append((str(x.get('Modality')), str(x.get('StudyDate')), str(x.get('SeriesDescription', '')), len(l), str(x.get('SliceThickness', '')), uid))
for r in sorted(righe): print(*r[:5])
if rx:
    for uid, l in serie.items():
        x = l[0][1]
        if not rx.search(str(x.get('SeriesDescription', ''))): continue
        def pos(t):
            iop = np.array(t[1].ImageOrientationPatient, float); n = np.cross(iop[:3], iop[3:]); return float(np.dot(n, np.array(t[1].ImagePositionPatient, float)))
        l.sort(key=pos)
        sel = l[::max(1, len(l) // 16)][:16]; tiles = []
        for i, (f, _) in enumerate(sel):
            a = pydicom.dcmread(f).pixel_array.astype(np.float32); lo, hi = np.percentile(a, [1, 99.5]); a = np.clip((a - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8)
            im = Image.fromarray(a).convert('RGB').resize((256, 256)); ImageDraw.Draw(im).text((4, 4), str(l.index((f, _)) + 1), fill=(255, 255, 0)); tiles.append(im)
        out = Image.new('RGB', (1024, 256 * ((len(tiles) + 3) // 4)))
        for i, t in enumerate(tiles): out.paste(t, ((i % 4) * 256, (i // 4) * 256))
        s = re.sub(r'[^A-Za-z0-9]+', '_', str(x.get('SeriesDescription', '')))[:40]
        out.save(f'/Volumes/Caloggero/_viste_1216/{nome}_{s}_{len(l)}.png'); print('mosaico', s, len(l))
