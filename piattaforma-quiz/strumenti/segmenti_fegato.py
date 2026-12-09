#!/usr/bin/env python3
"""Segmenti epatici di Couinaud per l'atlante del corpo (28/11/2026).

Per ogni serie TC già segmentata con il fegato («fegato_segmenti» nelle analisi), esegue il compito
TotalSegmentator «liver_segments» (licenza libera, Apache-2.0) e salva le etichette 1-8 sulla stessa
griglia ridotta delle etichette principali:

    casi/<id>/ia/<cartella>.fs.gz     uint8 (strato, riga, colonna), 0 = fuori dal fegato, 1-8 = segmenti I-VIII
    nel .json: "segmenti_fegato": "<cartella>.fs.gz"

    RQ_CASI=…/casi-free ~/.radioquiz-ia/venv/bin/python strumenti/segmenti_fegato.py [--caso caso-021] [--rifai]
"""
import argparse, glob, gzip, json, os, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import segmenta_ia as S


def una(id_caso, s, device, rifai=False):
    import numpy as np, SimpleITK as sitk
    from totalsegmentator.python_api import totalsegmentator
    cart = s["files"][0].split("/")[1]
    pj = os.path.join(S.CASI, id_caso, "ia", cart + ".json"); pf = os.path.join(S.CASI, id_caso, "ia", cart + ".fs.gz")
    if not os.path.exists(pj):
        return "senza segmentazione"
    geo = json.load(open(pj))
    if "fegato_segmenti" not in geo.get("analisi", {}):
        return "senza fegato"
    if (geo.get("segmenti_fegato") or geo.get("segmenti_fegato_scartati")) and os.path.exists(pf) and not rifai:
        return "già fatto"
    W, H, N = geo["dim"]
    img, motivo = S.volume(id_caso, s)
    if img is None:
        return "saltata: " + motivo
    t = time.time()
    with tempfile.TemporaryDirectory(dir=os.path.expanduser("~/.radioquiz-ia")) as tmp:
        ing, usc = os.path.join(tmp, "ct.nii.gz"), os.path.join(tmp, "fs.nii.gz")
        sitk.WriteImage(img, ing)
        totalsegmentator(ing, usc, task="liver_segments", ml=True, device=device, quiet=True, nr_thr_resamp=1, nr_thr_saving=1)
        a = sitk.GetArrayFromImage(sitk.ReadImage(usc)).astype(np.uint8)
    r = a[:, ::2, ::2]
    if r.shape != (N, H, W):
        return f"geometria diversa {r.shape} invece di {(N, H, W)}"
    r = np.where(r <= 8, r, 0).astype(np.uint8)
    with gzip.open(pf, "wb", compresslevel=9) as f:
        f.write(np.ascontiguousarray(r).tobytes())
    # 29/11: quanta parte del fegato (etichetta della segmentazione principale) ha un segmento; sotto l'85% (TC del torace
    # o senza contrasto, fegato tagliato) il modello lascia scoperte zone intere: i segmenti non si offrono
    lab = np.frombuffer(gzip.open(pj[:-5] + ".lab.gz").read(), np.uint8).reshape(N, H, W)
    inv = {v: int(k) for k, v in geo["etichette"].items()}
    fegato = lab == inv.get("liver", -1)
    cop = float((fegato & (r > 0)).sum() / max(1, fegato.sum()))
    geo["segmenti_fegato_copertura"] = round(cop, 3)
    if cop >= 0.85: geo["segmenti_fegato"] = cart + ".fs.gz"; geo.pop("segmenti_fegato_scartati", None)
    else: geo.pop("segmenti_fegato", None); geo["segmenti_fegato_scartati"] = f"copertura del fegato {cop:.0%}"
    json.dump(geo, open(pj, "w"), ensure_ascii=False)
    pres = sorted(int(x) for x in np.unique(r) if x)
    return f"ok in {time.time() - t:.0f} s, segmenti {pres}, copertura {cop:.0%}{'' if cop >= 0.85 else ' → scartati'}"


def main():
    p = argparse.ArgumentParser(); p.add_argument("--caso", action="append"); p.add_argument("--rifai", action="store_true")
    p.add_argument("--cpu", action="store_true"); a = p.parse_args()
    device = "cpu" if a.cpu else "mps"
    casi = a.caso or sorted({os.path.basename(os.path.dirname(os.path.dirname(f))) for f in glob.glob(os.path.join(S.CASI, "*", "ia", "*.json"))})
    for c in casi:
        elenco = json.load(open(os.path.join(S.CASI, c, "serie.json")))
        for i, s in enumerate(elenco):
            if not s.get("files"):
                continue
            pj = os.path.join(S.CASI, c, "ia", s["files"][0].split("/")[1] + ".json")
            if not os.path.exists(pj):
                continue
            for dev in ([device, "cpu"] if device == "mps" else [device]):
                try:
                    esito = una(c, s, dev, a.rifai)
                    if esito not in ("senza fegato", "già fatto", "senza segmentazione"):
                        print(f"{c} serie {i}: {esito}", flush=True)
                    break
                except OSError as e:
                    if e.errno == 28:
                        sys.exit("Disco pieno: libera spazio sul Mac e rilancia (le serie fatte non si rifanno).")
                    print(f"{c} serie {i}: errore ({e})", flush=True)
                except Exception as e:
                    print(f"{c} serie {i}: errore{' con la GPU, riprovo sulla CPU' if dev == 'mps' else ''} ({str(e)[:200]})", flush=True)
    print("fine", flush=True)


if __name__ == "__main__":
    main()
