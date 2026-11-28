# scarica.py (28/11): TC encefalo candidate da TotalSegmentator v2 (Zenodo 10047292, CC BY 4.0) con richieste parziali (remotezip)
# uso: python scarica.py s1409 s1410 ...   -> /Volumes/Caloggero/piattaforma-quiz/_tcia_grezzi/totalseg/<id>_{ct,brain,skull}.nii.gz
import sys, os
from remotezip import RemoteZip
U='https://zenodo.org/api/records/10047292/files/Totalsegmentator_dataset_v201.zip/content'
OUT='/Volumes/Caloggero/piattaforma-quiz/_tcia_grezzi/totalseg'
with RemoteZip(U) as z:
    nomi=set(z.namelist())
    for s in sys.argv[1:]:
        for parte,dest in (('ct.nii.gz','ct'),('segmentations/brain.nii.gz','brain'),('segmentations/skull.nii.gz','skull')):
            n=f'{s}/{parte}'
            if n not in nomi: print('manca',n,flush=True); continue
            p=f'{OUT}/{s}_{dest}.nii.gz'
            if os.path.exists(p): continue
            open(p+'.tmp','wb').write(z.read(n)); os.rename(p+'.tmp',p); print('ok',p,flush=True)
print('FINE',flush=True)
