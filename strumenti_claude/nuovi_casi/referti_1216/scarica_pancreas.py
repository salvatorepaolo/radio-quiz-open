# pancreas normale da IDC (pancreas_ct, CC BY): 3 pazienti per scegliere la base della cisti simulata
import os
from idc_index import IDCClient
c = IDCClient(); D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/pancreas_ct'; os.makedirs(D, exist_ok=True)
df = c.sql_query("SELECT PatientID, SeriesInstanceUID, PatientAge, PatientSex, instanceCount FROM index WHERE collection_id='pancreas_ct' AND Modality='CT' ORDER BY PatientID LIMIT 6")
print(df.to_string(), flush=True)
c.download_from_selection(seriesInstanceUID=df['SeriesInstanceUID'].tolist()[:4], downloadDir=D, dirTemplate='%PatientID', quiet=True)
print('fatto', flush=True)
