# Adrenal-ACC-Ki67-Seg (TCIA, CC BY 4.0): scarica le 53 SEG da IDC e misura il volume del tumore (diametro equivalente)
import glob, json, pydicom, numpy as np
from idc_index import index
D='/Volumes/Caloggero/_nuovi_grezzi/adrenal/'
c=index.IDCClient()
q=c.sql_query("SELECT PatientID, SeriesInstanceUID FROM index WHERE collection_id='adrenal_acc_ki67_seg' AND Modality='SEG'")
c.download_from_selection(seriesInstanceUID=list(q.SeriesInstanceUID), downloadDir=D+'seg')
R=[]
for f in glob.glob(D+'seg/**/*.dcm', recursive=True):
    d=pydicom.dcmread(f); px=d.pixel_array; px=px if px.ndim==3 else px[None]
    fg=d.SharedFunctionalGroupsSequence[0].PixelMeasuresSequence[0]; sp=[float(x) for x in fg.PixelSpacing]; th=float(fg.SliceThickness)
    vol=px.astype(bool).sum()*sp[0]*sp[1]*th; diam=(6*vol/np.pi)**(1/3)
    ref=d.ReferencedSeriesSequence[0].SeriesInstanceUID
    R.append({'paz':d.PatientID,'vol_ml':round(vol/1000,1),'diam_mm':round(diam),'ref':ref,'segmenti':[s.SegmentLabel for s in d.SegmentSequence]})
R.sort(key=lambda r:r['vol_ml']); json.dump(R,open(D+'volumi.json','w'),indent=1)
for r in R[:15]: print(r['paz'],r['vol_ml'],'mL',r['diam_mm'],'mm',r['segmenti'])
