# Fogli di revisione: immagine iniziale (vista) di ogni caso visibile, con il segno del docente e il reperto atteso.
import json, glob, os, textwrap, numpy as np, pydicom
from PIL import Image, ImageDraw
B = '/Volumes/Caloggero/piattaforma-quiz/casi-free/'; OUT = os.path.expanduser(os.environ.get('FOGLI', '/tmp/fogli_vista/')); os.makedirs(OUT, exist_ok=True)
W = 420; tiles = []; log = open(OUT + 'log.txt', 'w')
def immagine(path, frame, wc, ww):
    d = pydicom.dcmread(path); a = d.pixel_array
    nf = int(getattr(d, 'NumberOfFrames', 1) or 1)
    if nf > 1: a = a[min(frame, nf - 1)]
    if a.ndim == 3 and a.shape[-1] == 3:
        return Image.fromarray(a.astype(np.uint8))
    a = a.astype(np.float32) * float(getattr(d, 'RescaleSlope', 1) or 1) + float(getattr(d, 'RescaleIntercept', 0) or 0)
    if wc is None:
        w = getattr(d, 'WindowCenter', None); v = getattr(d, 'WindowWidth', None)
        if w is not None:
            wc = float(w[0] if isinstance(w, pydicom.multival.MultiValue) else w); ww = float(v[0] if isinstance(v, pydicom.multival.MultiValue) else v)
        else:
            lo, hi = np.percentile(a, [1, 99.5]); wc, ww = (lo + hi) / 2, max(hi - lo, 1)
    g = np.clip((a - (wc - ww / 2)) / ww, 0, 1) * 255
    if str(getattr(d, 'PhotometricInterpretation', '')).upper() == 'MONOCHROME1': g = 255 - g
    return Image.fromarray(g.astype(np.uint8)).convert('RGB')
for f in sorted(glob.glob(B + '*/caso.json')):
    c = json.load(open(f)); cid = os.path.basename(os.path.dirname(f))
    if not c.get('visibile', True) or c.get('modalita') == 'Vetrini': continue
    try:
        S = json.load(open(B + cid + '/serie.json')); v = c.get('vista') or {}
        si = v.get('serie', c.get('serie_iniziale', 0) or 0); si = min(si, len(S) - 1); files = S[si]['files']
        idx = v.get('idx', 0); fr = 0
        if len(files) == 1 and idx > 0: fr = idx; idx = 0
        im = immagine(B + cid + '/' + files[min(idx, len(files) - 1)], fr, v.get('wc'), v.get('ww'))
        dr = ImageDraw.Draw(im); g = v.get('segno')
        if g: 
            lw = max(2, im.width // 250); dr.rectangle((g['a']['x'], g['a']['y'], g['b']['x'], g['b']['y']), outline=(255, 255, 0), width=lw)
        s = W / max(im.size); im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))))
        princ = [o['testo'] for o in c['opzioni'] if o.get('corretta') and o.get('sezione', 0) == 0][:1]
        cap = f"{cid[-3:]} s{si} i{v.get('idx', 0)} | {v.get('nota', '-')} || {(princ[0] if princ else '')}"
        T = Image.new('RGB', (W, W + 70), (20, 20, 20)); T.paste(im, ((W - im.width) // 2, (W - im.height) // 2))
        d2 = ImageDraw.Draw(T)
        for k, line in enumerate(textwrap.wrap(cap, 70)[:5]): d2.text((3, W + 2 + k * 13), line, fill=(255, 220, 120))
        tiles.append(T)
    except Exception as e:
        log.write(f'{cid} ERRORE {e}\n')
for n in range(0, len(tiles), 6):
    S_ = Image.new('RGB', (W * 3, (W + 70) * 2))
    for k, t in enumerate(tiles[n:n + 6]): S_.paste(t, ((k % 3) * W, (k // 3) * (W + 70)))
    S_.save(OUT + f'foglio_{n // 6:02d}.jpg', quality=82)
log.write(f'casi {len(tiles)}\n'); log.close()
