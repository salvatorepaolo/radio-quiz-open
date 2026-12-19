# colica_s0306b.py (19/12): focolai > 300 HU piccoli e staccati dalle ossa in TotalSegmentator s0306 (calcoli renali/ureterali).
import nibabel as nib, numpy as np
from scipy import ndimage
B='/Volumes/Caloggero/_tcia_grezzi/totalseg/s0306/'
im=nib.as_closest_canonical(nib.load(B+'ct.nii.gz')); V=np.asarray(im.dataobj).astype(np.float32); z=im.header.get_zooms(); print(V.shape,z,flush=True)
def seg(n): return np.asarray(nib.as_closest_canonical(nib.load(B+'segmentations/'+n+'.nii.gz')).dataobj)>0
rk,lk=seg('kidney_right'),seg('kidney_left')
osso=V>180; lab,n=ndimage.label(osso); sz=ndimage.sum(osso,lab,range(1,n+1))
grandi=np.isin(lab,1+np.where(sz*np.prod(z)>3000)[0])   # ossa: componenti > 3 mL
grandi=ndimage.binary_dilation(grandi,iterations=2)
cand=(V>300)&~grandi; lab,n=ndimage.label(cand); print('componenti',n,flush=True)
rkd,lkd=ndimage.binary_dilation(rk,iterations=3),ndimage.binary_dilation(lk,iterations=3)
for i in range(1,n+1):
    m=lab==i; v=m.sum()*np.prod(z)
    if v<4 or v>3000: continue
    c=np.argwhere(m).mean(0).astype(int); w=nib.affines.apply_affine(im.affine,c)
    dove='rene dx' if rkd[tuple(c)] else ('rene sx' if lkd[tuple(c)] else 'fuori dai reni')
    print(dove,'vox',c.tolist(),'RAS mm',[round(x) for x in w],'mm3',round(v),'HU max',int(V[m].max()),flush=True)
print('rk',round(rk.sum()*np.prod(z)/1000),'mL lk',round(lk.sum()*np.prod(z)/1000),'mL',flush=True)
