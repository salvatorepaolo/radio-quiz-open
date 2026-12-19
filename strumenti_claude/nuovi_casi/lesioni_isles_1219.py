import sys, nibabel as nib, numpy as np
from scipy import ndimage
s=sys.argv[1]; b=f'/Volumes/Caloggero/_nuovi_grezzi/isles22/s{s}/sub-strokecase{s}_ses-0001_'
m=nib.load(b+'msk.nii.gz'); d=nib.load(b+'dwi.nii.gz'); a=nib.load(b+'adc.nii.gz')
print(nib.aff2axcodes(m.affine), nib.aff2axcodes(d.affine), np.allclose(m.affine,d.affine))
M=m.get_fdata()>0; A=a.get_fdata(); lab,n=ndimage.label(M)
for i in range(1,n+1):
    idx=np.argwhere(lab==i); w=nib.affines.apply_affine(m.affine, idx.mean(0))
    print(i, len(idx)*8/1000,'mL', np.round(w,1),'destro' if w[0]>0 else 'sinistro', 'z',idx[:,2].min()+1,idx[:,2].max()+1, 'ADC',int(np.median(A[lab==i])))
print('ADC tessuto',int(np.median(A[(A>0)&(~M)])))
