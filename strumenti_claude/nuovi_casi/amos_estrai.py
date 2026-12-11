# Estrae singoli volumi AMOS22 (Zenodo 7295661, CC BY 4.0) dallo zip remoto con richieste HTTP a intervalli, senza scaricare 17 GB.
import sys
from remotezip import RemoteZip
URL = 'https://zenodo.org/records/7295661/files/amos22_unlabeled_ct_6200_6899.zip?download=1'
with RemoteZip(URL) as z:
    nomi = z.namelist()
    for want in sys.argv[1:]:
        m = [n for n in nomi if want in n]; print(want, m)
        for n in m: z.extract(n, '/Volumes/Caloggero/_nuovi_grezzi/amos/')
