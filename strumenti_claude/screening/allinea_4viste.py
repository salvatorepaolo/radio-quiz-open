# allinea_4viste.py (6/12/2026, richieste dell'utente «allinea meglio le mammelle, scala dove necessario» e
# «si allinea per capezzolo, gabbia toracica, si spostano le parti di non mammella per centrarla»).
# Disposizione di lettura a specchio: parete toracica (gabbia toracica) delle due mammelle al centro del monitor, a filo
# del bordo interno di ogni riquadro (destre a destra, sinistre a sinistra); capezzoli di destra e sinistra alla stessa
# altezza; nelle CC il capezzolo sta a metà altezza (mammella centrata), nelle MLO resta in alto il cavo ascellare.
# Ogni proiezione è ritagliata sul profilo della mammella (margine 40 px): il nero e le parti fuori dalla mammella si
# spostano, la mammella riempie il riquadro. Tela comune per coppia (RCC/LCC, RMLO/LMLO): stessa scala a monitor
# (0,094 mm per pixel), destra e sinistra confrontabili. Il segno del reperto (vista del caso) è ricalcolato.
# Si può rilanciare: lavora sulle immagini già sistemate (sposta solo pixel neri).
import os,json,sys,pydicom,numpy as np
from scipy import ndimage
from pydicom.uid import ExplicitVRLittleEndian
CF=os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/casi-free/'); M=40
if not os.path.isdir(CF): CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'   # sul Mac
def capezzolo(a,dx,mlo):
    # capezzolo = punto della mammella più lontano dalla parete toracica: per ogni riga la distanza del profilo dalla parete,
    # lisciata; si prende il centro delle righe vicine al massimo (entro il 3%). Nelle MLO si escludono il terzo alto
    # (cavo ascellare, braccio, cute che arriva al bordo) e il 5% in basso (piega sottomammaria, addome).
    m=a>0; W=a.shape[1]; righe=np.where(m.any(1))[0]; y0,y1=righe.min(),righe.max(); h=y1-y0
    e=np.zeros(a.shape[0])
    for y in righe:
        xs=np.where(m[y])[0]; e[y]=(W-1-xs.min()) if dx else xs.max()
    e=np.convolve(e,np.ones(31)/31,'same')
    lo,hi=(y0+int(.35*h),y1-int(.05*h)) if mlo else (y0,y1)
    seg=e[lo:hi+1]; sel=np.where(seg>=seg.max()*0.97)[0]+lo
    return int(np.median(sel))
casi=sys.argv[1:] or sorted(d for d in os.listdir(CF) if d.startswith('caso-scr-'))
for cid in casi:
    se=json.load(open(CF+cid+'/serie.json')); ds=[pydicom.dcmread(CF+cid+'/'+s['files'][0]) for s in se]
    ims=[d.pixel_array for d in ds]; cr=[]; nip=[]
    for d,a in zip(ds,ims):
        H,W=a.shape; dx=d.ImageLaterality=='R'
        # solo la componente più grande (la mammella): pixel isolati o righe sul bordo del detettore non allargano il ritaglio
        lab,nl=ndimage.label(a>0)
        if nl>1: a=np.where(lab==1+int(np.argmax(ndimage.sum(np.ones_like(a),lab,range(1,nl+1)))),a,0); ims[len(cr)]=a   # indice della vista corrente
        # parete toracica dal lato giusto (destre a destra, sinistre a sinistra): alcuni esami della fonte sono specchiati
        col=(a>0).sum(0)
        if (dx and col[0]>col[-1]) or (not dx and col[-1]>col[0]):
            a=a[:,::-1].copy(); ims[len(cr)]=a; po=list(d.PatientOrientation); po[0]={'A':'P','P':'A','L':'R','R':'L'}.get(po[0],po[0]); d.PatientOrientation=po
        ys,xs=np.where(a>0)
        x0=max(0,xs.min()-M) if dx else 0; x1=W if dx else min(W,xs.max()+1+M)
        y0=max(0,ys.min()-M); y1=min(H,ys.max()+1+M); cr.append(tuple(int(v) for v in (x0,y0,x1,y1))); nip.append(capezzolo(a,dx,d.ViewPosition=='MLO')-y0)
    off=[None]*4; dims={}
    for vp in ('CC','MLO'):
        pr=[j for j in range(4) if ds[j].ViewPosition==vp]
        CW=max(cr[j][2]-cr[j][0] for j in pr)
        sopra=max(nip[j] for j in pr); sotto=max((cr[j][3]-cr[j][1])-nip[j] for j in pr)
        if vp=='CC': sopra=sotto=max(sopra,sotto)
        CH=sopra+sotto; dims[vp]=(CW,CH)
        for j in pr:
            d=ds[j]; a=ims[j]; x0,y0,x1,y1=cr[j]; w,h=x1-x0,y1-y0
            ox=CW-w if d.ImageLaterality=='R' else 0; oy=sopra-nip[j]
            t=np.zeros((CH,CW),a.dtype); t[oy:oy+h,ox:ox+w]=a[y0:y1,x0:x1]; off[j]=(ox-x0,oy-y0)
            d.file_meta.TransferSyntaxUID=ExplicitVRLittleEndian; d.Rows,d.Columns=int(CH),int(CW); d.PixelData=t.tobytes()
            if 'LossyImageCompression' in d: del d['LossyImageCompression']
            d.save_as(CF+cid+'/'+se[j]['files'][0], enforce_file_format=True)
    c=json.load(open(CF+cid+'/caso.json'))
    if c.get('vista',{}).get('segno'):
        k=c['vista']['serie']; dx_,dy_=off[k]
        for p in ('a','b'): c['vista']['segno'][p]={'x':round(c['vista']['segno'][p]['x']+dx_,1),'y':round(c['vista']['segno'][p]['y']+dy_,1)}
        json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
    print(cid,dims,flush=True)
