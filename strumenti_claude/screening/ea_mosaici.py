# ea_mosaici.py: mosaici 4 proiezioni degli esami EA1141 scelti (per la revisione delle immagini)
import glob,pydicom,numpy as np,os,csv,sys
from PIL import Image,ImageDraw
from multiprocessing import Pool
B='/Volumes/Caloggero/_tcia_grezzi/ea1141/'; out='/Volumes/Caloggero/_viste/screening/rev/'
sel=list(csv.DictReader(open(B+'selezione.csv')))
def riga(x):
    D={}
    for f in glob.glob(f"{B}dicom/{x['pid']}/*/*.dcm"):
        d=pydicom.dcmread(f,stop_before_pixels=True); k=str(getattr(d,'SeriesDescription','')).replace(' ','')
        if k in ('RCC','LCC','RMLO','LMLO'): D[k]=f
    ims=[]
    for v in ['RCC','LCC','RMLO','LMLO']:
        if v not in D: ims.append(Image.new('RGB',(330,406))); continue
        d=pydicom.dcmread(D[v]); a=d.pixel_array[::4,::4].astype(float)
        if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
        m=a>np.percentile(a,40); lo,hi=np.percentile(a[m],[5,99.8])
        im=Image.fromarray(np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8)).resize((330,406)).convert('RGB')
        ImageDraw.Draw(im).text((3,14),f"{v} {''.join(d.get('PatientOrientation',''))}",fill=(0,255,255)); ims.append(im)
    M=Image.new('RGB',(1360,426))
    for i,im in enumerate(ims): M.paste(im,(i*340,20))
    ImageDraw.Draw(M).text((3,3),f"{x['pid']} {x['ruolo']} tomoBR {x['tomo_birads_yr0']} eta {x['age']}",fill=(255,255,0))
    return M
if __name__=='__main__':
    with Pool(6) as p: righe=p.map(riga,sel)
    for k in range(0,len(righe),3):
        W=Image.new('RGB',(1360,426*len(righe[k:k+3])))
        for i,r in enumerate(righe[k:k+3]): W.paste(r,(0,i*426))
        W.save(f'{out}ea_{k//3}.png')
    print('ok',len(righe))
