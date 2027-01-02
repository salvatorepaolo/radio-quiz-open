# 2/1/2027: immagini del percorso mammella con vetrino (TCGA-BRCA, TCGA-AO-A0JB). Originali in _tcia_grezzi/tcga-ao-a0jb, non toccati.
import pydicom,glob,io,os,base64,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
from pydicom.encaps import generate_frames
Image.MAX_IMAGE_PIXELS=None
Q=os.path.dirname(os.path.abspath(__file__))+'/';O=Q+'img/';B='/Volumes/Caloggero/_tcia_grezzi/tcga-ao-a0jb/'
for f in glob.glob(B+'MG_4948*/*.dcm'):
    d=pydicom.dcmread(f);k={'RCC':0,'LCC':1,'RMLO':2,'LMLO':3}[d.ImageLaterality+d.ViewPosition];a=d.pixel_array.astype(float);lo,hi=2000,3300 # stessa finestra per i due lati
    Image.fromarray((np.clip((a-lo)/(hi-lo),0,1)*255).astype('uint8')).resize((1000,round(1000*a.shape[0]/a.shape[1])),Image.LANCZOS).save(f'{O}mg{k}.jpg',quality=84)
def car(k): return sorted([pydicom.dcmread(f) for f in glob.glob(B+k+'/*.dcm')],key=lambda d:float(d.ImagePositionPatient[0]))
SL,SR=car('MR_600_15246'),car('MR_601_07747');L=np.stack([d.pixel_array.astype(float) for d in SL]);R=np.stack([d.pixel_array.astype(float) for d in SR])
m=np.percentile(L,99.8);j=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
# estensione: componente piu' grande sopra meta' del segnale tipico del tumore, solo nella mammella (colonne davanti alla parete)
Z=nd.gaussian_filter(L[:,:,:],(0,.8,.8));C=Z[30:60,:,:160];t=.5*np.percentile(C[C>np.percentile(C,97)],50);lab,n=nd.label(nd.binary_closing(C>t,iterations=1),np.ones((3,3,3)));sz=nd.sum(C>t,lab,range(1,n+1));o=np.argsort(sz)[::-1][:5]
for q in o:
    b=nd.find_objects(lab)[q];print('comp',int(sz[q]),[(s.start+(30 if k==0 else 0),s.stop+(30 if k==0 else 0)) for k,s in enumerate(b)],'mm',(b[0].stop-b[0].start)*2,round((b[1].stop-b[1].start)*.859),round((b[2].stop-b[2].start)*.859))
M=lab==o[0]+1;seg=[]
for k,i in enumerate(range(30,60)):
    j(L[i]/m).resize((640,640),Image.LANCZOS).save(f'{O}rl{k:02d}.jpg',quality=84)
    y,x=np.nonzero(M[i-30])
    if len(x)>60: x0,x1,y0,y1=x.min()-3,x.max()+4,y.min()-3,y.max()+4;seg.append([k,k,round((x0+x1)/5.12,1),round((y0+y1)/5.12,1),round((x1-x0)/2.56,1),round((y1-y0)/2.56,1)])
print('SEG',json.dumps(seg))
V=np.concatenate([R,L]);a=V.max(1).T/np.percentile(V,99.95);j(a).resize((1000,round(1000*220/288)),Image.LANCZOS).save(O+'mip.jpg',quality=85)
w=Image.new('L',(1000,500));w.paste(j(R.max(0)/np.percentile(R,99.95)).resize((500,500)),(0,0));w.paste(j(L.max(0)/np.percentile(L,99.95)).resize((500,500)),(500,0));w.save(O+'lati.jpg',quality=85)
for f in glob.glob(B+'SM*/*.dcm'):
    d=pydicom.dcmread(f)
    if d.TotalPixelMatrixColumns!=14939: continue
    F=list(generate_frames(d.PixelData,number_of_frames=int(d.NumberOfFrames)));nc=-(-14939//256);im=Image.new('RGB',(nc*256,-(-d.TotalPixelMatrixRows//256)*256),'white')
    for n,x in enumerate(F): im.paste(Image.open(io.BytesIO(x)).convert('RGB'),(n%nc*256,n//nc*256))
    im=im.crop((0,0,14939,9684));im.resize((1400,round(1400*9684/14939)),Image.LANCZOS).save(O+'v0.jpg',quality=86)
    im.crop((2300,5000,5100,7100)).resize((1100,825),Image.LANCZOS).save(O+'v1.jpg',quality=85);im.crop((11000,5900,11900,6575)).resize((1100,825),Image.LANCZOS).save(O+'v2.jpg',quality=86)
J={'img/'+os.path.basename(f):'data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob(O+'*.jpg'))}
for f in glob.glob(Q+'../av/*.svg'): J['av/'+os.path.basename(f)]='data:image/svg+xml;base64,'+base64.b64encode(open(f,'rb').read()).decode()
open(Q+'immagini.js','w').write('window.IMMAGINI='+json.dumps(J));print(round(os.path.getsize(Q+'immagini.js')/1e6,1),'MB')
