# simula_esa.py CARTELLA_LAVORO: emorragia subaracnoidea aneurismatica diffusa (Fisher modificato 3: sangue spesso
# nelle cisterne della base e nelle scissure silviane, senza sangue nei ventricoli) su TC encefalo TotalSegmentator s1194
# (uomo di 18 anni, GE LightSpeed VCT). Il sangue si espande dal punto di origine (cisterna soprasellare, sede
# dell'arteria comunicante anteriore) lungo gli spazi liquorali connessi (distanza geodetica), più denso vicino
# all'origine; ogni voxel prende sangue in proporzione alla frazione di liquor che contiene (solchi sottili = poco).
import sys, json, numpy as np
from scipy import ndimage as ndi
W=sys.argv[1]; s='s1194'
v=np.load(f'{W}/{s}_v.npy'); br=np.load(f'{W}/{s}_brain.npy'); sk=np.load(f'{W}/{s}_skull.npy')
K,R,C=v.shape; sp=1.5
rng=np.random.default_rng(1194)
lib=(~sk)&(v>-30)&(v<110)
icr=br.copy()
for _ in range(10): icr=ndi.binary_dilation(icr,mask=lib)
vs=ndi.gaussian_filter(np.where(icr,v,35),1.0)
frac=np.clip((32-vs)/24,0,1)*icr                  # frazione di liquor nel voxel (liquor ~6 HU, parenchima ~33)
liq=frac>0.15
# ventricoli: liquor nel cervello lontano dalla superficie e dalla base (esclusi, niente emorragia intraventricolare)
seme=tuple(int(x) for x in json.loads(sys.argv[2])) if len(sys.argv)>2 else (77,80,82)
# distanza geodetica dal seme attraverso il liquor (passi di 1,5 mm), fino a 90 mm
dist=np.full(v.shape,np.inf,np.float32); fr=np.zeros(v.shape,bool); fr[seme]=True
fr=ndi.binary_dilation(fr,iterations=3)&liq; dist[fr]=0; vis=fr.copy()
st=ndi.generate_binary_structure(3,1)
for i in range(1,71):
    nuovo=ndi.binary_dilation(vis,structure=st,mask=liq)&~vis
    if not nuovo.any(): break
    dist[nuovo]=i*sp; vis|=nuovo
# ventricoli esclusi con scatole fissate guardando le immagini di s1194 (k dai piedi, riga, colonna; linea mediana a colonna 81):
# laterali (sopra k 90, parte centrale del cervello) e terzo ventricolo (k 84-90, sulla linea mediana sopra la cisterna)
Kc,Rc,Cc=np.ogrid[0:K,0:R,0:C]
ven=((Kc>90)&(Rc>50)&(Rc<118)&(np.abs(Cc-81)<30)) | ((Kc>=84)&(Kc<=90)&(Rc>66)&(Rc<96)&(np.abs(Cc-81)<=6))
ven=np.broadcast_to(ven,v.shape)
pert=ndi.gaussian_filter(rng.normal(size=v.shape).astype(np.float32),3); pert/=pert.std()
# quantità di sangue: piena entro 45 mm dall'origine (lungo il liquor), poi cala fino a 100 mm (solchi della convessità quasi puliti)
q=np.clip(1-(dist-45)/55,0,1)*(1+0.15*pert); q[~np.isfinite(dist)]=0; q[ven]=0
q=np.clip(ndi.gaussian_filter(q,0.7),0,1)
# il sangue riempie e distende lo spazio: basta poco liquor nel voxel per avere molto sangue
w=q*np.clip(ndi.grey_dilation(frac,size=(2,2,2))*1.8,0,1)*icr
res=np.clip(np.where(icr,v,35)-vs,-15,15)
sangue=64+3*ndi.gaussian_filter(rng.normal(size=v.shape).astype(np.float32),1.5)/0.15
sangue=np.clip(sangue,52,70)
out=np.where(icr, vs*(1-w)+sangue*w+res, v)
m=w>0.5
print(json.dumps({'ml_sangue':round(float(w.sum())*sp**3/1000,1),'vox_pieni':int(m.sum()),'k':[int(np.where(m.any((1,2)))[0][0]),int(np.where(m.any((1,2)))[0][-1])] if m.any() else None,'HU_pieni':round(float(out[m].mean()),1) if m.any() else None,'dist_max':float(dist[np.isfinite(dist)].max())}))
np.save(f'{W}/{s}_esa.npy',out.astype(np.float32)); np.save(f'{W}/{s}_esa_w.npy',w.astype(np.float32))
