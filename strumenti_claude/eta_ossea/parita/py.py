# parità: 5 radiografie originali RSNA (dallo zip) → grezze per node + stima in Python con lo stesso percorso dell'addestramento
import zipfile, io, json, numpy as np, onnxruntime as ort
from PIL import Image
z = zipfile.ZipFile('/Volumes/Disco_dati/_grezzi_rsna_boneage/Bone+Age+Training+Set.zip'); nomi = [n for n in z.namelist() if n.endswith('.png')][:5]
s = ort.InferenceSession('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lib/eta-ossea/eta-ossea.onnx'); out = []
for k, n in enumerate(nomi):
    im = Image.open(io.BytesIO(z.read(n))).convert('L'); W, H = im.size
    np.asarray(im, np.uint8).tofile(f'g{k}.u8')
    sc = 512 / max(W, H); r = im.resize((max(1, round(W * sc)), max(1, round(H * sc))), Image.BILINEAR)   # prepara.py
    sc2 = 512 / max(r.size); r = r.resize((max(1, round(r.size[0] * sc2)), max(1, round(r.size[1] * sc2))), Image.BILINEAR)   # carica()
    a = np.zeros((512, 512), np.float32); w, h = r.size; a[(512 - h) // 2:(512 - h) // 2 + h, (512 - w) // 2:(512 - w) // 2 + w] = np.asarray(r, np.float32)
    m = a[a > 0]; a = (a - m.mean()) / (m.std() + 1e-6)
    for sx in (0, 1):
        p = float(s.run(None, {'immagine': a[None, None], 'sesso': np.array([[sx]], np.float32)})[0].reshape(-1)[0]); out.append({'k': k, 'W': W, 'H': H, 'sesso': sx, 'mesi': p})
json.dump(out, open('py.json', 'w')); print(out)
