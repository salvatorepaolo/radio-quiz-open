# Domande per profilo (6/12/2026): scrive in casi-free/<id>/caso.json il campo «livelli» (studente, clinico, tsrm),
# le traduzioni inglesi in web/lingua/casi/<id>.json e i percorsi dei nuovi profili in web/percorsi.json (+ inglese).
# Contenuti: varianti_studente.py, varianti_clinico.py, varianti_tsrm.py (preparati da Claude, da far rivedere).
import json, os, sys, importlib
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
BASE = os.path.join(QUI, '../../piattaforma-quiz')
CASI = os.path.join(BASE, 'casi-free'); WEB = os.path.join(BASE, 'cloud/web')
MOD = {'studente': importlib.import_module('varianti_studente'), 'clinico': importlib.import_module('varianti_clinico'), 'tsrm': importlib.import_module('varianti_tsrm')}
DATI = {'studente': MOD['studente'].STUDENTE, 'clinico': MOD['clinico'].CLINICO, 'tsrm': MOD['tsrm'].TSRM}

def variante(liv, v):
    m = MOD[liv]; it, en = {}, {}
    sez = [{'nome': s[0], 'domanda': s[2], **({'singola': True} if s[4] else {})} for s in v['sezioni']]
    for s in v['sezioni']: en[s[0]] = s[1]; en[s[2]] = s[3]
    opz = []
    for (z, ti, te, ok, ni, ne) in v['opzioni']:
        opz.append({'testo': ti, 'corretta': bool(ok), **({'nota': ni} if ni else {}), 'sezione': z}); en[ti] = te
        if ni: en[ni] = ne
    for z in range(len(sez)):
        assert any(o['corretta'] for o in opz if o['sezione'] == z), (liv, z)
        if sez[z].get('singola'): assert sum(o['corretta'] for o in opz if o['sezione'] == z) == 1, (liv, z, 'singola')
    out = {'domanda': m.D_IT, 'sezioni': sez, 'opzioni': opz, 'spiegazione': v['spiegazione'][0]}
    en[m.D_IT] = m.D_EN; en[v['spiegazione'][0]] = v['spiegazione'][1]
    if v.get('regola'): out['regola'] = v['regola'][0]; en[v['regola'][0]] = v['regola'][1]
    return out, en

ids = sorted(set(k for d in DATI.values() for k in d))
for cid in ids:
    p = os.path.join(CASI, cid, 'caso.json'); testo = open(p).read(); c = json.loads(testo)
    liv, tr = {}, {}
    for l in ('studente', 'clinico', 'tsrm'):
        if cid in DATI[l]: liv[l], e = variante(l, DATI[l][cid]); tr.update(e)
    c['livelli'] = liv
    if cid in getattr(MOD['tsrm'], 'ACQUISIZIONE', []): c['acquisizione'] = True   # difetto reale dell'acquisizione (percorso TSRM)
    rientro = 1 if testo.startswith('{\n "') else (2 if testo.startswith('{\n  "') else None)
    with open(p, 'w') as f: f.write(json.dumps(c, ensure_ascii=False, indent=rientro) + ('\n' if testo.endswith('\n') else ''))
    pt = os.path.join(WEB, 'lingua/casi', cid + '.json'); t = json.load(open(pt)) if os.path.exists(pt) else {}
    t.update(tr)
    with open(pt, 'w') as f: f.write(json.dumps(t, ensure_ascii=False))
print('casi con varianti:', len(ids), {l: len(d) for l, d in DATI.items()})

P = [
 ('st-leggere', ['studente'], 'studente', 'Base', "Leggere un'immagine: semeiotica di base", "Reading an image: basic signs",
  "Per gli studenti di medicina: la RX del torace normale, il versamento, il pneumotorace, la polmonite, l'aria libera e la frattura. Domande semplici: che cosa vedi e di che cosa si tratta.",
  "For medical students: the normal chest X-ray, effusion, pneumothorax, pneumonia, free air and fracture. Simple questions: what you see and what it is.",
  ['caso-tcia-166', 'caso-tcia-167', 'caso-tcia-171', 'caso-tcia-176', 'caso-tcia-103', 'caso-tcia-172'],
  [("Leggere una radiografia con un ordine fisso", "Read an X-ray in a fixed order"), ("Riconoscere i segni radiologici più comuni", "Recognise the most common radiological signs")]),
 ('st-esame', ['studente'], 'studente', 'Base', "Esame di Diagnostica per immagini: un caso per metodica", "Diagnostic imaging exam: one case per modality",
  "Per preparare l'esame del corso: angio-TC, TC senza contrasto, mammografia, ecografia, RM e TC con contrasto, con i segni da conoscere per ciascuna.",
  "To prepare for the course exam: CT angiography, non-contrast CT, mammography, ultrasound, MRI and contrast CT, with the signs to know for each.",
  ['caso-tcia-048', 'caso-tcia-177', 'caso-tcia-002', 'caso-tcia-156', 'caso-tcia-151', 'caso-tcia-021'],
  [("Sapere che cosa mostra ogni metodica", "Know what each modality shows"), ("Riconoscere densità, ecogenicità e segnale", "Recognise density, echogenicity and signal")]),
 ('st-ssm', ['studente'], 'clinico', 'Intermedio', "Concorso di specializzazione (SSM): le immagini dell'urgenza", "Residency entrance exam (SSM): emergency images",
  "I quadri d'urgenza che compaiono più spesso nelle domande con immagini: emorragie cerebrali, ictus ischemico, occlusione intestinale, aneurisma aortico, frattura di femore. Con la domanda «che cosa fai adesso».",
  "The emergency pictures that appear most often in image-based questions: brain haemorrhage, ischaemic stroke, bowel obstruction, aortic aneurysm, hip fracture. With the question «what do you do now».",
  ['caso-tcia-182', 'caso-tcia-183', 'caso-tcia-181', 'caso-tcia-192', 'caso-tcia-200', 'caso-tcia-098'],
  [("Riconoscere i quadri d'urgenza", "Recognise emergency pictures"), ("Scegliere il passo successivo", "Choose the next step")]),
 ('cl-rx-torace', ['clinico'], 'clinico', 'Base', "RX del torace per il medico di Pronto soccorso", "Chest X-ray for the emergency physician",
  "Normale, versamento, cardiomegalia, pneumotorace, polmonite e opacità lobare: che cosa vedi, che cosa fai e quale esame chiedi dopo.",
  "Normal, effusion, cardiomegaly, pneumothorax, pneumonia and lobar opacity: what you see, what you do and which test you order next.",
  ['caso-tcia-166', 'caso-tcia-167', 'caso-tcia-168', 'caso-tcia-171', 'caso-tcia-176', 'caso-tcia-170'],
  [("Leggere la RX del torace in urgenza", "Read the chest X-ray in the emergency setting"), ("Scegliere l'esame successivo appropriato", "Choose the appropriate next test")]),
 ('cl-encefalo', ['clinico'], 'clinico', 'Intermedio', "TC dell'encefalo in urgenza", "Emergency head CT",
  "Emorragia intraparenchimale, ictus ischemico, ematoma subdurale ed emorragia subaracnoidea: le decisioni che seguono la TC senza contrasto.",
  "Intraparenchymal haemorrhage, ischaemic stroke, subdural haematoma and subarachnoid haemorrhage: the decisions that follow non-contrast CT.",
  ['caso-tcia-177', 'caso-tcia-181', 'caso-tcia-182', 'caso-tcia-183'],
  [("Escludere il sangue e riconoscere l'ischemia precoce", "Exclude blood and recognise early ischaemia"), ("Sapere quando servono angio-TC e specialisti", "Know when CT angiography and specialists are needed")]),
 ('cl-fratture', ['clinico'], 'clinico', 'Base', "Fratture da non perdere", "Fractures not to miss",
  "Polso, scafoide, femore prossimale, omero e coste: quando una proiezione non basta e che cosa fare dopo.",
  "Wrist, scaphoid, proximal femur, humerus and ribs: when one view is not enough and what to do next.",
  ['caso-tcia-172', 'caso-tcia-174', 'caso-tcia-098', 'caso-tcia-099', 'caso-tcia-101'],
  [("Riconoscere le fratture e i loro tranelli", "Recognise fractures and their pitfalls"), ("Chiedere le proiezioni giuste", "Request the right views")]),
 ('cl-pediatria', ['clinico'], 'clinico', 'Intermedio', "Imaging pediatrico", "Paediatric imaging",
  "Fratture del polso del bambino, fisi normali, polmonite e appendicite: l'esame giusto con meno radiazioni.",
  "Children's wrist fractures, normal growth plates, pneumonia and appendicitis: the right test with less radiation.",
  ['caso-tcia-094', 'caso-tcia-095', 'caso-tcia-097', 'caso-tcia-196'],
  [("Distinguere le fratture dalle fisi", "Tell fractures from growth plates"), ("Preferire gli esami senza radiazioni", "Prefer radiation-free tests")]),
 ('cl-addome', ['clinico'], 'clinico', 'Intermedio', "Urgenze in TC: addome e vasi", "Emergency CT: abdomen and vessels",
  "Perforazione, occlusione, pancreatite, aneurisma, dissezione aortica ed embolia polmonare: che cosa vedi e che cosa fai.",
  "Perforation, obstruction, pancreatitis, aneurysm, aortic dissection and pulmonary embolism: what you see and what you do.",
  ['caso-tcia-103', 'caso-tcia-192', 'caso-tcia-190', 'caso-tcia-200', 'caso-tcia-118', 'caso-tcia-048'],
  [("Riconoscere i quadri addominali e vascolari urgenti", "Recognise urgent abdominal and vascular pictures"), ("Decidere il passo successivo", "Decide the next step")]),
 ('tsrm-errori', ['tsrm'], 'tsrm', 'Base', "Esami da completare o ripetere", "Exams to complete or repeat",
  "Per i tecnici di radiologia: marcatore di lato mancante, proiezioni mancanti nel trauma, RX a letto con oggetti nel campo, RX del torace nel bambino. Che cosa non va e come si rimedia.",
  "For radiographers: missing side marker, missing views in trauma, bedside X-ray with objects in the field, chest X-ray in children. What is wrong and how to fix it.",
  ['caso-tcia-098', 'caso-tcia-172', 'caso-tcia-099', 'caso-tcia-010', 'caso-tcia-176'],
  [("Riconoscere un esame incompleto o difettoso", "Recognise an incomplete or defective exam"), ("Sapere come completarlo senza dose inutile", "Know how to complete it without unnecessary dose")]),
 ('tsrm-protocolli', ['tsrm'], 'tsrm', 'Intermedio', "Protocolli di TC, RM e PET: fasi, sequenze e preparazione", "CT, MRI and PET protocols: phases, sequences and preparation",
  "Angio-TC dell'aorta, TC multifasica del fegato e dei reni, noduli subsolidi a bassa dose, RM della prostata, T2* per il ferro, PET con FDG ed ecografia nel bambino.",
  "Aortic CT angiography, multiphase liver and kidney CT, low-dose subsolid nodules, prostate MRI, T2* for iron, FDG PET and ultrasound in children.",
  ['caso-tcia-118', 'caso-tcia-128', 'caso-tcia-003', 'caso-tcia-092', 'caso-tcia-022', 'caso-tcia-108', 'caso-tcia-046'],
  [("Scegliere fasi e tempi del contrasto", "Choose contrast phases and timing"), ("Preparare il paziente e ottenere un esame ripetibile", "Prepare the patient and obtain a repeatable exam")]),
 ('tsrm-qualita', ['tsrm'], 'tsrm', 'Base', "Qualità dell'immagine, protocolli e dose", "Image quality, protocols and dose",
  "Per i tecnici di radiologia: criteri di qualità della RX del torace e della mammografia, dose e rumore in TC, angio-TC polmonare, sicurezza e protocolli in RM.",
  "For radiographers: quality criteria for chest X-ray and mammography, dose and noise in CT, CT pulmonary angiography, MRI safety and protocols.",
  ['caso-tcia-166', 'caso-tcia-175', 'caso-tcia-002', 'caso-tcia-090', 'caso-tcia-091', 'caso-tcia-048', 'caso-tcia-151', 'caso-tcia-071'],
  [("Valutare i criteri di qualità", "Assess quality criteria"), ("Scegliere la dose in base al compito", "Choose the dose according to the task"), ("Applicare la sicurezza in RM", "Apply MRI safety")]),
]
for nome, en in (('percorsi.json', False), ('lingua/en/percorsi.json', True)):
    pp = os.path.join(WEB, nome); testo = open(pp).read(); L = json.loads(testo); ids_new = {x[0] for x in P}
    rientro = 1 if testo.startswith('[\n {') else (2 if testo.startswith('[\n  {') else None)
    L = [x for x in L if x.get('id') not in ids_new]
    for (pid, prof, dom, livello, ti, te, di, de, casi, ob) in P:
        L.append({'id': pid, 'titolo': te if en else ti, 'descrizione': de if en else di, 'profili': prof, 'domande': dom,
                  'livello': livello, 'casi': casi,
                  'obiettivi': [o[1] if en else o[0] for o in ob]})
    with open(pp, 'w') as f: f.write(json.dumps(L, ensure_ascii=False, indent=rientro) + ('\n' if testo.endswith('\n') else ''))
print('percorsi', len(P))
