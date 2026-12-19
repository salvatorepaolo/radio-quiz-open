# aaa_1219.py: diametro massimo (equivalente e asse maggiore) dell'aorta segmentata per zona, casi Anev di AortaSeg-60.
import nibabel as nib, numpy as np, glob, sys
from scipy import ndimage
B='/Volumes/Caloggero/_nuovi_grezzi/aortaseg/'
for c in sys.argv[1:]:
    sf=glob.glob(B+c+'/segmentation/*.nii*') or glob.glob(B+'segmentation/'+c+'*'); 
    s=nib.as_closest_canonical(nib.load(sf[0])); L=np.asarray(s.dataobj).astype(np.int16); px=s.header.get_zooms()
    lab=sorted(set(np.unique(L))-{0}); out={}
    for z in range(L.shape[2]):
        sl=L[:,:,z]
        for v in np.unique(sl):
            if v==0: continue
            m=sl==v; a=m.sum()*px[0]*px[1]
            if a<50: continue
            d=2*np.sqrt(a/np.pi)
            if d>out.get(v,(0,))[0]: out[v]=(round(d,1),z)
    print(c,sf[0].split('/')[-1],'etichette',lab,flush=True)
    for v in sorted(out): print('   etichetta',v,'diam eq max',out[v])
