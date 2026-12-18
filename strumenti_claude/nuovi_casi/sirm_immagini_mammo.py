# sirm_immagini_mammo.py (17/12/2026): immagini del caso SIRM di mammografia (caso-sirm-001), paziente CMMD D2-0365
# (TCIA, CC BY 4.0; mai usata in altri casi). Stessa armonizzazione dei casi di screening (screening_4viste.py):
# pixel 0,094 mm, 8 bit, fuori dalla mammella annerito. Gira sul Mac (~/.radioquiz-ia/venv). Scrive serie/ e serie.json
# e un'anteprima con griglia per individuare la lesione.
import sys,os,glob,json,numpy as np,pydicom
sys.path.insert(0,'/Volumes/Caloggero/strumenti_claude/screening')
from screening_4viste import armonizza,scrivi,VISTE,NOME
from pydicom.uid import generate_uid
from PIL import Image,ImageDraw
PZ=os.environ.get('PZ','D2-0365'); CID=os.environ.get('CID','caso-sirm-001'); ETA=int(os.environ.get('ETA','56'))   # 17/12 sera: anche caso-sirm-007 (D2-0373, 59)
G='/Volumes/Caloggero/_nuovi_grezzi/sirm/cmmd/'+PZ; B='/Volumes/Caloggero/piattaforma-quiz/casi-free/'+CID
D={}
for f in glob.glob(G+'/**/*.dcm',recursive=True):
    d=pydicom.dcmread(f)
    if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': continue
    D[d.ImageLaterality+('MLO' if 'F' in ''.join(d.PatientOrientation) else 'CC')]=(d.pixel_array.astype(np.float32),list(d.PatientOrientation),float(d.PixelSpacing[0]) if 'PixelSpacing' in d else 0.094)
assert set(D)==set(VISTE),list(D)
os.makedirs(B+'/serie',exist_ok=True); study=generate_uid(prefix=None); S=[]; P=[]
for n,v in enumerate(VISTE,1):
    a,po,sp=D[v]; b=armonizza(a,sp); nome=f's{n}_{n:04d}_{v}'; os.makedirs(f'{B}/serie/{nome}',exist_ok=True)
    f=f'serie/{nome}/img_{n:05d}_00000.dcm'; scrivi(b,f'{B}/{f}',CID,study,generate_uid(prefix=None),n,v,po,ETA,'CMMD')
    S.append({'descrizione':f"{v} (mammella {NOME[v[0]]}, {v[1:]})",'numero':n,'files':[f],'data':'','eta':ETA})
    im=Image.fromarray(b).convert('RGB'); dr=ImageDraw.Draw(im)
    for x in range(0,b.shape[1],200): dr.line([(x,0),(x,b.shape[0])],fill=(255,0,0) if x%1000==0 else (90,0,0),width=3)
    for y in range(0,b.shape[0],200): dr.line([(0,y),(b.shape[1],y)],fill=(255,0,0) if y%1000==0 else (90,0,0),width=3)
    im.thumbnail((700,900)); im.save(f'/Volumes/Caloggero/_nuovi_grezzi/sirm/griglia_{CID}_{v}.png'); print(v,b.shape,po)
json.dump(S,open(B+'/serie.json','w'),ensure_ascii=False,indent=1)
for f in glob.glob(B+'/serie/*/*.dcm'):   # esame clinico, non di screening
    d=pydicom.dcmread(f); d.StudyDescription='Mammografia bilaterale'; d.save_as(f,enforce_file_format=True)
