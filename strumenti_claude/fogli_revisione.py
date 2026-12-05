#!/usr/bin/env python3
"""fogli_revisione.py (5/12/2026): fogli per la revisione «da radiologo» di tutti i casi.
Per ogni caso una riga: immagine iniziale (vista) con il segno del docente in rosso e le immagini citate nelle note
(«immagine ~N», «immagini ~N-M»: la prima e l'ultima), tutte nella serie della vista, con la finestra della vista.
Scrive anche testi.txt con titolo, risposte giuste (★ principale) e numeri di immagine citati.
Uso: fogli_revisione.py <cartella casi> <cartella uscita> [id ...]
"""
import json, os, re, sys, glob
import numpy as np, pydicom
from PIL import Image, ImageDraw

CASI, OUT = sys.argv[1], sys.argv[2]; SOLO = set(sys.argv[3:])
os.makedirs(OUT, exist_ok=True)
LATO, PER_FOGLIO, MAXT = 230, 4, 6
FIN = {'TC': (40, 400), 'RM': None, 'RX': None, 'Ecografia': None, 'Mammografia': None, 'Medicina nucleare': None, 'Angiografia': None}


def pixel(fn):
    ds = pydicom.dcmread(fn)
    a = ds.pixel_array.astype(np.float32)
    if a.ndim == 3 and a.shape[-1] in (3, 4) and getattr(ds, 'PhotometricInterpretation', '').startswith(('RGB', 'YBR')):
        return a[..., :3], ds, True
    if a.ndim == 3: a = a[a.shape[0] // 2]
    a = a * float(getattr(ds, 'RescaleSlope', 1) or 1) + float(getattr(ds, 'RescaleIntercept', 0) or 0)
    if getattr(ds, 'PhotometricInterpretation', '') == 'MONOCHROME1': a = a.max() - a
    return a, ds, False


def immagine(fn, wc, ww, segno=None):
    a, ds, rgb = pixel(fn)
    if rgb: im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    else:
        if wc is None:
            lo, hi = np.percentile(a, [1, 99.5])
        else:
            lo, hi = wc - ww / 2, wc + ww / 2
        im = Image.fromarray((np.clip((a - lo) / max(hi - lo, 1e-6), 0, 1) * 255).astype(np.uint8)).convert('RGB')
    if segno:
        d = ImageDraw.Draw(im); a_, b_ = segno['a'], segno['b']
        d.rectangle([min(a_['x'], b_['x']), min(a_['y'], b_['y']), max(a_['x'], b_['x']), max(a_['y'], b_['y'])], outline=(255, 40, 40), width=max(2, im.width // 200))
    im.thumbnail((LATO, LATO))
    t = Image.new('RGB', (LATO, LATO)); t.paste(im, ((LATO - im.width) // 2, (LATO - im.height) // 2))
    return t


def numeri(testo):
    out = []
    for m in re.finditer(r'[Ii]mmagin[ei]\s*~?\s*(\d+)(?:\s*[-–]\s*~?(\d+))?', testo):
        a = int(m.group(1)); out.append(a)
        if m.group(2): out.append(int(m.group(2)))
    return sorted(set(out))


righe, testi = [], []
for d in sorted(glob.glob(os.path.join(CASI, 'caso-*'))):
    cid = os.path.basename(d)
    if SOLO and cid not in SOLO and cid.replace('caso-tcia-', '') not in SOLO: continue
    c = json.load(open(f'{d}/caso.json')); serie = json.load(open(f'{d}/serie.json')) if os.path.exists(f'{d}/serie.json') else []
    v = c.get('vista') or {}
    si = v.get('serie', c.get('serie_iniziale', 0)) or 0
    files = serie[si]['files'] if serie and si < len(serie) else []
    corr = [('★ ' if o.get('tipo') == 'principale' else '· ') + o['testo'] for o in c.get('opzioni', []) if o.get('corretta')]
    tutto = ' '.join([o.get('nota', '') for o in c.get('opzioni', [])] + [v.get('nota', ''), c.get('spiegazione', '')])
    nums = numeri(tutto)
    testi.append(f"=== {cid[5:]} · {c.get('modalita')} · {c.get('distretto')} · {'visibile' if c.get('visibile') != False else 'BOZZA'}\n{c.get('titolo')}\n"
                 f"anamnesi: {c.get('anamnesi', '')[:300]}\n" + '\n'.join(corr) + f"\nserie {si}: {serie[si]['descrizione'] if files else '-'} ({len(files)} imm.) · vista img {v.get('idx', 0) + 1 if v else '-'} · citate {nums}\n")
    if not files: continue
    wc, ww = (v.get('wc'), v.get('ww')) if v.get('ww') else (FIN.get(c.get('modalita')) or (None, None))
    tiles = []
    try:
        idx = min(v.get('idx', 0), len(files) - 1)
        tiles.append((f"vista {idx + 1}", immagine(f"{d}/{files[idx]}", wc, ww, v.get('segno'))))
        for n in nums:
            if len(tiles) >= MAXT: break
            if 1 <= n <= len(files) and n != idx + 1: tiles.append((f"img {n}", immagine(f"{d}/{files[n - 1]}", wc, ww)))
            elif n > len(files): tiles.append((f"img {n} FUORI ({len(files)})", Image.new('RGB', (LATO, LATO), (90, 0, 0))))
    except Exception as e:
        tiles.append((f'ERRORE {e}'[:40], Image.new('RGB', (LATO, LATO), (90, 0, 0))))
    riga = Image.new('RGB', (LATO * MAXT + 150, LATO + 18), (20, 20, 20)); dr = ImageDraw.Draw(riga)
    dr.text((4, 4), cid[5:], fill=(255, 255, 0)); dr.text((4, 20), (c.get('modalita') or '')[:18], fill=(200, 200, 200))
    for k, (t, im) in enumerate(tiles):
        x = 150 + k * LATO; riga.paste(im, (x, 18)); dr.text((x + 3, 3), t, fill=(255, 255, 255))
    righe.append(riga)
for n in range(0, len(righe), PER_FOGLIO):
    g = righe[n:n + PER_FOGLIO]; f = Image.new('RGB', (g[0].width, sum(r.height for r in g)))
    y = 0
    for r in g: f.paste(r, (0, y)); y += r.height
    f.save(f'{OUT}/foglio_{n // PER_FOGLIO:02d}.jpg', quality=85)
open(f'{OUT}/testi.txt', 'w').write('\n'.join(testi))
print('righe', len(righe), 'fogli', (len(righe) + PER_FOGLIO - 1) // PER_FOGLIO)
