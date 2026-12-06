# cmmd_screening.py (6/12/2026): casi «caso-scr-NNN» della sezione «Screening mammografico» dalla collezione CMMD
# (TCIA, CC BY 4.0). Decisione dell'utente: solo mammografie 2D, niente tomosintesi. Unità di lettura: una mammella in
# CC e MLO. Lesioni: lato, tipo (massa, calcificazioni, entrambe) ed esito istologico dalla tabella clinica della
# collezione; mammelle sane: controlaterali di donne con mammografia bilaterale e lesione da un solo lato.
# Numerazione casuale (seme fisso): l'id non suggerisce l'esito. Selezione in _tcia_grezzi/cmmd_screening.json.
import os,sys,json,glob,random,datetime,numpy as np
import pydicom
from pydicom.dataset import Dataset,FileMetaDataset
from pydicom.uid import generate_uid,ExplicitVRLittleEndian
H=os.path.expanduser('~/mnt/Volumes--Caloggero'); G=H+'/_tcia_grezzi'; CF=H+'/piattaforma-quiz/casi-free/'
MG='1.2.840.10008.5.1.4.1.1.1.2'
sel=json.load(open(G+'/cmmd_screening.json')); random.seed(61206); ordine=list(range(len(sel))); random.shuffle(ordine)
NOME={'R':'destra','L':'sinistra'}; LATO={'R':'dx','L':'sn'}
TIPO={'mass':'Massa o asimmetria','calcification':'Microcalcificazioni','both':'Massa con microcalcificazioni'}
# 6/12 risposte di screening chieste dall'utente: positivo, negativo, incerto. «Incerto» non è mai la risposta attesa:
# nelle statistiche della sessione conta come richiamo (in un programma va a consenso o terzo lettore) ed è contato a parte.
NEG="Negativo: nessun reperto da approfondire, nuovo invito al prossimo round (2 anni)"
RIC="Positivo: richiamo per approfondimento di secondo livello"
INC="Incerto: reperto dubbio da discutere (terzo lettore o consenso)"
NESSUNO='Nessun reperto da segnalare (esame negativo)'
REPERTI=['Massa o asimmetria','Microcalcificazioni','Massa con microcalcificazioni','Distorsione architetturale']
CIT="Cui C., Li L., Cai H., Fan Z., Zhang L., Dan T., Li J., Wang J. (2021). The Chinese Mammography Database (CMMD): An online mammography database with biopsy confirmed types for machine diagnosis of breast. The Cancer Imaging Archive. doi:10.7937/tcia.eqde-4b16"
def O(t,c,tipo,s,nota=''): return {"testo":t,"corretta":c,"tipo":tipo,"sezione":s,"nota":nota}
def scrivi(src,out,cid,study,series,sn,descr,vista,eta):
    s=pydicom.dcmread(src); a=s.pixel_array
    fm=FileMetaDataset(); sop=generate_uid(prefix=None)
    fm.MediaStorageSOPClassUID=MG; fm.MediaStorageSOPInstanceUID=sop; fm.TransferSyntaxUID=ExplicitVRLittleEndian; fm.ImplementationClassUID=generate_uid(prefix=None)
    d=Dataset(); d.file_meta=fm
    d.SOPClassUID=MG; d.SOPInstanceUID=sop; d.ImageType=['DERIVED','PRIMARY']; d.Modality='MG'; d.PresentationIntentType='FOR PRESENTATION'
    d.StudyDescription='Screening mammografico'; d.SeriesDescription=descr
    d.PatientName=f'ANONIMO^{cid}'; d.PatientID=cid; d.PatientSex='F'; d.PatientAge=f'{eta:03d}Y'; d.PatientIdentityRemoved='YES'
    d.DeidentificationMethod='CMMD (TCIA) anonimizzata alla fonte'; d.BodyPartExamined='BREAST'
    d.ViewPosition=vista; d.ImageLaterality=s.ImageLaterality; d.PatientOrientation=list(s.PatientOrientation)
    d.StudyInstanceUID=study; d.SeriesInstanceUID=series; d.SeriesNumber=sn; d.InstanceNumber=1
    d.DerivationDescription='Mammografia della collezione CMMD (TCIA, CC BY 4.0), immagine della collezione a 8 bit; cambiati solo identificativi e finestra'
    d.BurnedInAnnotation='NO'
    d.SamplesPerPixel=1; d.PhotometricInterpretation='MONOCHROME2'; d.PixelRepresentation=0
    d.BitsAllocated=8; d.BitsStored=8; d.HighBit=7; d.Rows,d.Columns=a.shape
    sp=getattr(s,'PixelSpacing',None) or getattr(s,'ImagerPixelSpacing',None)
    if sp: d.PixelSpacing=list(sp); d.ImagerPixelSpacing=list(sp)
    m=a[a>12].astype(float); lo,hi=np.percentile(m,[1,99.95]); lo=max(0,lo-5)
    d.WindowCenter=str(round((lo+hi)/2)); d.WindowWidth=str(round(hi-lo)); d.RescaleIntercept='0'; d.RescaleSlope='1'; d.RescaleType='US'
    d.PixelData=np.ascontiguousarray(a,dtype=np.uint8).tobytes()
    d.save_as(out,enforce_file_format=True)
def crea(num,x):
    cid=f'caso-scr-{num:03d}'; base=CF+cid
    if os.path.exists(base+'/caso.json') and '--forza' not in sys.argv: return cid
    viste={}
    for f in glob.glob(f"{G}/cmmd_scr/{x['pz']}/*.dcm"):
        d=pydicom.dcmread(f,stop_before_pixels=True)
        if d.ImageLaterality!=x['lato']: continue
        viste['MLO' if 'F' in ''.join(d.PatientOrientation) else 'CC']=f
    assert set(viste)=={'CC','MLO'},(x['pz'],viste)
    os.makedirs(base+'/serie',exist_ok=True); study=generate_uid(prefix=None); S=[]
    for n,v in enumerate(['CC','MLO'],1):
        nome=f"s{n}_{n:04d}_{x['lato']}{v}"; os.makedirs(f'{base}/serie/{nome}',exist_ok=True)
        f=f'serie/{nome}/img_{n:05d}_00000.dcm'; descr=f"{x['lato']}{v} (mammella {NOME[x['lato']]})"
        scrivi(viste[v],f'{base}/{f}',cid,study,generate_uid(prefix=None),n,descr,v,x['eta'])
        S.append({'descrizione':descr,'numero':n,'files':[f],'data':'','eta':x['eta']})
    json.dump(S,open(base+'/serie.json','w'),ensure_ascii=False,indent=1)
    classe=x['ruolo']; lat=x['lato']; atteso=TIPO.get(x['abn']) if classe!='normale' else None
    opz=[O(NEG,classe=='normale','principale' if classe=='normale' else 'distrattore',0,
            'Nessun reperto richiedeva approfondimenti: è la risposta giusta per la grande maggioranza delle donne esaminate.' if classe=='normale' else ('Era un tumore: un esito negativo è un falso negativo, l\'errore più grave del primo livello.' if classe=='cancro' else 'C\'era una lesione che è stata biopsiata (poi benigna): al primo livello andava richiamata.')),
         O(RIC,classe!='normale','principale' if classe!='normale' else 'distrattore',0,
            'Mammella senza reperti da approfondire: il richiamo sarebbe un falso positivo (ansia, esami in più, costi).' if classe=='normale' else 'Reperto da approfondire al secondo livello.'),
         O(INC,False,'distrattore',0,'«Incerto» rimanda la decisione: in un programma l\'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche della sessione conta come richiamo. '
            + ('Qui non c\'era niente da approfondire: la risposta attesa era «negativo».' if classe=='normale' else 'Qui il reperto andava richiamato con decisione: la risposta attesa era «positivo».')),
         O(NESSUNO,classe=='normale','secondario' if classe=='normale' else 'distrattore',1)]
    opz+=[O(r,r==atteso,'secondario' if r==atteso else 'distrattore',1) for r in REPERTI]
    nl=NOME[lat]
    if classe=='normale':
        spieg=("Mammella senza reperti nella collezione: la lesione biopsiata di questa donna era nell'altra mammella. Al primo livello la risposta giusta è «negativo».\n"
               "Prima di richiamare chiediti se il reperto si ritrova nelle due proiezioni: un'«opacità» vista in una sola proiezione, che non ha margini convessi e si confonde con il tessuto intorno, è quasi sempre sovrapposizione di tessuto normale (asimmetria da sommazione).\n"
               "Ogni richiamo inutile è un falso positivo: la specificità del lettore pesa quanto la sensibilità.")
        tit_int=f"Screening: mammella {nl} senza reperti (controlaterale di una lesione {'maligna' if x['cls']=='Malignant' else 'benigna'}, CMMD {x['pz']})"
    else:
        t={'mass':"Una massa (o un'asimmetria che si ritrova nelle due proiezioni) va richiamata se non ha l'aspetto tipico di un reperto benigno: margini spiculati, indistinti o microlobulati aumentano il sospetto.",
           'calcification':"Le microcalcificazioni si cercano con lo zoom e la lente: un gruppo di calcificazioni fini, di forma e dimensioni diverse (pleomorfe), o disposte lungo un dotto va richiamato per gli ingrandimenti e, se serve, la biopsia stereotassica.",
           'both':"Una massa con microcalcificazioni al suo interno o intorno è un reperto da richiamare: le calcificazioni associate a una massa aumentano il sospetto."}[x['abn']]
        spieg=(f"Nella mammella {nl} c'è una lesione ({atteso.lower()}) che è stata biopsiata. Al primo livello la risposta giusta è il richiamo: la natura della lesione si chiarisce al secondo livello (ingrandimenti, ecografia, biopsia).\n{t}\n"
               + (f"Esito: carcinoma confermato con la biopsia{(' (sottotipo molecolare ' + x['sub'] + ')') if x.get('sub') else ''}." if classe=='cancro' else "Esito: lesione benigna alla biopsia. Il richiamo era comunque corretto: al primo livello una lesione sospetta non si distingue con sicurezza da una maligna, e questi richiami abbassano il valore predittivo positivo del programma.")
               + "\nLa collezione indica lato e tipo della lesione, non la sede precisa.")
        tit_int=f"Screening: {'carcinoma' if classe=='cancro' else 'lesione benigna'} della mammella {nl}, {atteso.lower()} (CMMD {x['pz']}{', ' + x['sub'] if x.get('sub') else ''})"
    caso={"id":cid,"visibile":False,"aggiornato":datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
      "titolo":f"Screening: mammella {nl} di una donna di {x['eta']} anni","titolo_interno":tit_int,
      "distretto":"Mammella","quesito":"screening mammografico","modalita":"Mammografia","difficolta":"Intermedio",
      "anamnesi":f"Donna di {x['eta']} anni invitata al programma di screening mammografico. Mammografia della mammella {nl} in proiezione cranio-caudale (CC) e medio-laterale obliqua (MLO). Nessun esame precedente per il confronto.",
      "domanda":"Lettura di primo livello: positivo, negativo o incerto? Se è positivo o incerto, indica che tipo di reperto hai visto.",
      "sezioni":[{"nome":"Esito","domanda":"Esito della lettura di primo livello","singola":True},{"nome":"Reperto","domanda":"Se positivo o incerto: che reperto hai visto? Se l'esame è negativo scegli «Nessun reperto».","singola":True}],
      "opzioni":opz,"spiegazione":spieg,
      "regola":"Al primo livello si decide solo negativo o positivo (richiamo): richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.",
      "esito_clinico":({"tipo":"altro","testo":"Mammella senza lesioni segnalate nella collezione CMMD (la lesione biopsiata era nell'altra mammella); nessun controllo nel tempo disponibile."} if classe=='normale'
                       else {"tipo":"istologia","testo":f"{'Carcinoma' if classe=='cancro' else 'Lesione benigna'} della mammella {nl} confermato con la biopsia ({atteso.lower()}; dati clinici CMMD{', sottotipo ' + x['sub'] if x.get('sub') else ''})."}),
      "screening":{"mammelle":[LATO[lat]],"classe":classe,"lesioni":([] if classe=='normale' else [{"lato":LATO[lat],"tipo":atteso,"sede":f"Mammella {nl}"}]),"fonte":f"CMMD {x['pz']}"},
      "fonte":{"archivio":"The Cancer Imaging Archive (TCIA)","collezione":"CMMD (Chinese Mammography Database)","soggetto":f"{x['pz']}, mammella {nl}","doi":"10.7937/tcia.eqde-4b16","licenza":"CC BY 4.0","licenza_url":"https://creativecommons.org/licenses/by/4.0/","citazione":CIT,"url":"https://www.cancerimagingarchive.net/collection/cmmd/"},
      "disposizione":[0,1],"riquadri":2,"vista":{"serie":0,"idx":0,"zoom":1,"panX":0,"panY":0},
      "nota_docente":(f"Caso creato da Claude il 6/12/2026 per la sezione «Screening mammografico» (bozza, DA CONTROLLARE). CMMD {x['pz']}, età {x['eta']}, tabella clinica: lato {x['lato'] if classe!='normale' else ('L' if lat=='R' else 'R')}, {x['abn']}, {x['cls']}{', ' + x['sub'] if x.get('sub') else ''}. "
        + ("Questa è la mammella controlaterale, senza lesioni nella tabella: usata come mammella sana (nessun controllo nel tempo). " if classe=='normale' else "Lato, tipo ed esito dalla tabella clinica; la sede precisa non è nota. ")
        + "Da controllare sulle immagini: che il reperto sia visibile (lesioni) e che non ci siano reperti evidenti (mammelle sane); il docente può aggiungere la vista con il segno del reperto.")}
    json.dump(caso,open(base+'/caso.json','w'),ensure_ascii=False,indent=1)
    return cid
if __name__=='__main__':
    for num,i in enumerate(ordine,1): print(crea(num,sel[i]),sel[i]['ruolo'],sel[i]['pz'],sel[i]['lato'],flush=True)
