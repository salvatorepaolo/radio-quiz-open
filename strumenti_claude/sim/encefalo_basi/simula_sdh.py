# simula_sdh.py CARTELLA_LAVORO: ematoma subdurale acuto della convessità destra (fronto-parieto-temporale) su TC encefalo
# TotalSegmentator s1417 (donna di 70 anni, atrofia). Lo spessore massimo è di circa 9 mm; il cervello sottostante viene
# compresso verso l'interno (campo di spostamento in una fascia di 40 mm), senza attraversare la falce.
# Rumore originale conservato. Output: s1417_sdh.npy, s1417_sdh_mask.npy, json con volume e spessore.
import sys, json, numpy as np
from scipy import ndimage as ndi
W=sys.argv[1]; s='s1417'
v=np.load(f'{W}/{s}_v.npy'); br=np.load(f'{W}/{s}_brain.npy'); sk=np.load(f'{W}/{s}_skull.npy')
K,R,C=v.shape; sp=1.5
rng=np.random.default_rng(1417)
# spazio intracranico: cervello allargato fino alla teca (dilatazione geodetica che non attraversa l'osso, 15 mm)
lib=(~sk)&(v>-30)&(v<110)
icr=br.copy()
for _ in range(10): icr=ndi.binary_dilation(icr,mask=lib)
icr=ndi.binary_opening(icr,iterations=1)|br
d=ndi.distance_transform_edt(icr,sampling=sp)       # mm dalla teca
g=np.array(np.gradient(ndi.gaussian_filter(d,2.0)))  # verso l'interno
g/=np.maximum(np.linalg.norm(g,axis=0),1e-3)
# centro della testa e direzione dell'ematoma
kk,rr,cc=np.where(icr); cen=np.array([kk.mean(),rr.mean(),cc.mean()])
Kc,Rc,Cc=np.mgrid[0:K,0:R,0:C].astype(np.float32)
P=np.stack([(Kc-cen[0]),(Rc-cen[1]),(Cc-cen[2])])*sp     # mm (superiore, posteriore, sinistra del paziente)
nrm=np.maximum(np.linalg.norm(P,axis=0),1e-3)
dir0=np.array([0.30,-0.05,-1.0]); dir0/=np.linalg.norm(dir0)   # destra, appena sopra il centro
cosang=(P[0]*dir0[0]+P[1]*dir0[1]+P[2]*dir0[2])/nrm
th=np.arccos(np.clip(cosang,-1,1))
# più esteso in senso antero-posteriore che cranio-caudale (semiluna lunga lungo la convessità)
el=np.arcsin(np.clip(P[0]/nrm,-1,1)); el0=np.arcsin(dir0[0])
ap=np.arctan2(P[1],-P[2])                                       # 0 = laterale destro
T=9.0*np.exp(-((ap/1.05)**2+((el-el0)/0.62)**2)**2)
mid=np.array([np.mean(np.where(icr[k].any(0))[0][[0,-1]]) if icr[k].any() else C/2 for k in range(K)])
lato=1/(1+np.exp(-((mid[:,None,None]-Cc)*sp-10)/3))          # solo emisfero destro, almeno 10 mm dalla linea mediana
pert=ndi.gaussian_filter(rng.normal(size=v.shape).astype(np.float32),4); pert/=pert.std()
T=T*lato*(1+0.08*pert); T=ndi.gaussian_filter(T,2.0)
T[T<0.8]=0
L=40.0
H=icr&(d<T)
# compressione del cervello: il punto a profondità d0 ora sta a d=T+d0*(L-T)/L
dd=np.where(icr&(d>=T)&(d<L)&(T>0), d-(d-T)*L/np.maximum(L-T,1), 0)/sp   # in voxel
src=np.stack([Kc,Rc,Cc])-dd[None]*g
out=ndi.map_coordinates(v,src,order=3,mode='nearest')   # cubica: conserva meglio la grana del rumore
out=np.where(icr,out,v)
# sangue: 58-68 HU con disomogeneità lieve, rumore originale
# rumore: residuo dal parenchima vicino (non dall'osso), limitato a ±15 HU
vp=np.where(icr,v,30); vs=ndi.gaussian_filter(vp,1.0); res=np.clip(vp-vs,-15,15)
lowf=ndi.gaussian_filter(rng.normal(size=v.shape).astype(np.float32),(1.5,2.5,2.5)); lowf/=lowf.std()
wH=np.clip(ndi.gaussian_filter(H.astype(np.float32),0.5)*2.0,0,1)*icr*ndi.binary_dilation(H)
blood=68+3*lowf+res                                   # sangue acuto 65-72 HU
out=out*(1-wH)+blood*wH
spess=float(T[H].max()) if H.any() else 0
ks=np.where(H.any((1,2)))[0]
np.save(f'{W}/{s}_sdh.npy',out.astype(np.float32)); np.save(f'{W}/{s}_sdh_mask.npy',H)
print(json.dumps({'ml':round(float(H.sum())*sp**3/1000,1),'spessore_max_mm':round(spess,1),'k':[int(ks[0]),int(ks[-1])] if len(ks) else None,'HU':round(float(out[H].mean()),1),'spost_max_mm':round(float(dd.max()*sp),1)}))
