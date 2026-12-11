# Estrae singoli volumi AMOS-MM (imagesTr.zip / imagesVa.zip su Google Drive, CC BY-ND 4.0) con richieste a intervalli.
import sys
from remotezip import RemoteZip
ID = {'Tr': '1y0fKm_SSa3uriBLrh1pez34jhclAOglA', 'Va': '1w8HFuWqauIgVQMZVt7XefD6QibmWJHBL'}
parte = sys.argv[1]
URL = f'https://drive.usercontent.google.com/download?id={ID[parte]}&export=download&confirm=t'
with RemoteZip(URL) as z:
    nomi = z.namelist()
    for want in sys.argv[2:]:
        m = [n for n in nomi if want in n]; print(want, m)
        for n in m: z.extract(n, '/Volumes/Caloggero/_nuovi_grezzi/amosmm/')
