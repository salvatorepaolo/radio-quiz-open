import numpy as np, os
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
a=np.array(Image.open('/Volumes/Disco_dati/_fratture/grezzi/estratti/0100_0333148879_01_WRI-L1_F016.png')).astype(float); print(a.shape)
c=a[180:440,200:460]; lo,hi=np.percentile(c,[1,99.7]); im=Image.fromarray((np.clip((c-lo)/(hi-lo),0,1)*255).astype(np.uint8)).resize((780,780),Image.LANCZOS)
d=ImageDraw.Draw(im); d.rectangle([(290-200)*3,(269-180)*3,(362-200)*3,(351-180)*3],outline=255); im.save(f'{OUT}/scaf0100.png')
