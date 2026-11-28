# prepara.py SOGGETTO CARTELLA_TOTALSEG CARTELLA_LAVORO: come emorragia/prepara.py ma per qualsiasi soggetto TotalSegmentator.
# Volume orientato come DICOM LPS: v[k,riga,colonna], k dai piedi alla testa, colonna 0 = destra del paziente, riga 0 = anteriore
import sys, nibabel as nib, numpy as np
s,T,W=sys.argv[1:4]
im=nib.as_closest_canonical(nib.load(f'{T}/{s}_ct.nii.gz')); a=im.get_fdata().astype(np.float32)
br=nib.as_closest_canonical(nib.load(f'{T}/{s}_brain.nii.gz')).get_fdata()>0.5
sk=nib.as_closest_canonical(nib.load(f'{T}/{s}_skull.nii.gz')).get_fdata()>0.5
def lps(x): return np.ascontiguousarray(np.transpose(x[::-1,::-1,:],(2,1,0)))
v=lps(a); m=lps(br); k_=lps(sk)
A=im.affine; nI,nJ,nK=a.shape
pos=[]
for k in range(nK):
    r=A@[nI-1,nJ-1,k,1]; pos.append([-r[0],-r[1],r[2]])
# direzioni LPS: colonna crescente = -A[:,0] (i decrescente), riga crescente = -A[:,1]
def lpsv(x): return np.array([-x[0],-x[1],x[2]])
cd=lpsv(-A[:3,0]); rd=lpsv(-A[:3,1])
import json; json.dump({'iop':list(cd/np.linalg.norm(cd))+list(rd/np.linalg.norm(rd)),'ps':[float(np.linalg.norm(rd)),float(np.linalg.norm(cd))],'st':float(np.linalg.norm(A[:3,2]))},open(f'{W}/{s}_geo.json','w'))
np.save(f'{W}/{s}_v.npy',v); np.save(f'{W}/{s}_brain.npy',m); np.save(f'{W}/{s}_skull.npy',k_); np.save(f'{W}/{s}_pos.npy',np.array(pos))
print(s,v.shape,np.abs(np.diag(A))[:3],pos[0],pos[-1],int(m.sum()))
