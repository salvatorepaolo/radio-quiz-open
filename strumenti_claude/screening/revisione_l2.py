# revisione_l2.py (7/12/2026): tavole per la revisione radiologica dei casi di secondo livello (2D, tomosintesi, RM)
import json,os,sys,numpy as np,pydicom
from PIL import Image,ImageDraw
CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'; OUT='/Volumes/Disco_dati/_l2/revisione/'
def leggi(f):
    d=pydicom.dcmread(f); a=d.pixel_array.astype(np.float32)
    if a.ndim==3: a=a[a.shape[0]//2]
    if getattr(d,'PhotometricInterpretation','')=='MONOCHROME1': a=a.max()-a
    return d,a
def fin(a,lo=1,hi=99.7,mask=True):
    v=a[a>np.percentile(a,30)] if mask else a.ravel()
    if v.size<100: v=a.ravel()
    l,h=np.percentile(v,lo),np.percentile(v,hi); return np.clip((a-l)/(h-l+1e-6)*255,0,255).astype(np.uint8)
def adatta(im,H):
    w,h=im.size; return im.resize((max(1,int(w*H/h)),H),Image.LANCZOS)
def riga(imgs,H,etich):
    ims=[adatta(Image.fromarray(x),H) for x in imgs]; W=sum(i.size[0] for i in ims)+6*len(ims)
    t=Image.new('L',(W,H+18),0); x=0; dr=ImageDraw.Draw(t)
    for i,e in zip(ims,etich): t.paste(i,(x,18)); dr.text((x+3,2),e,fill=255); x+=i.size[0]+6
    return t
def tavola(righe,nome):
    W=max(r.size[0] for r in righe); H=sum(r.size[1]+8 for r in righe); t=Image.new('L',(W,H),0); y=0
    for r in righe: t.paste(r,(0,y)); y+=r.size[1]+8
    if W>2000: t=t.resize((2000,int(H*2000/W)),Image.LANCZOS)
    t.save(OUT+nome); print(OUT+nome,t.size)
def vol(caso,s):
    fs=[CF+caso+'/'+f for f in s['files']]; L=[]
    for f in fs:
        d,a=leggi(f); z=float(getattr(d,'ImagePositionPatient',[0,0,len(L)])[2]) if hasattr(d,'ImagePositionPatient') else len(L)
        L.append((float(getattr(d,'InstanceNumber',len(L))),a))
    from collections import Counter
    sh=Counter(a.shape for _,a in L).most_common(1)[0][0]; L=[x for x in L if x[1].shape==sh]; L.sort(key=lambda x:x[0])
    return np.stack([a for _,a in L])
for caso in sys.argv[1:]:
    S=json.load(open(CF+caso+'/serie.json')); c=json.load(open(CF+caso+'/caso.json'))
    d2=[s for s in S if len(s['files'])==1]; dbt=[s for s in S if 'TOMO' in s['descrizione']]; mr=[s for s in S if s['descrizione'].startswith('RM')]
    tavola([riga([fin(leggi(CF+caso+'/'+s['files'][0])[1]) for s in d2],700,[s['descrizione'][:28] for s in d2])],caso+'_2d.png')
    for k,s in enumerate(dbt):
        v=vol(caso,s); n=len(v); idx=np.linspace(1,n-2,10).astype(int)
        imgs=[fin(v[i]) for i in idx]; tavola([riga(imgs[:5],520,[f'{s["descrizione"][:12]} {i+1}/{n}' for i in idx[:5]]),riga(imgs[5:],520,[f'{i+1}/{n}' for i in idx[5:]])],f'{caso}_dbt{k}.png')
    righe=[]
    for s in [s for s in mr if 'sottrazione' in s['descrizione'] or 'SUB' in s['descrizione']][:1]:
        v=vol(caso,s); mip=v.max(0); n=len(v); idx=np.linspace(n*0.25,n*0.75,5).astype(int)
        righe.append(riga([fin(mip,5,99.8,False)]+[fin(v[i],5,99.8,False) for i in idx],330,['MIP sottrazione']+[f'{i+1}/{n}' for i in idx]))
    if righe: tavola(righe,caso+'_rm.png')
