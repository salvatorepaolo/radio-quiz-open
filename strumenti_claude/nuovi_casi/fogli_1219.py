# Fogli di contatto per la scelta dei casi del 19/12 (CQ500 e ISLES 2022). Solo lettura.
import sys, glob, os, numpy as np, pydicom, nibabel as nib
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
def griglia(imgs, nome, col=8, lab=None):
    h,w=imgs[0].shape; r=(len(imgs)+col-1)//col
    G=Image.new('L',(w*col,h*r))
    for i,a in enumerate(imgs):
        im=Image.fromarray(a); d=ImageDraw.Draw(im); d.text((3,3),str(lab[i] if lab else i+1),fill=255); G.paste(im,((i%col)*w,(i//col)*h))
    G.save(f'{OUT}/{nome}.png'); print(nome,G.size)
def fin(a,c,w): return (np.clip((a-(c-w/2))/w,0,1)*255).astype(np.uint8)
def cq(n, cart, finestre):
    fs=[pydicom.dcmread(f) for f in glob.glob(cart+'/*')]
    fs.sort(key=lambda d: float(d.ImagePositionPatient[2]))
    hu=[d.pixel_array*float(d.RescaleSlope)+float(d.RescaleIntercept) for d in fs]
    for (c,w,s) in finestre:
        griglia([np.array(Image.fromarray(fin(a,c,w)).resize((256,256))) for a in hu], f'cq{n}_{s}', lab=list(range(1,len(hu)+1)))
for n,cart in [(238,'CT 55mm Plain'),(28,'CT 55mm Plain'),(99,'CT PRE CONTRAST 5MM STD')]:
    base=f'/Volumes/Caloggero/_nuovi_grezzi/cq500/CQ500CT{n} CQ500CT{n}/Unknown Study/{cart}'
    cq(n, base, [(40,80,'encefalo'),(75,215,'sottodurale'),(500,2500,'osso')] if n!=99 else [(40,80,'encefalo'),(500,2500,'osso')])
for s in ['0007','0028']:
    b=f'/Volumes/Caloggero/_nuovi_grezzi/isles22/s{s}/sub-strokecase{s}_ses-0001_'
    for k in ['dwi','adc']:
        v=nib.as_closest_canonical(nib.load(b+k+'.nii.gz')).get_fdata(); m=nib.as_closest_canonical(nib.load(b+'msk.nii.gz')).get_fdata()>0
        hi=np.percentile(v[v>0],99.5) if k=='dwi' else 1600
        imgs=[];lab=[]
        for z in range(v.shape[2]):
            a=np.rot90(v[:,:,z]); a=(np.clip(a/hi,0,1)*255).astype(np.uint8)
            if k=='dwi' and m[:,:,z].any():
                mm=np.rot90(m[:,:,z]); e=mm & ~np.roll(mm,1,0); a=a.copy(); a[e]=255
            imgs.append(np.array(Image.fromarray(a).resize((192,192)))); lab.append(z+1)
        griglia(imgs, f'isles{s}_{k}', col=10, lab=lab)
        print(s,k,v.shape,nib.load(b+k+'.nii.gz').header.get_zooms(),'lesione z',sorted(set(np.where(m)[2]+1)) if k=='dwi' else '')
