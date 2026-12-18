# Domande da studente, seconda serie (18/12/2026). Diversamente da genera_varianti.py tocca SOLO livelli.studente dei casi
# in varianti_studente_2.py (le varianti clinico e tsrm restano come sono) e aggiunge 4 percorsi per gli studenti.
# Uso: python3 genera_studente_2.py
import json, os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
BASE = os.path.join(QUI, '../../piattaforma-quiz')
CASI = os.path.join(BASE, 'casi-free'); WEB = os.path.join(BASE, 'cloud/web')
import varianti_studente_2 as M


def variante(v):
    it_en = {}
    sez = [{'nome': s[0], 'domanda': s[2], **({'singola': True} if s[4] else {})} for s in v['sezioni']]
    for s in v['sezioni']: it_en[s[0]] = s[1]; it_en[s[2]] = s[3]
    opz = []
    for (z, ti, te, ok, ni, ne) in v['opzioni']:
        opz.append({'testo': ti, 'corretta': bool(ok), **({'nota': ni} if ni else {}), 'sezione': z}); it_en[ti] = te
        if ni: it_en[ni] = ne
    for z in range(len(sez)):
        assert any(o['corretta'] for o in opz if o['sezione'] == z), z
        if sez[z].get('singola'): assert sum(o['corretta'] for o in opz if o['sezione'] == z) == 1, (z, 'singola')
    out = {'domanda': M.D_IT, 'sezioni': sez, 'opzioni': opz, 'spiegazione': v['spiegazione'][0]}
    it_en[M.D_IT] = M.D_EN; it_en[v['spiegazione'][0]] = v['spiegazione'][1]
    if v.get('regola'): out['regola'] = v['regola'][0]; it_en[v['regola'][0]] = v['regola'][1]
    return out, it_en


for cid, v in M.STUDENTE2.items():
    p = os.path.join(CASI, cid, 'caso.json'); testo = open(p).read(); c = json.loads(testo)
    assert c.get('visibile') is not False and not c.get('sirm'), cid
    out, tr = variante(v)
    c['livelli'] = {**(c.get('livelli') or {}), 'studente': out}
    rientro = 1 if testo.startswith('{\n "') else (2 if testo.startswith('{\n  "') else None)
    with open(p, 'w') as f: f.write(json.dumps(c, ensure_ascii=False, indent=rientro) + ('\n' if testo.endswith('\n') else ''))
    pt = os.path.join(WEB, 'lingua/casi', cid + '.json'); t = json.load(open(pt)) if os.path.exists(pt) else {}
    t.update(tr)
    with open(pt, 'w') as f: f.write(json.dumps(t, ensure_ascii=False))
print('varianti studente scritte:', len(M.STUDENTE2))

for nome, en in (('percorsi.json', False), ('lingua/en/percorsi.json', True)):
    pp = os.path.join(WEB, nome); testo = open(pp).read(); L = json.loads(testo); nuovi = {x[0] for x in M.PERCORSI2}
    L = [x for x in L if x.get('id') not in nuovi]
    # i nuovi percorsi subito dopo quelli già esistenti per gli studenti
    pos = max([i for i, x in enumerate(L) if str(x.get('id', '')).startswith('st-')] or [len(L) - 1]) + 1
    agg = [{'id': pid, 'titolo': te if en else ti, 'descrizione': de if en else di, 'profili': ['studente'], 'domande': 'studente',
            'livello': liv, 'casi': casi, 'obiettivi': [o[1] if en else o[0] for o in ob]}
           for (pid, liv, ti, te, di, de, casi, ob) in M.PERCORSI2]
    for cid in (x for a in agg for x in a['casi']):
        assert os.path.exists(os.path.join(CASI, cid, 'caso.json')), cid
    L[pos:pos] = agg
    rientro = 1 if testo.startswith('[\n {') else (2 if testo.startswith('[\n  {') else None)
    with open(pp, 'w') as f: f.write(json.dumps(L, ensure_ascii=False, indent=rientro) + ('\n' if testo.endswith('\n') else ''))
print('percorsi per studenti aggiunti:', [x[0] for x in M.PERCORSI2])
