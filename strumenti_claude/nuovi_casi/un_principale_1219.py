"""19/12: un solo reperto principale per caso (la diagnosi, l'ultima opzione 'principale');
gli altri principali diventano secondari, come negli altri casi."""
import json, sys
for cid in sys.argv[1:]:
    p = f'piattaforma-quiz/casi-free/{cid}/caso.json'; d = json.load(open(p))
    pr = [i for i, o in enumerate(d['opzioni']) if o.get('tipo') == 'principale']
    for i in pr[:-1]: d['opzioni'][i]['tipo'] = 'secondario'
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    print(cid, 'principale:', d['opzioni'][pr[-1]]['testo'][:70])
