#!/usr/bin/env python3
"""Arterie del collo e dell'encefalo (angio-TC) con IA: dall'arco aortico al poligono di Willis, carotide nella base del
cranio compresa. Il calcolo si fa una volta sola sul Mac; il sito usa il file già pronto, anche da telefono.

    ~/.radioquiz-ia/venv/bin/python strumenti/arterie_collo_ia.py caso-200              # tutte le TC adatte del caso
    ~/.radioquiz-ia/venv/bin/python strumenti/arterie_collo_ia.py caso-200 --serie 0    # solo la serie 0 di serie.json
    ... --rifai      rifà anche le serie già fatte
    ... --veloce     8 finestre invece di 27 (circa tre volte più rapido, bordi un po' meno precisi)

Prima serve la segmentazione del corpo della stessa serie (strumenti/segmenta_ia.py). RQ_CASI come in segmenta_ia.py.
Scrive accanto a quella:
    casi/<id>/ia/<cartella>.ac.gz    probabilità di arteria, uint8 0-255 (strato, riga, colonna), griglia di circa 1,2 mm
    casi/<id>/ia/<cartella>.json     voce «arterie_collo» con geometria, modello, licenza e controlli
Nessun dato del paziente e nessuna immagine nel file.

Rete: Arterial, trained model weights 2.0 (Vall d'Hebron Research Institute e Universitat de Barcelona), CC BY-NC 4.0,
doi:10.5281/zenodo.23488527; metodo: Canals P. et al., Comput Med Imaging Graph 2023, 104:102170,
doi:10.1016/j.compmedimag.2022.102170. SOLO USO NON COMMERCIALE. Modificata da radio-quiz.it: solo la rete
«extracranial_vessels» 3d_lowres, convertita in ONNX con i pesi a 8 bit. Il codice di Arterial (PolyForm Noncommercial) non è usato qui.
Il file della rete va in ~/.radioquiz-ia/modelli/arterial-collo-w8.onnx (oppure RQ_ARTERIAL=<percorso>).
"""
import argparse, gzip, hashlib, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import segmenta_ia as S

MODELLO = os.environ.get("RQ_ARTERIAL") or os.path.expanduser("~/.radioquiz-ia/modelli/arterial-collo-w8.onnx")
SHA = "e5a6b2190175f63fe61bb2170b7ea8b97cda1d4f3b333b055c97f4f0e6fd3633"
FINESTRA = (112, 192, 112)                                        # (riga, strato, colonna)
PASSO = (1.2453539690636477, 1.1593113484761541, 1.2453539690636477)   # mm, nello stesso ordine


def inizi(n, p, quota):
    import math
    k = math.ceil(max(0, n - p) / (p * quota)) + 1
    return [0] if k == 1 else [round((n - p) * i / (k - 1)) for i in range(k)]


def calcola(ct, sp, sess, quota=0.5, avanza=lambda a, b: None):
    """ct: int16 (strato, riga, colonna) in HU, dai piedi alla testa; sp: mm (colonna, riga, strato).
    Restituisce la probabilità (strato, riga, colonna) sulla griglia della rete e il suo passo (colonna, riga, strato)."""
    import numpy as np
    from scipy.ndimage import zoom, gaussian_filter
    ct = np.clip(ct, -1024, 3071)
    # normalizzazione sull'intero volume, uno strato alla volta (le serie sottili non stanno in memoria in virgola mobile)
    n = ct.size; media = sum(float(f.sum(dtype=np.float64)) for f in ct) / n
    ds = (sum(float(((f - media) ** 2).sum(dtype=np.float64)) for f in ct) / n) ** 0.5
    N, H, W = ct.shape
    dim = [max(8, round(a * b / c)) for a, b, c in ((H, sp[1], PASSO[0]), (N, sp[2], PASSO[1]), (W, sp[0], PASSO[2]))]
    piano = np.stack([zoom((f.astype(np.float32) - media) / ds, (dim[0] / H, dim[2] / W), order=1) for f in ct], 1)
    x = zoom(piano, (1, dim[1] / N, 1), order=1).astype(np.float32); del piano
    vero = x.shape; x = np.pad(x, [(0, max(0, p - s)) for p, s in zip(FINESTRA, vero)], constant_values=float(x.min()))
    g = np.zeros(FINESTRA, np.float32); g[tuple(p // 2 for p in FINESTRA)] = 1
    g = gaussian_filter(g, [p / 8 for p in FINESTRA]); g = np.maximum(g / g.max(), 1e-4)
    somma = np.zeros(x.shape, np.float32); peso = np.zeros(x.shape, np.float32)
    q = [(a, b, c) for a in inizi(x.shape[0], FINESTRA[0], quota) for b in inizi(x.shape[1], FINESTRA[1], quota) for c in inizi(x.shape[2], FINESTRA[2], quota)]
    for i, o in enumerate(q):
        sl = tuple(slice(a, a + p) for a, p in zip(o, FINESTRA))
        somma[sl] += sess.run(None, {"x": x[sl][None, None]})[0][0, 0] * g; peso[sl] += g; avanza(i + 1, len(q))
    p = (somma / peso)[:vero[0], :vero[1], :vero[2]].transpose(1, 0, 2)
    # zoom di scipy fa coincidere il primo e l'ultimo voxel: il passo vero è questo
    passo = [sp[a] * (v - 1) / (m - 1) for a, v, m in ((0, W, p.shape[2]), (1, H, p.shape[1]), (2, N, p.shape[0]))]
    return p, passo


def pulisci(p, passo, minimo=150):
    """Toglie i frammenti sotto `minimo` mm³. Restano tutti i pezzi grandi: oltre un'occlusione il vaso è staccato dal resto."""
    import numpy as np
    from scipy.ndimage import label, binary_dilation
    pieno = np.ones((3, 3, 3)); l, n = label(p > 0.5, pieno); v = np.bincount(l.ravel()) * float(np.prod(passo)); v[0] = 0
    tieni = np.isin(l, np.nonzero(v >= minimo)[0])
    return np.where(binary_dilation(tieni, pieno, iterations=2), p, 0), sorted((round(float(x) / 1000, 1) for x in v if x >= minimo), reverse=True)


def controlla(p, passo, ct, sp):
    """Motivi per non usare il risultato (lista vuota = va bene)."""
    import numpy as np
    m = p > 0.5; motivi = []; z = np.nonzero(m.any((1, 2)))[0]
    if not len(z): return ["nessuna arteria trovata"], {}
    lungo = float((z[-1] - z[0] + 1) * passo[2])
    if lungo < 100: motivi.append(f"arterie per soli {lungo:.0f} mm in altezza")
    k, j, i = np.nonzero(p > 0.9); hu = None
    if len(k):
        hu = float(np.median(ct[np.minimum(ct.shape[0] - 1, np.round(k * passo[2] / sp[2]).astype(int)), np.minimum(ct.shape[1] - 1, np.round(j * passo[1] / sp[1]).astype(int)), np.minimum(ct.shape[2] - 1, np.round(i * passo[0] / sp[0]).astype(int))]))
    if hu is None or hu < 180: motivi.append(f"densità nei vasi {hu if hu is None else round(hu)} HU: non sembra un'angio-TC")
    return motivi, {"altezza_mm": round(lungo), "hu": None if hu is None else round(hu)}


def una(id_caso, s, sess, quota, rifai):
    import numpy as np, SimpleITK as sitk
    cart = s["files"][0].split("/")[1]; dest = os.path.join(S.CASI, id_caso, "ia"); pj = os.path.join(dest, cart + ".json")
    if not os.path.exists(pj): return f"prima serve la segmentazione del corpo: strumenti/segmenta_ia.py {id_caso}"
    geo = json.load(open(pj))
    if geo.get("scartata"): return "segmentazione del corpo scartata dai controlli: saltata"
    if geo.get("arterie_collo") and not rifai: return "già fatta (--rifai per rifarla)"
    img, motivo = S.volume(id_caso, s)
    if img is None: return "saltata: " + motivo
    d = img.GetDirection()
    if d[0] < 0.9 or d[4] < 0.9 or d[8] < 0.9: return "saltata: serie inclinata o paziente non supino"
    t = time.time(); ct = sitk.GetArrayFromImage(img); sp = list(img.GetSpacing())
    p, passo = calcola(ct, sp, sess, quota, lambda a, b: print(f"\r    finestra {a} di {b}, {time.time() - t:.0f} s", end="", flush=True)); print()
    p, pezzi = pulisci(p, passo); motivi, info = controlla(p, passo, ct, sp)
    if motivi:
        geo.pop("arterie_collo", None); geo["arterie_collo_scartate"] = motivi; json.dump(geo, open(pj, "w"), ensure_ascii=False)
        return "scartata: " + "; ".join(motivi)
    nome = cart + ".ac.gz"; b = np.round(p * 255).astype(np.uint8); b[b < 8] = 0
    with gzip.open(os.path.join(dest, nome), "wb", compresslevel=9) as f: f.write(np.ascontiguousarray(b).tobytes())
    geo.pop("arterie_collo_scartate", None)
    geo["arterie_collo"] = {"file": nome, "dim": [int(b.shape[2]), int(b.shape[1]), int(b.shape[0])], "sp": passo, "origine": list(img.GetOrigin()),
                            "assi": [[d[0], d[3], d[6]], [d[1], d[4], d[7]], [d[2], d[5], d[8]]], "pezzi_ml": pezzi, **info,
                            "modello": "Arterial 2.0 (VHIR, UB), modificata", "licenza": "CC BY-NC 4.0", "doi": "10.5281/zenodo.23488527", "data": time.strftime("%Y-%m")}
    json.dump(geo, open(pj, "w"), ensure_ascii=False)
    return f"fatta in {time.time() - t:.0f} s: {info['altezza_mm']} mm, {info['hu']} HU, {len(pezzi)} pezzi {pezzi[:5]} ml, file {os.path.getsize(os.path.join(dest, nome)) // 1024} kB. Da far guardare a un radiologo prima di pubblicare"


def main():
    a = argparse.ArgumentParser(); a.add_argument("caso"); a.add_argument("--serie", type=int, action="append")
    a.add_argument("--rifai", action="store_true"); a.add_argument("--veloce", action="store_true"); a = a.parse_args()
    if not os.path.exists(MODELLO): sys.exit(f"Manca la rete: metti arterial-collo-w8.onnx in {os.path.dirname(MODELLO)}")
    if hashlib.sha256(open(MODELLO, "rb").read()).hexdigest() != SHA: sys.exit("Il file della rete è diverso da quello previsto (impronta SHA-256)")
    try: import onnxruntime as ort
    except ImportError: sys.exit("Manca onnxruntime: ~/.radioquiz-ia/venv/bin/pip install onnxruntime")
    sess = ort.InferenceSession(MODELLO, providers=["CPUExecutionProvider"]); trovate = False
    for i, s in S.serie_adatte(a.caso):
        if a.serie and i not in a.serie: continue
        trovate = True; print(f"{a.caso} serie {i} ({s.get('descrizione', '')})", flush=True)
        try: print("  " + una(a.caso, s, sess, 0.86 if a.veloce else 0.5, a.rifai), flush=True)
        except OSError as e: sys.exit("Disco pieno: libera spazio e rilancia." if e.errno == 28 else f"Errore: {e}")
    if not trovate: print("Nessuna TC assiale adatta in questo caso.")


if __name__ == "__main__":
    main()
