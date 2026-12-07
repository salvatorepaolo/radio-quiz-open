# sistema_l2.py (7/12/2026, revisione radiologica dei casi di secondo livello): correzioni di presentazione, rilanciabile.
#  1. Tomosintesi: orientamento di lettura come le 2D (destra con il capezzolo a sinistra, sinistra con il capezzolo a
#     destra). Le DBT Hologic della mammella sinistra arrivano con PatientOrientation P\L: viste come una destra.
#  2. RM: le serie con ImageOrientationPatient -1\0\0\0\-1\0 (GE) si ruotano di 180°: destra della paziente a sinistra
#     dello schermo e parte anteriore in alto, come le altre RM (convenzione radiologica).
#  3. RM: «— fase 1/2» e «— fase 2/2» (dinamica in due tempi) diventano «pre-contrasto» e «post-contrasto».
#  4. RM: se manca, si aggiunge la sottrazione (post − pre, valori negativi a zero): in senologia si legge sulle
#     sottrazioni e sulla MIP (ACR BI-RADS MRI; EUSOBI 2015, Mann et al., Eur Radiol 2015;25:3669).
# Uso: python sistema_l2.py caso-scr2-001 … (sul Mac, venv /Volumes/Disco_dati/_dbt/venv con pylibjpeg)
import os,sys,json,re,copy,numpy as np,pydicom
from pydicom.uid import ExplicitVRLittleEndian,generate_uid
CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'
PO={('L','CC'):['A','R'],('L','MLO'):['A','FR'],('L','ML'):['A','F'],('L','XCCL'):['A','R'],
    ('R','CC'):['P','L'],('R','MLO'):['P','FL'],('R','ML'):['P','F'],('R','XCCL'):['P','L']}
def scrivi(d,a,f):
    if d.file_meta.TransferSyntaxUID.is_compressed: d.file_meta.TransferSyntaxUID=ExplicitVRLittleEndian
    a=np.asarray(a); d.BitsAllocated=16; d.BitsStored=16; d.HighBit=15
    if a.min()<0: a=np.clip(a,0,None)
    d.PixelRepresentation=0; d.PixelData=a.astype(np.uint16).tobytes(); d.Rows,d.Columns=a.shape
    for k in ('LargestImagePixelValue','SmallestImagePixelValue'):
        if k in d: del d[k]
    d.save_as(f,enforce_file_format=True)
def tomo(base,s):
    fs=[base+f for f in s['files']]; d=pydicom.dcmread(fs[0],stop_before_pixels=True)
    lat=str(d.get('ImageLaterality','')); vp=str(d.get('ViewPosition','')); po=list(d.get('PatientOrientation') or [])
    giusto=PO.get((lat,vp))
    if not giusto or not po: return 0
    if po[0]==giusto[0] and po==giusto: return 0
    gira=po[0]!=giusto[0]
    for f in fs:
        d=pydicom.dcmread(f); a=d.pixel_array
        if gira: a=a[:,::-1]
        d.PatientOrientation=giusto
        if gira: d.DerivationDescription=(str(d.get('DerivationDescription',''))+'; specchiata in orizzontale per la lettura')[:1024]
        scrivi(d,a,f)
    return len(fs) if gira else 0
def ruota_rm(base,s):
    fs=[base+f for f in s['files']]; d=pydicom.dcmread(fs[0],stop_before_pixels=True)
    iop=[round(float(x)) for x in d.get('ImageOrientationPatient',[1,0,0,0,1,0])]
    if iop!=[-1,0,0,0,-1,0]: return 0
    for f in fs:
        d=pydicom.dcmread(f); a=d.pixel_array[::-1,::-1]
        ps=[float(x) for x in d.PixelSpacing]; R,C=d.Rows,d.Columns; ipp=[float(x) for x in d.ImagePositionPatient]
        # ultimo pixel dell'immagine originale = nuovo primo pixel: riga -x, colonna -y
        ipp=[ipp[0]-(C-1)*ps[1],ipp[1]-(R-1)*ps[0],ipp[2]]
        d.ImageOrientationPatient=[1,0,0,0,1,0]; d.ImagePositionPatient=[round(x,4) for x in ipp]
        scrivi(d,a,f)
    return len(fs)
def vol(base,s):
    L=[]
    for f in s['files']:
        d=pydicom.dcmread(base+f); L.append((float(d.ImagePositionPatient[2]),f,d))
    L.sort(key=lambda x:x[0]); return L
def sottrazione(base,S,i_pre,i_post):
    pre,post=vol(base,S[i_pre]),vol(base,S[i_post])
    if len(pre)!=len(post) or any(abs(a[0]-b[0])>0.01 for a,b in zip(pre,post)): print('  sottrazione: strati diversi, salto'); return None
    cart=os.path.dirname(S[i_post]['files'][0])+'_SOTTR'; os.makedirs(base+cart,exist_ok=True)
    su=generate_uid(prefix=None); files=[]
    for k,((z,_,dp),(_,_,dq)) in enumerate(zip(pre,post)):
        a=dq.pixel_array.astype(np.int32)-dp.pixel_array.astype(np.int32)
        e=copy.deepcopy(dq); e.SeriesInstanceUID=su; e.SOPInstanceUID=generate_uid(prefix=None); e.file_meta.MediaStorageSOPInstanceUID=e.SOPInstanceUID
        e.SeriesNumber=int(dq.get('SeriesNumber',0) or 0)+500; e.InstanceNumber=k+1; e.ImageType=['DERIVED','SECONDARY','SUBTRACTION']
        e.SeriesDescription='Sottrazione (post - pre)'; e.DerivationDescription='Sottrazione post-contrasto meno pre-contrasto, valori negativi a zero (radio-quiz)'
        for t in ('WindowCenter','WindowWidth'):
            if t in e: del e[t]
        f=f'{cart}/img_{k+1:05d}.dcm'; scrivi(e,np.clip(a,0,65535),base+f); files.append(f)
    nome=re.sub(r' · post-contrasto$','',S[i_post]['descrizione'])
    return {**{k:v for k,v in S[i_post].items() if k!='files'},'descrizione':nome+' · sottrazione (post − pre)','files':files}
NOTE=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'revisione_l2_note.json')))
def note(cid):
    # righe della revisione radiologica (revisione_l2_note.json): in fondo ad anamnesi e nota per il docente, una volta sola
    base=CF+cid+'/'; c=json.load(open(base+'caso.json')); cambia=False
    for campo,sep in (('anamnesi','\n'),('nota_docente',' ')):
        r=NOTE[campo if campo=='anamnesi' else 'nota'].get(cid)
        if r and r[0] not in c.get(campo,''): c[campo]=(c.get(campo,'')+sep+r[0]).strip(); cambia=True
    if cambia: json.dump(c,open(base+'caso.json','w'),ensure_ascii=False,indent=1); open(base+'AGGIORNA','w').write('note\n')
    return cambia
for cid in sys.argv[1:]:
    base=CF+cid+'/'
    if cid.startswith('caso-scr-'): print(cid,'note' if note(cid) else 'note già presenti'); continue
    S=json.load(open(base+'serie.json')); log=[]
    for s in S:
        if 'TOMO' in s['descrizione'] and len(s['files'])>1:
            n=tomo(base,s)
            if n: log.append(f"tomosintesi specchiata: {s['descrizione']}")
        if s['descrizione'].startswith('RM'):
            n=ruota_rm(base,s)
            if n: log.append(f"RM ruotata di 180°: {s['descrizione']}")
    ren={}
    for s in S:
        v=s['descrizione']; s['descrizione']=s['descrizione'].replace(' — fase 1/2',' · pre-contrasto').replace(' — fase 2/2',' · post-contrasto')
        if v!=s['descrizione']: ren[v]=s['descrizione']
    if not any('sottrazione' in s['descrizione'].lower() or 'SUB' in s['descrizione'] for s in S):
        rm=[(i,s['descrizione']) for i,s in enumerate(S) if s['descrizione'].startswith('RM')]
        ipre=next((i for i,t in rm if t.endswith('· pre-contrasto')),None) or next((i for i,t in rm if re.search(r'\bpre\b',t,re.I) and not re.search(r'\bpost\b',t,re.I)),None)
        ipost=next((i for i,t in rm if t.endswith('· post-contrasto')),None) or next((i for i,t in rm if re.search(r'\bpost\b',t,re.I) and not re.search(r'\bpre\b',t,re.I)),None)
        if ipre is not None and ipost is not None:
            n=sottrazione(base,S,ipre,ipost)
            if n: S.insert(ipost+1,n); log.append('aggiunta '+n['descrizione'])
    json.dump(S,open(base+'serie.json','w'),ensure_ascii=False,indent=1)
    if ren:
        c=json.load(open(base+'caso.json')); t=json.dumps(c,ensure_ascii=False)
        for a,b in ren.items(): t=t.replace(a,b)
        json.dump(json.loads(t),open(base+'caso.json','w'),ensure_ascii=False,indent=1)
    open(base+'AGGIORNA','w').write('sistema_l2\n')
    if note(cid): log.append('note della revisione')
    print(cid,'; '.join(log) or 'niente da cambiare')
