# scarica_ts.py (10/12): TC di TotalSegmentator v2 (Zenodo 10047292, CC BY 4.0) con richieste parziali (remotezip)
# uso: python scarica_ts.py <cartella> s1406:ct,skull s1151:ct,femur_right,iliac_artery_right ...
import sys, os
from remotezip import RemoteZip
U = 'https://zenodo.org/api/records/10047292/files/Totalsegmentator_dataset_v201.zip/content'
OUT = sys.argv[1]
with RemoteZip(U) as z:
    nomi = set(z.namelist())
    for arg in sys.argv[2:]:
        s, parti = arg.split(':')
        for p in parti.split(','):
            n = f'{s}/ct.nii.gz' if p == 'ct' else f'{s}/segmentations/{p}.nii.gz'
            if n not in nomi: print('manca', n, flush=True); continue
            d = f'{OUT}/{s}_{p}.nii.gz'
            if os.path.exists(d): continue
            open(d + '.tmp', 'wb').write(z.read(n)); os.rename(d + '.tmp', d); print('ok', d, flush=True)
print('FINE', flush=True)
