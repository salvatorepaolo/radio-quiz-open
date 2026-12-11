# cq500_serie.py (10/12/2026): scarica da CQ500 (S3 di qure.ai, lento per connessione) solo alcune serie di un paziente,
# con molte richieste parziali in parallelo. uso: python cq500_serie.py <n> "<regex serie>" [thread]
import sys, re, os, concurrent.futures as cf
from remotezip import RemoteZip
n, rx = sys.argv[1], re.compile(sys.argv[2]); T = int(sys.argv[3]) if len(sys.argv) > 3 else 24
U = f'https://s3.ap-south-1.amazonaws.com/qure.headct.study/CQ500-CT-{n}.zip'
with RemoteZip(U) as z: membri = [m for m in z.namelist() if m.endswith('.dcm') and rx.search(m.split('/')[-2])]
membri = [m for m in membri if not os.path.exists(m)]
print(n, len(membri), 'file da scaricare', flush=True)
def lotto(ms):
    with RemoteZip(U) as z:
        for m in ms: z.extract(m, '.')
    return len(ms)
parti = [membri[i::T] for i in range(T)]
with cf.ThreadPoolExecutor(T) as ex: print('fatti', sum(ex.map(lotto, [p for p in parti if p])), flush=True)
