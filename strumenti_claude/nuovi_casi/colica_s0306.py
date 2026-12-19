# colica_s0306.py (19/12): cerca calcoli fuori dai reni e dalle ossa (uretere) in TotalSegmentator s0306 e prepara le viste.
import nibabel as nib, numpy as np, os, glob
from scipy import ndimage
from PIL import Image, ImageDraw
B='/Volumes/Caloggero/_tcia_grezzi/totalseg/s0306/'; OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
im=nib.as_closest_canonical(nib.load(B+'ct.nii.gz')); V=im.get_fdata(); z=im.header.get_zooms(); print(V.shape,z)
def seg(n):
    f=B+'segmentations/'+n+'.nii.gz'; return nib.as_closest_canonical(nib.load(f)).get_fdata()>0 if os.path.exists(f) else np.zeros(V.shape,bool)
osso=V>200
ossa=np.zeros(V.shape,bool)
for f in glob.glob(B+'segmentations/*.nii.gz'):
    n=os.path.basename(f)[:-7]
    if any(k in n for k in ('vertebra','rib','hip','sacrum','femur','sternum','clavic','scapula','humerus','costal','skull')): ossa|=nib.as_closest_canonical(nib.load(f)).get_fdata()>0
rk,lk=seg('kidney_right'),seg('kidney_left'); ves=seg('urinary_bladder'); aorta=seg('aorta')|seg('iliac_artery_left')|seg('iliac_artery_right')|seg('inferior_vena_cava')
ossa=ndimage.binary_dilation(ossa,iterations=3)
cand=(V>250)&~ossa&~ndimage.binary_dilation(aorta,iterations=2)
lab,n=ndimage.label(cand); out=[]
for i in range(1,n+1):
    idx=np.argwhere(lab==i)
    if len(idx)<3 or len(idx)>3000: continue
    c=idx.mean(0); w=nib.affines.apply_affine(im.affine,c)
    dove='rene dx' if rk[tuple(c.astype(int))] or ndimage.binary_dilation(rk,iterations=2)[tuple(c.astype(int))] else ('rene sx' if ndimage.binary_dilation(lk,iterations=2)[tuple(c.astype(int))] else ('vescica' if ves[tuple(c.astype(int))] else 'fuori'))
    out.append((dove,len(idx),[int(x) for x in c],[round(x) for x in w],int(V[lab==i].max()),round(len(idx)*np.prod(z),1)))
for o in sorted(out,key=lambda o:o[2][2]): print(o)
np.save('/Volumes/Caloggero/_nuovi_grezzi/s0306_cand.npy',np.array([o[2] for o in out]))
for nome,m in (('rk',rk),('lk',lk)):
    print(nome,'vol mL',round(m.sum()*np.prod(z)/1000))
