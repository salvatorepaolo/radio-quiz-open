#!/usr/bin/env python3
"""Riferimento in Python della segmentazione del corpo che fa il browser (corpo-client.js): stessa griglia
(assi S, A, R a 3 o 6 mm, interpolazione lineare, fuori dall'esame -1024 HU), stessa normalizzazione nnU-Net,
stesse finestre sovrapposte di metà con il voxel preso dalla finestra in cui è più centrale.
Confronta il risultato con la segmentazione TotalSegmentator già calcolata sul Mac (ia/<serie>.lab.gz).

    venv-synthseg/bin/python corpo_riferimento.py 6mm|3mm caso-tcia-021 [modello.onnx] [--salva-finestre file.npz]
"""
import sys, os, json, gzip, time, glob
import numpy as np, SimpleITK as sitk, onnxruntime as ort

CASI = "/Volumes/Caloggero/piattaforma-quiz/casi-free"
qual, caso = sys.argv[1], sys.argv[2]
onx = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3].endswith(".onnx") else f"/Volumes/Caloggero/_modelli/corpo/ts{qual}.onnx"
info = json.load(open(f"/Volumes/Caloggero/_modelli/corpo/ts{qual}.json"))
P = info["patch"]; s = info["spacing"][0]; I = info["intensita"]
lo, hi, media, ds = I["percentile_00_5"], I["percentile_99_5"], I["mean"], I["std"]

serie = json.load(open(os.path.join(CASI, caso, "serie.json")))
cand = [x for x in serie if len(x.get("files", [])) >= 40 and os.path.exists(os.path.join(CASI, caso, "ia", x["files"][0].split("/")[1] + ".json"))]
x0 = cand[0]; cart = x0["files"][0].split("/")[1]
files = [os.path.join(CASI, caso, f) for f in x0["files"]]
rd = sitk.ImageSeriesReader(); ids = rd.GetGDCMSeriesFileNames(os.path.dirname(files[0])); rd.SetFileNames(ids)
img = sitk.Cast(rd.Execute(), sitk.sitkFloat32)
# riquadro LPS dagli 8 vertici
sz = img.GetSize(); vert = [img.TransformIndexToPhysicalPoint((i, j, k)) for i in (0, sz[0] - 1) for j in (0, sz[1] - 1) for k in (0, sz[2] - 1)]
mn = np.min(vert, 0); mx = np.max(vert, 0)
d = [int(np.floor((mx[2] - mn[2]) / s)) + 1, int(np.floor((mx[1] - mn[1]) / s)) + 1, int(np.floor((mx[0] - mn[0]) / s)) + 1]   # S, A, R
ref = sitk.Image(d[2], d[1], d[0], sitk.sitkFloat32); ref.SetSpacing((s, s, s)); ref.SetOrigin((mx[0], mx[1], mn[2]))
ref.SetDirection((-1, 0, 0, 0, -1, 0, 0, 0, 1))
v = sitk.GetArrayFromImage(sitk.Resample(img, ref, sitk.Transform(), sitk.sitkLinear, -1024.0))   # (S, A, R)
v = ((np.clip(v, lo, hi) - media) / ds).astype(np.float32)
D = [max(d[a], P[a]) for a in range(3)]
vp = np.zeros(D, np.float32); vp[:d[0], :d[1], :d[2]] = v
def inizi(m, p):
    st = list(range(0, max(1, m - p), p // 2)); st.append(m - p); return sorted(set(max(0, x) for x in st))
lista = [(a, b, c) for a in inizi(D[0], P[0]) for b in inizi(D[1], P[1]) for c in inizi(D[2], P[2])]
so = ort.SessionOptions(); so.intra_op_num_threads = 4
sess = ort.InferenceSession(onx, so, providers=["CPUExecutionProvider"])
lab = np.zeros(D, np.uint8); peso = np.zeros(D, np.uint8)
lin = [np.minimum(np.arange(p) + 1, p - np.arange(p)).astype(np.uint8) for p in P]
w = np.minimum(np.minimum(lin[0][:, None, None], lin[1][None, :, None]), lin[2][None, None, :])
fin = []
t = time.time()
for a, b, c in lista:
    x = vp[a:a + P[0], b:b + P[1], c:c + P[2]][None, None]
    if "--salva-finestre" in sys.argv: fin.append(x.copy())
    l = sess.run(None, {"ct": x})[0][0]
    sl = (slice(a, a + P[0]), slice(b, b + P[1]), slice(c, c + P[2]))
    m = w > peso[sl]; lab[sl][m] = l[m]; peso[sl][m] = w[m]
print(f"{qual} {caso}: griglia {d}, {len(lista)} finestre, {time.time() - t:.1f} s", flush=True)
if "--salva-finestre" in sys.argv:
    np.savez_compressed(sys.argv[sys.argv.index("--salva-finestre") + 1], x=np.concatenate(fin)); print("finestre salvate", len(fin))
lab = lab[:d[0], :d[1], :d[2]]
nomi = info["etichette"]
# confronto con ia/<serie>.lab.gz (TotalSegmentator sul Mac): campiono i voxel della segmentazione salvata
geo = json.load(open(os.path.join(CASI, caso, "ia", cart + ".json"))); W, H, N = geo["dim"]
L = np.frombuffer(gzip.open(os.path.join(CASI, caso, "ia", cart + ".lab.gz")).read(), np.uint8).reshape(N, H, W)
rng = np.random.default_rng(0); idx = rng.integers(0, L.size, 400000)
kk, jj, ii = np.unravel_index(idx, L.shape)
A = np.array(geo["assi"]); sp = geo["sp"]; o = np.array(geo["origine"])
pts = o + ii[:, None] * sp[0] * A[0] + jj[:, None] * sp[1] * A[1] + kk[:, None] * sp[2] * A[2]
ia_ = np.rint((mx[0] - pts[:, 0]) / s).astype(int); ja = np.rint((mx[1] - pts[:, 1]) / s).astype(int); ka = np.rint((pts[:, 2] - mn[2]) / s).astype(int)
ok = (ia_ >= 0) & (ia_ < d[2]) & (ja >= 0) & (ja < d[1]) & (ka >= 0) & (ka < d[0])
mio = np.array([nomi.get(str(x), "") if x else "" for x in lab[ka[ok], ja[ok], ia_[ok]]])
loro = np.array([geo["etichette"].get(str(x), "") if x else "" for x in L.reshape(-1)[idx[ok]]])
loro = np.where(np.char.startswith(loro.astype(str), "kidney_cyst"), np.char.replace(loro.astype(str), "kidney_cyst", "kidney"), loro)
qualche = (mio != "") | (loro != "")
print(f"accordo sui voxel con una struttura: {np.mean(mio[qualche] == loro[qualche]) * 100:.1f}% ({qualche.sum()} punti)")
for n in ["liver", "spleen", "aorta", "vertebrae_L3", "vertebrae_T12", "rib_right_8", "lung_lower_lobe_right", "kidney_left"]:
    a_ = mio == n; b_ = loro == n
    if a_.sum() + b_.sum(): print(f"  {n}: Dice {2 * (a_ & b_).sum() / (a_.sum() + b_.sum()):.2f}")
