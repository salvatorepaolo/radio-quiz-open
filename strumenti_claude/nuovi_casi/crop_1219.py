import sys, glob, os, numpy as np, pydicom
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
n,cart,nome=sys.argv[1],sys.argv[2],sys.argv[3]; fette=[int(x) for x in sys.argv[4].split(',')]; x0,y0,x1,y1=[int(v) for v in sys.argv[5].split(',')]
fin=[tuple(map(float,f.split(':'))) for f in sys.argv[6].split(',')]
fs=[pydicom.dcmread(f) for f in glob.glob(f'{cart}/*')]
fs.sort(key=lambda d: float(d.ImagePositionPatient[2]))
ims=[]
for k in fette:
  d=fs[k-1]; a=d.pixel_array*float(d.RescaleSlope)+float(d.RescaleIntercept); a=a[y0:y1,x0:x1]
  for c,w in fin:
    im=Image.fromarray((np.clip((a-(c-w/2))/w,0,1)*255).astype(np.uint8)).resize((400,int(400*(y1-y0)/(x1-x0)))); ImageDraw.Draw(im).text((4,4),f'{k} W{w:.0f}',fill=255); ims.append(im)
h=ims[0].size[1]; col=len(fin)*2
G=Image.new('L',(400*col,h*((len(ims)+col-1)//col)))
for i,im in enumerate(ims): G.paste(im,((i%col)*400,(i//col)*h))
G.save(f'{OUT}/{nome}.png'); print(nome,len(fs))
