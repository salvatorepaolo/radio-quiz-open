import nibabel as nib, numpy as np, glob, pydicom
from scipy import ndimage
b='/Volumes/Caloggero/_nuovi_grezzi/isles22/s0028/sub-strokecase0028_ses-0001_'
m=nib.as_closest_canonical(nib.load(b+'msk.nii.gz')); M=m.get_fdata()>0; nx,ny,nz=M.shape
lab,n=ndimage.label(M)
fs=sorted(glob.glob('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-262/serie/0001_DWI/*.dcm'))
zs=[float(pydicom.dcmread(f,stop_before_pixels=True).ImagePositionPatient[2]) for f in fs]
for i in range(1,n+1):
    idx=np.argwhere(lab==i)
    if len(idx)<50: continue
    zc=int(round(idx[:,2].mean())); w=nib.affines.apply_affine(m.affine,[0,0,zc])[2]
    k=int(np.argmin([abs(z-w) for z in zs]))
    sl=idx[idx[:,2]==zc]; cols=nx-1-sl[:,0]; rows=ny-1-sl[:,1]
    print('lesione',i,len(idx),'z vox',zc+1,'z mm',round(w,1),'idx DICOM',k,'col',cols.min(),cols.max(),'riga',rows.min(),rows.max(),'dim',nx,ny)
d=pydicom.dcmread(fs[0]); print(d.Rows,d.Columns,d.get('WindowCenter'),d.get('WindowWidth'))
