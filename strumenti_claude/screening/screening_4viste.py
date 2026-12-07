# screening_4viste.py (6/12/2026): casi «caso-scr-NNN» della sezione «Screening mammografico», esami bilaterali in 4 proiezioni
# (richiesta dell'utente: entrambe le mammelle, RCC LCC RMLO LMLO). Scelta dell'utente sulle fonti: esami normali da
# EA1141 (ECOG-ACRIN, TCIA, CC BY 4.0: screening con tomosintesi BI-RADS 1-2 e nessun tumore a 12 mesi; mammografia 2D
# dello stesso esame) e tumori da CMMD (TCIA, CC BY 4.0: donne con mammografia bilaterale e tumore in una mammella).
# Armonizzazione delle due fonti: pixel 0,094 mm, 8 bit con lo stesso stiramento (percentili dentro la mammella), tutto
# ciò che sta fuori dalla mammella annerito (marcatori del capezzolo staccati, etichette impresse). Gira sul Mac
# (~/.radioquiz-ia/venv: pydicom, scipy). Numerazione casuale con seme fisso.
import os,sys,json,glob,csv,random,datetime,numpy as np
import pydicom
from pydicom.dataset import Dataset,FileMetaDataset
from pydicom.uid import generate_uid,ExplicitVRLittleEndian
from PIL import Image
from scipy import ndimage
R='/Volumes/Caloggero'; G=R+'/_tcia_grezzi'; G2='/Volumes/Disco_dati/_tcia_grezzi_screening';   # 6/12 sera: i grezzi nuovi su Disco_dati (Caloggero pieno)
CF=R+'/piattaforma-quiz/casi-free/'
MG='1.2.840.10008.5.1.4.1.1.1.2'; PX=0.094
VISTE=['RCC','LCC','RMLO','LMLO']
# tumori CMMD scelti dopo la lettura delle immagini (lesione visibile; D2-0199 sottile)
CMMD=['D2-0556','D2-0117','D2-0275','D2-0558','D2-0554','D2-0499','D2-0340','D2-0651','D2-0539','D2-0199']
SOTTILI={'D2-0199','D2-0340','D2-0539'}
# 6/12/2026 sera, «aggiungi altri casi per lo screening mammo»: altri 14 tumori CMMD scelti leggendo le immagini
# (_viste/screening/candidati): reperto visibile in almeno una proiezione; D2-0002 e D2-0121 con microcalcificazioni
CMMD2=['D2-0002','D2-0121','D2-0123','D2-0135','D2-0186','D2-0225','D2-0293','D2-0298','D2-0339','D2-0349','D2-0427','D2-0584','D2-0725','D2-0727']
TIPO={'mass':'Massa o asimmetria','calcification':'Microcalcificazioni','both':'Massa con microcalcificazioni'}
NOME={'R':'destra','L':'sinistra'}
def immagini_cmmd(pz):
    D={}
    for f in glob.glob(f'{G}/cmmd_scr/{pz}/*.dcm')+glob.glob(f'{G2}/cmmd/dicom/{pz}/**/*.dcm',recursive=True):
        d=pydicom.dcmread(f)
        if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': continue   # 7/12: solo FOR PRESENTATION
        D[d.ImageLaterality+('MLO' if 'F' in ''.join(d.PatientOrientation) else 'CC')]=(d.pixel_array.astype(np.float32),list(d.PatientOrientation),float(d.PixelSpacing[0]) if 'PixelSpacing' in d else PX)
    return D
def immagini_ea(pid):
    D={}
    for f in glob.glob(f'{G}/ea1141/dicom/{pid}/*/*.dcm')+glob.glob(f'{G2}/ea1141/dicom/{pid}/*/*.dcm'):
        d=pydicom.dcmread(f,stop_before_pixels=True); k=str(getattr(d,'SeriesDescription','')).replace(' ','')
        if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': continue   # 7/12: solo FOR PRESENTATION (regola dell'utente)
        if k in VISTE and k not in D:
            d=pydicom.dcmread(f); a=d.pixel_array.astype(np.float32)
            if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
            D[k]=(a,list(d.PatientOrientation),float(d.ImagerPixelSpacing[0]))
    return D
def armonizza(a,sp,marcatori=False):   # marcatori=True lasciava buchi neri al capezzolo (CMMD): non usato
    if abs(sp-PX)>0.005:
        h,w=a.shape; s=sp/PX; a=np.array(Image.fromarray(a).resize((max(1,round(w*s)),max(1,round(h*s))),Image.LANCZOS))
    # mammella: componente connessa più grande sopra una soglia bassa (lo sfondo è quasi nero); fuori tutto a zero
    sm=ndimage.uniform_filter(a,15); t=max(4.0,0.04*float(np.percentile(sm,99)))
    lab,n=ndimage.label(sm>t)
    big=1+int(np.argmax(ndimage.sum(np.ones_like(sm),lab,range(1,n+1)))) if n else 0
    m=ndimage.binary_fill_holes(lab==big) if n else sm>t
    if marcatori:
        # CMMD: marcatori metallici del capezzolo (dischi saturi di circa 5-10 mm sul bordo cutaneo): si tolgono
        hi=a>=np.percentile(a[m],99.97)*0.98; l2,n2=ndimage.label(ndimage.binary_closing(hi,iterations=3))
        bordo=m & ~ndimage.binary_erosion(m,iterations=60)
        for i in range(1,n2+1):
            z=l2==i; area=int(z.sum())
            if 600<area<60000 and (z & bordo).any():
                zz=ndimage.binary_dilation(z,iterations=12); a[zz]=0; m[zz & ~ndimage.binary_erosion(m,iterations=40)]=False
    m=ndimage.binary_dilation(m,iterations=8)
    v=a[m]; lo,hi=np.percentile(v,[0.5,99.9])
    b=np.clip((a-lo)/(hi-lo)*240+10,0,255); b[~m]=0
    return b.astype(np.uint8)
def scrivi(a,out,cid,study,series,sn,vista,po,eta,fonte):
    fm=FileMetaDataset(); sop=generate_uid(prefix=None)
    fm.MediaStorageSOPClassUID=MG; fm.MediaStorageSOPInstanceUID=sop; fm.TransferSyntaxUID=ExplicitVRLittleEndian; fm.ImplementationClassUID=generate_uid(prefix=None)
    d=Dataset(); d.file_meta=fm
    d.SOPClassUID=MG; d.SOPInstanceUID=sop; d.ImageType=['DERIVED','PRIMARY']; d.Modality='MG'; d.PresentationIntentType='FOR PRESENTATION'
    d.StudyDescription='Screening mammografico bilaterale'; d.SeriesDescription=vista
    d.PatientName=f'ANONIMO^{cid}'; d.PatientID=cid; d.PatientSex='F'; d.PatientAge=f'{eta:03d}Y'; d.PatientIdentityRemoved='YES'
    d.DeidentificationMethod=f'{fonte} (TCIA) anonimizzata alla fonte'; d.BodyPartExamined='BREAST'
    d.ViewPosition=vista[1:]; d.ImageLaterality=vista[0]; d.PatientOrientation=po
    d.StudyInstanceUID=study; d.SeriesInstanceUID=series; d.SeriesNumber=sn; d.InstanceNumber=1
    d.DerivationDescription=f'Mammografia della collezione {fonte} (TCIA, CC BY 4.0): pixel ricampionato a 0,094 mm, 8 bit, area fuori dalla mammella annerita'
    d.BurnedInAnnotation='NO'; d.SamplesPerPixel=1; d.PhotometricInterpretation='MONOCHROME2'; d.PixelRepresentation=0
    d.BitsAllocated=8; d.BitsStored=8; d.HighBit=7; d.Rows,d.Columns=a.shape; d.PixelSpacing=[PX,PX]; d.ImagerPixelSpacing=[PX,PX]
    d.WindowCenter='128'; d.WindowWidth='256'; d.RescaleIntercept='0'; d.RescaleSlope='1'; d.RescaleType='US'
    d.PixelData=a.tobytes(); d.save_as(out,enforce_file_format=True)
def O(t,c,tipo,s,nota=''): return {"testo":t,"corretta":c,"tipo":tipo,"sezione":s,"nota":nota}
POS="Positivo: richiamo per approfondimento di secondo livello"
NEG="Negativo: nessun reperto da approfondire, nuovo invito al prossimo round (2 anni)"
INC="Incerto: reperto dubbio da discutere (terzo lettore o consenso)"
LATI=['Mammella destra','Mammella sinistra','Entrambe le mammelle','Nessuna mammella (esame negativo)']
REPERTI=['Nessun reperto da segnalare (esame negativo)','Massa o asimmetria','Microcalcificazioni','Massa con microcalcificazioni','Distorsione architetturale']
CIT={'CMMD':"Cui C., Li L., Cai H., Fan Z., Zhang L., Dan T., Li J., Wang J. (2021). The Chinese Mammography Database (CMMD): An online mammography database with biopsy confirmed types for machine diagnosis of breast. The Cancer Imaging Archive. doi:10.7937/tcia.eqde-4b16",
     'EA1141':"Comstock C.E., Gatsonis C., Newstead G.M. et al. (2020). Comparison of abbreviated breast MRI vs digital breast tomosynthesis for breast cancer detection among women with dense breasts undergoing screening. JAMA 323(8):746-756. Dati: ECOG-ACRIN EA1141, The Cancer Imaging Archive, doi:10.7937/2BAS-HR33, CC BY 4.0."}
FONTE={'CMMD':dict(archivio="The Cancer Imaging Archive (TCIA)",collezione="CMMD (Chinese Mammography Database)",doi="10.7937/tcia.eqde-4b16",url="https://www.cancerimagingarchive.net/collection/cmmd/"),
       'EA1141':dict(archivio="The Cancer Imaging Archive (TCIA)",collezione="EA1141 (ECOG-ACRIN, screening di donne con mammelle dense)",doi="10.7937/2BAS-HR33",url="https://www.cancerimagingarchive.net/collection/ea1141/")}
def caso(cid,x):
    base=CF+cid; os.makedirs(base+'/serie',exist_ok=True)
    if 'solo' in os.environ and cid not in os.environ['solo'].split(','): return
    D=immagini_cmmd(x['pz']) if x['fonte']=='CMMD' else immagini_ea(x['pz'])
    assert set(D)==set(VISTE),(x['pz'],list(D))
    study=generate_uid(prefix=None); S=[]
    for n,v in enumerate(VISTE,1):
        a,po,sp=D[v]; b=armonizza(a,sp); nome=f's{n}_{n:04d}_{v}'; os.makedirs(f'{base}/serie/{nome}',exist_ok=True)
        f=f'serie/{nome}/img_{n:05d}_00000.dcm'; scrivi(b,f'{base}/{f}',cid,study,generate_uid(prefix=None),n,v,po,x['eta'],x['fonte'])
        S.append({'descrizione':f"{v} (mammella {NOME[v[0]]}, {v[1:]})",'numero':n,'files':[f],'data':'','eta':x['eta']})
    json.dump(S,open(base+'/serie.json','w'),ensure_ascii=False,indent=1)
    ca=x['classe']=='cancro'; lt=x.get('lato'); nl=NOME.get(lt,''); atteso=TIPO.get(x.get('abn')) if ca else None
    opz=[O(POS,ca,'principale' if ca else 'distrattore',0,'Reperto da approfondire al secondo livello.' if ca else 'Esame senza reperti da approfondire: il richiamo sarebbe un falso positivo (ansia, esami in più, costi).'),
         O(NEG,not ca,'principale' if not ca else 'distrattore',0,'Nessun reperto richiedeva approfondimenti: è la risposta giusta per la grande maggioranza delle donne esaminate.' if not ca else 'Era un tumore: un esito negativo è un falso negativo, l\'errore più grave del primo livello.'),
         O(INC,False,'distrattore',0,'«Incerto» rimanda la decisione: in un programma l\'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche della sessione conta come richiamo. '
            +('Qui il reperto andava richiamato con decisione: la risposta attesa era «positivo».' if ca else 'Qui non c\'era niente da approfondire: la risposta attesa era «negativo».'))]
    lato_ok=f'Mammella {nl}' if ca else LATI[3]
    opz+=[O(l,l==lato_ok,'secondario' if l==lato_ok else 'distrattore',1) for l in LATI]
    rep_ok=atteso if ca else REPERTI[0]
    opz+=[O(r,r==rep_ok,'secondario' if r==rep_ok else 'distrattore',2) for r in REPERTI]
    if ca:
        t={'mass':"Una massa, o un'asimmetria che si ritrova nelle due proiezioni e non ha un corrispondente nell'altra mammella, va richiamata se non ha l'aspetto tipico di un reperto benigno: margini spiculati, indistinti o microlobulati aumentano il sospetto.",
           'calcification':"Le microcalcificazioni si cercano con lo zoom e la lente: un gruppo di calcificazioni fini, di forma e dimensioni diverse (pleomorfe), o disposte lungo un dotto va richiamato.",
           'both':"Una massa con microcalcificazioni al suo interno o intorno è un reperto da richiamare: le calcificazioni associate a una massa aumentano il sospetto."}[x['abn']]
        spieg=(f"Nella mammella {nl} c'è un carcinoma confermato con la biopsia ({atteso.lower()}); nell'altra mammella la collezione non segnala lesioni. Al primo livello la risposta giusta è «positivo»: la natura del reperto si chiarisce al secondo livello.\n{t}\n"
               "Il confronto tra le due mammelle nella stessa proiezione (RCC con LCC, RMLO con LMLO) è il modo più rapido per accorgersi di una massa o di un'asimmetria."
               + (f"\nSottotipo molecolare: {x['sub']}." if x.get('sub') else ''))
        tit_int=f"Screening: carcinoma della mammella {nl}, {atteso.lower()} (CMMD {x['pz']}{', ' + x['sub'] if x.get('sub') else ''})"
        esito={"tipo":"istologia","testo":f"Carcinoma della mammella {nl} confermato con la biopsia ({atteso.lower()}; dati clinici CMMD); nell'altra mammella nessuna lesione segnalata."}
    else:
        spieg=("Esame negativo: nello studio EA1141 la tomosintesi di screening di questa donna è stata classificata BI-RADS 1 o 2 e nei 12 mesi successivi non è stato diagnosticato alcun tumore. Al primo livello la risposta giusta è «negativo».\n"
               "Le mammelle sono dense (criterio di ingresso dello studio): il tessuto fibroghiandolare abbondante e disomogeneo non è di per sé un reperto. Un'«opacità» vista in una sola proiezione, che si confonde con il tessuto intorno e ha un corrispondente simile nell'altra mammella, è quasi sempre tessuto normale.\n"
               "Ogni richiamo inutile è un falso positivo: la specificità del lettore pesa quanto la sensibilità.")
        tit_int=f"Screening: esame negativo, mammelle dense (EA1141 {x['pz']}: BI-RADS {x.get('br','1-2')} alla tomosintesi, nessun tumore a 12 mesi)"
        esito={"tipo":"follow-up","testo":"Nessun tumore nei 12 mesi successivi (EA1141); tomosintesi di screening BI-RADS 1-2. Mammelle dense."}
    c={"id":cid,"visibile":False,"aggiornato":datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
       "titolo":f"Screening: donna di {x['eta']} anni","titolo_interno":tit_int,"distretto":"Mammella","quesito":"screening mammografico","modalita":"Mammografia",
       "difficolta":"Avanzato" if x['pz'] in SOTTILI else 'Intermedio',
       "anamnesi":f"Donna di {x['eta']} anni invitata al programma di screening mammografico. Mammografia bilaterale in 4 proiezioni (RCC, LCC, RMLO, LMLO). Nessun esame precedente per il confronto.",
       "domanda":"Lettura di primo livello: positivo, negativo o incerto? Se non è negativo, indica la mammella e il tipo di reperto.",
       "sezioni":[{"nome":"Esito","domanda":"Esito della lettura di primo livello","singola":True},
                  {"nome":"Mammella","domanda":"Se positivo o incerto: in quale mammella? Se l'esame è negativo scegli «Nessuna».","singola":True},
                  {"nome":"Reperto","domanda":"Se positivo o incerto: che reperto hai visto? Se l'esame è negativo scegli «Nessun reperto».","singola":True}],
       "opzioni":opz,"spiegazione":spieg,
       "regola":"Al primo livello si decide solo negativo o positivo (richiamo): confronta le due mammelle e richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.",
       "esito_clinico":esito,
       "screening":{"mammelle":["dx","sn"],"classe":x['classe'],"lesioni":([{"lato":'dx' if lt=='R' else 'sn',"tipo":atteso,"sede":f"Mammella {nl}"}] if ca else []),"fonte":f"{x['fonte']} {x['pz']}"},
       "fonte":{**FONTE[x['fonte']],"soggetto":x['pz'],"licenza":"CC BY 4.0","licenza_url":"https://creativecommons.org/licenses/by/4.0/","citazione":CIT[x['fonte']]},
       "disposizione":[0,1,2,3],"riquadri":4,"vista":{"serie":0,"idx":0,"zoom":1,"panX":0,"panY":0},
       "nota_docente":(f"Caso creato da Claude il 6/12/2026 per la sezione «Screening mammografico» (bozza, DA CONTROLLARE). Fonte {x['fonte']} {x['pz']}. "
          + (f"Tabella clinica CMMD: tumore {x['lato']}, {x['abn']}{', ' + x['sub'] if x.get('sub') else ''}; nessuna lesione nell'altra mammella. Lesione vista sulle immagini da Claude" + (" (sottile)." if x['pz'] in SOTTILI else ".") if ca
             else "EA1141: tomosintesi di screening BI-RADS 1-2, RM abbreviata BI-RADS 1-2, nessun tumore a 12 mesi. ")
          + " Le due fonti hanno apparecchi diversi (CMMD: tumori; EA1141: normali, mammelle dense): l'aspetto delle immagini può suggerire l'esito; armonizzati pixel, contrasto e area fuori dalla mammella.")}
    json.dump(c,open(base+'/caso.json','w'),ensure_ascii=False,indent=1)
if __name__=='__main__':
    sel=[]
    cm={x['pz']:x for x in json.load(open(G+'/cmmd_screening.json'))}
    import pandas as pd
    k=pd.read_excel(R+'/piattaforma-quiz/clinici/cmmd_clinical.xlsx')
    for pz in CMMD:
        r=k[k.ID1==pz].iloc[0]
        sel.append(dict(fonte='CMMD',pz=pz,classe='cancro',lato=r.LeftRight,abn=r.abnormality,eta=int(r.Age),sub=None if pd.isna(r.subtype) else r.subtype))
    for r in csv.DictReader(open(G+'/ea1141/selezione.csv')):
        if r['ruolo']=='normale': sel.append(dict(fonte='EA1141',pz=r['pid'],classe='normale',eta=int(float(r['age'])),br=r['tomo_birads_yr0']))
    random.seed(61206); random.shuffle(sel)
    if os.path.exists(G+'/screening_4viste.json'): sel=json.load(open(G+'/screening_4viste.json'))   # stessa numerazione
    # casi aggiunti: in coda (caso-scr-029…), in ordine casuale; i primi 28 restano com'erano
    nuovi=[]
    for pz in CMMD2:
        r=k[k.ID1==pz].iloc[0]
        nuovi.append(dict(fonte='CMMD',pz=pz,classe='cancro',lato=r.LeftRight,abn=r.abnormality,eta=int(r.Age),sub=None if pd.isna(r.subtype) else r.subtype))
    for r in csv.DictReader(open(G2+'/ea1141/selezione2.csv')):
        nuovi.append(dict(fonte='EA1141',pz=r['pid'],classe='normale',eta=int(float(r['age'])),br=str(int(float(r['tomo_birads'])))))
    gia={x['pz'] for x in sel}; nuovi=[x for x in nuovi if x['pz'] not in gia]; random.seed(61207); random.shuffle(nuovi); sel+=nuovi
    json.dump(sel,open(G+'/screening_4viste.json','w'),indent=1)
    from multiprocessing import Pool
    with Pool(4) as p: p.starmap(caso,[(f'caso-scr-{i:03d}',x) for i,x in enumerate(sel,1)])
    print('ok',len(sel))
