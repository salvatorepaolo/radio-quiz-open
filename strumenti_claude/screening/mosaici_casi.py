# mosaici_casi.py: 4 proiezioni di ogni caso caso-scr (dai DICOM del sito), con griglia in pixel dell'immagine ogni 250 px
import json,glob,pydicom,numpy as np,sys,os
from PIL import Image,ImageDraw
from multiprocessing import Pool
CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'; out='/Volumes/Caloggero/_viste/screening/casi/'; os.makedirs(out,exist_ok=True)
def uno(cid):
    c=json.load(open(CF+cid+'/caso.json')); S=json.load(open(CF+cid+'/serie.json')); ims=[]
    for s in S:
        a=pydicom.dcmread(CF+cid+'/'+s['files'][0]).pixel_array; im=Image.fromarray(a).convert('RGB'); dr=ImageDraw.Draw(im)
        for y in range(0,im.height,250): dr.line([0,y,25,y],fill=(0,255,255),width=3); dr.text((30,y),str(y),fill=(0,255,255))
        for x in range(0,im.width,250): dr.line([x,0,x,25],fill=(255,0,255),width=3); dr.text((x,30),str(x),fill=(255,0,255))
        im=im.resize((int(im.width*700/im.height),700)); ImageDraw.Draw(im).text((40,60),s['descrizione'][:6],fill=(255,255,0)); ims.append(im)
    W=max(ims[0].width+ims[1].width,ims[2].width+ims[3].width)+10; M=Image.new('RGB',(W,1430))
    M.paste(ims[0],(0,20)); M.paste(ims[1],(ims[0].width+10,20)); M.paste(ims[2],(0,730)); M.paste(ims[3],(ims[2].width+10,730))
    ImageDraw.Draw(M).text((3,3),f"{cid} {c['screening']['classe']} {c['titolo_interno'][:120]}",fill=(255,255,0))
    M.save(out+cid+'.png')
if __name__=='__main__':
    with Pool(6) as p: p.map(uno,[f'caso-scr-{i:03d}' for i in range(1,29)])
    print('ok')
