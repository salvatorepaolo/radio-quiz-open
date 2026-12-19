import nibabel as nib, numpy as np, glob, json
out=[]
for f in sorted(glob.glob('msk/*.nii.gz')):
    im=nib.as_closest_canonical(nib.load(f)); m=im.get_fdata()>0
    if m.sum()==0: continue
    vox=np.prod(im.header.get_zooms()[:3]); idx=np.argwhere(m)
    sh=np.array(m.shape); c=idx.mean(0)/sh  # RAS canonical: x R, y A, z S
    out.append((f.split('/')[-1][:18], round(m.sum()*vox/1000,1), round(c[1],2), round(c[2],2), round(c[0],2)))
post=[o for o in out if o[2]<0.40 and o[3]<0.40 and 1<o[1]<40]
print(len(out)); 
for o in sorted(post,key=lambda o:o[3]): print(o)
