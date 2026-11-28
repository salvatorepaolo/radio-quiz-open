# scrivi_dicom.py VOLUME.npy SOGGETTO CARTELLA_LAVORO USCITA "DESCRIZIONE DERIVAZIONE": serie DICOM CT assiale dal volume LPS
# (come emorragia/scrivi_dicom.py, ma con orientamento e spaziatura presi dall'affine del NIfTI: alcune TC sono oblique)
import sys, json, os, numpy as np
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import ExplicitVRLittleEndian, generate_uid, CTImageStorage
f,s,W,D,der=sys.argv[1:6]
v=np.load(f); pos=np.load(f'{W}/{s}_pos.npy'); g=json.load(open(f'{W}/{s}_geo.json'))
os.makedirs(D,exist_ok=True)
st,se,fr=generate_uid(),generate_uid(),generate_uid(); n=v.shape[0]
for i in range(n):
    k=n-1-i                                   # istanza 1 = vertice
    fm=FileMetaDataset(); fm.MediaStorageSOPClassUID=CTImageStorage; uid=generate_uid(); fm.MediaStorageSOPInstanceUID=uid; fm.TransferSyntaxUID=ExplicitVRLittleEndian
    ds=FileDataset(None,{},file_meta=fm,preamble=b'\0'*128)
    ds.SpecificCharacterSet='ISO_IR 100'; ds.ImageType=['DERIVED','SECONDARY','AXIAL']
    ds.SOPClassUID=CTImageStorage; ds.SOPInstanceUID=uid; ds.Modality='CT'
    ds.SeriesDescription='TC encefalo senza mdc 1.5 mm'; ds.BodyPartExamined='HEAD'
    ds.DerivationDescription=der
    ds.PatientName='ANONIMO'; ds.PatientID='anonimo'; ds.PatientPosition='HFS'
    ds.StudyInstanceUID=st; ds.SeriesInstanceUID=se; ds.FrameOfReferenceUID=fr
    ds.SeriesNumber=2; ds.InstanceNumber=i+1
    ds.ImagePositionPatient=[f'{x:.4f}' for x in pos[k]]; ds.ImageOrientationPatient=[f'{x:.6f}' for x in g['iop']]
    ds.SliceThickness=f"{g['st']:.3f}"; ds.SliceLocation=f'{pos[k][2]:.2f}'; ds.PixelSpacing=[f"{g['ps'][0]:.4f}",f"{g['ps'][1]:.4f}"]
    ds.SamplesPerPixel=1; ds.PhotometricInterpretation='MONOCHROME2'; ds.Rows,ds.Columns=v.shape[1],v.shape[2]
    ds.BitsAllocated=16; ds.BitsStored=16; ds.HighBit=15; ds.PixelRepresentation=1
    ds.RescaleIntercept='0'; ds.RescaleSlope='1'; ds.RescaleType='HU'; ds.WindowCenter='40'; ds.WindowWidth='80'
    a=np.clip(np.round(v[k]),-1024,3071).astype(np.int16); ds.PixelData=a.tobytes()
    ds.save_as(os.path.join(D,'img_%04d.dcm'%(i+1)),enforce_file_format=True)
print(n,'file in',D)
