# dbt_prepara.py (6/12/2026): tomosintesi BCS-DBT (TCIA, CC BY-NC 4.0) -> volumi leggeri per lo screening di radio-quiz
# Per ogni proiezione: decodifica JPEG 2000, orientamento corretto come duke-dbt-data (Buda et al. 2021: se il lato
# dell'immagine non coincide con la proiezione si ruota di 180 gradi; le box di riferimento sono date in questo verso),
# ritaglio dell'aria intorno alla mammella, media 2x2 nel piano (pixel circa 0,2 mm) e strati di 2 mm (media di 2 strati da 1 mm).
# Uscita: prep/<studio>_<vista>.npz (uint16) e .json con ritaglio, rotazione, riga del capezzolo; PNG per la revisione.
import sys,os,io,json,glob,numpy as np
from multiprocessing import Pool
import pydicom
from pydicom.encaps import generate_frames
from PIL import Image
B='/Volumes/Caloggero/_tcia_grezzi/bcs_dbt'
OUT=os.environ.get('DBT_PREP',B+'/prep'); os.makedirs(OUT,exist_ok=True); os.makedirs(OUT+'/png',exist_ok=True)
def trova(serie):
    l=glob.glob(f'{B}/dicom/{serie}/*.dcm'); return l[0] if l else None
def lavora(job):
    st,vista,serie=job
    dst=f'{OUT}/{st}_{vista}'
    if os.path.exists(dst+'.json') or os.path.exists(f'{B}/prep/{st}_{vista}.json'): return dst
    f0=trova(serie)
    if not f0: return dst+' (DICOM assente)'
    d=pydicom.dcmread(f0)
    n=int(d.NumberOfFrames)
    vol=np.stack([np.array(Image.open(io.BytesIO(f))) for f in generate_frames(d.PixelData,number_of_frames=n)]).astype(np.uint16)
    # lato dell'immagine dalla somma dei bordi (come duke_dbt_data._get_image_laterality, sul primo strato)
    s0=vol[0]; lat='R' if s0[:,0].sum()<s0[:,-1].sum() else 'L'
    ruota=lat!=vista[0].upper()
    if ruota: vol=vol[:,::-1,::-1]
    mx=vol.max(0)
    mask=mx>max(30,np.percentile(mx,5)+20)
    rows=np.where(mask.mean(1)>0.002)[0]; cols=np.where(mask.mean(0)>0.002)[0]
    r0,r1=max(0,rows.min()-40),min(mx.shape[0],rows.max()+40); c0,c1=max(0,cols.min()-40),min(mx.shape[1],cols.max()+40)
    r0-=r0%2; c0-=c0%2; r1-=(r1-r0)%2; c1-=(c1-c0)%2
    v=vol[:,r0:r1,c0:c1].astype(np.float32)
    v=v.reshape(n,(r1-r0)//2,2,(c1-c0)//2,2).mean((2,4))
    ns=n//2; v=v[:ns*2].reshape(ns,2,*v.shape[1:]).mean(1)
    v=np.round(v).astype(np.uint16)
    # capezzolo: riga in cui la mammella si allunga di più lontano dalla parete toracica (strato centrale)
    m=(v.max(0)>max(30,np.percentile(v.max(0),5)+20))
    est=m.sum(1); riga=int(np.argmax(np.convolve(est,np.ones(15)/15,'same')))
    sx=vista[0]=='l'   # sinistra: parete a sinistra, capezzolo verso destra
    col=np.where(m[riga])[0]; cap_col=int(col.max() if sx else col.min()) if len(col) else 0
    info=dict(studio=st,vista=vista,serie=serie,n_orig=n,ruotata=bool(ruota),lato_img=lat,ritaglio=[int(r0),int(r1),int(c0),int(c1)],
      shape=list(v.shape),capezzolo=[riga,cap_col],wc=float(d.SharedFunctionalGroupsSequence[0].FrameVOILUTSequence[0].WindowCenter),
      ww=float(d.SharedFunctionalGroupsSequence[0].FrameVOILUTSequence[0].WindowWidth),spessore=float(getattr(d.SharedFunctionalGroupsSequence[0].PixelMeasuresSequence[0],'SliceThickness',0) or 0),
      vp=str(getattr(d,'ViewPosition','')),po=list(getattr(d,'PatientOrientation',[]) or []),desc=str(getattr(d,'StudyDescription','')))
    np.savez_compressed(dst+'.npz',v=v)
    lo,hi=info['wc']-info['ww']/2,info['wc']+info['ww']/2
    im=np.clip((v[ns//2].astype(np.float32)-lo)/(hi-lo)*255,0,255).astype(np.uint8)
    Image.fromarray(im).resize((im.shape[1]//2,im.shape[0]//2)).save(f'{OUT}/png/{st}_{vista}_centro.png')
    json.dump(info,open(dst+'.json','w'))
    return dst
if __name__=='__main__':
    sel=json.load(open(B+'/selezione.json'))
    jobs=[(x['study'],v,x['series'][v]) for x in sel for v in x['views']]
    with Pool(6) as p:
        for r in p.imap_unordered(lavora,jobs): print(r,flush=True)
    open(OUT+'/FATTO','w').write('ok')
