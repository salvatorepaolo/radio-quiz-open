import nibabel as nib, numpy as np
from scipy import ndimage
b='/Volumes/Caloggero/_nuovi_grezzi/isles22/s0028/sub-strokecase0028_ses-0001_'
a=nib.load(b+'adc.nii.gz'); A=a.get_fdata(); M=nib.load(b+'msk.nii.gz').get_fdata()>0
print(a.header.get_data_dtype(), A.min(), A.max(), np.percentile(A[A>0],[5,50,95]) if (A>0).any() else 'tutto 0', (A>0).mean())
lab,n=ndimage.label(M)
for i in (4,5): v=A[lab==i]; print(i, np.percentile(v,[10,50,90]))
br=A[(A>200)&(~M)]; print('tessuto', np.percentile(br,[25,50,75]))
