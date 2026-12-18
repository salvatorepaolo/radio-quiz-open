from idc_index import IDCClient
import pandas as pd; pd.set_option('display.width', 260); pd.set_option('display.max_rows', 500); pd.set_option('display.max_colwidth', 60)
c = IDCClient()
q = """
SELECT collection_id, PatientID, PatientAge, PatientSex, StudyDate, Modality, BodyPartExamined, SeriesDescription, series_size_MB, instanceCount, SeriesInstanceUID
FROM index
WHERE (collection_id='tcga_read' AND Modality='MR')
   OR (collection_id IN ('cmb_crc','cmb_mml','qin_sarcoma','cmb_brca','cmb_lca','cmb_pca') AND Modality='MR' AND UPPER(BodyPartExamined) IN ('SHOULDER','KNEE','PELVIS'))
   OR (collection_id='varepop_apollo' AND Modality='CT')
   OR (collection_id='cptac_ucec' AND Modality='US')
ORDER BY collection_id, PatientID, StudyDate, SeriesDescription
"""
print(c.sql_query(q).drop(columns=['SeriesInstanceUID']).to_string())
