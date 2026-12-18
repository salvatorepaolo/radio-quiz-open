# scarica Ar-PlaqSegm1 (Mendeley Data 10.17632/8srkpz52dy.2, CC BY 4.0) in _tcia_grezzi/referti_1216/arplaq
import json, os, urllib.request, concurrent.futures as cf
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; radio-quiz didattica)'}
def apri(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60)
D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/arplaq'; os.makedirs(D, exist_ok=True)
meta = json.load(apri('https://data.mendeley.com/public-api/datasets/8srkpz52dy'))
json.dump(meta, open(os.path.join(D, '_meta.json'), 'w'), indent=1)
files = [(f['filename'], f['content_details']['download_url']) for f in meta['files'] if f.get('content_details')]
print(len(files), 'file', flush=True)
def get(x):
    n, u = x; p = os.path.join(D, n)
    if os.path.exists(p) and os.path.getsize(p) > 0: return
    for _ in range(3):
        try: open(p, 'wb').write(apri(u).read()); return
        except Exception as e: err = e
    print('ERRORE', n, err, flush=True)
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(get, files))
print('fatto', flush=True)
