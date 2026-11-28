# mosaico.py FILE.npy USCITA.png k1,k2,... [wc ww] : fette assiali (convenzione radiologica) con griglia ogni 10 voxel e numero di fetta
import sys, numpy as np
from PIL import Image, ImageDraw
v=np.load(sys.argv[1]); ks=[int(x) for x in sys.argv[3].split(',')]
wc=float(sys.argv[4]) if len(sys.argv)>4 else 40; ww=float(sys.argv[5]) if len(sys.argv)>5 else 80
S=3; tiles=[]
for k in ks:
    sl=np.clip((v[k]-(wc-ww/2))/ww*255,0,255).astype(np.uint8)
    im=Image.fromarray(sl).resize((sl.shape[1]*S,sl.shape[0]*S),Image.NEAREST).convert('RGB'); d=ImageDraw.Draw(im)
    for x in range(0,sl.shape[1],10): d.line([(x*S,0),(x*S,4)],fill=(255,0,0)); d.text((x*S+1,5),str(x),fill=(255,80,80))
    for y in range(0,sl.shape[0],10): d.line([(0,y*S),(4,y*S)],fill=(255,0,0)); d.text((5,y*S+1),str(y),fill=(255,80,80))
    d.text((im.size[0]-40,5),f'k{k}',fill=(255,255,0)); tiles.append(im)
n=len(tiles); c=min(n,3); r=(n+c-1)//c; w,h=tiles[0].size
M=Image.new('RGB',(w*c,h*r))
for i,t in enumerate(tiles): M.paste(t,((i%c)*w,(i//c)*h))
M.save(sys.argv[2])
