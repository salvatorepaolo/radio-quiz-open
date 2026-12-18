# mosaico_us.py CARTELLA nome : tutte le immagini US (a colori o no) in un mosaico numerato, ordinate per InstanceNumber
import sys, glob, os, numpy as np, pydicom
from PIL import Image, ImageDraw
l = []
for f in glob.glob(os.path.join(sys.argv[1], '**', '*.dcm'), recursive=True):
    x = pydicom.dcmread(f, stop_before_pixels=True)
    if x.Modality == 'US': l.append((int(x.get('InstanceNumber', 0) or 0), f))
l.sort(); T = []
for n, f in l:
    d = pydicom.dcmread(f); a = d.pixel_array
    if a.ndim == 4: a = a[0]
    if d.PhotometricInterpretation.startswith('YBR') and os.environ.get('CONV'): a = pydicom.pixels.convert_color_space(a, d.PhotometricInterpretation, 'RGB')
    im = Image.fromarray(a.astype(np.uint8)).convert('RGB'); im.thumbnail((360, 360)); dr = ImageDraw.Draw(im); dr.text((4, 4), str(n), fill=(255, 255, 0)); T.append(im)
    print(n, os.path.basename(f), d.Rows, d.Columns, d.get('NumberOfFrames'), d.PhotometricInterpretation, str(d.get('ImageType')))
col = 6; W, H = 360, 280; out = Image.new('RGB', (W * col, H * ((len(T) + col - 1) // col)))
for i, t in enumerate(T): out.paste(t, ((i % col) * W, (i // col) * H))
out.save(f'/Volumes/Caloggero/_viste_1216/{sys.argv[2]}.png'); print('salvata')
