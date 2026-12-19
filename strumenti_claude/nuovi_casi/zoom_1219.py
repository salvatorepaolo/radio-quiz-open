import sys, glob, os, numpy as np, pydicom
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
n,cart,c,w,nome=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5]; fette=[int(x) for x in sys.argv[6].split(',')]
fs=[pydicom.dcmread(f) for f in glob.glob(f'/Volumes/Caloggero/_nuovi_grezzi/cq500/CQ500CT{n} CQ500CT{n}/Unknown Study/{cart}/*')]
fs.sort(key=lambda d: float(d.ImagePositionPatient[2]))
ims=[]
for k in fette:
    d=fs[k-1]; a=d.pixel_array*float(d.RescaleSlope)+float(d.RescaleIntercept)
    im=Image.fromarray((np.clip((a-(c-w/2))/w,0,1)*255).astype(np.uint8)).resize((512,512)); ImageDraw.Draw(im).text((5,5),f'{k}  L{c:.0f} W{w:.0f}  sx paziente = dx immagine',fill=255); ims.append(im)
G=Image.new('L',(512*min(3,len(ims)),512*((len(ims)+2)//3)))
for i,im in enumerate(ims): G.paste(im,((i%3)*512,(i//3)*512))
G.save(f'{OUT}/{nome}.png'); print(nome, fs[0].get('PixelSpacing'), fs[0].get('SliceThickness'), fs[0].get('PatientAge'), fs[0].get('PatientSex'))
