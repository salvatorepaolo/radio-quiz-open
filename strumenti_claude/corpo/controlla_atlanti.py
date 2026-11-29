#!/usr/bin/env python3
"""Controllo anatomico automatico degli atlanti di tutti i casi (29/11/2026).

Atlante del corpo (segmentazioni TotalSegmentator, ia/<serie>.lab.gz e .fs.gz):
  - geometria: dimensioni dei file coerenti con il .json;
  - vertebre: ordine dall'alto in basso (C1 → S1) e livelli mancanti in mezzo;
  - lato: ogni struttura «_left» a sinistra della sua «_right» (LPS: sinistra del paziente = x maggiore);
  - coste: ordine cranio-caudale per numero;
  - polmoni: lobi superiori sopra gli inferiori, lobo medio a destra;
  - segmenti del fegato: dentro il fegato, II-III a sinistra di VI-VII, VII-VIII sopra V-VI.
Atlante dell'encefalo (ia/<serie>.json con «atlante: encefalo»): emisferi al lato giusto, numero di strutture,
territori arteriosi della stessa dimensione.
    python3 controlla_atlanti.py [cartella dei casi]
"""
import sys, os, json, gzip, glob, re
import numpy as np

CASI = sys.argv[1] if len(sys.argv) > 1 else "/Volumes/Caloggero/piattaforma-quiz/casi-free"
ORD = [f"C{i}" for i in range(1, 8)] + [f"T{i}" for i in range(1, 13)] + [f"L{i}" for i in range(1, 6)] + ["S1"]
problemi, stat = [], {"corpo": 0, "encefalo": 0, "fegato": 0, "vertebre": 0}


def leggi(p, n):
    b = gzip.open(p).read()
    return np.frombuffer(b, np.uint8) if len(b) == n else None


def centri(lab, geo, ids):
    """centro (LPS, mm) e numero di voxel per ogni etichetta richiesta (un solo passaggio con bincount)"""
    W, H, N = geo["dim"]; A = np.array(geo["assi"], float); sp = geo["sp"]; o = np.array(geo["origine"], float)
    L = lab.reshape(N, H, W)
    cnt = np.bincount(lab, minlength=256).astype(float)
    sx = np.bincount(L.reshape(N * H, W).ravel(), weights=np.tile(np.arange(W, dtype=float), N * H), minlength=256)
    sy = np.bincount(lab, weights=np.repeat(np.tile(np.arange(H, dtype=float), N), W), minlength=256)
    sz = np.bincount(lab, weights=np.repeat(np.arange(N, dtype=float), H * W), minlength=256)
    out = {}
    for k in ids:
        if k >= 256 or cnt[k] < 20: continue
        c = o + sx[k] / cnt[k] * sp[0] * A[0] + sy[k] / cnt[k] * sp[1] * A[1] + sz[k] / cnt[k] * sp[2] * A[2]
        out[k] = (c, int(cnt[k]))
    # etichette che toccano il primo o l'ultimo strato (tagliate dal campo dell'esame): il centro non è affidabile
    bordo = set(np.unique(L[0]).tolist()) | set(np.unique(L[-1]).tolist())
    return {k: v for k, v in out.items() if k not in bordo} if geo.get("_senza_bordo") else out


for pj in sorted(glob.glob(os.path.join(CASI, "*", "ia", "*.json"))):
    caso = pj.split("/")[-3]; serie = os.path.basename(pj)[:-5]; dove = f"{caso} {serie}"
    try: geo = json.load(open(pj))
    except Exception as e: problemi.append((dove, "json illeggibile", str(e))); continue
    if geo.get("scartata") or "dim" not in geo or "etichette" not in geo: continue
    W, H, N = geo["dim"]; n = W * H * N
    pl = pj[:-5] + ".lab.gz"
    if not os.path.exists(pl): problemi.append((dove, "manca .lab.gz", "")); continue
    lab = leggi(pl, n)
    if lab is None: problemi.append((dove, "geometria", ".lab.gz di dimensione diversa dal .json")); continue
    et = {int(k): v for k, v in geo.get("etichette", {}).items()}
    inv = {v: k for k, v in et.items()}

    # ------------------------------------------------------------ encefalo
    if geo.get("atlante") == "encefalo":
        stat["encefalo"] += 1
        lati = {k: ("sx" if re.match(r"^(Left-|ctx-lh-)", v) else "dx" if re.match(r"^(Right-|ctx-rh-)", v) else None) for k, v in et.items()}
        C = centri(lab, geo, [k for k, l in lati.items() if l])
        xs = [C[k][0][0] for k in C if lati[k] == "sx"]; xd = [C[k][0][0] for k in C if lati[k] == "dx"]
        if xs and xd and np.median(xs) <= np.median(xd): problemi.append((dove, "encefalo: emisferi invertiti", f"x sx {np.median(xs):.0f} ≤ x dx {np.median(xd):.0f}"))
        coppie = sbagliate = 0
        for k, v in et.items():
            if not re.match(r"^(Left-|ctx-lh-)", v): continue
            k2 = inv.get(v.replace("Left-", "Right-").replace("ctx-lh-", "ctx-rh-"))
            if k in C and k2 in C: coppie += 1; sbagliate += C[k][0][0] <= C[k2][0][0]
        if coppie and sbagliate / coppie > 0.1: problemi.append((dove, "encefalo: strutture al lato sbagliato", f"{sbagliate} su {coppie} coppie"))
        presenti = sum(1 for k in C) + sum(1 for k, l in lati.items() if not l and (lab == k).sum() >= 20)
        if presenti < 60: problemi.append((dove, "encefalo: poche strutture", f"{presenti}"))
        art = (geo.get("arterie") or {}).get("file")
        if art:
            pa = os.path.join(os.path.dirname(pj), art)
            if not os.path.exists(pa) or leggi(pa, n) is None: problemi.append((dove, "encefalo: territori arteriosi", "file mancante o di dimensione diversa"))
        continue

    # ------------------------------------------------------------ corpo
    if not any(re.match(r"^(vertebrae_|rib_|lung_|liver$|kidney_)", v) for v in et.values()): continue
    stat["corpo"] += 1
    geo["_senza_bordo"] = True
    C = centri(lab, geo, list(et))
    z = lambda nome: C[inv[nome]][0][2] if nome in inv and inv[nome] in C else None
    x = lambda nome: C[inv[nome]][0][0] if nome in inv and inv[nome] in C else None
    # vertebre
    vv = [(i, l) for i, l in enumerate(ORD) if z("vertebrae_" + l) is not None]
    if len(vv) >= 2:
        stat["vertebre"] += 1
        inversioni = [f"{a[1]}/{b[1]}" for a, b in zip(vv, vv[1:]) if z("vertebrae_" + a[1]) <= z("vertebrae_" + b[1])]
        if inversioni: problemi.append((dove, "vertebre fuori ordine", ", ".join(inversioni)))
        buchi = [ORD[i] for (a, _), (b, _) in zip(vv, vv[1:]) for i in range(a + 1, b)]
        if buchi: problemi.append((dove, "vertebre mancanti in mezzo", ", ".join(buchi)))
        # vertebra troppo alta o troppo bassa rispetto alle vicine (centro a più di 1,8 volte la distanza media)
        zs = [z("vertebrae_" + l) for _, l in vv]
        if len(zs) >= 4:
            d = np.diff(zs); med = np.median(np.abs(d))
            strane = [f"{vv[i][1]}-{vv[i + 1][1]} {abs(d[i]):.0f} mm" for i in range(len(d)) if abs(d[i]) > 1.8 * med and abs(d[i]) > 45]
            if strane: problemi.append((dove, "salto anomalo tra vertebre", ", ".join(strane)))
    # lato
    sbagliate = []
    for v in et.values():
        if not v.endswith("_left"): continue
        v2 = v[:-5] + "_right"
        if x(v) is not None and x(v2) is not None and x(v) <= x(v2): sbagliate.append(v[:-5])
    if sbagliate: problemi.append((dove, "destra e sinistra invertite", ", ".join(sorted(set(sbagliate)))))
    if x("lung_middle_lobe_right") is not None and x("lung_upper_lobe_left") is not None and x("lung_middle_lobe_right") >= x("lung_upper_lobe_left"):
        problemi.append((dove, "lobo medio non a destra", ""))
    # coste
    for lato in ("left", "right"):
        cc = [(k, z(f"rib_{lato}_{k}")) for k in range(1, 13) if z(f"rib_{lato}_{k}") is not None and C[inv[f"rib_{lato}_{k}"]][1] >= 200]
        inv_c = [f"{a[0]}/{b[0]}" for a, b in zip(cc, cc[1:]) if a[1] <= b[1] - 5]
        if inv_c: problemi.append((dove, f"coste {lato} fuori ordine", ", ".join(inv_c)))
    for lato in ("left", "right"):
        if z(f"lung_upper_lobe_{lato}") is not None and z(f"lung_lower_lobe_{lato}") is not None and z(f"lung_upper_lobe_{lato}") <= z(f"lung_lower_lobe_{lato}"):
            problemi.append((dove, f"lobo superiore {lato} sotto l'inferiore", ""))
    # segmenti del fegato
    fs_nome = geo.get("segmenti_fegato")
    if fs_nome:
        pf = os.path.join(os.path.dirname(pj), fs_nome)
        fs = leggi(pf, n) if os.path.exists(pf) else None
        if fs is None: problemi.append((dove, "segmenti del fegato", "file mancante o di dimensione diversa")); continue
        stat["fegato"] += 1
        fegato = lab == inv["liver"] if "liver" in inv else None
        if fegato is not None and fegato.sum() > 1000:
            dentro = (fegato & (fs > 0)).sum() / max(1, (fs > 0).sum())
            copre = (fegato & (fs > 0)).sum() / max(1, fegato.sum())
            if dentro < 0.85 or copre < 0.85: problemi.append((dove, "segmenti fuori dal fegato", f"dentro {dentro:.0%}, fegato coperto {copre:.0%}"))
        S = centri(fs, {**geo, "_senza_bordo": False}, range(1, 9))
        sx = lambda ks: np.mean([S[k][0][0] for k in ks if k in S]) if any(k in S for k in ks) else None
        sz = lambda ks: np.mean([S[k][0][2] for k in ks if k in S]) if any(k in S for k in ks) else None
        if sx([2, 3]) is not None and sx([6, 7]) is not None and sx([2, 3]) <= sx([6, 7]): problemi.append((dove, "segmenti II-III non a sinistra di VI-VII", ""))
        if sz([7, 8]) is not None and sz([5, 6]) is not None and sz([7, 8]) <= sz([5, 6]): problemi.append((dove, "segmenti VII-VIII non sopra V-VI", ""))
        mancanti = [k for k in range(1, 9) if k not in S]
        if mancanti: problemi.append((dove, "segmenti del fegato mancanti", ", ".join(map(str, mancanti))))

print(f"Serie controllate: corpo {stat['corpo']} (vertebre {stat['vertebre']}, fegato {stat['fegato']}), encefalo {stat['encefalo']}")
print(f"Segnalazioni: {len(problemi)}")
tipi = {}
for d, t, det in problemi: tipi.setdefault(t, []).append(f"{d}{(': ' + det) if det else ''}")
for t, l in sorted(tipi.items(), key=lambda x: -len(x[1])):
    print(f"\n## {t} ({len(l)})")
    for r in l[:40]: print("  " + r)
