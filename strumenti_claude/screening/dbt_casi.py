# dbt_casi.py (6/12/2026): casi «caso-scr-NNN» dello screening mammografico dai volumi preparati da dbt_prepara.py
# Ogni caso: una mammella in CC e MLO (un esame bilaterale), strati di circa 3 mm a 8 bit in DICOM MG «For Presentation» non compressi
# (la pubblicazione li comprime con brotli), caso.json con domande di primo livello (esito, sede) e campo «screening».
# Numerazione casuale (seme fisso): l'id non deve suggerire l'esito. Uso: dbt_casi.py [solo_lesioni_png]
import os,sys,json,csv,random,collections,numpy as np,datetime
import pydicom
from pydicom.dataset import Dataset,FileMetaDataset
from pydicom.uid import generate_uid,ExplicitVRLittleEndian
from PIL import Image,ImageDraw
H=os.environ.get('RQ_RADICE',os.path.expanduser('~/mnt/Volumes--Caloggero'))
B=H+'/_tcia_grezzi/bcs_dbt'; P=B+'/prep'; CF=H+'/piattaforma-quiz/casi-free/'
P2=os.path.expanduser(os.environ.get('DBT_PREP2','~/tmp-rq/bcs_dbt_prep'))   # parte dei volumi preparati sul disco interno (disco esterno pieno)
def pp(st,v,ext): f=f'{P}/{st}_{v}.{ext}'; return f if os.path.exists(f) else f'{P2}/{st}_{v}.{ext}'
# 6/12 sera, scelta dell'utente («meno casi, più leggeri»): 24 esami, 8 bit, strati di circa 3 mm
SCELTI=['DBT-S01986','DBT-S00852','DBT-S04109','DBT-S04216','DBT-S01170','DBT-S02864','DBT-S02941','DBT-S03078','DBT-S01731','DBT-S04115','DBT-S01233','DBT-S03894']
LO8,HI8=200.0,1000.0   # 8 bit: valori 200-1000 (finestra della collezione 256-768) su 0-255
def a8(v): return np.clip(np.round((v.astype(np.float32)-LO8)/(HI8-LO8)*255),0,255).astype(np.uint8)
def tre_mm(v):
    # da strati di 2 mm a strati di circa 3 mm: ogni 2 strati da 3 mm = 3 strati da 2 mm (pesi 2:1 e 1:2)
    v=v.astype(np.float32); out=[]
    for j in range(0,v.shape[0]-1,3):
        out.append((2*v[j]+v[j+1])/3)
        if j+2<v.shape[0]: out.append((v[j+1]+2*v[j+2])/3)
    return np.stack(out)
def img3(slice1mm,n): return min(int(slice1mm)//3,n-1)
MG='1.2.840.10008.5.1.4.1.1.1.2'; PX=0.1   # pixel originale circa 0,1 mm (non riportato nei file); dopo la media 2x2 circa 0,2 mm
sel=json.load(open(B+'/selezione.json'))
sel=[x for x in sel if x['study'] in SCELTI]+[x for x in sel if x['cls']=='Normal'][:12]
box=collections.defaultdict(list)
for r in csv.DictReader(open(B+'/BCS-DBT-boxes-train-v2.csv')): box[(r['StudyUID'],r['View'])].append(r)
random.seed(61206); ordine=list(range(len(sel))); random.shuffle(ordine)
LATO={'r':'dx','l':'sn'}; NOME={'dx':'destra','sn':'sinistra'}
def info(st,v): return json.load(open(pp(st,v,'json')))
def boxes_prep(st,v):
    I=info(st,v); r0,r1,c0,c1=I['ritaglio']; out=[]
    for b in box[(st,v)]:
        x,y,w,h=int(b['X']),int(b['Y']),int(b['Width']),int(b['Height'])
        out.append(dict(x=(x-c0)/2,y=(y-r0)/2,w=w/2,h=h/2,img=img3(b['Slice'],len(range(0,I['shape'][0]-1,3))+len(range(2,I['shape'][0],3))),slice=int(b['Slice']),ad=b['AD']=='1',orig=[x,y,w,h]))
    return out
def sede(st,side):
    # sede dai box: in CC l'alto è laterale, in MLO l'alto è superiore (orientamento corretto come duke-dbt-data);
    # scostamento verticale dalla riga del capezzolo, in mm (pixel preparati circa 0,2 mm)
    res=[]
    bc=boxes_prep(st,side+'cc'); bm=boxes_prep(st,side+'mlo')
    if not bc or not bm: return None,None
    Ic=info(st,side+'cc'); Im=info(st,side+'mlo')
    c=bc[0]; m=bm[0]
    dyc=((c['y']+c['h']/2)-Ic['capezzolo'][0])*2*PX; dym=((m['y']+m['h']/2)-Im['capezzolo'][0])*2*PX
    dep=abs((c['x']+c['w']/2)-Ic['capezzolo'][1])*2*PX
    if abs(dyc)<10 and abs(dym)<10 and dep<40: q='Regione retroareolare (dietro il capezzolo)'
    else: q={(True,True):'Quadrante supero-esterno (QSE)',(True,False):'Quadrante supero-interno (QSI)',(False,True):'Quadrante infero-esterno (QIE)',(False,False):'Quadrante infero-interno (QII)'}[(dym<0,dyc<0)]
    return q,dict(dy_cc_mm=round(dyc,1),dy_mlo_mm=round(dym,1),prof_cc_mm=round(dep,1),diam_mm=round(max(c['w'],c['h'])*2*PX,1))
def png_lesioni():
    os.makedirs(B+'/rev',exist_ok=True)
    for x in sel:
        if x['cls']=='Normal': continue
        for v in x['views']:
            I=info(x['study'],v); vol=tre_mm(np.load(pp(x['study'],v,'npz'))['v'])
            for k,b in enumerate(boxes_prep(x['study'],v)):
                a=vol[b['img']].astype(np.float32); lo,hi=I['wc']-I['ww']/2,I['wc']+I['ww']/2
                im=Image.fromarray(np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8)).convert('RGB'); d=ImageDraw.Draw(im)
                d.rectangle([b['x'],b['y'],b['x']+b['w'],b['y']+b['h']],outline=(255,220,0),width=3)
                cy,cx=I['capezzolo']; d.ellipse([cx-8,cy-8,cx+8,cy+8],outline=(0,200,255),width=3); d.line([0,cy,im.width,cy],fill=(0,120,255),width=1)
                im.thumbnail((520,520)); im.save(f"{B}/rev/{x['cls'][0]}_{x['study']}_{v}_{k}.png")
def dcm(a,out,cid,study,series,sn,inst,descr,vista,lat,po,wc,ww,deriv):
    fm=FileMetaDataset(); sop=generate_uid(prefix=None)
    fm.MediaStorageSOPClassUID=MG; fm.MediaStorageSOPInstanceUID=sop; fm.TransferSyntaxUID=ExplicitVRLittleEndian; fm.ImplementationClassUID=generate_uid(prefix=None)
    d=Dataset(); d.file_meta=fm
    d.SOPClassUID=MG; d.SOPInstanceUID=sop; d.ImageType=['DERIVED','SECONDARY','TOMOSYNTHESIS']; d.Modality='MG'; d.PresentationIntentType='FOR PRESENTATION'
    d.StudyDescription='Screening mammografico: tomosintesi'; d.SeriesDescription=descr
    d.PatientName=f'ANONIMO^{cid}'; d.PatientID=cid; d.PatientSex='F'; d.PatientIdentityRemoved='YES'
    d.DeidentificationMethod='BCS-DBT (TCIA) anonimizzata alla fonte'
    d.BodyPartExamined='BREAST'; d.ViewPosition=vista; d.ImageLaterality=lat; d.Laterality=lat; d.PatientOrientation=po
    d.StudyInstanceUID=study; d.SeriesInstanceUID=series; d.SeriesNumber=sn; d.InstanceNumber=inst
    d.Manufacturer='HOLOGIC, Inc.'; d.SliceThickness='3'
    d.DerivationDescription=deriv[:1024]; d.ImageComments=deriv[:10240]; d.BurnedInAnnotation='NO'
    d.SamplesPerPixel=1; d.PhotometricInterpretation='MONOCHROME2'; d.PixelRepresentation=0
    d.BitsAllocated=8; d.BitsStored=8; d.HighBit=7; d.Rows,d.Columns=a.shape
    d.PixelSpacing=[2*PX,2*PX]; d.ImagerPixelSpacing=[2*PX,2*PX]
    d.WindowCenter=f'{wc:.0f}'; d.WindowWidth=f'{ww:.0f}'; d.RescaleIntercept='0'; d.RescaleSlope='1'; d.RescaleType='US'
    d.PixelData=np.ascontiguousarray(a,dtype=np.uint8).tobytes()
    d.save_as(out,enforce_file_format=True)
DERIV='Tomosintesi della collezione BCS-DBT (TCIA, CC BY-NC 4.0). Strati di circa 3 mm (medie pesate di strati da 1 mm), pixel di circa 0,2 mm (media 2x2), 8 bit (valori 200-1000), ritaglio dell aria intorno alla mammella; orientamento corretto come duke-dbt-data. Non e il DICOM originale.'
def O(t,c,tipo,s,nota=''): return {"testo":t,"corretta":c,"tipo":tipo,"sezione":s,"nota":nota}
NEG="Negativo: nessun reperto da approfondire, nuovo invito al prossimo round (2 anni)"
RIC="Richiamo per approfondimento di secondo livello"
SEDI=['Quadrante supero-esterno (QSE)','Quadrante supero-interno (QSI)','Quadrante infero-esterno (QIE)','Quadrante infero-interno (QII)','Regione retroareolare (dietro il capezzolo)']
NESSUNO='Nessun reperto da segnalare (esame negativo)'
CIT="Buda M., Saha A., Walsh R., Ghate S., Li N., Swiecicki A., Lo J.Y., Yang J., Mazurowski M.A. (2020). Breast Cancer Screening – Digital Breast Tomosynthesis (BCS-DBT), versione 5. The Cancer Imaging Archive. doi:10.7937/E4WT-CD02. Articolo: Buda M. et al. A data set and deep learning algorithm for the detection of masses and architectural distortions in digital breast tomosynthesis images. JAMA Netw Open 2021;4(8):e2119100. Licenza CC BY-NC 4.0: usato solo sul sito gratuito, senza scopo commerciale."
def crea(num,x,rev):
    cid=f'caso-scr-{num:03d}'; base=CF+cid
    if os.path.exists(base+'/caso.json') and '--forza' not in sys.argv: return cid,None
    os.makedirs(base+'/serie',exist_ok=True)
    st=x['study']; views=x['views']; bil=len(views)==4
    lati=sorted({LATO[v[0]] for v in views},key=lambda z:['dx','sn'].index(z))
    study=generate_uid(prefix=None); S=[]; lesioni=[]
    for n,v in enumerate(views,1):
        I=info(st,v); vol=a8(tre_mm(np.load(pp(st,v,'npz'))['v'])); lat='R' if v[0]=='r' else 'L'; vp='CC' if 'cc' in v else 'MLO'
        po=(['P','L'] if vp=='CC' else ['P','FL']) if lat=='R' else (['A','R'] if vp=='CC' else ['A','FR'])
        nome=f"s{n}_{n:04d}_DBT_{lat}{vp}"; os.makedirs(f'{base}/serie/{nome}',exist_ok=True); su=generate_uid(prefix=None); files=[]
        descr=f"Tomosintesi {lat}{vp} ({'mammella destra' if lat=='R' else 'mammella sinistra'}, {vp}), strati di 3 mm"
        for k in range(vol.shape[0]):
            f=f'serie/{nome}/img_{n:05d}_{k:05d}.dcm'; dcm(vol[k],f'{base}/{f}',cid,study,su,n,k+1,descr,vp,lat,po,(I['wc']-LO8)/(HI8-LO8)*255,I['ww']/(HI8-LO8)*255,DERIV); files.append(f)
        S.append({'descrizione':descr,'numero':n,'files':files,'data':'','eta':''})
        if x['cls']!='Normal':
            for b in boxes_prep(st,v): lesioni.append(dict(lato=LATO[v[0]],vista=vp,serie=n-1,img=b['img'],x=round(b['x'],1),y=round(b['y'],1),w=round(b['w'],1),h=round(b['h'],1),**({'distorsione':True} if b['ad'] else {})))
    json.dump(S,open(base+'/serie.json','w'),ensure_ascii=False,indent=1)
    classe={'Normal':'normale','Benign':'benigno','Cancer':'cancro'}[x['cls']]
    sedi={}
    for l in lati:
        if classe!='normale':
            q,mis=sede(st,'r' if l=='dx' else 'l'); sedi[l]=(q,mis)
    for les in lesioni:
        if les['lato'] in sedi and sedi[les['lato']][0]: les['sede']=f"Mammella {NOME[les['lato']]}: {sedi[les['lato']][0]}"
    ad=any(l.get('distorsione') for l in lesioni)
    tit=f"Screening: tomosintesi {'bilaterale' if bil else 'della mammella '+NOME[lati[0]]}"
    lettura='entrambe le mammelle' if bil else f'la mammella {NOME[lati[0]]}'
    opz=[O(NEG,classe=='normale','principale' if classe=='normale' else 'distrattore',0,
            'Nessun reperto richiedeva approfondimenti: è la risposta giusta per la grande maggioranza delle donne esaminate.' if classe=='normale' else ('Era un tumore: un esito negativo è un falso negativo, il più grave errore del primo livello.' if classe=='cancro' else 'C\'era una lesione che è stata biopsiata (poi benigna): al primo livello andava richiamata.')),
         O(RIC,classe!='normale','principale' if classe!='normale' else 'distrattore',0,
            'Mammella senza reperti da approfondire: il richiamo sarebbe un falso positivo (ansia, esami in più, costi).' if classe=='normale' else 'Reperto da approfondire al secondo livello.')]
    if bil:
        corr={f"Mammella {NOME[l]}: {sedi[l][0]}" for l in lati if l in sedi and sedi[l][0]}
        cand=[f"Mammella {NOME[l]}: {q}" for l in lati for q in SEDI]
        dist=[c for c in cand if c not in corr]; random.Random(num).shuffle(dist)
        opz+= [O(c,True,'secondario',1) for c in sorted(corr)] + [O(c,False,'distrattore',1) for c in dist[:3]] + [O(NESSUNO,False,'distrattore',1)]
        sez1={"nome":"Sede","domanda":"Se richiami: dove sono i reperti? (più risposte possibili)"}
    else:
        q=sedi.get(lati[0],(None,))[0] if classe!='normale' else None
        opz+= [O(NESSUNO,classe=='normale','secondario' if classe=='normale' else 'distrattore',1)] + [O(s,s==q,'secondario' if s==q else 'distrattore',1) for s in SEDI]
        sez1={"nome":"Sede","domanda":"Se richiami: dove si trova il reperto? Se l'esame è negativo scegli «Nessun reperto».","singola":True}
    # vista della correzione: CC con il reperto (rettangolo dei radiologi della collezione), oppure strato centrale
    lc=[l for l in lesioni if l['vista']=='CC']
    if lc: L=lc[0]; vista={"serie":L['serie'],"idx":L['img'],"zoom":1,"panX":0,"panY":0,"segno":{"a":{"x":L['x'],"y":L['y']},"b":{"x":round(L['x']+L['w'],1),"y":round(L['y']+L['h'],1)}},"nota":f"Reperto segnato dai radiologi della collezione ({'distorsione architetturale' if L.get('distorsione') else 'lesione'}); si ritrova anche nella MLO"}
    else: vista={"serie":0,"idx":int(len(S[0]['files'])//2),"zoom":1,"panX":0,"panY":0}
    mis=[f"{NOME[l]}: {sedi[l][1]}" for l in sedi if sedi[l][1]]
    tipo_txt=('una distorsione architetturale' if ad else 'una lesione')
    if classe=='normale':
        spieg=(f"Esame classificato normale nella collezione: nessun reperto ha richiesto approfondimenti. Al primo livello la risposta giusta è «negativo» e la donna riceve il nuovo invito tra due anni.\n"
               "Nella tomosintesi molte «immagini» della mammografia 2D, nate dalla sovrapposizione del tessuto, si risolvono scorrendo gli strati: un'area che si dissolve da uno strato all'altro e che non si ritrova nell'altra proiezione non è un reperto.\n"
               "Ogni richiamo inutile è un falso positivo: la specificità del lettore pesa quanto la sensibilità.")
    else:
        spieg=(f"Nella collezione c'è {tipo_txt} {'in entrambe le mammelle' if bil else 'nella mammella '+NOME[lati[0]]}, segnata dai radiologi con un rettangolo{', confermata ' + ('maligna' if classe=='cancro' else 'benigna') + ' dalla biopsia'}. Al primo livello la risposta giusta è il richiamo: la natura della lesione si chiarisce al secondo livello.\n"
               + ("La distorsione architetturale (linee sottili che convergono verso un punto, senza una massa al centro) è il segno che la tomosintesi mostra meglio della mammografia 2D; senza un intervento chirurgico o un trauma noti va sempre approfondita.\n" if ad else "Una massa o un'asimmetria che si ritrova nelle due proiezioni, a una distanza simile dal capezzolo, è un reperto vero e va richiamata; i margini (spiculati, indistinti) aumentano il sospetto.\n")
               + ("Esito: carcinoma confermato con la biopsia (gruppo «cancer» della collezione)." if classe=='cancro' else "Esito: lesione benigna alla biopsia (gruppo «benign» della collezione). Il richiamo era comunque corretto: al primo livello non si può distinguere una lesione benigna da una maligna, e i richiami di lesioni benigne fanno parte del valore predittivo positivo del programma."))
    caso={"id":cid,"visibile":False,"aggiornato":datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
      "titolo":tit,
      "titolo_interno":f"Screening DBT: {({'normale':'normale','benigno':'lesione benigna (biopsia)','cancro':'carcinoma (biopsia)'})[classe]}{' con distorsione architetturale' if ad else ''}{'; ' + '; '.join(q for q,_ in sedi.values() if q) if sedi else ''} (BCS-DBT {x['pz']})",
      "distretto":"Mammella","quesito":"screening mammografico","modalita":"Mammografia","difficolta":"Intermedio",
      "anamnesi":f"Donna invitata al programma di screening mammografico. Tomosintesi (DBT) di {lettura} in proiezione cranio-caudale (CC) e medio-laterale obliqua (MLO), strati di circa 3 mm. Nessun esame precedente per il confronto; età non disponibile.",
      "domanda":"Lettura di primo livello: negativo o richiamo? Se richiami, indica dove si trova il reperto.",
      "sezioni":[{"nome":"Esito","domanda":"Esito della lettura di primo livello","singola":True},sez1],
      "opzioni":opz,"spiegazione":spieg,
      "regola":"Al primo livello si decide solo negativo o richiamo: richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.",
      "esito_clinico":{"tipo":"istologia" if classe!='normale' else 'altro',"testo":{'normale':'Esame classificato normale nella collezione BCS-DBT (nessun reperto da approfondire).','benigno':'Lesione benigna confermata con la biopsia (gruppo «benign» della collezione BCS-DBT).','cancro':'Carcinoma confermato con la biopsia (gruppo «cancer» della collezione BCS-DBT).'}[classe]},
      "screening":{"mammelle":lati,"classe":classe,"lesioni":lesioni,"fonte":f"BCS-DBT {x['pz']} {st}"},
      "fonte":{"archivio":"The Cancer Imaging Archive (TCIA)","collezione":"Breast Cancer Screening – Digital Breast Tomosynthesis (BCS-DBT)","soggetto":f"{x['pz']}, studio {st}, proiezioni {', '.join(v.upper() for v in views)}","doi":"10.7937/E4WT-CD02","licenza":"CC BY-NC 4.0 · licenza non commerciale","licenza_url":"https://creativecommons.org/licenses/by-nc/4.0/","citazione":CIT,"url":"https://www.cancerimagingarchive.net/collection/breast-cancer-screening-dbt/"},
      "disposizione":list(range(len(views))),"riquadri":len(views),"vista":vista,
      "nota_docente":(f"Caso creato da Claude il 6/12/2026 per la sezione «Screening mammografico» (bozza, DA CONTROLLARE). Gruppo nella collezione: {x['cls']} ({x['pz']}, {st}, {x['desc']}). "
        "Esito e rettangoli delle lesioni sono quelli della collezione (biopsia per benigni e tumori); la sede (quadrante) è calcolata da Claude dalla posizione del rettangolo rispetto alla riga del capezzolo (CC: alto = laterale; MLO: alto = superiore; in MLO l'obliquità rende la divisione superiore/inferiore approssimativa) e controllata sulle immagini. "
        f"Misure (mm, pixel circa 0,1 mm non dichiarato nei file): {'; '.join(mis) if mis else '—'}. Rettangoli originali (strato 1 mm, X, Y, larghezza, altezza): "
        + '; '.join(f"{v.upper()}: " + ', '.join(f"strato {b['slice']} {b['orig']}{' AD' if b['ad'] else ''}" for b in boxes_prep(st,v)) for v in views if boxes_prep(st,v))
        + ". Licenza CC BY-NC 4.0: solo sito gratuito (togli_casi_nc.py lo toglie dalla copia pubblica e dall'on premise).")}
    json.dump(caso,open(base+'/caso.json','w'),ensure_ascii=False,indent=1)
    return cid,(x['cls'],x['pz'],st,[s[0] for s in sedi.values()],mis)
if __name__=='__main__':
    if 'png' in sys.argv: png_lesioni(); print('png ok'); sys.exit()
    rep=[]
    for num,i in enumerate(ordine,1):
        cid,r=crea(num,sel[i],None); print(cid,r,flush=True)
