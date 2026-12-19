import json, os
from PIL import Image, ImageDraw, ImageOps
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219')
D='/Volumes/Disco_dati/_fratture/dati'
casi=json.load(open(f'{D}/casi.json')); split={}
for s in ('train','val','test'):
    for x in json.load(open(f'{D}/{s}.json')): split[x['file'] if isinstance(x,dict) else x]=s
def tile(path,boxes,lab,h=420):
    im=Image.open(path).convert('L'); im=ImageOps.autocontrast(im); r=h/im.height; im=im.resize((int(im.width*r),h)).convert('RGB'); d=ImageDraw.Draw(im)
    for b in boxes: d.rectangle([b[0]*r,b[1]*r,b[2]*r,b[3]*r],outline=(255,0,0),width=2)
    d.text((4,4),lab,fill=(255,255,0)); return im
def foglio(tiles,nome):
    W=sum(t.width for t in tiles[:6]); rows=[tiles[i:i+6] for i in range(0,len(tiles),6)]
    G=Image.new('RGB',(max(sum(t.width for t in r) for r in rows),420*len(rows)))
    for j,r in enumerate(rows):
        x=0
        for t in r: G.paste(t,(x,420*j)); x+=t.width
    G.save(f'{OUT}/{nome}.png'); print(nome,G.size)
# scafoide
T=[]
for st in ['0100_0333148879_01_WRI-L1_F016','0100_0333148913_01_WRI-L2_F016','0428_0485523347_01_WRI-R1_F016','0428_0485523375_01_WRI-R2_F016','0631_1249198906_01_WRI-L1_M013','0631_1249199033_02_WRI-L2_M013']:
    c=[x for x in casi if st in x['file']]; b=c[0]['box'] if c else []; sp=split.get(c[0]['file'],'?') if c else 'non in casi'
    T.append(tile(f'/Volumes/Disco_dati/_fratture/grezzi/estratti/{st}.png',b,st[:4]+' '+st[-7:]+' '+sp))
foglio(T,'scafoide')
# FracAtlas anca
A='/Volumes/Caloggero/_nuovi_grezzi/fracatlas/FracAtlas'; co=json.load(open(f'{A}/Annotations/COCO JSON/COCO_fracture_masks.json'))
idn={i['id']:i['file_name'] for i in co['images']}; bb={}
for a in co['annotations']: x,y,w,h=a['bbox']; bb.setdefault(idn[a['image_id']],[]).append([x,y,x+w,y+h])
ids=['IMG0001577.jpg','IMG0001578.jpg','IMG0001730.jpg','IMG0001774.jpg','IMG0001916.jpg','IMG0002180.jpg','IMG0002318.jpg','IMG0002319.jpg','IMG0002337.jpg','IMG0002447.jpg','IMG0002456.jpg','IMG0002462.jpg','IMG0002478.jpg']
T=[]
for i in ids:
    sp=split.get(f'img/fracatlas/{i}','?')
    T.append(tile(f'{A}/images/Fractured/{i}',bb.get(i,[]),i[3:10]+' '+sp))
foglio(T,'fracatlas_anca')
