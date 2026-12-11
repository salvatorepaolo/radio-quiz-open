#!/usr/bin/env python3
"""Compressione SENZA PERDITA delle immagini dei casi (JPEG Lossless, processo 14 SV1,
1.2.840.10008.1.2.4.70), che il visualizzatore legge già. Le TC si riducono circa della metà.

    ~/.radioquiz-ia/venv/bin/python strumenti/comprimi.py caso-064     # un caso
    ~/.radioquiz-ia/venv/bin/python strumenti/comprimi.py --tutti      # tutti i casi
    ... --prova                                                        # solo il conto, senza scrivere

Immagini a un canale (MONOCHROME1/2, 8 o 16 bit) o a colori (RGB, 8 bit), non compresse, un fotogramma.
Ogni file compresso viene decodificato di nuovo e confrontato pixel per pixel con l'originale:
se anche un solo valore è diverso, o se compaiono campi nuovi nell'intestazione, il file resta com'era.
"""
import os, sys, tempfile
import numpy as np, pydicom, gdcm

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASI = os.environ.get("CASI") or next((os.path.join(BASE, d) for d in ("casi-free", "casi") if os.path.isdir(os.path.join(BASE, d))), os.path.join(BASE, "casi"))   # 6/12: i casi sono in casi-free
NON_COMPRESSE = {"1.2.840.10008.1.2", "1.2.840.10008.1.2.1"}
LOSSLESS = "1.2.840.10008.1.2.4.70"


def adatto(ds):
    return (str(ds.file_meta.get("TransferSyntaxUID", "")) in NON_COMPRESSE and "PixelData" in ds
            and int(ds.get("NumberOfFrames", 1) or 1) == 1
            and ((int(ds.get("SamplesPerPixel", 1) or 1) == 1 and str(ds.get("PhotometricInterpretation", "")) in ("MONOCHROME1", "MONOCHROME2")
                  and int(ds.get("BitsAllocated", 0) or 0) in (8, 16))
                 # 6/12/2026: anche le immagini a colori (ecografie RGB a 8 bit): il visualizzatore le legge già
                 or (int(ds.get("SamplesPerPixel", 1) or 1) == 3 and str(ds.get("PhotometricInterpretation", "")) == "RGB"
                     and int(ds.get("BitsAllocated", 0) or 0) == 8)))


def flusso_gdcm(p, tmp):
    """Pixel già incapsulati (con GDCM), o None se GDCM non riesce."""
    r = gdcm.ImageReader(); r.SetFileName(p)
    if not r.Read():
        return None
    ch = gdcm.ImageChangeTransferSyntax()
    ch.SetTransferSyntax(gdcm.TransferSyntax(gdcm.TransferSyntax.JPEGLosslessProcess14_1))
    ch.SetInput(r.GetImage())
    if not ch.Change():
        return None
    w = gdcm.ImageWriter(); w.SetFileName(tmp); w.SetFile(r.GetFile()); w.SetImage(ch.GetOutput())
    if not w.Write():
        return None
    g = pydicom.dcmread(tmp)
    if str(g.file_meta.TransferSyntaxUID) != LOSSLESS:
        return None
    # da GDCM si prende solo il flusso compresso: l'intestazione resta quella originale (GDCM aggiunge
    # campi obbligatori vuoti come PatientBirthDate o AccessionNumber, che qui non servono)
    return g.PixelData


def flusso_imagecodecs(ds):
    """JPEG Lossless processo 14, predittore 1 (SV1), con libjpeg-turbo: solo 8 bit."""
    try:
        import imagecodecs
        from pydicom.encaps import encapsulate
    except ImportError:
        return None
    if int(ds.get("BitsAllocated", 0) or 0) != 8:
        return None
    a = ds.pixel_array
    kw = dict(lossless=True, predictor=1)
    if a.ndim == 3:
        kw.update(colorspace="RGB", outcolorspace="RGB")
    try:
        return encapsulate([imagecodecs.jpeg8_encode(a, **kw)])
    except Exception:
        return None


def comprimi(p, scrivi=True):
    # 6/12: prima la sola intestazione (veloce): i file già compressi si saltano senza leggere i pixel,
    # così lo script può girare a ogni pubblicazione su tutti i casi
    try:
        if str(pydicom.dcmread(p, stop_before_pixels=True).file_meta.get("TransferSyntaxUID", "")) not in NON_COMPRESSE:
            return None
    except Exception:
        return None
    ds = pydicom.dcmread(p)
    if not adatto(ds):
        return None
    prima = os.path.getsize(p)
    fd, tmp = tempfile.mkstemp(suffix=".dcm", dir=os.path.dirname(p)); os.close(fd)
    try:
        flusso = flusso_gdcm(p, tmp)
        if flusso is None:
            # 6/12/2026: GDCM rifiuta i pixel con un numero dispari di byte (es. 611×503 RGB, 2201×853 a 8 bit,
            # con il byte di riempimento): qui il flusso JPEG Lossless SV1 lo fa libjpeg-turbo via imagecodecs
            flusso = flusso_imagecodecs(ds)
        if flusso is None:
            return None
        ds.PixelData = flusso
        ds["PixelData"].VR = "OB"
        ds["PixelData"].is_undefined_length = True
        ds.file_meta.TransferSyntaxUID = LOSSLESS
        if int(ds.get("SamplesPerPixel", 1) or 1) == 3:
            ds.PlanarConfiguration = 0      # nei flussi compressi i colori sono sempre interlacciati
        ds.save_as(tmp, enforce_file_format=True)
        nuovo = pydicom.dcmread(tmp)
        # stessa immagine, pixel per pixel
        if not np.array_equal(pydicom.dcmread(p).pixel_array, nuovo.pixel_array):
            return "diverso"
        # nessun campo nuovo nell'intestazione
        extra = {e.keyword or str(e.tag) for e in nuovo} - {e.keyword or str(e.tag) for e in pydicom.dcmread(p, stop_before_pixels=True)} - {"PixelData"}
        if extra:
            return "campi nuovi: " + ", ".join(sorted(extra))
        dopo = os.path.getsize(tmp)
        if dopo >= prima * 0.95:
            return None                     # non conviene
        if scrivi:
            os.replace(tmp, p); tmp = None
        return (prima, dopo)
    finally:
        if tmp and os.path.exists(tmp):
            os.remove(tmp)


def main():
    a = sys.argv[1:]
    prova = "--prova" in a
    casi = sorted(d for d in os.listdir(CASI) if d.startswith("caso-")) if "--tutti" in a else [x for x in a if x.startswith("caso-")]
    if not casi:
        print(__doc__); sys.exit(1)
    tp = td = n = 0
    for c in casi:
        cp = cd = cn = 0; prob = []
        for rad, _, files in os.walk(os.path.join(CASI, c, "serie")):
            for f in files:
                if not f.endswith(".dcm"):
                    continue
                try:
                    x = comprimi(os.path.join(rad, f), scrivi=not prova)
                except Exception as e:
                    x = f"errore {e}"
                if isinstance(x, tuple):
                    cp += x[0]; cd += x[1]; cn += 1
                elif isinstance(x, str):
                    prob.append(f"{f}: {x}")
        if cn:
            print(f"{c}: {cn} immagini, {cp / 1e6:.0f} → {cd / 1e6:.0f} MB ({100 * cd / cp:.0f}%)")
        for x in prob[:3]:
            print("   lasciato com'era:", x)
        tp += cp; td += cd; n += cn
    if n:
        print(f"Totale: {n} immagini, {tp / 1e9:.2f} → {td / 1e9:.2f} GB{' (prova: nessun file scritto)' if prova else ''}")


if __name__ == "__main__":
    main()
