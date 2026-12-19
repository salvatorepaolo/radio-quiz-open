# rifai_023_054_1219.py (19/12/2026): sostituisce le bozze scr-023 (CMMD D2-0199, tumore non riconoscibile) e
# scr-054 (EA1141-4339969, opacità ovali dubbie) con CMMD D2-0719 (massa destra visibile in CC e MLO) ed
# EA1141-1004399 (negativo). Stesse posizioni nell'elenco: la numerazione delle sessioni non cambia.
import sys, json, glob, os, shutil, numpy as np, pydicom, pandas as pd
sys.path.insert(0,'/Volumes/Caloggero/strumenti_claude/screening'); import screening_4viste as S
def ea(pid):   # i download da IDC del 19/12 hanno un livello di cartelle in più
    D={}
    for f in glob.glob(f'{S.G2}/ea1141/dicom/{pid}/**/*.dcm',recursive=True):
        d=pydicom.dcmread(f,stop_before_pixels=True); k=str(getattr(d,'SeriesDescription','')).replace(' ','')
        if str(d.get('PresentationIntentType','')).upper()=='FOR PROCESSING': continue
        if k in S.VISTE and k not in D:
            d=pydicom.dcmread(f); a=d.pixel_array.astype(np.float32)
            if d.PhotometricInterpretation=='MONOCHROME1': a=a.max()-a
            D[k]=(a,list(d.PatientOrientation),float(d.ImagerPixelSpacing[0]))
    return D
S.immagini_ea=ea
k=pd.read_excel(S.R+'/piattaforma-quiz/clinici/cmmd_clinical.xlsx'); r=k[k.ID1=='D2-0719'].iloc[0]
d=pd.read_parquet('/Volumes/Caloggero/_tcia_grezzi/ea1141/clinici/ea1141_demographics/000000000000.parquet').set_index('dicom_patient_id')
F=S.G+'/screening_4viste.json'; sel=json.load(open(F))
assert sel[22]['pz']=='D2-0199' and sel[53]['pz']=='EA1141-4339969'
sel[22]=dict(fonte='CMMD',pz='D2-0719',classe='cancro',lato=r.LeftRight,abn=r.abnormality,eta=int(r.Age),sub=None if pd.isna(r.subtype) else r.subtype)
sel[53]=dict(fonte='EA1141',pz='EA1141-1004399',classe='normale',eta=int(d.loc['EA1141-1004399','age']),br='1-2')
json.dump(sel,open(F,'w'),indent=1)
for i in (22,53):
    cid=f'caso-scr-{i+1:03d}'; shutil.rmtree(S.CF+cid+'/serie',ignore_errors=True)
    S.caso(cid,sel[i]); print('ok',cid,sel[i])
