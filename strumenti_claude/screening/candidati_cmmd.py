# candidati_cmmd.py (6/12/2026): mosaici per scegliere i tumori CMMD visibili: per ogni paziente le 4 proiezioni appese a
# specchio, alte 760 px, con età e dati clinici. Uso: python candidati_cmmd.py <cartella con D2-xxxx/*.dcm> <uscita> [pazienti]
import glob,os,sys,pydicom,numpy as np,pandas as pd
from PIL import Image,ImageDraw
G,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
cl=pd.read_excel('/Volumes/Caloggero/piattaforma-quiz/clinici/cmmd_clinical.xlsx')
paz=sys.argv[3:] or sorted(p for p in os.listdir(G) if p.startswith('D2-'))
for pz in paz:
    D={}
    for f in glob.glob(f'{G}/{pz}/**/*.dcm',recursive=True):
        d=pydicom.dcmread(f); k=d.ImageLaterality+('MLO' if 'F' in ''.join(d.PatientOrientation) else 'CC'); D[k]=d.pixel_array.astype(np.float32)
    if len(D)<4: continue
    r=cl[cl.ID1==pz]; info=' '.join(f"{x.LeftRight}:{x.abnormality}/{x.subtype}" for x in r.itertuples())
    tiles=[]
    for k in ['RCC','LCC','RMLO','LMLO']:
        a=D[k]; m=a>np.percentile(a,30); ys,xs=np.where(m)
        a=a[ys.min():ys.max()+1, xs.min():xs.max()+1]
        v=a[a>np.percentile(a,30)]; lo,hi=np.percentile(v,[1,99.8])
        a=np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8); im=Image.fromarray(a); im=im.resize((round(im.width*760/im.height),760)); tiles.append(im)
    W=sum(t.width for t in tiles)+40; M=Image.new('L',(W,800),0); x=0
    for t in tiles: M.paste(t,(x,30)); x+=t.width+(30 if x==0 or len(tiles)==0 else 10)
    ImageDraw.Draw(M).text((5,5),f'{pz} eta {int(r.Age.iloc[0])} {info}',fill=255)
    M.save(f'{OUT}/{pz}.png')
print('ok')
