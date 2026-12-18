# caso_254.py (16/12/2026): 🧪 SIMULATO — cisti pancreatica incidentale (modello «Cisti pancreatiche»).
# Base: Pancreas-CT PANCREAS_0001 (NIH Clinical Center, TCIA, CC BY 3.0; TC venosa 1 mm, pancreas normale), anonimizza.py,
# cisti uniloculare di circa 25 x 22 x 21 mm inserita nel corpo con cisti_pancreas.py (fette 118-138); fette raddrizzate
# perché la collezione ha l'asse delle righe invertito (IOP 1,0,0,0,-1,0).
import json
import os; Q = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/') if os.path.isdir(os.path.expanduser('~/mnt/Volumes--Caloggero')) else '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-254'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': True, 'aggiornato': '2026-12-16 21:00',
 'titolo': '🧪 SIMULATO – TC addome con mdc: reperto pancreatico in una TC fatta per altro', 'distretto': 'Pancreas', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': 'Caso simulato: cisti uniloculare di circa 25 mm del corpo del pancreas, senza caratteristiche preoccupanti né stigmate ad alto rischio (base Pancreas-CT PANCREAS_0001)',
 'quesito': 'reperto incidentale del pancreas',
 'modello_referto': 'cisti-pancreas',
 'anamnesi': "Adulto di mezza età, asintomatico per il pancreas, senza pancreatite nota, senza ittero e senza calo di peso. Scenario didattico: TC dell'addome con mezzo di contrasto in fase venosa eseguita per un controllo di altra natura. Caso SIMULATO: la lesione pancreatica è stata inserita al computer in una TC con pancreas normale di una collezione pubblica; il resto dell'esame è reale.",
 'domanda': "Descrivi il reperto del pancreas e indica la gestione secondo le linee guida.",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi nel pancreas?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la gestione più adatta?', 'singola': True}],
 'opzioni': [
  o("Lesione cistica rotondeggiante del corpo del pancreas di circa 25 mm, a contenuto fluido (circa 10 HU) e parete sottile", True, 'principale', 0, "Immagini 118-138 (centro intorno alla 128): densità come l'acqua, contorni netti, parete appena visibile. La dimensione massima si misura sul piano in cui la cisti è più grande, anche in ricostruzione coronale."),
  o("Nessun nodulo murale e nessun setto o parete ispessita che prenda contrasto", True, 'secondario', 0, "Sono gli elementi che cambiano la gestione: un nodulo che prende contrasto (≥ 5 mm) è una stigmata ad alto rischio secondo Fukuoka 2017, una parete ispessita è una caratteristica preoccupante."),
  o("Dotto pancreatico principale di calibro normale (sotto 5 mm)", True, 'secondario', 0, "Il dotto principale tra 5 e 9 mm è una caratteristica preoccupante, dai 10 mm in su una stigmata ad alto rischio. Qui non è dilatato."),
  o("Massa solida ipodensa del corpo del pancreas con dilatazione del dotto a monte", False, 'distrattore', 0, "La lesione ha densità di liquido (circa 10 HU), non di tessuto, e il dotto non è dilatato."),
  o("Pseudocisti dopo pancreatite acuta, con raccolte peripancreatiche", False, 'distrattore', 0, "Non c'è una storia di pancreatite né segni di flogosi o raccolte intorno al pancreas: senza questo contesto la pseudocisti è poco probabile."),
  o("Cisti pancreatica incidentale di 2-3 cm senza caratteristiche preoccupanti: sorveglianza con RM e colangio-RM (o ecoendoscopia) secondo le linee guida, descrivendo dimensione, sede, rapporto con il dotto e i segni da controllare", True, 'secondario', 1, "Le linee guida europee 2018 e il consenso di Fukuoka 2017 non chiedono la chirurgia per una cisti senza caratteristiche preoccupanti né stigmate ad alto rischio: indicano la sorveglianza, di preferenza con RM e colangio-RM, che mostra anche la comunicazione con il dotto (IPMN dei dotti secondari). Per le cisti tra 2 e 3 cm Fukuoka suggerisce l'ecoendoscopia entro 3-6 mesi. Il referto deve dare elementi confrontabili nel tempo."),
  o("Intervento chirurgico subito, perché ogni cisti pancreatica è un tumore maligno", False, 'distrattore', 1, "La maggior parte delle cisti incidentali è benigna o a basso rischio; la chirurgia si riserva alle stigmate ad alto rischio, ai sintomi o alla crescita significativa."),
  o("Nessun controllo: le cisti del pancreas sono sempre innocue", False, 'distrattore', 1, "Alcune cisti mucinose (IPMN, cistoadenomi mucinosi) possono evolvere: per questo le linee guida chiedono la sorveglianza."),
 ],
 'spiegazione': "Le cisti del pancreas si trovano spesso per caso nelle TC e RM fatte per altro, soprattutto dopo i 60 anni. Il referto deve rispondere a poche domande precise, nell'ordine del modello «Cisti pancreatiche»: "
   "1) numero, sede e dimensione massima di ogni cisti; 2) comunicazione con il dotto principale (si vede meglio in colangio-RM): suggerisce un IPMN dei dotti secondari; 3) calibro del dotto principale; 4) pareti e setti; 5) noduli murali e loro presa di contrasto; 6) crescita nel tempo, se c'è un esame precedente. "
   "Caratteristiche preoccupanti (Fukuoka 2017): cisti ≥ 3 cm, nodulo murale < 5 mm che prende contrasto, parete ispessita che prende contrasto, dotto principale 5-9 mm, brusco cambio di calibro del dotto con atrofia a valle, linfonodi, CA 19-9 elevato, crescita ≥ 5 mm in 2 anni. "
   "Stigmate ad alto rischio: ittero da lesione della testa, nodulo murale ≥ 5 mm che prende contrasto, dotto principale ≥ 10 mm. "
   "Qui la cisti misura circa 25 mm, non ha noduli né pareti ispessite e il dotto non è dilatato: è un caso da sorveglianza, non da intervento. L'esame giusto per seguirla è la RM con colangio-RM, che non usa radiazioni; l'ecoendoscopia serve quando compaiono caratteristiche preoccupanti o, secondo Fukuoka, nelle cisti tra 2 e 3 cm. "
   "Nota: caso SIMULATO a scopo didattico. La cisti è stata inserita al computer; per questo non ci sono una diagnosi istologica né un esame precedente con cui confrontarla.",
 'regola': "In una cisti pancreatica cerca sempre i segni che cambiano la gestione: dimensione ≥ 3 cm, noduli murali che prendono contrasto, pareti ispessite e dotto principale dilatato. Senza questi segni si sorveglia con la RM.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Caso simulato: la cisti è stata inserita al computer a scopo didattico. Gestione attesa secondo le linee guida: sorveglianza con RM e colangio-RM (ecoendoscopia secondo Fukuoka per le cisti di 2-3 cm)."},
 'serie_iniziale': 0, 'riquadri': 1, 'localizza': True,
 'vista': {'serie': 0, 'idx': 127, 'wc': 40, 'ww': 400, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 268, 'y': 222}, 'b': {'x': 310, 'y': 264}}, 'nota': "Cisti uniloculare del corpo del pancreas (simulata)"},
 'riferimenti': [
   R('i', "Tanaka M, et al. Revisions of international consensus Fukuoka guidelines for the management of IPMN of the pancreas. Pancreatology 2017;17(5):738-753.", '10.1016/j.pan.2017.07.007'),
   R('i', "European Study Group on Cystic Tumours of the Pancreas. European evidence-based guidelines on pancreatic cystic neoplasms. Gut 2018;67(5):789-804.", '10.1136/gutjnl-2018-316027'),
   R('i', "Megibow AJ, et al. Management of incidental pancreatic cysts: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14(7):911-923.", '10.1016/j.jacr.2017.03.010'),
   R('l', "Roth HR, et al. Data from Pancreas-CT. The Cancer Imaging Archive, 2016.", '10.7937/K9/TCIA.2016.tNB1kqBU')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA), tramite NCI Imaging Data Commons', 'collezione': 'Pancreas-CT (NIH Clinical Center)', 'soggetto': 'PANCREAS_0001 — immagini MODIFICATE: cisti simulata al computer',
   'licenza': 'CC BY 3.0', 'licenza_url': 'https://creativecommons.org/licenses/by/3.0/', 'url': 'https://doi.org/10.7937/K9/TCIA.2016.tNB1kqBU',
   'citazione': 'Roth H.R., Farag A., Turkbey E.B., Lu L., Liu J., Summers R.M. Data from Pancreas-CT. The Cancer Imaging Archive, 2016. DOI 10.7937/K9/TCIA.2016.tNB1kqBU. Immagini modificate: lesione cistica inserita al computer a scopo didattico; fette raddrizzate (orientamento della collezione invertito).'},
 'nota_docente': "Controllato da Claude il 16/12/2026 come radiologo esperto, su richiesta dell'utente: cisti visibile nel corpo del pancreas, densità di liquido, nessun nodulo; gestione coerente con Fukuoka 2017 e linee guida europee 2018. Caso SIMULATO creato da Claude il 16/12/2026 per dare un caso al modello di referto «Cisti pancreatiche» (Fukuoka 2017, europee 2018). Base: Pancreas-CT PANCREAS_0001 (CC BY 3.0), TC venosa da 1 mm con pancreas normale; cisti uniloculare di circa 25 x 22 x 21 mm, contenuto 9 HU con rumore originale conservato, parete sottile, inserita nel corpo con strumenti_claude/nuovi_casi/referti_1216/cisti_pancreas.py (fette 118-138). Fette raddrizzate: la collezione ha IOP 1,0,0,0,-1,0. Punti per un eventuale secondo parere: aspetto realistico della cisti e dei margini, posizione nel corpo e non a ridosso dei vasi, calibro del dotto principale nelle immagini, coerenza della gestione con le linee guida. Età e sesso non disponibili nella collezione.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "🧪 SIMULATED – Contrast-enhanced abdominal CT: a pancreatic finding on a CT done for something else",
 c['titolo_interno']: "Simulated case: unilocular cyst of about 25 mm in the pancreatic body, without worrisome features or high-risk stigmata (base Pancreas-CT PANCREAS_0001)",
 c['quesito']: "incidental pancreatic finding",
 c['anamnesi']: "Middle-aged adult, with no pancreatic symptoms, no known pancreatitis, no jaundice and no weight loss. Teaching scenario: contrast-enhanced abdominal CT in the venous phase done as a follow-up for something else. SIMULATED case: the pancreatic lesion was inserted by computer into a CT with a normal pancreas from a public collection; the rest of the exam is real.",
 c['domanda']: "Describe the pancreatic finding and state the management according to the guidelines.",
 'Reperti': 'Findings', 'Che cosa vedi nel pancreas?': 'What do you see in the pancreas?', 'Conclusioni': 'Conclusions', 'Qual è la gestione più adatta?': 'What is the most appropriate management?',
 c['spiegazione']: "Pancreatic cysts are often found incidentally on CT and MRI done for something else, especially after 60. The report must answer a few precise questions, in the order of the «Pancreatic cysts» template: "
   "1) number, site and maximum size of each cyst; 2) communication with the main duct (better seen on MRCP): it suggests a branch-duct IPMN; 3) calibre of the main duct; 4) walls and septa; 5) mural nodules and their enhancement; 6) growth over time, if a previous exam is available. "
   "Worrisome features (Fukuoka 2017): cyst ≥ 3 cm, enhancing mural nodule < 5 mm, thickened enhancing wall, main duct 5-9 mm, abrupt change in duct calibre with distal atrophy, lymph nodes, raised CA 19-9, growth ≥ 5 mm in 2 years. "
   "High-risk stigmata: obstructive jaundice from a head lesion, enhancing mural nodule ≥ 5 mm, main duct ≥ 10 mm. "
   "Here the cyst measures about 25 mm, has no nodules or thickened walls and the duct is not dilated: it is a case for surveillance, not surgery. The right exam to follow it is MRI with MRCP, which uses no radiation; EUS is used when worrisome features appear or, according to Fukuoka, in cysts of 2-3 cm. "
   "Note: SIMULATED case for teaching. The cyst was inserted by computer; for this reason there is no histological diagnosis and no previous exam to compare with.",
 c['regola']: "In a pancreatic cyst always look for the signs that change management: size ≥ 3 cm, enhancing mural nodules, thickened walls and a dilated main duct. Without these signs, follow it with MRI.",
 c['esito_clinico']['testo']: "Simulated case: the cyst was inserted by computer for teaching. Expected management according to the guidelines: surveillance with MRI and MRCP (EUS according to Fukuoka for cysts of 2-3 cm).",
 c['vista']['nota']: "Unilocular cyst of the pancreatic body (simulated)",
 c['nota_docente']: "Checked by Claude on 16/12/2026 as an expert radiologist, at the user's request: cyst visible in the pancreatic body, fluid density, no nodule; management consistent with Fukuoka 2017 and the 2018 European guidelines. SIMULATED case created by Claude on 16/12/2026 to give a case to the «Pancreatic cysts» report template (Fukuoka 2017, European 2018). Base: Pancreas-CT PANCREAS_0001 (CC BY 3.0), 1 mm venous CT with a normal pancreas; unilocular cyst of about 25 x 22 x 21 mm, content 9 HU with the original noise preserved, thin wall, inserted in the body with strumenti_claude/nuovi_casi/referti_1216/cisti_pancreas.py (slices 118-138). Slices straightened: the collection has IOP 1,0,0,0,-1,0. Points for a possible second opinion: realism of the cyst and its margins, position in the body and not against the vessels, calibre of the main duct on the images, consistency of the management with the guidelines. Age and sex are not available in the collection.",
}
OP = [
 ("Round cystic lesion of the pancreatic body of about 25 mm, with fluid content (about 10 HU) and a thin wall", "Images 118-138 (centre around 128): water density, sharp margins, barely visible wall. The maximum size is measured on the plane where the cyst is largest, also on coronal reconstruction."),
 ("No mural nodule and no enhancing septum or thickened wall", "These are the elements that change management: an enhancing nodule (≥ 5 mm) is a high-risk stigma according to Fukuoka 2017, a thickened wall is a worrisome feature."),
 ("Main pancreatic duct of normal calibre (below 5 mm)", "A main duct of 5-9 mm is a worrisome feature, 10 mm or more a high-risk stigma. Here it is not dilated."),
 ("Hypodense solid mass of the pancreatic body with upstream duct dilatation", "The lesion has fluid density (about 10 HU), not tissue density, and the duct is not dilated."),
 ("Pseudocyst after acute pancreatitis, with peripancreatic collections", "There is no history of pancreatitis and no signs of inflammation or collections around the pancreas: without this context a pseudocyst is unlikely."),
 ("Incidental pancreatic cyst of 2-3 cm without worrisome features: surveillance with MRI and MRCP (or EUS) according to the guidelines, reporting size, site, relationship with the duct and the signs to check", "The 2018 European guidelines and the 2017 Fukuoka consensus do not require surgery for a cyst without worrisome features or high-risk stigmata: they indicate surveillance, preferably with MRI and MRCP, which also shows communication with the duct (branch-duct IPMN). For cysts of 2-3 cm Fukuoka suggests EUS within 3-6 months. The report must give elements that can be compared over time."),
 ("Immediate surgery, because every pancreatic cyst is a malignant tumour", "Most incidental cysts are benign or low risk; surgery is reserved for high-risk stigmata, symptoms or significant growth."),
 ("No follow-up: pancreatic cysts are always harmless", "Some mucinous cysts (IPMN, mucinous cystadenomas) can progress: this is why the guidelines require surveillance."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
p = json.load(open(W + 'programma.json'))
def giro(x):
    if isinstance(x, dict):
        if x.get('id') == 'massa-pancreatica' and CID not in x['casi']: x['casi'].append(CID)
        for v in x.values(): giro(v)
    elif isinstance(x, list):
        for v in x: giro(v)
giro(p); open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
print(CID, 'ok')
