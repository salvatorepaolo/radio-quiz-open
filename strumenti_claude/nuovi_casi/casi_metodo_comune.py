# casi_metodo_comune.py (11/12/2026): scrittura comune dei casi «di metodo» che riusano le immagini di un caso già pubblicato
# (copia APFS delle serie), con traduzione inglese, titolo in _titoli.json e argomento nel programma.
import json, os, shutil, subprocess
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CF = Q + 'casi-free/'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
SEZ = lambda d1, d2: [{'nome': 'Reperti', 'domanda': d1}, {'nome': 'Conclusioni', 'domanda': d2, 'singola': True}]
ESR_CURR = R('i', "European Society of Radiology. European Training Curriculum for Radiology, Levels I and II (2025 update).", url='https://www.myesr.org/app/uploads/2025/02/ESR_2025_European_Training_Curriculum_Level_I_II.pdf')
NOTA = " Domanda di metodo scritta da Claude l'11/12/2026 su richiesta dell'utente, con immagini già pubblicate in un altro caso. Pubblicata senza la revisione di Solazzo/Aricò."
NOTA_EN = " Method question written by Claude on 11/12/2026 at the user's request, using images already published in another case. Published without the Solazzo/Aricò review."
def copia(src, dst):
    if not os.path.exists(CF + dst + '/serie'):
        os.makedirs(CF + dst, exist_ok=True); subprocess.run(['cp', '-c', '-R', CF + src + '/serie', CF + dst + '/serie'], check=True)
    shutil.copy(CF + src + '/serie.json', CF + dst + '/serie.json')
    if os.path.isdir(CF + src + '/ia') and not os.path.exists(CF + dst + '/ia'):   # seconda lettura IA salvata (noduli, organi)
        subprocess.run(['cp', '-c', '-R', CF + src + '/ia', CF + dst + '/ia'], check=True)
def scrivi(CASI):
    for cid, (src, c, en) in CASI.items():
        copia(src, cid); en = dict(en)
        vnota = en.pop('vista_nota', None); OPEN = en.pop('opzioni')
        c = {'id': cid, 'visibile': True, **c, 'fonte': dict(json.load(open(CF + src + '/caso.json'))['fonte'])}
        json.dump(c, open(CF + cid + '/caso.json', 'w'), ensure_ascii=False, indent=1)
        E = {c['titolo']: en['titolo'], c['titolo_interno']: en['titolo_interno'], c['quesito']: en['quesito'], c['anamnesi']: en['anamnesi'], c['domanda']: en['domanda'],
             'Reperti': 'Findings', 'Conclusioni': 'Conclusions', c['spiegazione']: en['spiegazione'], c['regola']: en['regola'], c['nota_docente']: en['nota_docente']}
        if vnota and c.get('vista', {}).get('nota'): E[c['vista']['nota']] = vnota
        if c.get('esito_clinico'): E[c['esito_clinico']['testo']] = en['esito']
        for s in c['sezioni']: E[s['domanda']] = en[s['domanda']]
        assert len(OPEN) == len(c['opzioni']), cid
        for op_, (t, n) in zip(c['opzioni'], OPEN): E[op_['testo']] = t; E[op_['nota']] = n
        try:
            orig = json.load(open(f'{W}lingua/casi/{src}.json'))
            for k in [v for v in c['fonte'].values() if isinstance(v, str)]:
                if k in orig: E[k] = orig[k]
        except FileNotFoundError: pass
        json.dump(E, open(f'{W}lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = en['titolo']; json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
def argomento(area, tema, nome_en):
    p = json.load(open(W + 'programma.json'))
    a = [x for x in p['aree'] if x['id'] == area][0]; t = [x for x in a['temi'] if x['id'] == tema['id']]
    if t:
        for k in tema['casi']:
            if k not in t[0]['casi']: t[0]['casi'].append(k)
    else: a['temi'].append(tema)
    open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
    en = open(W + 'lingua/en.json').read(); d = json.loads(en); ac = '"RX polso AP": "Wrist X-ray AP", '
    if tema['nome'] not in d: en = en.replace(ac, ac + json.dumps(tema['nome'], ensure_ascii=False) + ': ' + json.dumps(nome_en, ensure_ascii=False) + ', ')
    json.loads(en); open(W + 'lingua/en.json', 'w').write(en)
