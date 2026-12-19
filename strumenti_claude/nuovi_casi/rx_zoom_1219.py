import numpy as np, os
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
def norm(p):
    a=np.array(Image.open(p)).astype(float)
    if a.ndim==3: a=a[...,0]
    lo,hi=np.percentile(a,[1,99.5]); return Image.fromarray((np.clip((a-lo)/(hi-lo),0,1)*255).astype(np.uint8))
T=[]
for st in ['0100_0333148879_01_WRI-L1_F016','0100_0333148913_01_WRI-L2_F016','0631_1249198906_01_WRI-L1_M013','0631_1249199033_02_WRI-L2_M013']:
    im=norm(f'/Volumes/Disco_dati/_fratture/grezzi/estratti/{st}.png'); w,h=im.size
    im=im.crop((0,int(h*0.12),w,int(h*0.45))); im=im.resize((420,int(420*im.height/im.width))); ImageDraw.Draw(im).text((4,4),st[:4]+st[-8:],fill=255); T.append(im)
H=max(t.height for t in T); G=Image.new('L',(420*2,H*2))
for i,t in enumerate(T): G.paste(t,((i%2)*420,(i//2)*H))
G.save(f'{OUT}/scafoide3.png')
im=norm('/Volumes/Caloggero/_nuovi_grezzi/fracatlas/FracAtlas/images/Fractured/IMG0002337.jpg'); print(im.size)
w,h=im.size; im.crop((0,int(h*0.2),int(w*0.6),int(h*0.8))).save(f'{OUT}/anca2337.png')
