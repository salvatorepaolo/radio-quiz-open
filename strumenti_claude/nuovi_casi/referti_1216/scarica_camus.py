# CAMUS (CC BY-NC-SA 4.0, Leclerc et al. IEEE TMI 2019): legge Info_4CH/2CH.cfg dei pazienti e scarica le sequenze dei candidati
import json, os, re, urllib.request
API = 'https://humanheart-project.creatis.insa-lyon.fr/database/api/v1'
UA = {'User-Agent': 'Mozilla/5.0 (radio-quiz didattica)'}
D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/camus'; os.makedirs(D, exist_ok=True)
get = lambda u: urllib.request.urlopen(urllib.request.Request(API + u, headers=UA), timeout=60).read()
js = lambda u: json.loads(get(u))
root = '63fde55f73e9f004868fb7ac'
paz = []
off = 0
while True:
    l = js(f'/folder?parentType=folder&parentId={root}&limit=100&offset={off}')
    if not l: break
    paz += l; off += 100
print(len(paz), 'cartelle', flush=True)
righe = []
for f in paz[:200]:
    items = js(f"/item?folderId={f['_id']}&limit=50")
    cfg = {}
    for it in items:
        if it['name'] in ('Info_4CH.cfg', 'Info_2CH.cfg'):
            t = get(f"/item/{it['_id']}/download").decode()
            cfg[it['name']] = dict(re.findall(r'(\w+):\s*(.+)', t))
    c4 = cfg.get('Info_4CH.cfg', {})
    righe.append({'paz': f['name'], 'id': f['_id'], **c4, 'items': {it['name']: it['_id'] for it in items}})
json.dump(righe, open(os.path.join(D, '_info.json'), 'w'), indent=1)
buoni = [r for r in righe if r.get('ImageQuality', '').strip() == 'Good']
ridotta = sorted([r for r in buoni if float(r.get('LVef', 99)) <= 35], key=lambda r: float(r['LVef']))[:3]
normale = [r for r in buoni if float(r.get('LVef', 0)) >= 60][:2]
for r in ridotta + normale:
    print(r['paz'], r.get('Sex'), r.get('Age'), 'EF', r.get('LVef'), 'q', r.get('ImageQuality'), flush=True)
    dd = os.path.join(D, r['paz']); os.makedirs(dd, exist_ok=True)
    for n, iid in r['items'].items():
        if 'half_sequence' in n or n.endswith('.cfg') or n.startswith('MANDATORY'):
            open(os.path.join(dd, n), 'wb').write(get(f'/item/{iid}/download'))
print('fatto', flush=True)
