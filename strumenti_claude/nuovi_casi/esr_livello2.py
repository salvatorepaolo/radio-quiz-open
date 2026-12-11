# esr_livello2.py (11/12/2026): secondo livello del curriculum ESR 2025 in programma.json.
# Ogni capitolo ha «livello» (1 o 2). Livello II = capitoli B-II-1..13 (B-II-14 informatica escluso: non si allena con i casi).
# Un argomento va nel capitolo B-II della sua specialità quando è da anni avanzati (3°-4°) o, per le specialità che non ne
# hanno, quando è il più avanzato disponibile (vedi MAPPA). B-II-11 (oncologico) resta com'era, ora contato nel livello II.
import json
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
p = json.load(open(W + 'programma.json'))
L1 = {'B-I-1': 'Breast Radiology', 'B-I-2': 'Cardiac and Vascular Radiology', 'B-I-3': 'Chest Radiology', 'B-I-4': 'Emergency Radiology',
      'B-I-5': 'Gastrointestinal and Abdominal Radiology', 'B-I-6': 'Gynaecological and Obstetric Radiology', 'B-I-7': 'Head and Neck Radiology',
      'B-I-8': 'Interventional Radiology', 'B-I-9': 'Musculoskeletal Radiology', 'B-I-10': 'Neuroradiology', 'B-I-11': 'Paediatric Radiology', 'B-I-12': 'Urogenital Radiology'}
DA = {'B-II-1': 'B-I-1', 'B-II-2': 'B-I-2', 'B-II-3': 'B-I-3', 'B-II-4': 'B-I-4', 'B-II-5': 'B-I-5', 'B-II-6': 'B-I-6', 'B-II-7': 'B-I-7',
      'B-II-8': 'B-I-8', 'B-II-9': 'B-I-9', 'B-II-10': 'B-I-10', 'B-II-12': 'B-I-11', 'B-II-13': 'B-I-12'}
MAPPA = {
 'B-II-1': ['screening-secondo-livello', 'rm-mammella'],
 'B-II-2': ['sindrome-coronarica', 'rm-cardiaca', 'ferro-t2star', 'ischemia-arto'],
 'B-II-3': ['dispnea-cronica', 'massa-polmonare'],
 'B-II-4': ['sanguinamento', 'trauma-maggiore'],
 'B-II-5': ['fegato-stadiazione', 'massa-pancreatica', 'parete-digerente', 'ferro-t2star'],
 'B-II-6': ['cervice', 'massa-pelvica'],
 'B-II-7': ['ipoacusia', 'collo'],
 'B-II-8': ['procedura-guidata', 'dopo-trattamento', 'sanguinamento'],
 'B-II-9': ['osso-oncologico', 'massa-tessuti-molli'],
 'B-II-10': ['massa-cerebrale', 'sostanza-bianca', 'encefalo-controllo', 'ipoacusia'],
 'B-II-12': ['bambino-crescita', 'bambino-addome'],
 'B-II-13': ['psa', 'massa-renale', 'massa-surrenalica'],
}
E = p['esr']; nomi = {c['codice']: c for c in E['capitoli']}
for c in E['capitoli']: c['livello'] = 2 if c['codice'].startswith('B-II') else 1
nuovi = []
for k, da in DA.items():
    b = nomi[da]; nuovi.append({'codice': k, 'nome': b['nome'] + ' (2° livello)', 'en': L1[da] + ' (Level II)', 'livello': 2})
onc = [c for c in E['capitoli'] if c['codice'] == 'B-II-11'][0]
liv1 = [c for c in E['capitoli'] if c['livello'] == 1]
liv2 = sorted(nuovi + [onc], key=lambda c: int(c['codice'].split('-')[-1]))
E['capitoli'] = liv1 + liv2
E['livelli'] = [{'livello': 1, 'nome': 'Livello I', 'en': 'Level I', 'anni': 'anni 1-3', 'anni_en': 'years 1-3'},
                {'livello': 2, 'nome': 'Livello II', 'en': 'Level II', 'anni': 'anni 4-5', 'anni_en': 'years 4-5'}]
E['nota'] = ("Livello I: capitoli clinici e trasversali; livello II: le stesse specialità approfondite più l'imaging oncologico. "
             "Non riportati qui informatica (B-I-16, B-II-14), ricerca (B-I-18) e sostenibilità (B-I-19), che non si allenano con i casi. "
             "Nel livello II vanno gli argomenti degli anni avanzati di ogni specialità. Corrispondenza tra argomenti e capitoli scritta per radio-quiz, da rivedere con i docenti.")
temi = {t['id']: t for a in p['aree'] for t in a['temi']}
for k, ids in MAPPA.items():
    for i in ids:
        t = temi[i]
        if k not in t['esr']: t['esr'].append(k)
for t in temi.values(): t['esr'].sort(key=lambda k: (k.startswith('B-II'), int(k.split('-')[-1])))
open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
print(len(liv1), 'capitoli di livello I,', len(liv2), 'di livello II')
