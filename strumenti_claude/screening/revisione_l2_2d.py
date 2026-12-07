# revisione_l2_2d.py (7/12): tavola delle 4 proiezioni 2D FOR PRESENTATION (fonte EA1141) per la revisione, con orientamento di lettura
import json,glob,sys,numpy as np,pydicom
from PIL import Image,ImageDraw
INV=json.load(open('/Volumes/Disco_dati/_l2/inventario.json')); OUT='/Volumes/Caloggero/_viste/l2/revisione/'
def pres(pz):
    D={}
    for x in INV['EA1141-'+pz]:
        if x['mod']!='MG' or x['frames']!=1 or x['desc'] not in ('R CC','L CC','R MLO','L MLO'): continue
        d=pydicom.dcmread(glob.glob(x['dir']+'/*.dcm')[0])
        if d.get('PresentationIntentType')!='FOR PRESENTATION': continue
        if x['desc'] in D and D[x['desc']][1].Rows*D[x['desc']][1].Columns>=d.Rows*d.Columns: continue
        D[x['desc']]=(x,d)
    return D
for pz in sys.argv[1:]:
    D=pres(pz); ims=[]
    for v in ('R CC','L CC','R MLO','L MLO'):
        x,d=D[v]; a=d.pixel_array.astype(np.float32)
        if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
        po=list(d.PatientOrientation)
        if (v[0]=='R' and po[0]=='A') or (v[0]=='L' and po[0]=='P'): a=a[:,::-1]
        wc=float(d.WindowCenter[0] if isinstance(d.WindowCenter,pydicom.multival.MultiValue) else d.WindowCenter); ww=float(d.WindowWidth[0] if isinstance(d.WindowWidth,pydicom.multival.MultiValue) else d.WindowWidth)
        m=a[a>a.max()*0.05]; lo,hi=np.percentile(m,[1,99.8])
        b=np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8); im=Image.fromarray(b); H=900; im=im.resize((int(im.size[0]*H/im.size[1]),H),Image.LANCZOS)
        dr=ImageDraw.Draw(im); dr.text((5,5),f'{v} {po} {d.Rows}x{d.Columns}',fill=255); ims.append(im)
    W=sum(i.size[0] for i in ims)+30; t=Image.new('L',(W,900)); x0=0
    for i in ims: t.paste(i,(x0,0)); x0+=i.size[0]+10
    t.save(OUT+f'pres_{pz}.png'); print(pz,t.size)
