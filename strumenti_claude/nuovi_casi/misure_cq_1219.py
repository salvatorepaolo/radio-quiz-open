import glob, sys, numpy as np, pydicom
from scipy import ndimage
def vol(cart):
    fs=[pydicom.dcmread(f) for f in glob.glob(cart+'/*.dcm')]; fs.sort(key=lambda d: float(d.ImagePositionPatient[2]))
    V=np.stack([d.pixel_array*float(d.RescaleSlope)+float(d.RescaleIntercept) for d in fs]); ps=[float(x) for x in fs[0].PixelSpacing]
    dz=abs(float(fs[1].ImagePositionPatient[2])-float(fs[0].ImagePositionPatient[2])); return V,ps,dz,fs
C='/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-'
# 260: focolai iperdensi nel parenchima
V,ps,dz,fs=vol(glob.glob(C+'260/serie/0002*')[0])
print('260',V.shape,ps,dz, fs[0].ImageOrientationPatient)
osso=V>300; dist=ndimage.distance_transform_edt(~osso,sampling=(dz,ps[0],ps[1]))
cerv=(V>15)&(V<100)
lab,n=ndimage.label(cerv); big=np.argmax(np.bincount(lab.ravel())[1:])+1; cerv=lab==big
cerv=ndimage.binary_fill_holes(cerv)
hd=(V>=58)&(V<=95)&cerv&(dist>6)
hd=ndimage.binary_opening(hd,iterations=1)
lab,n=ndimage.label(hd); print('cluster',n)
out=[]
for i in range(1,n+1):
    idx=np.argwhere(lab==i); v=len(idx)*dz*ps[0]*ps[1]/1000
    if v<0.05: continue
    c=idx.mean(0); x=c[2]; lato='sinistro (dx immagine)' if x>V.shape[2]/2 else 'destro (sx immagine)'
    out.append((round(v,2),int(c[0])+1,int(c[1]),int(c[2]),lato,int(np.mean(V[lab==i])),round(float(dist[lab==i].min()),1)))
for o in sorted(out,reverse=True)[:12]: print(o)
