# secondo_livello.py (7/12/2026): screening mammografico di primo e SECONDO livello per le stesse donne (EA1141, CC BY 4.0).
# Richiesta dell'utente: «Il secondo livello sono i casi positivi o incerti, si usa fare tomosintesi, RM mammella con mdc,
# ecografia e biopsia». Per ogni donna:
#  - primo livello caso-scr-063… (mammografia 2D in 4 proiezioni, armonizzata come gli altri esami di screening);
#  - secondo livello caso-scr2-00N: le stesse 4 proiezioni, le proiezioni aggiuntive dell'esame diagnostico (se ci sono),
#    la tomosintesi della mammella del reperto (strati di 2 mm, pixel circa 0,2 mm) e la RM con mdc (serie scelte);
#    domande su tomosintesi, ecografia mirata (nessuna immagine nei dati pubblici), RM, categoria BI-RADS v2025 e condotta;
#    esito reale dello studio (istologia della biopsia o controllo).
# 7/12 (richiesta «aggiungi»): sezione «Guida della biopsia». La risposta viene dai codici dello studio tomo_coreguide_yr0 e
# mri_coreguide_yr0, che IDC pubblica senza descrizione: 1 = ecografica, 2 = stereotassica, 5 = RM, ricostruiti dai dati
# (1 per le masse, anche quelle viste solo in RM, cioè «second look» ecografico; 5 per quasi tutti i reperti visti solo in RM;
# 2 per la donna 2840098, senza ecografia, con biopsia che dà iperplasia duttale atipica, come nei reperti visti solo in mammografia).
# Dati clinici: tabelle EA1141 (ea1141_screening, _tomosynthesis, _mri, _status_12mo). Codici senza dizionario NON usati
# (guida della biopsia, istotipo, recettori): solo lato, ore, diametro, categorie BI-RADS, esecuzione dell'ecografia mirata,
# esito («lesionoutcome») e diametro chirurgico. Gira sul Mac: /Volumes/Disco_dati/_dbt/venv/bin/python secondo_livello.py
import os,sys,json,glob,shutil,subprocess,datetime,numpy as np,pydicom
from pydicom.dataset import Dataset,FileMetaDataset
from pydicom.uid import generate_uid,ExplicitVRLittleEndian
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import screening_4viste as S4
R='/Volumes/Caloggero'; CF=R+'/piattaforma-quiz/casi-free/'; L2='/Volumes/Disco_dati/_l2'; TMP=L2+'/tmp'
INV=json.load(open(L2+'/inventario.json'))
DENS={1:'A',2:'B',3:'C',4:'D'}
NOMEL={'R':'destra','L':'sinistra'}
# Donne (dati delle tabelle EA1141; «mr»: parole delle serie RM da includere, nell'ordine)
DONNE=[
 dict(pz='EA1141-1424066',guida=['eco'],p1='caso-scr-063',p2='caso-scr2-001',eta=46,dens=3,cls='cancro',lato='L',ore=1,dbt_br=5,dbt_cm=5.0,mri_br=5,us=0,
      mri='massa',mri_cm=5.0,biopsia=True,esito='Carcinoma invasivo (biopsia percutanea e intervento chirurgico; diametro all\'esame istologico 4,8 cm).',
      extra_rm="La RM mostra anche una seconda massa di circa 1 cm a ore 12 della stessa mammella, BI-RADS 5: la RM serve a stadiare l'estensione (multifocalità) prima dell'intervento.",
      mr=['T2 FS AX','ABBREVPOST'],diag=[]),
 dict(pz='EA1141-9960536',guida=['eco','rm'],p1='caso-scr-064',p2='caso-scr2-002',eta=56,dens=3,cls='cancro',lato='R',ore=9,dbt_br=5,dbt_cm=1.6,mri_br=4,us=1,
      mri='massa',mri_cm=1.4,biopsia=True,esito='Carcinoma invasivo (biopsia percutanea e intervento chirurgico; diametro all\'esame istologico 2,5 cm).',
      extra_rm="La RM mostra, oltre alla massa, un'area di enhancement non massa di circa 3,8 cm (ore 10), biopsiata sotto guida RM: anche questa maligna. La malattia è più estesa di quanto appariva in mammografia e in tomosintesi.",
      mr=['Axial T2 ASPIR','Axial T1 FS pre Asset','Axial T1 FS post Asset'],diag=[]),
 dict(pz='EA1141-6211414',guida=['rm'],p1='caso-scr-065',p2='caso-scr2-003',eta=58,dens=3,cls='benigno',lato='R',ore=9,dbt_br=4,dbt_cm=1.3,mri_br=4,us=1,
      mri='massa',mri_cm=1.1,biopsia=True,esito='Lesione benigna alla biopsia percutanea; nessun tumore nei 12 mesi successivi.',extra_rm='',
      mr=['AX STIR','AX T1 3D FS 1 PRE + 1 POST_SUB','AX T1 3D FS 1 PRE + 1 POST'],diag=['R CC']),
 dict(pz='EA1141-5219826',guida=['eco'],p1='caso-scr-066',p2='caso-scr2-004',eta=47,dens=3,cls='benigno',lato='L',ore=9,dbt_br=4,dbt_cm=1.2,mri_br=1,us=1,
      mri='nessuno',mri_cm=None,biopsia=True,esito='Lesione benigna alla biopsia percutanea, poi asportata chirurgicamente (benigna); nessun tumore nei 12 mesi successivi.',
      extra_rm="La RM non mostra enhancement sospetti (BI-RADS 1): una RM negativa non annulla un reperto BI-RADS 4 in mammografia o tomosintesi, che va comunque biopsiato.",
      mr=['AX T2 TSE Fat Sat 340','t1_fl3d_tra_dynaVIEWS_ SPAIR 1+1'],diag=[]),
 dict(pz='EA1141-7482750',guida=['eco'],p1='caso-scr-067',p2='caso-scr2-005',eta=48,dens=3,cls='benigno',lato='R',ore=8,dbt_br=4,dbt_cm=0.7,mri_br=2,us=1,
      mri='nessuno',mri_cm=None,biopsia=True,esito='Lesione benigna alla biopsia percutanea; nessun tumore nei 12 mesi successivi.',
      extra_rm="La RM non mostra enhancement sospetti nella sede (BI-RADS 2, con enhancement di fondo marcato).",
      mr=['T2 AXIAL FS','T1 AXIAL VIBE FS PRE','T1 AXIAL VIBE FS POST','SUB_'],diag=['R XCCL','R ML']),
 dict(pz='EA1141-3740749',guida=[],guida_studio='eco',p1='caso-scr-068',p2='caso-scr2-006',eta=41,dens=3,cls='benigno',lato='L',ore=None,dbt_br=3,dbt_cm=0.6,mri_br=2,us=1,
      mri='nessuno',mri_cm=None,biopsia=True,esito='Reperto classificato BI-RADS 3 (probabilmente benigno); nello studio è stata comunque eseguita una biopsia percutanea: lesione benigna. Nessun tumore nei 12 mesi successivi.',
      extra_rm="La RM non mostra enhancement sospetti (BI-RADS 2).",
      mr=['AX T2 FatSat SPAIR','DYN FS 1 PRE 1 POST'],diag=['L ML']),
 dict(pz='EA1141-3142924',guida=[],p1='caso-scr-069',p2='caso-scr2-007',eta=50,dens=4,cls='benigno',lato='R',ore=6,dbt_br=3,dbt_cm=0.25,mri_br=1,us=0,
      mri='nessuno',mri_cm=None,biopsia=False,tipo='Microcalcificazioni',esito='Reperto BI-RADS 3 (probabilmente benigno): controllo a 6 mesi, risultato BI-RADS 2 (benigno). Nessun tumore nei 12 mesi successivi.',
      extra_rm="La RM non mostra enhancement sospetti (BI-RADS 1).",
      mr=['STIR AX','BREAST 3D FS','BREAST 3D FS PG','SUB_S4-S2_1'],diag=['R XCCL']),
 # 7/12 (richiesta «aggiungi»): reperto visto solo in mammografia e tomosintesi, biopsia STEREOTASSICA (codice 2), iperplasia duttale atipica.
 # Tipo di reperto: codice 1 dello studio (né massa, codice 3, né calcificazioni, codice 2); nelle immagini (ingrandimento CC e strati
 # 35-45 della tomosintesi CC con compressione mirata) strie convergenti senza massa centrale: distorsione architetturale (da confermare).
 dict(pz='EA1141-2840098',guida=['stereo'],p1='caso-scr-070',p2='caso-scr2-008',eta=74,dens=3,cls='benigno',lato='L',ore=2,dbt_br=4,dbt_cm=1.2,mri_br=1,us=0,
      mri='nessuno',mri_cm=None,biopsia=True,tipo='Distorsione architetturale',difficolta='Avanzato',
      esito="Biopsia stereotassica: iperplasia duttale atipica (ADH), lesione ad alto rischio. È stata raccomandata l'asportazione chirurgica, ma la paziente non si è presentata. Nessun tumore nei 12 mesi successivi (controllo con tomosintesi e RM a un anno). Un secondo piccolo reperto di 0,4 cm nella stessa mammella si è risolto.",
      extra_rm="La RM non mostra enhancement (BI-RADS 1): una RM negativa non annulla una distorsione BI-RADS 4 in tomosintesi, che va comunque biopsiata.",
      mr=['AX STIR','AX T1 3D FS 1 PRE + 1 POST','AX T1 3D FS 1 PRE + 1 POST_SUB'],diag=[],
      diag_serie=[('230840','L CC','L CC ingrandimento (fattore 1,8)'),('101642','L ML','L ML ingrandimento (fattore 1,8)')],
      dbt_serie=[('456539','tomosintesi (strati 2 mm)'),('168201','tomosintesi (strati 2 mm)'),('074013','tomosintesi con compressione mirata (strati 2 mm)')],
      vista={"serie":8,"idx":20,"zoom":1,"panX":0,"panY":0},   # tomosintesi CC mirata, all'altezza della distorsione (strati originali 35-45)
      dopo=dict(domanda="La biopsia stereotassica dà iperplasia duttale atipica (ADH). Che cosa fai?",opzioni=[
        ("Asportazione chirurgica della sede, dopo localizzazione: l'ADH alla biopsia con ago può accompagnarsi a un carcinoma non campionato",True,
         "Nello studio è stata raccomandata la biopsia chirurgica (la paziente non si è presentata). L'ADH è una lesione ad alto rischio (B3): all'intervento si trova un carcinoma in situ o invasivo in una parte non piccola dei casi (circa 1 su 5 nelle casistiche, meno dopo biopsia vacuum-assistita ampia). In casi selezionati, con il reperto asportato del tutto, alcune linee guida accettano la sorveglianza: si decide nel gruppo multidisciplinare."),
        ("Ritorno al programma di screening: la biopsia non ha trovato un tumore",False,"L'ADH non chiude l'approfondimento: è una lesione ad alto rischio che può accompagnarsi a un carcinoma."),
        ("Controllo con mammografia a 6 mesi",False,"Il controllo ravvicinato è per i BI-RADS 3; per un'ADH alla biopsia la condotta abituale è l'asportazione."),
        ("Mastectomia",False,"Eccessiva: l'ADH non è un carcinoma; si asporta solo la sede del reperto.")])),
]
def serie_inv(pz,f):
    return [x for x in INV[pz] if f(x)]
def due_d(pz):
    # 7/12: SOLO immagini FOR PRESENTATION. In EA1141 (Hologic) le 2D «ORIGINAL» sono FOR PROCESSING, cioè i dati grezzi
    # del rivelatore (MONOCHROME1, 14 bit, mammella tutta bianca senza tessuto): la prima versione le usava per errore.
    # Le FOR PRESENTATION sono le «DERIVED/PRIMARY» della stessa acquisizione; tra più DERIVED della stessa proiezione si
    # prende la più grande (non l'ingrandimento né la compressione mirata).
    D={}
    for x in sorted(serie_inv(pz,lambda x:x['mod']=='MG' and x['frames']==1 and 'DERIVED' in x['tipo'] and x['desc'] in ('R CC','L CC','R MLO','L MLO')),key=lambda x:-x['rows']*x['cols']):
        D.setdefault(x['desc'].replace(' ',''),x)
    return D
def leggi_2d(x):
    d=pydicom.dcmread(glob.glob(x['dir']+'/*.dcm')[0])
    # 7/12, regola dell'utente: si usano SOLO immagini FOR PRESENTATION (le FOR PROCESSING sono dati grezzi del rivelatore)
    if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': raise ValueError(f"immagine FOR PROCESSING rifiutata: {x['dir']}")
    a=d.pixel_array.astype(np.float32)
    if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
    return a,list(d.PatientOrientation),float(d.ImagerPixelSpacing[0])
# ---------------------------------------------------------------- primo livello
def primo(w):
    cid=w['p1']; base=CF+cid
    if os.path.exists(base): shutil.rmtree(base)
    os.makedirs(base+'/serie')
    D=due_d(w['pz']); assert set(D)==set(S4.VISTE),(w['pz'],list(D))
    study=generate_uid(prefix=None); Sj=[]
    for n,v in enumerate(S4.VISTE,1):
        a,po,sp=leggi_2d(D[v]); b=S4.armonizza(a,sp); nome=f's{n}_{n:04d}_{v}'; os.makedirs(f'{base}/serie/{nome}')
        f=f'serie/{nome}/img_{n:05d}_00000.dcm'; S4.scrivi(b,f'{base}/{f}',cid,study,generate_uid(prefix=None),n,v,po,w['eta'],'EA1141')
        Sj.append({'descrizione':f"{v} (mammella {S4.NOME[v[0]]}, {v[1:]})",'numero':n,'files':[f],'data':'','eta':w['eta']})
    json.dump(Sj,open(base+'/serie.json','w'),ensure_ascii=False,indent=1)
    ca=w['cls']=='cancro'; nl=NOMEL[w['lato']]; tipo=w.get('tipo','Massa o asimmetria')
    O=S4.O
    opz=[O(S4.POS,True,'principale',0,'Reperto da approfondire al secondo livello: nello studio la donna è stata richiamata.'),
         O(S4.NEG,False,'distrattore',0,'Nello studio il reperto è stato richiamato e approfondito: un esito negativo l\'avrebbe perso.' + (' Era un tumore: è un falso negativo, l\'errore più grave del primo livello.' if ca else '')),
         O(S4.INC,False,'distrattore',0,'«Incerto» rimanda la decisione: in un programma l\'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche conta come richiamo; la risposta attesa era «positivo».')]
    lato_ok=f'Mammella {nl}'
    opz+=[O(l,l==lato_ok,'secondario' if l==lato_ok else 'distrattore',1) for l in S4.LATI]
    opz+=[O(r,r==tipo,'secondario' if r==tipo else 'distrattore',2) for r in S4.REPERTI]
    sede=f"Mammella {nl}"+(f", ore {w['ore']}" if w['ore'] else '')
    if ca:
        spieg=(f"Nella mammella {nl} c'è un carcinoma invasivo, confermato con la biopsia e con l'intervento (studio EA1141). Al primo livello la risposta giusta è «positivo»: la natura del reperto si chiarisce al secondo livello.\n"
               "In una mammella densa un reperto si riconosce soprattutto confrontando le due mammelle nella stessa proiezione e cercando nelle due proiezioni la stessa alterazione, alla stessa distanza dal capezzolo.\n"
               "Questa donna ha anche il secondo livello: tomosintesi, RM con mezzo di contrasto, ecografia e biopsia.")
        tit=f"Screening: carcinoma della mammella {nl} (EA1141 {w['pz']}), con secondo livello"
        esito={"tipo":"istologia","testo":w['esito']}
    else:
        spieg=(f"Nello studio EA1141 questa donna è stata richiamata per un reperto della mammella {nl} ({tipo.lower()}, circa {str(w['dbt_cm']).replace('.',',')} cm), classificato BI-RADS {w['dbt_br']} agli approfondimenti. Il richiamo era appropriato: al primo livello la risposta attesa è «positivo».\n"
               "Il reperto è poi risultato benigno: molti richiami finiscono così, ed è il prezzo per non perdere i tumori. Per questo nelle statistiche della sessione le lesioni benigne contano nel tasso di richiamo ma non nella specificità.\n"
               "Questa donna ha anche il secondo livello: tomosintesi, RM con mezzo di contrasto, ecografia e biopsia.")
        tit=f"Screening: reperto della mammella {nl} richiamato, poi benigno (EA1141 {w['pz']}), con secondo livello"
        esito={"tipo":"follow-up" if not w['biopsia'] else "istologia","testo":w['esito']}
    c={"id":cid,"visibile":True,"aggiornato":datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
       "titolo":f"Screening: donna di {w['eta']} anni","titolo_interno":tit,"distretto":"Mammella","quesito":"screening mammografico","modalita":"Mammografia",
       "difficolta":w.get('difficolta') or ("Avanzato" if w['dbt_cm'] and w['dbt_cm']<1 else 'Intermedio'),
       "anamnesi":f"Donna di {w['eta']} anni invitata al programma di screening mammografico. Mammografia bilaterale in 4 proiezioni (RCC, LCC, RMLO, LMLO). Nessun esame precedente per il confronto.",
       "domanda":"Lettura di primo livello: positivo, negativo o incerto? Se non è negativo, indica la mammella e il tipo di reperto.",
       "sezioni":[{"nome":"Esito","domanda":"Esito della lettura di primo livello","singola":True},
                  {"nome":"Mammella","domanda":"Se positivo o incerto: in quale mammella? Se l'esame è negativo scegli «Nessuna».","singola":True},
                  {"nome":"Reperto","domanda":"Se positivo o incerto: che reperto hai visto? Se l'esame è negativo scegli «Nessun reperto».","singola":True}],
       "opzioni":opz,"spiegazione":spieg,
       "regola":"Al primo livello si decide solo negativo o positivo (richiamo): confronta le due mammelle e richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.",
       "esito_clinico":esito,
       "screening":{"mammelle":["dx","sn"],"classe":w['cls'],"lesioni":[{"lato":'dx' if w['lato']=='R' else 'sn',"tipo":tipo,"sede":sede}],"fonte":f"EA1141 {w['pz']}","secondo":w['p2']},
       "fonte":{**S4.FONTE['EA1141'],"soggetto":w['pz'],"licenza":"CC BY 4.0","licenza_url":"https://creativecommons.org/licenses/by/4.0/","citazione":S4.CIT['EA1141']},
       "disposizione":[0,1,2,3],"riquadri":4,"vista":{"serie":0,"idx":0,"zoom":1,"panX":0,"panY":0},
       "nota_docente":(f"Caso creato da Claude il 7/12/2026 (primo livello collegato al secondo livello {w['p2']}). NON ancora rivisto da un medico. "
          f"EA1141 {w['pz']}: densità {DENS[w['dens']]}, richiamo per reperto della mammella {nl}{', ore '+str(w['ore']) if w['ore'] else ''}, {w['dbt_cm']} cm, BI-RADS {w['dbt_br']} alla tomosintesi; RM BI-RADS {w['mri_br']}; esito: {w['esito']} "
          "Tipo di reperto in 2D dedotto dalle tabelle dello studio e dalle immagini: DA CONTROLLARE. Stessa fonte e stesso apparecchio dei normali EA1141 (non dipende più dall'apparecchio).")}
    json.dump(c,open(base+'/caso.json','w'),ensure_ascii=False,indent=1)
    open(base+'/AGGIORNA','w').close()
# ---------------------------------------------------------------- secondo livello
MG='1.2.840.10008.5.1.4.1.1.1.2'
def dbt_leggero(x,out,study,sn,cid,etich='tomosintesi (strati 2 mm)'):
    d=pydicom.dcmread(glob.glob(x['dir']+'/*.dcm')[0]); vol=d.pixel_array.astype(np.float32)
    if d.PhotometricInterpretation=='MONOCHROME1': vol=vol.max()-vol
    n=vol.shape[0]; mx=vol.max(0); m=mx>max(30,np.percentile(mx,5)+20)
    rows=np.where(m.mean(1)>0.002)[0]; cols=np.where(m.mean(0)>0.002)[0]
    r0,r1=max(0,rows.min()-40),min(mx.shape[0],rows.max()+40); c0,c1=max(0,cols.min()-40),min(mx.shape[1],cols.max()+40)
    r1-=(r1-r0)%2; c1-=(c1-c0)%2
    v=vol[:,r0:r1,c0:c1].reshape(n,(r1-r0)//2,2,(c1-c0)//2,2).mean((2,4))
    ns=n//2; v=np.round(v[:ns*2].reshape(ns,2,*v.shape[1:]).mean(1)).astype(np.uint16)
    def cerca(nome):
        for g in ('SharedFunctionalGroupsSequence','PerFrameFunctionalGroupsSequence'):
            q=d.get(g)
            if q and nome in q[0]: return q[0][nome][0]
        return None
    pm=cerca('PixelMeasuresSequence'); sp=(pm.PixelSpacing if pm is not None and 'PixelSpacing' in pm else None) or d.get('PixelSpacing') or d.get('ImagerPixelSpacing') or [0.1,0.1]
    px=float(sp[0])*2
    fv=cerca('FrameVOILUTSequence')
    try: wc=float(fv.WindowCenter[0] if hasattr(fv.WindowCenter,'__len__') and not isinstance(fv.WindowCenter,str) else fv.WindowCenter); ww=float(fv.WindowWidth[0] if hasattr(fv.WindowWidth,'__len__') and not isinstance(fv.WindowWidth,str) else fv.WindowWidth)
    except Exception: wc,ww=float(np.percentile(v,60)),float(np.percentile(v,99.5)-np.percentile(v,5))
    lat=x['desc'][0]; vp=x['desc'].split()[1]; series=generate_uid(prefix=None); os.makedirs(out,exist_ok=True)
    for i in range(ns):
        fm=FileMetaDataset(); sop=generate_uid(prefix=None)
        fm.MediaStorageSOPClassUID=MG; fm.MediaStorageSOPInstanceUID=sop; fm.TransferSyntaxUID=ExplicitVRLittleEndian; fm.ImplementationClassUID=generate_uid(prefix=None)
        e=Dataset(); e.file_meta=fm; e.SOPClassUID=MG; e.SOPInstanceUID=sop; e.ImageType=['DERIVED','PRIMARY','TOMOSYNTHESIS']; e.Modality='MG'; e.PresentationIntentType='FOR PRESENTATION'
        e.StudyDescription='Secondo livello: approfondimento'; e.SeriesDescription=f'{lat} {vp} TOMO {etich}'
        e.PatientName=f'ANONIMO^{cid}'; e.PatientID=cid; e.PatientSex='F'; e.PatientIdentityRemoved='YES'; e.BodyPartExamined='BREAST'
        e.ImageLaterality=lat; e.ViewPosition=vp; e.PatientOrientation=x['po']; e.StudyInstanceUID=study; e.SeriesInstanceUID=series; e.SeriesNumber=sn; e.InstanceNumber=i+1
        e.SliceThickness='2'; e.DerivationDescription='Tomosintesi EA1141 (TCIA, CC BY 4.0): ritaglio sulla mammella, media 2x2 dei pixel, strati di 2 mm (media di 2 strati da 1 mm)'
        e.BurnedInAnnotation='NO'; e.SamplesPerPixel=1; e.PhotometricInterpretation='MONOCHROME2'; e.PixelRepresentation=0; e.BitsAllocated=16; e.BitsStored=16; e.HighBit=15
        e.Rows,e.Columns=v.shape[1:]; e.PixelSpacing=[px,px]; e.ImagerPixelSpacing=[px,px]; e.WindowCenter=str(round(wc)); e.WindowWidth=str(round(ww)); e.RescaleIntercept='0'; e.RescaleSlope='1'
        e.PixelData=v[i].tobytes(); e.save_as(f'{out}/s{i:03d}.dcm',enforce_file_format=True)
    return ns
def due_d_dicom(a,po,sp,out,study,sn,vista,cid,eta,desc):
    b=S4.armonizza(a,sp); os.makedirs(out,exist_ok=True)
    S4.scrivi(b,f'{out}/img.dcm',cid,study,generate_uid(prefix=None),sn,vista,po,eta,'EA1141')
    d=pydicom.dcmread(f'{out}/img.dcm'); d.SeriesDescription=desc; d.StudyDescription='Secondo livello: approfondimento'; d.save_as(f'{out}/img.dcm',enforce_file_format=True)
def secondo(w):
    cid=w['p2']; base=CF+cid; t=f'{TMP}/{cid}'
    for p in (base,t):
        if os.path.exists(p): shutil.rmtree(p)
    os.makedirs(t); study=generate_uid(prefix=None); sn=1
    D=due_d(w['pz'])
    for v in S4.VISTE:
        a,po,sp=leggi_2d(D[v]); due_d_dicom(a,po,sp,f'{t}/{sn:02d}',study,sn,v,cid,w['eta'],f'{v} mammografia 2D (primo livello)'); sn+=1
    for dv in w['diag']:
        xs=serie_inv(w['pz'],lambda x:x['mod']=='MG' and x['frames']==1 and 'DERIVED' in x['tipo'] and x['desc']==dv and 'DIAG' in (x['study'].upper()+' DIAG' if dv not in ('R CC','L CC') else x['study'].upper()))
        if not xs: xs=serie_inv(w['pz'],lambda x:x['mod']=='MG' and x['frames']==1 and 'DERIVED' in x['tipo'] and x['desc']==dv)
        if dv in ('R CC','L CC'):   # proiezione ripetuta nell'esame diagnostico (es. «RIGHT Unilateral with Tomo»)
            xs=[x for x in xs if 'UNILATERAL' in x['study'].upper() or 'DIAG' in x['study'].upper()]
        for x in xs[:1]:
            a,po,sp=leggi_2d(x); due_d_dicom(a,po,sp,f'{t}/{sn:02d}',study,sn,dv.replace(' ',''),cid,w['eta'],f'{dv} proiezione aggiuntiva (esame diagnostico)'); sn+=1
    for suf,vista,desc in w.get('diag_serie',[]):
        x=next(x for x in INV[w['pz']] if x['serie'].endswith(suf))
        a,po,sp=leggi_2d(x); due_d_dicom(a,po,sp,f'{t}/{sn:02d}',study,sn,vista.replace(' ',''),cid,w['eta'],f'{desc} (esame diagnostico)'); sn+=1
    lat=w['lato']
    if w.get('dbt_serie'):
        for suf,etich in w['dbt_serie']:
            x=next(x for x in INV[w['pz']] if x['serie'].endswith(suf)); dbt_leggero(x,f'{t}/{sn:02d}',study,sn,cid,etich); sn+=1
    tomo=[] if w.get('dbt_serie') else [x for x in INV[w['pz']] if 'Tomosynthesis' in x['desc'] and x['desc'].startswith(lat+' ')]
    vis=set()
    for x in tomo:
        k=x['desc'].split()[1]
        if k in vis: continue
        vis.add(k); dbt_leggero(x,f'{t}/{sn:02d}',study,sn,cid); sn+=1
    mrdir=f'{t}/rm'
    for i,parola in enumerate(w['mr']):
        xs=[x for x in INV[w['pz']] if x['mod']=='MR' and x['desc']==parola]
        for j,x in enumerate(xs[:2]): shutil.copytree(x['dir'],f'{mrdir}/{i:02d}_{j}')   # «1 PRE + 1 POST»: due serie con lo stesso nome
    r=subprocess.run([sys.executable,R+'/piattaforma-quiz/anonimizza.py',t,cid],cwd=R+'/piattaforma-quiz',env={**os.environ,'CARTELLA_CASI':'casi-free'},capture_output=True,text=True)
    print(r.stdout[-600:],r.stderr[-600:])
    sistema_serie(base)
    scrivi_secondo(w,base)
    # 7/12 revisione radiologica (sistema_l2.py): tomosintesi sinistra specchiata come le 2D, RM GE ruotate, pre/post,
    # sottrazione RM e righe della revisione in anamnesi e nota (revisione_l2_note.json), anche nel caso di primo livello
    subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'sistema_l2.py'),cid,w['p1']])
    return base
def sistema_serie(base):
    # nomi chiari: «Mammografia/tomosintesi» e «RM»; niente date (finte nella collezione); pre e post per le serie omonime
    S=json.load(open(base+'/serie.json')); acq={}
    for x in S:
        try:
            d=pydicom.dcmread(f"{base}/{x['files'][0]}",stop_before_pixels=True); acq[id(x)]=(int(d.get('AcquisitionNumber') or 0),str(d.get('Modality','')))
        except Exception: acq[id(x)]=(0,'')
    import re,collections
    for x in S:
        x['descrizione']=re.sub(r'^Studio \d+ · ([a-z]{3} \d{4} · )?','',x['descrizione']); x['data']=''
        if acq[id(x)][1]=='MR': x['descrizione']='RM · '+x['descrizione']
        # 7/12 (richiesta dell'utente): uno studio per esame, ognuno con la sua linguetta nel visualizzatore
        x['regione']='RM' if acq[id(x)][1]=='MR' else 'Mammografia'
    cnt=collections.Counter(x['descrizione'] for x in S)
    for nome,n in cnt.items():
        if n<2: continue
        g=sorted([x for x in S if x['descrizione']==nome],key=lambda x:acq[id(x)][0])
        for k,x in enumerate(g): x['descrizione']+=' · '+('pre-contrasto' if k==0 else 'post-contrasto' if k==1 else f'fase {k+1}')
    json.dump(S,open(base+'/serie.json','w'),ensure_ascii=False,indent=1)
def scrivi_secondo(w,base):
    O=S4.O; nl=NOMEL[w['lato']]; al=NOMEL['L' if w['lato']=='R' else 'R']; cm=lambda x: str(x).replace('.',',')
    calc=w.get('tipo')=='Microcalcificazioni'; ore=f", a ore {w['ore']}" if w['ore'] else ''
    tipo_dbt={'Microcalcificazioni':'microcalcificazioni raggruppate','Distorsione architetturale':'distorsione architetturale'}.get(w.get('tipo'),'massa')
    S=json.load(open(base+'/serie.json'))
    i_cc=next((i for i,x in enumerate(S) if 'TOMO' in x['descrizione'] and ' CC ' in ' '+x['descrizione']+' '),0)
    n_cc=len(S[i_cc]['files'])
    diag=[x['descrizione'].split(' proiezione')[0].split(' (esame')[0] for x in S if 'proiezione aggiuntiva' in x['descrizione'] or 'ingrandimento' in x['descrizione']]
    mirata=any('compressione mirata' in x['descrizione'] for x in S)
    opz=[O(f"La tomosintesi conferma un reperto reale nella mammella {nl}{ore}: {tipo_dbt} di circa {cm(w['dbt_cm'])} cm",True,'secondario',0,
           f"Il reperto si ritrova negli strati della tomosintesi (CC e MLO): non è sovrapposizione di tessuto. Nello studio: {tipo_dbt}, {cm(w['dbt_cm'])} cm, BI-RADS {w['dbt_br']}."),
         O("Il reperto non si conferma: era sovrapposizione di tessuto, ritorno allo screening",False,'distrattore',0,"Negli strati della tomosintesi il reperto resta: non si scompone come farebbe una sovrapposizione."),
         O(f"Il reperto è nella mammella {al}",False,'distrattore',0,f"Il reperto richiamato è nella mammella {nl}.")]
    us_ok=not calc
    opz+=[O("Sì: ecografia mirata sulla sede del reperto, per caratterizzarlo e, se serve, guidare la biopsia",us_ok,'secondario' if us_ok else 'distrattore',1,
            (("Per una distorsione l'ecografia mirata cerca un corrispettivo (una massa o un'area ipoecogena): se c'è, la biopsia si fa sotto guida ecografica; se non c'è, con la stereotassi o la tomosintesi. " if w.get('tipo')=='Distorsione architetturale' else "Per una massa o un'asimmetria l'ecografia mirata è il passo successivo: distingue una cisti da una lesione solida e permette la biopsia sotto guida ecografica. ") if us_ok else "Per le sole microcalcificazioni l'ecografia di solito non aiuta. ")
            +("Nello studio l'ecografia mirata è stata eseguita." if w['us'] else "Nello studio l'ecografia mirata non è registrata.")+" Le immagini ecografiche di questa donna non sono nei dati pubblici."),
          O("No: per microcalcificazioni l'ecografia di solito non aggiunge informazioni; si decide su mammografia e tomosintesi (controllo o biopsia stereotassica)",not us_ok,'secondario' if not us_ok else 'distrattore',1,
            "Per le microcalcificazioni contano morfologia e distribuzione su mammografia e tomosintesi; la biopsia, se serve, è stereotassica." if not us_ok else "Qui il reperto non è (solo) di calcificazioni: l'ecografia mirata serve.")]
    rm=[("Massa con enhancement nella sede del reperto",w['mri']=='massa',(f"La RM con mezzo di contrasto mostra una massa che si impregna nella sede del reperto"+(f", circa {cm(w['mri_cm'])} cm" if w['mri_cm'] else '')+f"; RM BI-RADS {w['mri_br']}.") if w['mri']=='massa' else f"Nella sede del reperto la RM non mostra una massa che si impregna (RM BI-RADS {w['mri_br']})."),
        ("Enhancement non massa esteso nella stessa mammella",w['pz']=='EA1141-9960536',"Area di enhancement non massa di circa 3,8 cm, poi risultata maligna alla biopsia sotto guida RM." if w['pz']=='EA1141-9960536' else "Nessuna area di enhancement non massa da segnalare."),
        ("Seconda lesione sospetta nella stessa mammella",w['pz']=='EA1141-1424066',"Seconda massa di circa 1 cm a ore 12, BI-RADS 5." if w['pz']=='EA1141-1424066' else "Nessuna seconda lesione sospetta."),
        ("Nessun enhancement sospetto",w['mri']=='nessuno',f"RM BI-RADS {w['mri_br']}: nessun enhancement sospetto." if w['mri']=='nessuno' else "La RM mostra enhancement sospetti: non è negativa.")]
    opz+=[O(t,c,('secondario' if c else 'distrattore'),2,n) for t,c,n in rm]
    br=w['dbt_br']
    for k,t in [(2,'BI-RADS 2: benigno'),(3,'BI-RADS 3: probabilmente benigno (≤ 2% di malignità)'),(4,'BI-RADS 4: sospetto (> 2% e < 95%)'),(5,'BI-RADS 5: altamente suggestivo di malignità (≥ 95%)')]:
        opz.append(O(t,k==br,'principale' if k==br else 'distrattore',3,f"Nello studio il reperto è stato classificato BI-RADS {br} dopo gli approfondimenti." if k==br else ''))
    cond=[("Agobiopsia percutanea (biopsia con ago): la guida è nella domanda successiva",br>=4),
          ("Controllo ravvicinato a 6 mesi (BI-RADS 3)",br==3),
          ("Ritorno al programma di screening: nuovo invito tra 2 anni",br<=2)]
    nb=("Nello studio è stata eseguita la biopsia." if w['biopsia'] else "Nello studio non è stata eseguita la biopsia: controllo a 6 mesi.")
    opz+=[O(t,c,'secondario' if c else 'distrattore',4,(nb if c else ('Per un BI-RADS 4-5 serve la diagnosi istologica.' if br>=4 else 'Per un BI-RADS 3 la condotta è il controllo ravvicinato, non la biopsia.' if br==3 else ''))) for t,c in cond]
    if br==3 and w['biopsia']: opz[-2]['nota']="Per un BI-RADS 3 la condotta indicata è il controllo a 6 mesi. Nello studio è stata comunque eseguita una biopsia (benigna): succede quando la paziente la preferisce o il reperto non si può seguire bene."
    # 7/12: sezione 5, guida della biopsia (più risposte possibili: 002 ha la massa sotto guida ecografica e l'area vista solo in RM sotto guida RM)
    gd=w.get('guida',[]); gs=w.get('guida_studio')
    GUIDE=[('eco',"Ecografica: il reperto si ritrova all'ecografia mirata (biopsia con ago tranciante)",
            "Per una massa che si ritrova all'ecografia la guida ecografica è la più semplice: senza radiazioni, in tempo reale, senza compressione."),
           ('stereo',"Stereotassica o guidata dalla tomosintesi, di solito vacuum-assistita: il reperto si vede solo in mammografia o tomosintesi",
            "È la guida delle microcalcificazioni e delle distorsioni che l'ecografia non ritrova; con le calcificazioni si fa la radiografia dei frustoli per vedere che le calcificazioni siano state prese."),
           ('rm',"Guidata dalla RM: il reperto si vede solo in RM",
            "Per un reperto visto solo in RM si cerca prima con l'ecografia mirata («second look»); se non si ritrova, la biopsia si fa sotto guida RM.")]
    for k,t,spieg_g in GUIDE:
        c=k in gd
        if c: nota=('Nello studio la biopsia è stata fatta con questa guida. ' if k!='rm' or gd!=['rm'] else '')+spieg_g
        elif not gd: nota="Qui la biopsia non è indicata ora."+(" Nello studio è stata comunque fatta sotto guida ecografica." if k=='eco' and gs=='eco' else '')
        else: nota={'eco':"Il reperto non si è ritrovato o non è stato cercato all'ecografia: la guida ecografica non era la via.",
                    'stereo':"Il reperto si ritrova con l'ecografia o con la RM: la stereotassi non serve.",
                    'rm':"Il reperto si vede in mammografia, in tomosintesi o in ecografia: la guida RM, più lunga e costosa, non serve."}[k]
        opz.append(O(t,c,'secondario' if c else 'distrattore',5,nota))
    if gd==['rm']: opz[-1]['nota']=("Nello studio la biopsia di questo reperto è stata fatta sotto guida RM: l'ecografia mirata non l'aveva ritrovato con certezza. "
                                    "Un'alternativa, se il reperto si vede bene in tomosintesi, è la biopsia guidata dalla tomosintesi.")
    opz.append(O("Nessuna: ora la biopsia non è indicata",not gd,'secondario' if not gd else 'distrattore',5,
                 ("BI-RADS 3: controllo ravvicinato, non biopsia."+(" Nello studio la biopsia è stata comunque fatta (guida ecografica, esito benigno)." if gs=='eco' else '')) if not gd else "Per un BI-RADS 4-5 serve la biopsia."))
    for t,c,n in (w.get('dopo') or {}).get('opzioni',[]): opz.append(O(t,c,'secondario' if c else 'distrattore',6,n))
    ca=w['cls']=='cancro'
    spieg=(f"Secondo livello di una donna richiamata dallo screening per un reperto della mammella {nl}. Il percorso: mammografia con proiezioni aggiuntive e tomosintesi per confermare e localizzare il reperto, ecografia mirata per caratterizzarlo, RM con mezzo di contrasto nei casi dubbi o per valutare l'estensione, biopsia percutanea se resta sospetto (BI-RADS 4-5).\n"
           f"Qui la tomosintesi conferma {('le ' if calc else 'una ')}{tipo_dbt} di circa {cm(w['dbt_cm'])} cm{ore}, BI-RADS {br}. "+(w['extra_rm']+' ' if w['extra_rm'] else '')+f"\nEsito: {w['esito']}\n"
           +("Un carcinoma va poi discusso nel gruppo multidisciplinare della Breast Unit (chirurgo, oncologo, radioterapista, patologo): la RM aiuta a pianificare l'intervento." if ca else
             "Un esito benigno concordante con l'imaging chiude l'approfondimento: la donna torna al programma di screening; un risultato discordante (imaging sospetto, istologia benigna) si ripete o si asporta."))
    S2=[x['descrizione'] for x in S]
    c=json.load(open(base+'/caso.json')) if os.path.exists(base+'/caso.json') else {}
    c.update({"id":w['p2'],"visibile":True,"aggiornato":datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
       "titolo":f"Secondo livello: donna di {w['eta']} anni richiamata dallo screening",
       "titolo_interno":f"Secondo livello screening: {('carcinoma invasivo' if ca else 'reperto benigno')} della mammella {nl} (EA1141 {w['pz']})",
       "distretto":"Mammella","quesito":"secondo livello di screening mammografico","modalita":"Mammografia","difficolta":w.get('difficolta') or ("Avanzato" if w['dbt_cm']<1 else "Intermedio"),
       "anamnesi":(f"Donna di {w['eta']} anni richiamata dal programma di screening per un reperto della mammella {nl} (primo livello positivo). Mammelle {('estremamente dense (ACR D)' if w['dens']==4 else 'eterogeneamente dense (ACR C)')}. "
                   f"Esami del secondo livello: la mammografia del primo livello{', le proiezioni aggiuntive (' + ', '.join(diag) + ')' if diag else ''}, la tomosintesi della mammella {nl} (CC e MLO{', più la CC con compressione mirata' if mirata else ''}, strati di 2 mm) e la RM con mezzo di contrasto. "
                   "L'ecografia mirata non ha immagini nei dati pubblici: si decide se farla."),
       "domanda":"Approfondimento di secondo livello: che cosa mostrano tomosintesi e RM, serve l'ecografia mirata, quale categoria BI-RADS, quale condotta e con quale guida si fa la biopsia?",
       "sezioni":[{"nome":"Tomosintesi","domanda":"Che cosa mostra la tomosintesi?","singola":True},
                  {"nome":"Ecografia mirata","domanda":"Faresti l'ecografia mirata?","singola":True},
                  {"nome":"RM con mdc","domanda":"Che cosa mostra la RM con mezzo di contrasto? (più risposte possibili)"},
                  {"nome":"BI-RADS","domanda":"Categoria BI-RADS v2025 dopo gli approfondimenti","singola":True},
                  {"nome":"Condotta","domanda":"Che cosa fai?","singola":True},
                  {"nome":"Guida della biopsia","domanda":"Se fai la biopsia: con quale guida? (più risposte possibili; se non la fai, «Nessuna»)"}]+([
                  {"nome":"Dopo la biopsia","domanda":w['dopo']['domanda'],"singola":True}] if w.get('dopo') else []),
       "opzioni":opz,"spiegazione":spieg,
       "regola":"Al secondo livello si risponde alla domanda del richiamo: il reperto c'è? Che cos'è? Tomosintesi ed ecografia confermano e caratterizzano, la RM serve nei casi dubbi o per l'estensione, la biopsia decide i BI-RADS 4-5, con la guida che mostra meglio il reperto (ecografia per le masse, stereotassi o tomosintesi per calcificazioni e distorsioni, RM per i reperti visti solo in RM).",
       "esito_clinico":{"tipo":"istologia" if w['biopsia'] else "follow-up","testo":w['esito']},
       "screening":{"livello":2,"primo":w['p1'],"mammelle":["dx","sn"],"fonte":f"EA1141 {w['pz']}"},
       "fonte":{**S4.FONTE['EA1141'],"soggetto":w['pz'],"licenza":"CC BY 4.0","licenza_url":"https://creativecommons.org/licenses/by/4.0/","citazione":S4.CIT['EA1141']},
       "serie_iniziale":(w.get('vista') or {}).get('serie',i_cc),"vista":w.get('vista') or {"serie":i_cc,"idx":n_cc//2,"zoom":1,"panX":0,"panY":0},
       "nota_docente":(f"Caso creato da Claude il 7/12/2026: secondo livello della donna del caso {w['p1']}. NON ancora rivisto da un medico. Dati EA1141 {w['pz']} (tabelle dello studio): "
          f"reperto mammella {nl}{', ore '+str(w['ore']) if w['ore'] else ''}, {w['dbt_cm']} cm, BI-RADS {br} alla tomosintesi; RM BI-RADS {w['mri_br']}; ecografia mirata {'eseguita' if w['us'] else 'non registrata'}; esito: {w['esito']} "
          "Serie: "+'; '.join(S2)+". DA CONTROLLARE: sede del reperto negli strati della tomosintesi e nella RM (non segnata), tipo di reperto RM. Guida della biopsia dai codici dello studio senza dizionario (1 ecografica, 2 stereotassica, 5 RM: ricostruiti dai dati, da confermare); istotipo e recettori non usati.")})
    for k in ('comunicazione',): c.pop(k,None)
    json.dump(c,open(base+'/caso.json','w'),ensure_ascii=False,indent=1)
    open(base+'/AGGIORNA','w').close()
if __name__=='__main__':
    solo=sys.argv[1:]
    for w in DONNE:
        if solo and w['pz'] not in solo: continue
        primo(w); print('primo',w['p1'],flush=True)
        secondo(w); print('secondo',w['p2'],flush=True)
