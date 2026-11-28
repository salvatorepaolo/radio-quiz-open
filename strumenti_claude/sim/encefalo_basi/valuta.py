# valuta.py: per ogni TC candidata stampa geometria e rumore del parenchima e salva un mosaico assiale (finestra 40/80)
import sys, numpy as np, nibabel as nib, os
from scipy import ndimage as ndi
from PIL import Image
T=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
for s in sys.argv[3:]:
    p=f'{T}/{s}_ct.nii.gz'
    if not os.path.exists(p): print(s,'manca'); continue
    im=nib.as_closest_canonical(nib.load(p)); a=im.get_fdata().astype(np.float32); z=im.header.get_zooms()
    bp=f'{T}/{s}_brain.nii.gz'
    br=nib.as_closest_canonical(nib.load(bp)).get_fdata()>0.5 if os.path.exists(bp) else (a>15)&(a<50)
    e=ndi.binary_erosion(br,iterations=3); par=e&(a>15)&(a<50)
    sm=ndi.gaussian_filter(a,1.0); rum=float(np.std((a-sm)[par])) if par.any() else -1
    ks=np.where(br.any((0,1)))[0]
    print(s,a.shape,[round(float(x),2) for x in z],'cervello_ml',round(br.sum()*np.prod(z)/1000),'fette_cervello',(ks[0],ks[-1]) if len(ks) else None,'rumore_HU',round(rum,1),'media_par',round(float(a[par].mean()),1) if par.any() else None,flush=True)
    if not len(ks): continue
    sel=np.linspace(ks[0]+2,ks[-1]-2,16).astype(int)
    tiles=[]
    for k in sel:
        sl=np.rot90(a[:,:,k]); sl=np.clip((sl-0)/80*255,0,255).astype(np.uint8)
        im2=Image.fromarray(sl).resize((256,int(256*sl.shape[0]/sl.shape[1]*z[1]/z[0])))
        tiles.append(im2)
    h=max(t.size[1] for t in tiles); M=Image.new('L',(256*4,h*4))
    for i,t in enumerate(tiles): M.paste(t,((i%4)*256,(i//4)*h))
    M.save(f'{OUT}/{s}.png')
