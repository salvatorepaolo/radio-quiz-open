# rx2dcm_1219.py (19/12/2026): radiografie PNG/JPG di collezioni aperte -> DX DICOM per casi-free (263 FracAtlas, 264 GRAZPEDWRI-DX).
# Pixel della collezione invariati (8 bit per FracAtlas JPG, 16 bit per GRAZPEDWRI PNG); nessun dato personale salvo eta e sesso
# della collezione; ImageType DERIVED e DerivationDescription dichiarano la conversione.
import os, json, numpy as np, pydicom
from PIL import Image
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'
def scrivi(cid, serie, parte, eta='', sesso='', descr_studio='RX'):
    study=generate_uid(); voci=[]
    for n,s in enumerate(serie,1):
        a=np.array(Image.open(s['file'])); a=a[...,0] if a.ndim==3 else a
        bits=16 if a.dtype==np.uint16 else 8; a=a.astype(np.uint16 if bits==16 else np.uint8)
        cart=f'{n:04d}_{s["nome"]}'; os.makedirs(f'{CF}{cid}/serie/{cart}',exist_ok=True)
        m=FileMetaDataset(); m.MediaStorageSOPClassUID='1.2.840.10008.5.1.4.1.1.1.1'; m.MediaStorageSOPInstanceUID=generate_uid(); m.TransferSyntaxUID=ExplicitVRLittleEndian
        d=Dataset(); d.file_meta=m; d.is_little_endian=True; d.is_implicit_VR=False
        d.SOPClassUID=m.MediaStorageSOPClassUID; d.SOPInstanceUID=m.MediaStorageSOPInstanceUID
        d.StudyInstanceUID=study; d.SeriesInstanceUID=generate_uid(); d.FrameOfReferenceUID=generate_uid()
        d.Modality='DX'; d.PatientName=f'ANONIMO^{cid}'; d.PatientID=cid; d.PatientAge=eta; d.PatientSex=sesso
        d.SeriesDescription=s['descr']; d.SeriesNumber=n; d.InstanceNumber=1
        d.BodyPartExamined=parte; d.ViewPosition=s.get('vista',''); 
        if s.get('lato'): d.ImageLaterality=s['lato']
        d.ImageType=['DERIVED','SECONDARY']; d.DerivationDescription=s['deriv']; d.ImageComments=s['commento']
        d.PresentationIntentType='FOR PRESENTATION'; d.BurnedInAnnotation='NO'
        d.SamplesPerPixel=1; d.PhotometricInterpretation='MONOCHROME2'; d.Rows,d.Columns=a.shape
        d.BitsAllocated=bits; d.BitsStored=bits; d.HighBit=bits-1; d.PixelRepresentation=0
        if s.get('spacing'): d.ImagerPixelSpacing=[s['spacing'],s['spacing']]; d.PixelSpacing=[s['spacing'],s['spacing']]
        lo,hi=np.percentile(a,[0.5,99.5]); d.WindowCenter=float((lo+hi)/2); d.WindowWidth=float(hi-lo)
        d.PixelData=a.tobytes(); f=f'{CF}{cid}/serie/{cart}/img_00001.dcm'; d.save_as(f,write_like_original=False)
        voci.append({'descrizione':s['descr'],'numero':n,'files':[f'serie/{cart}/img_00001.dcm']}); print(cid,cart,a.shape,a.dtype)
    json.dump(voci,open(f'{CF}{cid}/serie.json','w'),ensure_ascii=False,indent=1)
FA='/Volumes/Caloggero/_nuovi_grezzi/fracatlas/FracAtlas/images/Fractured/IMG0002337.jpg'
scrivi('caso-tcia-263',[{'file':FA,'nome':'RX_bacino_AP','descr':'RX bacino e anche, proiezione AP','vista':'AP',
  'deriv':'Convertita da JPG a 8 bit della collezione FracAtlas (CC BY 4.0): non e un DICOM originale','commento':'FracAtlas IMG0002337.jpg'}],'PELVIS')
G='/Volumes/Disco_dati/_fratture/grezzi/estratti/'
dg='Convertita da PNG a 16 bit della collezione GRAZPEDWRI-DX (CC BY 4.0): non e un DICOM originale'
scrivi('caso-tcia-264',[{'file':G+'1407_0719149567_01_WRI-L1_M017.png','nome':'RX_polso_PA','descr':'RX polso sinistro, proiezione PA','vista':'PA','lato':'L','spacing':0.144,'deriv':dg,'commento':'GRAZPEDWRI-DX 1407_0719149567_01_WRI-L1_M017'},
  {'file':G+'1407_0719149648_01_WRI-L2_M017.png','nome':'RX_polso_LL','descr':'RX polso sinistro, proiezione laterale','vista':'LL','lato':'L','spacing':0.144,'deriv':dg,'commento':'GRAZPEDWRI-DX 1407_0719149648_01_WRI-L2_M017'}],'WRIST','017Y','M')
