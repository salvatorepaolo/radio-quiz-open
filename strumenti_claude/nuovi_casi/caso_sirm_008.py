# caso_sirm_008.py (18/12/2026): caso SIRM sul referto strutturato della TC nella stadiazione del linfoma (modello
# sirm-linfoma). Paziente nuova: FDG-PET-CT-Lesions PETCT_07574bfa00 (IDC, CC BY 4.0), donna di 19 anni, diagnosi della
# collezione «linfoma» (istotipo non fornito). TC collo-torace-addome con mdc (fase portale, 3 mm) = studio 1; la PET con
# FDG dello stesso esame = studio 2 «a tappe», si apre solo dopo la risposta (richiesta dell'utente: per la SIRM serve la
# TC, la PET-TC come approfondimento). Massa misurata sulla segmentazione della collezione: circa 15 × 9 cm assiale,
# 19 cm cranio-caudale, 627 ml; unica altra lesione segmentata: 2 ml nel mediastino superiore. Niente sotto il diaframma.
import json, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-008'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(f'{Q}casi-free/{CID}/serie.json'))
NOMI = ['TC collo, torace e addome con contrasto, fase portale (3 mm)', 'Studio 2 · PET con FDG dello stesso esame (approfondimento)']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': 'TC per la stadiazione di un linfoma in una ragazza di 19 anni', 'distretto': 'Torace', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': "SIRM · referto strutturato della stadiazione del linfoma: voluminosa massa del mediastino anteriore (bulky, circa 15 × 9 × 19 cm), senza malattia sotto il diaframma; stadio II bulky (FDG-PET-CT-Lesions PETCT_07574bfa00)",
 'quesito': 'stadiazione di linfoma',
 'anamnesi': "Ragazza di 19 anni con tosse secca e senso di oppressione toracica da alcune settimane. Diagnosi istologica di linfoma su biopsia di una massa mediastinica (l'istotipo non è indicato nei dati della collezione). TC del collo, del torace e dell'addome con mezzo di contrasto (fase portale) per la stadiazione, prima della discussione con l'ematologo. La PET con FDG dello stesso esame si apre dopo la tua risposta.",
 'domanda': "Compila il referto strutturato SIRM della stadiazione del linfoma: sedi linfonodali e malattia bulky, milza e sedi extranodali, rapporti e complicanze, stadio.",
 'modello_referto': 'sirm-linfoma',
 'sezioni': [{'nome': 'Sedi linfonodali e malattia bulky', 'domanda': 'Che cosa descrivi?'},
   {'nome': 'Milza e sedi extranodali', 'domanda': 'Milza, organi e versamenti'},
   {'nome': 'Rapporti con le strutture vicine e complicanze', 'domanda': 'Che cosa va riportato?', 'singola': True},
   {'nome': 'Stadio (Lugano) e conclusioni', 'domanda': 'Stadio e indicazioni', 'singola': True}],
 'studi_info': [{'id': '2|', 'tappa': True, 'approfondimento': True, 'quando': 'stesso esame', 'testo': "PET con FDG acquisita nello stesso esame, circa un'ora dopo l'iniezione: si apre dopo la risposta. Confronta la captazione della massa con quella del fegato e del pool ematico del mediastino (scala di Deauville): è il riferimento per stadiare i linfomi FDG-avidi e per valutare la risposta alla terapia."}],
 'opzioni': [
  o("Voluminosa massa solida del mediastino anteriore e superiore, a sviluppo prevalente a sinistra, di circa 15 × 9 cm sul piano assiale e circa 19 cm in senso cranio-caudale, disomogenea con aree ipodense", True, 'principale', 0,
    "Immagini 70-145: la massa va dallo stretto toracico superiore fino al piano dell'atrio destro, davanti ai grossi vasi e al cuore. Le aree ipodense sono frequenti nei linfomi voluminosi (necrosi o componente cistica) e non indicano un'altra malattia. Misure sulla segmentazione della collezione: circa 630 ml."),
  o("Malattia bulky: la massa supera i 10 cm (e più di un terzo del diametro trasverso del torace)", True, 'secondario', 0,
    "Nella classificazione di Lugano la massa bulky va sempre indicata con il diametro maggiore: nel linfoma di Hodgkin è una massa mediastinica più larga di un terzo del torace (o ≥10 cm); nei linfomi non Hodgkin la soglia dipende dall'istotipo (in genere 6-10 cm). Cambia la terapia e la radioterapia."),
  o("Linfonodi ingranditi sotto il diaframma (retroperitoneo, mesentere, regioni iliache)", False, 'distrattore', 0,
    "Immagini 165-290: nell'addome e nella pelvi non ci sono linfonodi ingranditi. Anche la PET (dopo la risposta) non mostra captazioni patologiche sotto il diaframma."),
  o("Linfonodi del collo ingranditi in entrambi i lati, a pacchetto", False, 'distrattore', 0,
    "Immagini 55-85: nel collo ci sono piccoli linfonodi di aspetto normale, sotto il centimetro in asse corto; la segmentazione della collezione non ne indica nessuno come patologico."),
  o("Milza di dimensioni normali, senza lesioni focali; fegato senza lesioni", True, 'principale', 1,
    "Immagini 160-195: milza e fegato normali. La milza va sempre descritta (dimensioni, lesioni focali): nel linfoma è considerata un organo linfatico e la sua infiltrazione cambia lo stadio."),
  o("Nessun versamento pleurico o pericardico evidente; parenchima polmonare senza infiltrati né noduli", True, 'secondario', 1,
    "Polmoni trasparenti, pleure libere. I versamenti e le estensioni extranodali per contiguità (polmone, pericardio, parete toracica) vanno cercati e riportati: un'estensione per contiguità non fa diventare la malattia stadio IV."),
  o("Splenomegalia con multiple lesioni ipodense", False, 'distrattore', 1,
    "La milza ha dimensioni e densità normali."),
  o("Descrivere i rapporti della massa con vena cava superiore e tronchi venosi, trachea e bronchi principali, pericardio e parete toracica, segnalando compressioni, trombosi e versamenti: sono le complicanze che cambiano l'urgenza", True, 'principale', 2,
    "Il modello SIRM chiede i rapporti con le strutture vicine e le complicanze. Una compressione della vena cava superiore o delle vie aeree va scritta in modo esplicito e, se grave, comunicata subito, anche perché la sedazione per una biopsia o un accesso venoso può diventare pericolosa."),
  o("Nel linfoma i rapporti con vasi e vie aeree non servono: basta la misura della massa", False, 'distrattore', 2,
    "Le masse mediastiniche voluminose possono comprimere la vena cava superiore e la trachea: è un'informazione clinica importante quanto la misura."),
  o("Malattia limitata al mediastino, sopra il diaframma, con massa bulky: stadio II bulky secondo Lugano; completare la stadiazione con la PET-TC con FDG, che servirà anche per valutare la risposta (scala di Deauville)", True, 'principale', 3,
    "Una sola regione linfonodale con estensione contigua, tutta sopra il diaframma: stadio I-II; la massa bulky va dichiarata perché nel linfoma di Hodgkin sposta la terapia verso la malattia «avanzata». Nei linfomi FDG-avidi la PET-TC è l'esame di riferimento per lo stadio e la base per la risposta (Lugano 2014)."),
  o("Stadio IV: la massa è così grande che la malattia è avanzata per definizione", False, 'distrattore', 3,
    "Lo stadio dipende dalle sedi (sopra o sotto il diaframma, organi extranodali non contigui), non dalle dimensioni: la dimensione si esprime con «bulky»."),
  o("Timoma invasivo: indicazione all'intervento chirurgico senza altri esami", False, 'distrattore', 3,
    "La diagnosi istologica di linfoma c'è già. Davanti a una massa del mediastino anteriore in una persona giovane il linfoma è tra le prime ipotesi; il timoma è più frequente sopra i 40 anni."),
 ],
 'spiegazione': "Il referto strutturato SIRM della stadiazione del linfoma chiede: dati clinici (istotipo, sintomi B), tecnica, sedi linfonodali sopra e sotto il diaframma, malattia bulky con il diametro maggiore, milza, sedi extranodali, dimensioni e aspetto delle lesioni, rapporti con le strutture vicine, lesioni bersaglio misurabili (fino a 6) e non misurabili, stadio secondo Lugano e complicanze (compressioni, trombosi, versamenti).\n"
   "Qui c'è una voluminosa massa del mediastino anteriore, bulky, senza malattia sotto il diaframma e con milza normale: stadio II bulky. Nella pratica la stadiazione dei linfomi FDG-avidi si fa con la PET-TC, che diventa anche la base per misurare la risposta alla chemioterapia con la scala di Deauville; la TC con contrasto resta essenziale per misurare le lesioni e per i rapporti con vasi e vie aeree.\n"
   "Dopo la risposta apri lo studio 2 (PET con FDG): la massa capta intensamente, molto più del fegato, e non ci sono altre sedi di malattia sotto il diaframma.",
 'regola': "Nel linfoma il referto dice dove (sopra e/o sotto il diaframma), quanto (bulky con il diametro maggiore), che cosa comprime (vena cava, vie aeree) e conclude con lo stadio di Lugano; le dimensioni non fanno lo stadio.",
 'esito_clinico': {'tipo': 'istologia', 'testo': "Dati della collezione FDG-PET-CT-Lesions: donna di 19 anni, diagnosi principale linfoma (istotipo non fornito); lesioni FDG-avide segmentate solo nel mediastino."},
 'serie_iniziale': 0, 'localizza': True,
 'vista': {'serie': 0, 'idx': 123, 'wc': 50, 'ww': 400, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 180, 'y': 160}, 'b': {'x': 352, 'y': 262}}, 'nota': "Massa bulky del mediastino anteriore"},
 'riferimenti': [
   R('n', "SIRM – referto strutturato di consenso della stadiazione del linfoma: Granata V, et al. Structured reporting of lymphoma staging and restaging (panel SIRM). J Clin Med 2021;10(17):4007.", '10.3390/jcm10174007'),
   R('i', "Cheson BD, Fisher RI, Barrington SF, et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32:3059-3068.", '10.1200/JCO.2013.54.8800'),
   R('i', "Barrington SF, Mikhaeel NG, Kostakoglu L, et al. Role of imaging in the staging and response assessment of lymphoma: consensus of the International Conference on Malignant Lymphomas Imaging Working Group. J Clin Oncol 2014;32:3048-3058.", '10.1200/JCO.2013.53.5229'),
   R('i', "Eichenauer DA, Aleman BMP, André M, et al. Hodgkin lymphoma: ESMO Clinical Practice Guidelines for diagnosis, treatment and follow-up. Ann Oncol 2018;29(Suppl 4):iv19-iv29.", '10.1093/annonc/mdy080'),
 ],
 'fonte': {'archivio': 'Imaging Data Commons (IDC) / The Cancer Imaging Archive', 'collezione': 'FDG-PET-CT-Lesions', 'soggetto': 'PETCT_07574bfa00', 'doi': '10.7937/gkr0-xv29',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://www.cancerimagingarchive.net/collection/fdg-pet-ct-lesions/',
   'citazione': 'Gatidis S, Kuestner T. A whole-body FDG-PET/CT dataset with manually annotated tumor lesions (FDG-PET-CT-Lesions) [Dataset]. The Cancer Imaging Archive, 2022. DOI 10.7937/gkr0-xv29. Gatidis S, et al. Sci Data 2022;9:601, DOI 10.1038/s41597-022-01718-3.'},
 'nota_docente': "Caso creato da Claude il 18/12/2026 per la sezione SIRM (paziente mai usata in altre sezioni). Licenza delle immagini come indicata da IDC: CC BY 4.0. Della collezione si sanno solo sesso, età e diagnosi principale (linfoma): sintomi e biopsia sono un contesto didattico, l'istotipo non è noto. Misure dalla segmentazione PET della collezione. La PET (studio 2) è a tappe: si apre solo dopo la risposta.",
}
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Lymphoma staging CT in a 19-year-old woman",
 c['titolo_interno']: "SIRM · structured lymphoma staging report: bulky anterior mediastinal mass (about 15 × 9 × 19 cm), no disease below the diaphragm; stage II bulky (FDG-PET-CT-Lesions PETCT_07574bfa00)",
 c['quesito']: "lymphoma staging",
 'Sedi linfonodali e malattia bulky': 'Nodal sites and bulky disease', 'Che cosa descrivi?': 'What do you describe?', 'Milza e sedi extranodali': 'Spleen and extranodal sites', 'Milza, organi e versamenti': 'Spleen, organs and effusions',
 'Rapporti con le strutture vicine e complicanze': 'Relations with adjacent structures and complications', 'Che cosa va riportato?': 'What must be reported?', 'Stadio (Lugano) e conclusioni': 'Stage (Lugano) and conclusions', 'Stadio e indicazioni': 'Stage and recommendations',
 c['anamnesi']: "19-year-old woman with dry cough and chest tightness for a few weeks. Histological diagnosis of lymphoma on biopsy of a mediastinal mass (the subtype is not given in the collection data). Contrast-enhanced CT of neck, chest and abdomen (portal phase) for staging, before the discussion with the haematologist. The FDG PET of the same examination opens after your answer.",
 c['domanda']: "Fill in the SIRM structured lymphoma staging report: nodal sites and bulky disease, spleen and extranodal sites, relations and complications, stage.",
 c['studi_info'][0]['testo']: "FDG PET acquired in the same examination, about one hour after injection: it opens after your answer. Compare the uptake of the mass with that of the liver and the mediastinal blood pool (Deauville scale): it is the reference for staging FDG-avid lymphomas and for assessing response to therapy.",
 'stesso esame': 'same examination',
 NOMI[0]: 'Neck, chest and abdomen CT with contrast, portal phase (3 mm)', NOMI[1]: 'Study 2 · FDG PET of the same examination (further study)',
 c['spiegazione']: "The SIRM structured report for lymphoma staging asks for: clinical data (subtype, B symptoms), technique, nodal sites above and below the diaphragm, bulky disease with the largest diameter, spleen, extranodal sites, size and appearance of lesions, relations with adjacent structures, measurable target lesions (up to 6) and non-measurable lesions, Lugano stage and complications (compression, thrombosis, effusions).\n"
   "Here there is a large, bulky anterior mediastinal mass, with no disease below the diaphragm and a normal spleen: stage II bulky. In practice FDG-avid lymphomas are staged with PET-CT, which is also the baseline for measuring response to chemotherapy with the Deauville scale; contrast CT remains essential to measure lesions and for relations with vessels and airways.\n"
   "After answering open study 2 (FDG PET): the mass shows intense uptake, much higher than the liver, and there are no other disease sites below the diaphragm.",
 c['regola']: "In lymphoma the report says where (above and/or below the diaphragm), how much (bulky with the largest diameter), what is compressed (vena cava, airways) and concludes with the Lugano stage; size does not make the stage.",
 c['esito_clinico']['testo']: "FDG-PET-CT-Lesions collection data: 19-year-old woman, primary diagnosis lymphoma (subtype not provided); FDG-avid lesions segmented only in the mediastinum.",
 c['vista']['nota']: "Bulky anterior mediastinal mass",
 c['nota_docente']: "Case created by Claude on 18/12/2026 for the SIRM section (patient never used in other sections). Image licence as stated by IDC: CC BY 4.0. Only sex, age and primary diagnosis (lymphoma) are known: symptoms and biopsy are a teaching context, the subtype is unknown. Measurements from the collection's PET segmentation. The PET (study 2) is staged: it opens only after the answer.",
}
OP = [
 ("Large solid mass of the anterior and superior mediastinum, mainly to the left, about 15 × 9 cm axially and about 19 cm craniocaudally, heterogeneous with hypodense areas", "Images 70-145: the mass extends from the thoracic inlet to the level of the right atrium, in front of the great vessels and the heart. Hypodense areas are common in bulky lymphomas (necrosis or cystic component) and do not indicate another disease. Measured on the collection's segmentation: about 630 ml."),
 ("Bulky disease: the mass exceeds 10 cm (and more than one third of the transverse diameter of the chest)", "In the Lugano classification bulky disease must always be reported with the largest diameter: in Hodgkin lymphoma it is a mediastinal mass wider than one third of the chest (or ≥10 cm); in non-Hodgkin lymphomas the threshold depends on the subtype (usually 6-10 cm). It changes therapy and radiotherapy."),
 ("Enlarged nodes below the diaphragm (retroperitoneum, mesentery, iliac regions)", "Images 165-290: there are no enlarged nodes in the abdomen and pelvis. The PET (after the answer) shows no abnormal uptake below the diaphragm either."),
 ("Bilateral matted enlarged neck nodes", "Images 55-85: the neck shows small normal-looking nodes, under one centimetre in short axis; the collection's segmentation marks none as abnormal."),
 ("Normal-sized spleen without focal lesions; liver without lesions", "Images 160-195: normal spleen and liver. The spleen must always be described (size, focal lesions): in lymphoma it counts as a lymphatic organ and its involvement changes the stage."),
 ("No evident pleural or pericardial effusion; lung parenchyma without infiltrates or nodules", "Clear lungs, free pleura. Effusions and contiguous extranodal extension (lung, pericardium, chest wall) must be looked for and reported: contiguous extension does not make the disease stage IV."),
 ("Splenomegaly with multiple hypodense lesions", "The spleen has normal size and density."),
 ("Describe the relations of the mass with the superior vena cava and venous trunks, trachea and main bronchi, pericardium and chest wall, reporting compression, thrombosis and effusions: these complications change the urgency", "The SIRM template asks for relations with adjacent structures and complications. Compression of the superior vena cava or airways must be stated explicitly and, if severe, communicated at once, also because sedation for a biopsy or venous access can become dangerous."),
 ("In lymphoma the relations with vessels and airways do not matter: the size of the mass is enough", "Large mediastinal masses can compress the superior vena cava and trachea: this is as important clinically as the size."),
 ("Disease limited to the mediastinum, above the diaphragm, with a bulky mass: stage II bulky according to Lugano; complete staging with FDG PET-CT, which will also serve to assess response (Deauville scale)", "One nodal region with contiguous extension, all above the diaphragm: stage I-II; bulky disease must be stated because in Hodgkin lymphoma it moves therapy towards «advanced» disease. In FDG-avid lymphomas PET-CT is the reference for staging and the baseline for response (Lugano 2014)."),
 ("Stage IV: the mass is so large that the disease is advanced by definition", "Stage depends on sites (above or below the diaphragm, non-contiguous extranodal organs), not on size: size is expressed as «bulky»."),
 ("Invasive thymoma: surgery without further tests", "The histological diagnosis of lymphoma is already available. For an anterior mediastinal mass in a young person lymphoma is among the first hypotheses; thymoma is more common over 40."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
