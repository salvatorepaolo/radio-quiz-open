import json, os, sys, urllib.request
API = 'https://humanheart-project.creatis.insa-lyon.fr/database/api/v1'; UA = {'User-Agent': 'Mozilla/5.0 (radio-quiz didattica)'}
D = '/Volumes/Caloggero/_tcia_grezzi/referti_1216/camus'
r = {x['paz']: x for x in json.load(open(os.path.join(D, '_info.json')))}
for p in sys.argv[1:]:
    dd = os.path.join(D, p); os.makedirs(dd, exist_ok=True)
    for n, iid in r[p]['items'].items():
        if 'half_sequence' in n or n.endswith('.cfg') or n.startswith('MANDATORY'):
            open(os.path.join(dd, n), 'wb').write(urllib.request.urlopen(urllib.request.Request(f'{API}/item/{iid}/download', headers=UA), timeout=120).read())
    print('fatto', p, flush=True)
