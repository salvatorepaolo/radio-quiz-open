# candidati_1219.py: miniature in 4 proiezioni dei candidati per sostituire scr-023 (tumore) e scr-054 (negativo).
import sys, os, numpy as np
sys.path.insert(0,'/Volumes/Caloggero/strumenti_claude/screening')
import screening_4viste as S
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
import glob, pydicom
def ea(pid):
    D={}
    for f in glob.glob(f'{S.G2}/ea1141/dicom/{pid}/**/*.dcm',recursive=True):
        d=pydicom.dcmread(f,stop_before_pixels=True); k=str(getattr(d,'SeriesDescription','')).replace(' ','')
        if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': continue
        if k in S.VISTE and k not in D:
            d=pydicom.dcmread(f); a=d.pixel_array.astype(np.float32)
            if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
            D[k]=(a,list(d.PatientOrientation),float(d.ImagerPixelSpacing[0]))
    return D
def riga(D,lab):
    T=[]
    for v in S.VISTE:
        a,po,sp=D[v]; b=S.armonizza(a,sp); im=Image.fromarray(b); r=300/im.height; im=im.resize((int(im.width*r),300)); 
        if v[0]=='R': im=im.transpose(Image.FLIP_LEFT_RIGHT) if False else im
        ImageDraw.Draw(im).text((3,3),f'{lab} {v}',fill=255); T.append(im)
    W=sum(t.width for t in T); G=Image.new('L',(W,300)); x=0
    for t in T: G.paste(t,(x,0)); x+=t.width
    return G
for gruppo,lista,fn in (('cmmd',sys.argv[1].split(','),S.immagini_cmmd),('ea',sys.argv[2].split(','),ea)):
    R=[]
    for pz in lista:
        try:
            D=fn(pz); assert set(D)==set(S.VISTE),list(D); R.append(riga(D,pz))
        except Exception as e: print(pz,'errore',e)
    W=max(r.width for r in R); G=Image.new('L',(W,300*len(R)))
    for i,r in enumerate(R): G.paste(r,(0,300*i))
    G.save(f'{OUT}/cand_{gruppo}.png'); print(gruppo,len(R))
