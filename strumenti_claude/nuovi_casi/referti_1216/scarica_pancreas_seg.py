import os
from idc_index import IDCClient
c = IDCClient(); D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/pancreas_ct_seg'; os.makedirs(D, exist_ok=True)
paz = sorted(os.listdir('/Volumes/Caloggero/_tcia_grezzi/referti_1216/pancreas_ct'))
df = c.sql_query("SELECT PatientID, SeriesInstanceUID FROM index WHERE collection_id='pancreas_ct' AND Modality='SEG' AND PatientID IN (%s)" % ','.join("'%s'" % p for p in paz))
print(df.to_string(), flush=True)
c.download_from_selection(seriesInstanceUID=df['SeriesInstanceUID'].tolist(), downloadDir=D, dirTemplate='%PatientID', quiet=True)
print('fatto', flush=True)
