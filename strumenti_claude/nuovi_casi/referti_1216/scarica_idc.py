# scarica i pazienti scelti da IDC (16/12/2026) in _tcia_grezzi/referti_1216/<collezione>/<paziente>
import sys, os
from idc_index import IDCClient
c = IDCClient()
BASE = '/Volumes/Caloggero/_tcia_grezzi/referti_1216'
print(c.sql_query("SELECT collection_id, PatientID, Modality, SeriesDescription, instanceCount, series_size_MB FROM index WHERE collection_id='varepop_apollo'").to_string())
for col, paz in [('cmb_crc', 'MSB-07414'), ('cmb_mml', 'MSB-08228'), ('cptac_ucec', 'C3N-02436')]:
    d = os.path.join(BASE, col, paz); os.makedirs(d, exist_ok=True)
    uids = c.sql_query(f"SELECT SeriesInstanceUID FROM index WHERE collection_id='{col}' AND PatientID='{paz}' AND Modality IN ('MR','US','CT')")['SeriesInstanceUID'].tolist()
    print(col, paz, len(uids), 'serie', flush=True)
    c.download_from_selection(seriesInstanceUID=uids, downloadDir=d, dirTemplate='%SeriesInstanceUID', quiet=True)
    print('fatto', col, paz, flush=True)
