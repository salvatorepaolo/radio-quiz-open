# Orientamento di ImageALCAPA dall'anatomia (l'intestazione ha un'affine fittizia): sezioni grezze dell'array nibabel con
# contorni delle etichette. Uso: orientamento.py 13
import sys, numpy as np, nibabel as nib
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
D = '/Volumes/Disco_dati/_grezzi_alcapa/'; n = sys.argv[1]; OUT = '/Users/salvatorepaolobuemi/Documents/Caloggero/_revisione/'
a = np.asarray(nib.load(D + n + '_image.nii').dataobj).astype(np.float32) - 1024
l = np.asarray(nib.load(D + n + '_label.nii').dataobj).astype(np.int16)
col = {1: (255, 160, 0), 2: (255, 0, 0), 3: (0, 120, 255), 4: (255, 0, 255), 5: (0, 255, 255), 6: (0, 255, 0), 7: (255, 255, 0)}
def g(x, wc=300, ww=900): return np.clip((x - wc + ww / 2) / ww * 255, 0, 255).astype(np.uint8)
def tavola(sl, lab, nome, testo):
    im = Image.fromarray(g(sl)).convert('RGB'); dr = ImageDraw.Draw(im)
    for v, c in col.items():
        b = (lab == v); e = b & ~ndi.binary_erosion(b)
        ys, xs = np.where(e)
        for y, x in zip(ys, xs): im.putpixel((int(x), int(y)), c)
    dr.text((5, 5), testo, fill=(255, 255, 255)); im.save(OUT + nome); print(OUT + nome)
z2 = int(np.argwhere(l == 2).mean(0)[2])   # centro del ventricolo sinistro
tavola(a[:, :, z2].T, l[:, :, z2].T, 'alcapa%s_assiale_grezzo.png' % n, 'array[:,:,%d].T  righe=asse1 colonne=asse0' % z2)
y6 = int(np.argwhere(l == 6).mean(0)[1])
tavola(a[:, y6, :].T[::-1], l[:, y6, :].T[::-1], 'alcapa%s_coronale_grezzo.png' % n, 'array[:,%d,:].T capovolto  righe=asse2 (alto=z max)' % y6)
for v in range(1, 8): print(v, 'centro (asse0, asse1, asse2)', np.argwhere(l == v).mean(0).round())
