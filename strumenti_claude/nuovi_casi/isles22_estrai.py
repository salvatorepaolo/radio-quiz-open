# Estrae dallo zip remoto ISLES 2022 (Zenodo 7153326, CC BY 4.0) solo i soggetti richiesti.
import sys, os
from remotezip import RemoteZip
URL='https://zenodo.org/records/7153326/files/ISLES-2022.zip?download=1'
with RemoteZip(URL, headers={'User-Agent':'Mozilla/5.0'}) as z:
    nomi=z.namelist()
    for s in sys.argv[1:]:
        m=[n for n in nomi if f'sub-strokecase{s}_' in n and not n.endswith('/')]
        d=f's{s}'; os.makedirs(d,exist_ok=True)
        for n in m:
            with open(f'{d}/'+os.path.basename(n),'wb') as f: f.write(z.read(n))
        print(s,[os.path.basename(n) for n in m],flush=True)
