#!/usr/bin/env python3
"""Atlante dell'encefalo con SynthSeg 1.0 (28/11/2026): per TC e RM di qualunque contrasto e spessore.

SynthSeg (Billot et al., Medical Image Analysis 2023; codice e modello 1.0 Apache 2.0, _modelli/SynthSeg) segmenta
l'esame: sostanza bianca, corteccia, ventricoli, nuclei della base, talamo, ippocampo, amigdala, cervelletto, tronco.
I giri (Desikan-Killiany, come MindSnap) e i territori arteriosi (JHU) vengono dal template MNI: il template si
deforma sulla segmentazione di SynthSeg (registrazione «struttura contro struttura»: affine e poi demons) e dentro
la corteccia trovata da SynthSeg ogni voxel prende il giro del template più vicino, dello stesso emisfero.

Uso (sul Mac, immagini GIÀ ANONIME del caso):
    _modelli/venv-synthseg/bin/python segmenta_synthseg.py caso-tcia-177 [--serie N] [--rifai]
    _modelli/venv-synthseg/bin/python segmenta_synthseg.py --tutti
Scrive casi/<id>/ia/<cartella>.json/.lab.gz/.art.gz nello stesso formato di segmenta_encefalo.py.
"""
import argparse, gzip, json, os, subprocess, sys, tempfile, time
import numpy as np, SimpleITK as sitk

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
import segmenta_encefalo as SE                     # NOMI, ARTERIE, LIQUOR, volume(), caso_encefalo()
CASI = SE.CASI; ATL = SE.ATL; NOMI = SE.NOMI
MOD = "/Volumes/Caloggero/_modelli"
PY = os.path.join(MOD, "venv-synthseg", "bin", "python")
ESEGUI = os.path.join(QUI, "synthseg_esegui.py")

# etichette SynthSeg (FreeSurfer) → nome MindSnap
FS = {2: "Left-Cerebral-White-Matter", 4: "Left-Lateral-Ventricle", 5: "Left-Inf-Lat-Vent", 7: "Left-Cerebellum-White-Matter",
      8: "Left-Cerebellum-Cortex", 10: "Left-Thalamus-Proper*", 11: "Left-Caudate", 12: "Left-Putamen", 13: "Left-Pallidum",
      14: "3rd-Ventricle", 15: "4th-Ventricle", 16: "Brain-Stem", 17: "Left-Hippocampus", 18: "Left-Amygdala",
      26: "Left-Accumbens-area", 28: "Left-VentralDC", 41: "Right-Cerebral-White-Matter", 43: "Right-Lateral-Ventricle",
      44: "Right-Inf-Lat-Vent", 46: "Right-Cerebellum-White-Matter", 47: "Right-Cerebellum-Cortex", 49: "Right-Thalamus-Proper*",
      50: "Right-Caudate", 51: "Right-Putamen", 52: "Right-Pallidum", 53: "Right-Hippocampus", 54: "Right-Amygdala",
      58: "Right-Accumbens-area", 60: "Right-VentralDC"}
IDX = {n: i for i, n in enumerate(NOMI)}
# tessuti per la registrazione (stessi valori per SynthSeg e per il template)
def classe_nome(n):
    if not n or n == "BG": return 0
    if "Vent" in n or n == "CSF": return 20
    if n.startswith("ctx-"): return 60
    if "Cerebral-White-Matter" in n or n.startswith("CC_"): return 100
    if "Cerebellum-Cortex" in n: return 45
    if "Cerebellum-White" in n: return 90
    if "Brain-Stem" in n: return 80
    return 72                                       # nuclei grigi profondi, ippocampo, amigdala, diencefalo
TESS_SNAP = np.array([classe_nome(n) for n in NOMI] + [0] * (256 - len(NOMI)), np.float32)
TESS_FS = np.zeros(256, np.float32)
for k, n in FS.items(): TESS_FS[k] = classe_nome(n)
TESS_FS[3] = TESS_FS[42] = 60
MAP_FS = np.zeros(256, np.uint8)
for k, n in FS.items(): MAP_FS[k] = IDX[n]
CTX_L = np.array([n.startswith("ctx-lh-") for n in NOMI] + [False] * (256 - len(NOMI)))
CTX_R = np.array([n.startswith("ctx-rh-") for n in NOMI] + [False] * (256 - len(NOMI)))
CC = np.array([n.startswith("CC_") for n in NOMI] + [False] * (256 - len(NOMI)))


def prepara(img, mod):
    """Griglia per SynthSeg: 1 mm, assi allineati a quelli del paziente, ritagliata sulla testa (+8 mm).
    SynthSeg mette solo in ordine gli assi (non corregge fette molto inclinate) e su campi di vista grandi a
    0,5 mm finisce la memoria."""
    a = sitk.GetArrayFromImage(img).astype(np.float32)
    if mod == "CT": m = (a > -200) & (a < 2000)
    else: m = a > 0.1 * np.percentile(a[a > 0], 99) if (a > 0).any() else a > 0
    from scipy import ndimage
    lb, n = ndimage.label(m)
    if n: m = lb == (np.argmax(np.bincount(lb.ravel())[1:]) + 1)
    idx = np.argwhere(m)
    if len(idx) < 1000: return img
    # angoli del riquadro della testa nello spazio del paziente
    k0, j0, i0 = idx.min(0); k1, j1, i1 = idx.max(0)
    ang = [img.TransformContinuousIndexToPhysicalPoint((float(i), float(j), float(k))) for i in (i0, i1) for j in (j0, j1) for k in (k0, k1)]
    lo = np.min(ang, 0) - 8; hi = np.max(ang, 0) + 8
    # l'encefalo sta nei 200 mm più alti della testa (LPS: z verso l'alto): il collo resta fuori
    lo[2] = max(lo[2], hi[2] - 200)
    for a_ in (0, 1):
        c = (lo[a_] + hi[a_]) / 2; m_ = 110 if a_ == 0 else 125
        lo[a_], hi[a_] = max(lo[a_], c - m_), min(hi[a_], c + m_)
    dim = [int(np.ceil(h - l)) + 1 for l, h in zip(lo, hi)]
    if max(dim) > 320: return img
    rif = sitk.Image(dim, sitk.sitkFloat32); rif.SetSpacing([1.0, 1.0, 1.0]); rif.SetOrigin(lo.tolist()); rif.SetDirection([1, 0, 0, 0, 1, 0, 0, 0, 1])
    return sitk.Resample(img, rif, sitk.Transform(), sitk.sitkLinear, -1024.0 if mod == "CT" else 0.0, sitk.sitkFloat32)


def nativa(img, mod):
    """Ripiego per serie con orientamento registrato molto inclinato rispetto all'anatomia: la griglia delle fette così
    com'è (ritagliata sulla testa), con gli assi arrotondati al più vicino (permutazione con segno). Restituisce
    l'immagine «raddrizzata» e l'offset (i, j, k) del ritaglio nella serie."""
    from scipy import ndimage
    a = sitk.GetArrayFromImage(img).astype(np.float32)
    m = (a > -200) & (a < 2000) if mod == "CT" else (a > 0.1 * np.percentile(a[a > 0], 99))
    lb, n = ndimage.label(m)
    if n: m = lb == (np.argmax(np.bincount(lb.ravel())[1:]) + 1)
    idx = np.argwhere(m); lo = np.maximum(idx.min(0) - 6, 0); hi = np.minimum(idx.max(0) + 7, a.shape)
    D = np.array(img.GetDirection()).reshape(3, 3); P = np.zeros((3, 3))
    for c in range(3):
        r = int(np.argmax(np.abs(D[:, c]) - 9 * np.abs(P).sum(1))); P[r, c] = np.sign(D[r, c])
    k0, j0, i0 = (int(x) for x in lo); k1, j1, i1 = (int(x) for x in hi)
    roi = sitk.RegionOfInterest(img, [i1 - i0, j1 - j0, k1 - k0], [i0, j0, k0])
    roi.SetDirection(P.ravel().tolist())
    return roi, (i0, j0, k0)


def serie_adatte(id_caso):
    """TC e RM dell'encefalo con almeno 30 immagini (anche strato spesso: SynthSeg regge qualunque risoluzione)."""
    import pydicom
    out = []
    for i, s in enumerate(json.load(open(os.path.join(CASI, id_caso, "serie.json")))):
        files = [f for f in (s.get("files") or []) if not f.endswith(".svs")]
        if len(files) < 30: continue
        try: d = pydicom.dcmread(os.path.join(CASI, id_caso, files[0]), stop_before_pixels=True)
        except Exception: continue
        mod = str(d.get("Modality", ""))
        if mod not in ("CT", "MR"): continue
        out.append((i, s, mod))
    return out


def tessuto(img_lab, tabella):
    a = sitk.GetArrayFromImage(img_lab).astype(np.int64)
    t = sitk.GetImageFromArray(tabella[np.clip(a, 0, 255)]); t.CopyInformation(img_lab)
    return sitk.SmoothingRecursiveGaussian(t, 1.0)


def registra(fisso_lab, mobile_lab):
    """Template (mobile, etichette MindSnap) → SynthSeg (fisso): affine + demons simmetrico sui tessuti."""
    F = tessuto(fisso_lab, TESS_FS); M = tessuto(mobile_lab, TESS_SNAP)
    ini = sitk.CenteredTransformInitializer(F > 10, M > 10, sitk.AffineTransform(3), sitk.CenteredTransformInitializerFilter.MOMENTS)
    R = sitk.ImageRegistrationMethod()
    R.SetMetricAsMeanSquares(); R.SetMetricSamplingStrategy(R.RANDOM); R.SetMetricSamplingPercentage(0.05, 1)
    R.SetInterpolator(sitk.sitkLinear)
    R.SetOptimizerAsRegularStepGradientDescent(2.0, 1e-4, 200, relaxationFactor=0.6); R.SetOptimizerScalesFromPhysicalShift()
    R.SetShrinkFactorsPerLevel([4, 2, 1]); R.SetSmoothingSigmasPerLevel([2, 1, 0]); R.SetInitialTransform(ini, inPlace=False)
    aff = R.Execute(sitk.Cast(F, sitk.sitkFloat32), sitk.Cast(M, sitk.sitkFloat32))
    Ma = sitk.Resample(M, F, aff, sitk.sitkLinear, 0.0)
    D = sitk.FastSymmetricForcesDemonsRegistrationFilter()
    D.SetNumberOfIterations(80); D.SetStandardDeviations(1.5); D.SetSmoothUpdateField(True); D.SetUpdateFieldStandardDeviations(1.0)
    # due livelli: metà risoluzione, poi piena (il campo del primo livello è il punto di partenza del secondo)
    Fm, Mm = sitk.Shrink(F, [2, 2, 2]), sitk.Shrink(Ma, [2, 2, 2])
    c1 = D.Execute(Fm, Mm)
    c1 = sitk.Resample(c1, F, sitk.Transform(), sitk.sitkLinear, 0.0, c1.GetPixelID())
    D.SetNumberOfIterations(40)
    campo = D.Execute(F, Ma, c1)
    df = sitk.DisplacementFieldTransform(sitk.Cast(campo, sitk.sitkVectorFloat64))
    # punto dell'esame → spostamento (demons) → affine → template: l'ultima trasformazione aggiunta si applica per prima
    tot = sitk.CompositeTransform(aff); tot.AddTransform(df)
    # accordo dei tessuti dopo la registrazione (Dice medio delle classi)
    lf = sitk.GetArrayFromImage(fisso_lab).astype(np.int64); lw = sitk.GetArrayFromImage(sitk.Resample(mobile_lab, fisso_lab, tot, sitk.sitkNearestNeighbor, 0))
    cf, cw = TESS_FS[np.clip(lf, 0, 255)], TESS_SNAP[np.clip(lw, 0, 255)]
    dice = [2 * ((cf == v) & (cw == v)).sum() / max(1, (cf == v).sum() + (cw == v).sum()) for v in (20, 60, 100, 72)]
    return tot, dice


def etichette(ss, tpl_w, art_w):
    """Unisce SynthSeg (strutture) e template deformato (giri, corpo calloso, territori), sulla griglia di SynthSeg."""
    from scipy import ndimage
    s = sitk.GetArrayFromImage(ss).astype(np.int64); t = sitk.GetArrayFromImage(tpl_w).astype(np.int64); a = sitk.GetArrayFromImage(art_w).astype(np.uint8)
    lab = MAP_FS[np.clip(s, 0, 255)].copy()
    for cort, ctx in ((3, CTX_L), (42, CTX_R)):
        dove = s == cort
        if not dove.any(): continue
        m = ctx[t]
        if not m.any(): continue
        _, ind = ndimage.distance_transform_edt(~m, return_indices=True)
        lab[dove] = t[tuple(i[dove] for i in ind)]
    wm = np.isin(s, [2, 41]) & CC[t]; lab[wm] = t[wm]           # corpo calloso dal template
    liq = np.isin(lab, list(SE.LIQUOR))
    a = a.copy(); a[np.isin(a, [31, 32])] = 0; a[liq | (lab == 0)] = 0
    vuoti = (lab > 0) & ~liq & (a == 0)
    if vuoti.any() and (a > 0).any():
        _, ind = ndimage.distance_transform_edt(a == 0, return_indices=True); a[vuoti] = a[tuple(i[vuoti] for i in ind)]
    L = sitk.GetImageFromArray(lab.astype(np.uint8)); L.CopyInformation(ss)
    A = sitk.GetImageFromArray(a); A.CopyInformation(ss)
    return L, A


def elabora_caso(id_caso, sel=None, rifai=False):
    cand = [c for c in serie_adatte(id_caso) if sel is None or c[0] == sel]
    if not cand: print("  nessuna TC o RM adatta"); return
    tpl = sitk.ReadImage(os.path.join(ATL, "mni_snap.nii.gz"), sitk.sitkUInt8); art = sitk.ReadImage(os.path.join(ATL, "arterie_mni.nii.gz"), sitk.sitkUInt8)
    with tempfile.TemporaryDirectory() as tmp:
        lavori = []
        for i, s, mod in cand:
            cart = s["files"][0].split("/")[1]
            if os.path.exists(os.path.join(CASI, id_caso, "ia", cart + ".json")):
                g = json.load(open(os.path.join(CASI, id_caso, "ia", cart + ".json")))
                if g.get("atlante") == "encefalo" and not rifai and "SynthSeg" in g.get("modello", ""): print(f"  serie {i}: già fatta con SynthSeg"); continue
                # MindSnap buono su un T1 (giri riconosciuti sull'esame stesso): resta
                t1 = any(k in (s.get("descrizione", "") + " " + cart).lower() for k in ("t1", "mprage", "bravo", "spgr", "tfe", "ffe", "vibe", "mpr"))
                if g.get("atlante") == "encefalo" and g.get("modello", "").startswith("MindSnap") and len(g.get("etichette", {})) >= 95 \
                        and (g.get("arterie", {}).get("residuo_mm") or 99) <= 3.5 and t1:
                    print(f"  serie {i}: MindSnap buono sul T1, resta"); continue
                if g.get("atlante") != "encefalo": print(f"  serie {i}: c'è già un'altra segmentazione IA (non dell'encefalo), la lascio"); continue
            img, motivo = SE.volume(id_caso, {**s, "files": [f for f in s["files"] if not f.endswith(".svs")]})
            if img is None: print(f"  serie {i}: saltata, {motivo}"); continue
            os.makedirs(os.path.join(tmp, mod), exist_ok=True)
            p = os.path.join(tmp, mod, f"s{i}.nii.gz"); sitk.WriteImage(prepara(img, mod), p); lavori.append((i, s, mod, cart, img, p))
        for i, s, mod, cart, img, p in lavori:          # una serie alla volta: la memoria non si accumula
            t0 = time.time(); os.makedirs(os.path.join(tmp, mod + "_seg"), exist_ok=True)
            arg = [PY, ESEGUI, "--i", p, "--o", os.path.join(tmp, mod + "_seg", f"s{i}_synthseg.nii.gz"), "--v1", "--cpu", "--threads", "8"] + (["--ct"] if mod == "CT" else [])
            r = subprocess.run(arg, capture_output=True, text=True, env={**os.environ, "TF_CPP_MIN_LOG_LEVEL": "2"})
            if r.returncode:
                err = "\n".join(x for x in (r.stderr or r.stdout).splitlines() if "WARNING" not in x and "Instructions" not in x and "fn_output" not in x)
                print("  SynthSeg non riuscito (codice", r.returncode, "):", err[-600:]); continue
            print(f"  SynthSeg serie {i} ({mod}): {time.time() - t0:.0f} s", flush=True)
        for i, s, mod, cart, img, p in lavori:
            t0 = time.time(); fs = os.path.join(tmp, mod + "_seg", f"s{i}_synthseg.nii.gz")
            if not os.path.exists(fs): print(f"  serie {i}: segmentazione mancante"); continue
            ss = sitk.ReadImage(fs, sitk.sitkUInt8); arr = sitk.GetArrayFromImage(ss)
            ml = (arr > 0).sum() * np.prod(ss.GetSpacing()) / 1000; rif, off = img, None
            if ml < 700 or ml > 2200:
                # ripiego: griglia delle fette così com'è, assi arrotondati (orientamento registrato molto inclinato)
                rif, off = nativa(img, mod); p2 = os.path.join(tmp, mod, f"n{i}.nii.gz"); sitk.WriteImage(rif, p2); fs = os.path.join(tmp, mod + "_seg", f"n{i}_synthseg.nii.gz")
                r = subprocess.run([PY, ESEGUI, "--i", p2, "--o", fs, "--v1", "--cpu", "--threads", "8"] + (["--ct"] if mod == "CT" else []), capture_output=True, text=True, env={**os.environ, "TF_CPP_MIN_LOG_LEVEL": "2"})
                if r.returncode or not os.path.exists(fs): print(f"  serie {i}: encefalo di {ml:.0f} mL e ripiego non riuscito: saltata"); continue
                ss = sitk.ReadImage(fs, sitk.sitkUInt8); arr = sitk.GetArrayFromImage(ss); ml2 = (arr > 0).sum() * np.prod(ss.GetSpacing()) / 1000
                print(f"  serie {i}: encefalo di {ml:.0f} mL; con la griglia delle fette {ml2:.0f} mL", flush=True); ml = ml2
                if ml < 700 or ml > 2200: print(f"  serie {i}: non riconosciuto nemmeno così: saltata"); continue
            tot, dice = registra(ss, tpl)
            tw = sitk.Resample(tpl, ss, tot, sitk.sitkNearestNeighbor, 0); aw = sitk.Resample(art, ss, tot, sitk.sitkNearestNeighbor, 0)
            L, A = etichette(ss, tw, aw)
            # sulla griglia della serie (risoluzione piena), vicino più prossimo
            Lr = sitk.GetArrayFromImage(sitk.Resample(L, rif, sitk.Transform(), sitk.sitkNearestNeighbor, 0)).astype(np.uint8)
            Ar = sitk.GetArrayFromImage(sitk.Resample(A, rif, sitk.Transform(), sitk.sitkNearestNeighbor, 0)).astype(np.uint8)
            if off is None: Ls, As = Lr, Ar
            else:                                   # ritaglio raddrizzato: stessi voxel della serie, si rimette al suo posto
                sz = img.GetSize(); Ls = np.zeros((sz[2], sz[1], sz[0]), np.uint8); As = np.zeros_like(Ls); i0, j0, k0 = off
                Ls[k0:k0 + Lr.shape[0], j0:j0 + Lr.shape[1], i0:i0 + Lr.shape[2]] = Lr; As[k0:k0 + Ar.shape[0], j0:j0 + Ar.shape[1], i0:i0 + Ar.shape[2]] = Ar
            sp = list(img.GetSpacing()); dz = list(img.GetDirection())
            geo = {"serie": cart, "dim": [int(Ls.shape[2]), int(Ls.shape[1]), int(Ls.shape[0])], "sp": sp, "origine": list(img.GetOrigin()),
                   "assi": [[dz[0], dz[3], dz[6]], [dz[1], dz[4], dz[7]], [dz[2], dz[5], dz[8]]],
                   "etichette": {str(k): NOMI[k] for k in range(1, len(NOMI)) if (Ls == k).any()}, "atlante": "encefalo",
                   "arterie": {"file": cart + ".art.gz", "etichette": {str(k): SE.ARTERIE[k] for k in range(1, 31) if (As == k).any()}},
                   "synthseg": {"volume_mL": round(float(ml)), "dice_tessuti": [round(float(x), 2) for x in dice], "metodica": mod},
                   "modello": "SynthSeg 1.0 (Billot et al. 2023, Apache 2.0) + giri MindSnap e territori JHU dal template MNI deformato",
                   "data": time.strftime("%Y-%m")}
            dest = os.path.join(CASI, id_caso, "ia"); os.makedirs(dest, exist_ok=True)
            with gzip.open(os.path.join(dest, cart + ".lab.gz"), "wb", compresslevel=9) as f: f.write(np.ascontiguousarray(Ls).tobytes())
            with gzip.open(os.path.join(dest, cart + ".art.gz"), "wb", compresslevel=9) as f: f.write(np.ascontiguousarray(As).tobytes())
            json.dump(geo, open(os.path.join(dest, cart + ".json"), "w"), ensure_ascii=False)
            print(f"  serie {i} ({s.get('descrizione')}, {mod}): {len(geo['etichette'])} strutture, encefalo {ml:.0f} mL, "
                  f"Dice tessuti liquor/corteccia/bianca/nuclei {[round(float(x), 2) for x in dice]}, {time.time() - t0:.0f} s")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("casi", nargs="*"); ap.add_argument("--serie", type=int)
    ap.add_argument("--tutti", action="store_true"); ap.add_argument("--rifai", action="store_true"); a = ap.parse_args()
    ids = a.casi or ([d for d in sorted(os.listdir(CASI)) if os.path.exists(os.path.join(CASI, d, "serie.json")) and SE.caso_encefalo(d)] if a.tutti else [])
    for id_caso in ids:
        print(id_caso, flush=True); elabora_caso(id_caso, a.serie, a.rifai)


if __name__ == "__main__":
    main()
