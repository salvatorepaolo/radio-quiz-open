# scrivi_caso_1219.py: scrive caso.json (italiano) e lingua/casi/<id>.json (inglese) da una definizione con coppie (it, en).
import json, os
SEZ = [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}]
def op(t, c, tipo, sez, nota): return {'t': t, 'c': c, 'tipo': tipo, 's': sez, 'n': nota}
R = lambda t, testo, doi='', url='': {'tipo': t, 'testo': testo, **({'doi': doi} if doi else {'url': url})}
def scrivi(B, W, cid, d, visibile=True, lic_en=None):
    if not os.path.exists(f'{B}/{cid}/serie.json'):
        S = []
        for n, cart in enumerate(sorted(x for x in os.listdir(f'{B}/{cid}/serie') if not x.startswith('.')), 1):
            files = json.load(open(f'{B}/{cid}/serie/{cart}/_files.json')); os.remove(f'{B}/{cid}/serie/{cart}/_files.json')
            S.append({'descrizione': d['serie_it'][n - 1], 'numero': n, 'files': files})
        json.dump(S, open(f'{B}/{cid}/serie.json', 'w'), ensure_ascii=False, indent=1)
    S = json.load(open(f'{B}/{cid}/serie.json'))
    if d.get('serie_it'):
        for s, nome in zip(S, d['serie_it']): s['descrizione'] = nome
        json.dump(S, open(f'{B}/{cid}/serie.json', 'w'), ensure_ascii=False, indent=1)
    v = d['vista']
    vista = {'serie': v['serie'], 'idx': v['idx'], **({'wc': v['wc'], 'ww': v['ww']} if 'wc' in v else {}), 'zoom': v.get('zoom', 1), 'panX': 0, 'panY': 0, 'segno': v['segno'], 'nota': v['nota'][0]}
    caso = {'id': cid, 'visibile': visibile, 'titolo': d['titolo'][0], 'titolo_interno': d['titolo_interno'][0], 'distretto': d['distretto'], 'modalita': d['modalita'], 'difficolta': d['difficolta'],
            'quesito': d['quesito'][0], 'anamnesi': d['anamnesi'][0], 'domanda': d['domanda'][0], 'sezioni': SEZ,
            'opzioni': [{'testo': o['t'][0], 'corretta': o['c'], 'tipo': o['tipo'], 'sezione': o['s'], 'nota': o['n'][0]} for o in d['opzioni']],
            'spiegazione': d['spiegazione'][0], 'regola': d['regola'][0], 'serie_iniziale': d.get('serie_iniziale', 0), 'riquadri': 1, **d.get('extra', {}), 'vista': vista,
            'comunicazione': {**{k: d['comunicazione'][k] for k in ('livello', 'accettabili', 'destinatari', 'parole')}, 'motivo': d['comunicazione']['motivo'][0]},
            'riferimenti': d['riferimenti'], 'fonte': d['fonte'], 'nota_docente': d['nota_docente'][0]}
    # 19/12: un solo reperto principale (la diagnosi, l'ultimo); gli altri diventano secondari, come chiede verifica_casi.mjs
    pr = [o for o in caso['opzioni'] if o.get('tipo') == 'principale']
    for o in pr[:-1]: o['tipo'] = 'secondario'
    json.dump(caso, open(f'{B}/{cid}/caso.json', 'w'), ensure_ascii=False, indent=1)
    en = {}
    for k in ('titolo', 'titolo_interno', 'quesito', 'anamnesi', 'domanda', 'spiegazione', 'regola', 'nota_docente'): en[d[k][0]] = d[k][1]
    for o in d['opzioni']: en[o['t'][0]] = o['t'][1]; en[o['n'][0]] = o['n'][1]
    en[v['nota'][0]] = v['nota'][1]; en[d['comunicazione']['motivo'][0]] = d['comunicazione']['motivo'][1]
    if lic_en: en[d['fonte']['licenza']] = lic_en
    for s, e in zip(S, d['serie_en']): en[s['descrizione']] = e
    json.dump(en, open(f'{W}/lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    tit = json.load(open(f'{W}/lingua/casi/_titoli.json')); tit[caso['titolo']] = d['titolo'][1]
    json.dump(tit, open(f'{W}/lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
    print('ok', cid, len(caso['opzioni']), 'opzioni,', len(en), 'traduzioni')
