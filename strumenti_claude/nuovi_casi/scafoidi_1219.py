import csv, zipfile, os, numpy as np, re
from PIL import Image, ImageDraw
OUT=os.path.expanduser('~/Documents/Caloggero/_revisione/1219'); E='/Volumes/Disco_dati/_fratture/grezzi/estratti/'
r=list(csv.DictReader(open('/Volumes/Caloggero/_tcia_grezzi/grazpedwri/dataset.csv',encoding='utf-8-sig')))
z=zipfile.ZipFile('/Volumes/Disco_dati/_fratture/grezzi/f_34268819.zip')
c=[x for x in r if x['ao_classification'].startswith('72') and x['fracture_visible']=='1' and x['projection']=='1' and not x['metal'] and not x['cast']]
print(len(c)); T=[]
for x in c[:24]:
    s=x['filestem']; xml=z.read(f'pascalvoc/{s}.xml').decode()
    boxes=[]
    for o in re.findall(r'<object>(.*?)</object>',xml,re.S):
        if 'fracture' in o:
            g=lambda k: int(float(re.search(f'<{k}>\\s*([0-9.]+)\\s*</{k}>',o).group(1))); boxes.append((g('xmin'),g('ymin'),g('xmax'),g('ymax')))
    if not boxes or not os.path.exists(E+s+'.png'): continue
    a=np.array(Image.open(E+s+'.png')).astype(float); b=boxes[0]; cx,cy=(b[0]+b[2])//2,(b[1]+b[3])//2; h=110
    cr=a[max(0,cy-h):cy+h,max(0,cx-h):cx+h]; lo,hi=np.percentile(cr,[2,99.8]); im=Image.fromarray((np.clip((cr-lo)/(hi-lo),0,1)*255).astype(np.uint8)).resize((300,300))
    ImageDraw.Draw(im).text((3,3),f"{s[:4]} {x['age']}{x['gender']} {x['ao_classification']}",fill=255); T.append(im)
G=Image.new('L',(300*6,300*((len(T)+5)//6)))
for i,t in enumerate(T): G.paste(t,((i%6)*300,(i//6)*300))
G.save(f'{OUT}/scafoidi.png'); print(len(T))
