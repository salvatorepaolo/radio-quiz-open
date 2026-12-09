# prepara.py (5/12/2026): immagini del dataset RSNA Pediatric Bone Age (Halabi et al., Radiology 2019) ridotte una volta
# sola a 512 px sul lato lungo, in scala di grigi, con i CSV (età ossea in mesi di Greulich e Pyle, sesso).
# Uso: python prepara.py <cartella con gli zip> <cartella di uscita>
import sys, os, zipfile, io, csv, numpy as np
from PIL import Image
Z, O = sys.argv[1], sys.argv[2]; os.makedirs(f'{O}/img', exist_ok=True); L = 512
def riduci(dati, nome):
    im = Image.open(io.BytesIO(dati)).convert('L'); s = L / max(im.size)
    im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.BILINEAR).save(f'{O}/img/{nome}.png')
righe = []
for zf in ('Bone+Age+Training+Set.zip', 'Bone+Age+Validation+Set.zip'):
    with zipfile.ZipFile(f'{Z}/{zf}') as z:
        for n in z.namelist():
            b = os.path.basename(n)
            if b.lower().endswith('.png'): riduci(z.read(n), os.path.splitext(b)[0])
            elif b.lower().endswith('.zip'):                               # il set di validazione ha zip annidati
                with zipfile.ZipFile(io.BytesIO(z.read(n))) as z2:
                    for m in z2.namelist():
                        bb = os.path.basename(m)
                        if bb.lower().endswith('.png'): riduci(z2.read(m), os.path.splitext(bb)[0])
                        elif bb.lower().endswith('.csv'): open(f'{O}/{bb}', 'wb').write(z2.read(m))
            elif b.lower().endswith('.csv'): open(f'{O}/{b}', 'wb').write(z.read(n))
    print('fatto', zf, flush=True)
with zipfile.ZipFile(f'{Z}/Bone+Age+Training+Set+Annotations.zip') as z:
    for n in z.namelist():
        if n.lower().endswith('.csv'): open(f'{O}/{os.path.basename(n)}', 'wb').write(z.read(n))
print(os.listdir(O)[:20], len(os.listdir(f'{O}/img')))
