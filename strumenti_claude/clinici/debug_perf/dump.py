# dump.py: la perfusione di un caso (una serie) ridotta di r×r, per provare clinici-calcoli.perfusione in node
import sys, glob, json, numpy as np, pydicom
C, r = sys.argv[1], 3
v = {}
for f in sorted(glob.glob(f'{C}/serie/0001_perfusione/*.dcm')):
    d = pydicom.dcmread(f); z = round(float(d.ImagePositionPatient[2]), 1); t = str(d.AcquisitionTime)
    s = int(t[:2]) * 3600 + int(t[2:4]) * 60 + float(t[4:])
    a = d.pixel_array.astype(np.float32) * float(d.RescaleSlope) + float(d.RescaleIntercept)
    h, w = a.shape[0] // r, a.shape[1] // r; a = a[:h * r, :w * r].reshape(h, r, w, r).mean(axis=(1, 3))
    v.setdefault(z, []).append((s, a))
zs = sorted(v); T = min(len(v[z]) for z in zs)
arr = np.stack([np.stack([x[1] for x in sorted(v[z], key=lambda q: q[0])[:T]]) for z in zs]).astype(np.float32)
arr.tofile('vol.f32'); json.dump({'S': len(zs), 'T': T, 'H': arr.shape[2], 'W': arr.shape[3], 'tempi': [x[0] for x in sorted(v[zs[0]], key=lambda q: q[0])[:T]], 'sp': float(d.PixelSpacing[0]) * r}, open('meta.json', 'w'))
print(arr.shape)
