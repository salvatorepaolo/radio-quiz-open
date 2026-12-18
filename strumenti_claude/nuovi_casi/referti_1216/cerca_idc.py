# cerca su IDC collezioni utili per i modelli di referto senza casi (16/12/2026)
from idc_index import IDCClient
c = IDCClient()
q = """
SELECT collection_id, Modality, BodyPartExamined, license_short_name, COUNT(DISTINCT PatientID) AS paz
FROM index
WHERE (Modality='MR' AND (UPPER(BodyPartExamined) LIKE '%RECT%' OR UPPER(BodyPartExamined) LIKE '%KNEE%' OR UPPER(BodyPartExamined) LIKE '%SHOULDER%' OR UPPER(BodyPartExamined) LIKE '%PELVIS%'))
   OR (Modality='CT' AND (UPPER(BodyPartExamined) LIKE '%HEART%' OR UPPER(BodyPartExamined) LIKE '%CARD%' OR UPPER(BodyPartExamined) LIKE '%CORON%'))
   OR (Modality='US')
   OR (UPPER(collection_id) LIKE '%RECT%' OR UPPER(collection_id) LIKE '%PANCREA%' OR UPPER(collection_id) LIKE '%KNEE%' OR UPPER(collection_id) LIKE '%CARDIAC%' OR UPPER(collection_id) LIKE '%CORON%')
GROUP BY 1,2,3,4 ORDER BY 1
"""
df = c.sql_query(q)
import pandas as pd; pd.set_option('display.width', 250); pd.set_option('display.max_rows', 400)
print(df.to_string())
