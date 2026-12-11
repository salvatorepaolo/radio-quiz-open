# scarica da IDC le serie TC di HCC_079 (HCC-TACE-Seg, CC BY 4.0): basale 2004-07-24 e controllo 2004-09-25
import csv
from idc_index import index
S=[r['SeriesInstanceUID'] for r in csv.DictReader(open('/Volumes/Caloggero/strumenti_claude/nuovi/hcc_tace_series.csv')) if r['PatientID']=='HCC_079' and r['Modality']=='CT']
print(len(S),'serie'); c=index.IDCClient(); c.download_from_selection(seriesInstanceUID=S, downloadDir='/Volumes/Caloggero/_nuovi_grezzi/hcc_tace/HCC_079')
print('FINE')
