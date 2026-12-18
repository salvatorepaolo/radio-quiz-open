# cerca su IDC RM della spalla vere (non etichette sbagliate): serie con descrizione da spalla
from idc_index import IDCClient
c = IDCClient()
q = """
SELECT collection_id, PatientID, StudyInstanceUID, BodyPartExamined, SeriesDescription, license_short_name, series_size_MB
FROM index
WHERE Modality='MR' AND (UPPER(BodyPartExamined) LIKE '%SHOULDER%' OR UPPER(SeriesDescription) LIKE '%SHOULD%' OR UPPER(SeriesDescription) LIKE '%SPALLA%' OR UPPER(SeriesDescription) LIKE '%ROTATOR%' OR UPPER(SeriesDescription) LIKE '%HUMER%')
ORDER BY 1,2
"""
df = c.sql_query(q)
import pandas as pd; pd.set_option('display.width', 250); pd.set_option('display.max_rows', 400); pd.set_option('display.max_colwidth', 40)
print(df.to_string())
