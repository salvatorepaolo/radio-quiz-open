import glob,pydicom,numpy as np,sys
from PIL import Image,ImageDraw
B='/Volumes/Caloggero/_tcia_grezzi/ea1141/'; out='/Volumes/Caloggero/_viste/screening/rev/'
for pid in sys.argv[1:]:
    D={}
    for f in glob.glob(f"{B}dicom/{pid}/*/*.dcm"):
        d=pydicom.dcmread(f,stop_before_pixels=True); k=str(getattr(d,'SeriesDescription','')).replace(' ','')
        if k in ('RCC','LCC','RMLO','LMLO'): D[k]=f
    for par in (('RCC','LCC'),('RMLO','LMLO')):
        ims=[]
        for v in par:
            d=pydicom.dcmread(D[v]); a=d.pixel_array[::2,::2].astype(float)
            m=a>np.percentile(a,40); lo,hi=np.percentile(a[m],[10,99.9])
            r=np.where((a>lo).mean(1)>0.02)[0]; c=np.where((a>lo).mean(0)>0.02)[0]; a=a[r.min():r.max(),c.min():c.max()]
            im=Image.fromarray(np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8)); h=1300; im=im.resize((int(im.width*h/im.height),h)).convert('RGB')
            dr=ImageDraw.Draw(im); [dr.text((2,y),str(y//130),fill=(0,255,255)) for y in range(0,h,130)]; dr.text((40,4),v,fill=(255,255,0)); ims.append(im)
        W=Image.new('RGB',(sum(i.width for i in ims)+10,1300)); x=0
        for i in ims: W.paste(i,(x,0)); x+=i.width+10
        W.save(f'{out}eaz_{pid}_{par[0][1:]}.png')
print('ok')
