# caso_sirm_005.py (17/12/2026): caso della sezione SIRM sul referto strutturato della TC nella stadiazione
# dell'adenocarcinoma del pancreas (Granata 2021). Paziente nuovo: CPTAC-PDA C3L-01689 (TCIA, CC BY 4.0). Dati GDC:
# uomo, 61-62 anni, carcinoma duttale infiltrante della testa del pancreas, pT3 N1 M0, stadio IIB (operato). TC con
# protocollo pancreas: fase arteriosa e portale (anonimizza.py). Diverso dal caso 146 (coda del pancreas).
import json, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-005'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(f'{Q}casi-free/{CID}/serie.json'))
NOMI = ['TC addome superiore, fase arteriosa (2,5 mm)', 'TC addome e pelvi, fase portale (2,5 mm)']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': 'Ittero indolore: TC con protocollo per il pancreas', 'distretto': 'Pancreas', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'titolo_interno': "SIRM · referto strutturato della stadiazione del carcinoma del pancreas: massa ipodensa della testa con dilatazione delle vie biliari e del dotto pancreatico, senza contatto arterioso evidente; operato, pT3 N1 (CPTAC-PDA C3L-01689)",
 'quesito': 'ittero indolore: neoplasia della testa del pancreas?',
 'anamnesi': "Uomo di 61 anni con ittero comparso da circa due settimane, senza dolore, e calo di peso. TC multifasica con protocollo per il pancreas: fase arteriosa tardiva (pancreatica) sull'addome superiore e fase portale su addome e pelvi. Ittero e calo di peso sono un contesto didattico coerente con le immagini: l'archivio pubblico riporta sede, istologia e stadio patologico.",
 'domanda': "Compila il referto strutturato SIRM: tumore, rapporti con i vasi, metastasi e resecabilità.",
 'sezioni': [{'nome': 'Tumore', 'domanda': 'Tumore e reperti associati'},
             {'nome': 'Vasi', 'domanda': 'Rapporti con le arterie e le vene', 'singola': True},
             {'nome': 'Conclusione', 'domanda': 'Resecabilità e indicazioni', 'singola': True}],
 'opzioni': [
  o("Massa ipodensa mal definita della testa del pancreas, di circa 3-4 cm (margini sfumati, misura difficile), meglio visibile in fase pancreatica", True, 'principale', 0, "Serie arteriosa, immagini 50-60, e portale, immagini 83-95: area ipodensa rispetto al parenchima che prende contrasto. L'adenocarcinoma duttale è ipovascolare: il contrasto con il pancreas sano è massimo nella fase pancreatica (circa 40-45 secondi). Il referto strutturato chiede sede, dimensioni e aspetto."),
  o("Dilatazione delle vie biliari intra ed extraepatiche con colecisti distesa e dilatazione del dotto pancreatico a monte (segno del doppio dotto)", True, 'secondario', 0, "Serie portale, immagini 45-75: vie biliari intraepatiche dilatate, colecisti grande, Wirsung dilatato nel corpo. Una massa della testa che ostruisce sia il coledoco sia il Wirsung è tipica dell'adenocarcinoma."),
  o("Pancreatite acuta edematosa con raccolte peripancreatiche", False, 'distrattore', 0, "Non ci sono raccolte né edema del grasso peripancreatico; il quadro clinico (ittero indolore) e la massa ipodensa con doppio dotto indirizzano verso il tumore."),
  o("Tumore neuroendocrino ipervascolare della testa", False, 'distrattore', 0, "La lesione è ipodensa nella fase arteriosa: un tumore neuroendocrino ben differenziato è di solito ipervascolare e raramente dilata le vie biliari."),
  o("Nessun contatto con arteria mesenterica superiore, tripode celiaco e arteria epatica comune (piano adiposo conservato); da descrivere in gradi il rapporto con la vena mesenterica superiore e la porta, e le varianti arteriose", True, 'principale', 1, "Serie arteriosa, immagini 54-62: l'arteria mesenterica superiore è circondata da grasso. Il referto strutturato SIRM chiede per ogni vaso il contatto in gradi (≤180° o >180°), le irregolarità e le trombosi venose, e le varianti come l'arteria epatica destra dalla mesenterica: sono i dati che decidono la resecabilità."),
  o("Il tumore avvolge l'arteria mesenterica superiore per più di 180°", False, 'distrattore', 1, "Il grasso attorno all'arteria mesenterica superiore è conservato: un contatto >180° renderebbe il tumore localmente avanzato."),
  o("Trombosi completa della vena porta", False, 'distrattore', 1, "La porta e la vena mesenterica superiore sono pervie in fase portale."),
  o("Nessuna metastasi epatica né ascite: tumore resecabile o al più borderline sul versante venoso secondo i criteri NCCN; discussione multidisciplinare per la duodenocefalopancreasectomia (drenaggio biliare solo se indicato)", True, 'principale', 2, "Senza contatto arterioso e senza metastasi il tumore è candidato alla chirurgia; un contatto venoso limitato può renderlo borderline e orientare la terapia neoadiuvante. Il paziente della collezione è stato operato: pT3 N1 M0, stadio IIB. Nell'8ª edizione AJCC pT3 vuol dire più di 4 cm: in TC l'adenocarcinoma del pancreas appare spesso più piccolo di quanto è, perché i margini sfumano nel parenchima infiammato."),
  o("Tumore non resecabile: solo terapia palliativa", False, 'distrattore', 2, "Non ci sono contatti arteriosi estesi né metastasi: non ci sono criteri di non resecabilità."),
  o("Esame non conclusivo: ripetere la TC senza contrasto", False, 'distrattore', 2, "La TC multifasica è l'esame di riferimento per la stadiazione; senza contrasto non si valutano né il tumore né i vasi."),
 ],
 'spiegazione': "Il referto strutturato SIRM della TC e della RM nella stadiazione dell'adenocarcinoma del pancreas (consenso Delphi, 2021) chiede: tecnica (fase pancreatica e portale), sede, dimensioni e densità del tumore, dotti biliare e pancreatico, rapporti con le arterie (tripode celiaco, arteria epatica comune, mesenterica superiore, varianti) e con le vene (porta, mesenterica superiore, primo ramo digiunale) in gradi di contatto, irregolarità del calibro e trombosi, linfonodi, metastasi epatiche, peritoneali e a distanza, e la conclusione sulla resecabilità (resecabile, borderline, localmente avanzato).\n"
   "Qui c'è una massa ipodensa della testa con il segno del doppio dotto (vie biliari e Wirsung dilatati), senza contatto con le arterie e senza metastasi: tumore candidato alla chirurgia. Il paziente è stato operato con esame istologico pT3 N1.\n"
   "Il referto non deve dire «infiltra i vasi» in modo generico: deve dare i gradi di contatto per ciascun vaso, perché da questi dipendono la terapia e il tipo di intervento.",
 'regola': "Nel carcinoma del pancreas descrivi i rapporti con ogni arteria e vena in gradi (≤180° o >180°), cerca le varianti e le metastasi e concludi con la categoria di resecabilità.",
 'esito_clinico': {'tipo': 'istologia', 'testo': "Dati clinici CPTAC (GDC): carcinoma duttale infiltrante della testa del pancreas, resecato; pT3 N1 M0, stadio IIB (AJCC)."},
 'serie_iniziale': 1, 'riquadri': 2, 'localizza': True,
 'vista': {'serie': 1, 'idx': 86, 'wc': 120, 'ww': 360, 'zoom': 1.5, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 170, 'y': 170}, 'b': {'x': 255, 'y': 250}}, 'nota': "Massa ipodensa della testa del pancreas"},
 'riferimenti': [
   R('n', "SIRM – referto strutturato di consenso: Granata V, Morana G, D'Onofrio M, et al. Structured reporting of computed tomography and magnetic resonance in the staging of pancreatic adenocarcinoma: a Delphi consensus proposal (panel SIRM). Diagnostics 2021;11:2033.", '10.3390/diagnostics11112033'),
   R('n', "AIOM. Linee guida Carcinoma del pancreas esocrino (Sistema Nazionale Linee Guida, ISS).", url='https://www.aiom.it/linee-guida-aiom/'),
   R('i', "Conroy T, et al. Pancreatic cancer: ESMO clinical practice guideline for diagnosis, treatment and follow-up. Ann Oncol 2023;34:987-1002.", '10.1016/j.annonc.2023.08.009'),
   R('i', "Al-Hawary MM, et al. Pancreatic ductal adenocarcinoma radiology reporting template: consensus statement of the Society of Abdominal Radiology and the American Pancreatic Association. Radiology 2014;270:248-260.", '10.1148/radiol.13131184')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'CPTAC-PDA', 'soggetto': 'C3L-01689', 'doi': '10.7937/K9/TCIA.2018.SC20FO18',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://www.cancerimagingarchive.net/collection/cptac-pda/',
   'citazione': 'National Cancer Institute Clinical Proteomic Tumor Analysis Consortium (CPTAC). (2018). The Clinical Proteomic Tumor Analysis Consortium Pancreatic Ductal Adenocarcinoma Collection (CPTAC-PDA) (Version 15) [dataset]. The Cancer Imaging Archive. Data used in this publication were generated by the National Cancer Institute Clinical Proteomic Tumor Analysis Consortium (CPTAC).'},
 'nota_docente': "Caso creato da Claude il 17/12/2026 per la sezione SIRM (paziente mai usato in altre sezioni). Dati GDC: età alla diagnosi circa 62 anni (DICOM 61), testa del pancreas, pT3 N1 M0, IIB, resecato. Ittero e calo di peso sono un contesto didattico coerente con il quadro (vie biliari dilatate). Lettura di Claude: massa ipodensa della testa (portale 83-95, arteriosa 50-60), vie biliari intraepatiche dilatate, colecisti distesa, Wirsung dilatato nel corpo; arteria mesenterica superiore con piano adiposo conservato; rapporto con la vena mesenterica superiore non misurato in gradi; cisti renale destra semplice; piccole bolle d'aria nella regione della testa (duodeno o protesi biliare: in quel caso va scritto, perché la protesi altera l'aspetto dei dotti e del grasso). Revisione critica del 18/12: misura portata a 3-4 cm con la spiegazione del pT3 (>4 cm in AJCC 8ª). Da rivedere da un radiologo SIRM esperto di pancreas.",
}
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'   # un solo reperto principale (verifica_casi.mjs)
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Painless jaundice: pancreas-protocol CT",
 c['titolo_interno']: "SIRM · structured pancreatic cancer staging report: hypodense mass of the head with biliary and pancreatic duct dilatation, without evident arterial contact; resected, pT3 N1 (CPTAC-PDA C3L-01689)",
 c['quesito']: "painless jaundice: tumour of the pancreatic head?",
 c['anamnesi']: "61-year-old man with jaundice for about two weeks, without pain, and weight loss. Multiphase pancreas-protocol CT: late arterial (pancreatic) phase of the upper abdomen and portal phase of abdomen and pelvis. Jaundice and weight loss are a teaching context consistent with the images: the public archive reports site, histology and pathological stage.",
 c['domanda']: "Fill in the SIRM structured report: tumour, vascular relations, metastases and resectability.",
 'Tumore': 'Tumour', 'Tumore e reperti associati': 'Tumour and associated findings', 'Vasi': 'Vessels', 'Rapporti con le arterie e le vene': 'Relations with arteries and veins', 'Conclusione': 'Conclusion', 'Resecabilità e indicazioni': 'Resectability and recommendations',
 NOMI[0]: 'Upper abdomen CT, arterial phase (2.5 mm)', NOMI[1]: 'Abdomen and pelvis CT, portal phase (2.5 mm)',
 c['spiegazione']: "The SIRM structured CT and MRI report for pancreatic adenocarcinoma staging (Delphi consensus, 2021) asks for: technique (pancreatic and portal phases), site, size and density of the tumour, bile and pancreatic ducts, relations with arteries (coeliac trunk, common hepatic artery, superior mesenteric artery, variants) and veins (portal vein, superior mesenteric vein, first jejunal branch) in degrees of contact, calibre irregularity and thrombosis, nodes, liver, peritoneal and distant metastases, and the conclusion on resectability (resectable, borderline, locally advanced).\n"
   "Here there is a hypodense mass of the head with the double duct sign (dilated bile ducts and pancreatic duct), without arterial contact and without metastases: a surgical candidate. The patient was operated on with histology pT3 N1.\n"
   "The report must not say “infiltrates the vessels” generically: it must give the degrees of contact for each vessel, because therapy and type of operation depend on them.",
 c['regola']: "In pancreatic cancer describe the relation with each artery and vein in degrees (≤180° or >180°), look for variants and metastases and conclude with the resectability category.",
 c['esito_clinico']['testo']: "CPTAC clinical data (GDC): infiltrating duct carcinoma of the pancreatic head, resected; pT3 N1 M0, stage IIB (AJCC).",
 c['vista']['nota']: "Hypodense mass of the pancreatic head",
 c['nota_docente']: "Case created by Claude on 17/12/2026 for the SIRM section (patient never used in other sections). GDC data: age at diagnosis about 62 (DICOM 61), pancreatic head, pT3 N1 M0, IIB, resected. Jaundice and weight loss are a teaching context consistent with the images (dilated bile ducts). Claude's reading: hypodense head mass (portal 83-95, arterial 50-60), dilated intrahepatic ducts, distended gallbladder, dilated duct in the body; superior mesenteric artery with preserved fat plane; relation with the superior mesenteric vein not measured in degrees; simple right renal cyst; small air bubbles in the head region (duodenum or biliary stent: if so it must be reported, because a stent alters the ducts and the fat). Critical review of 18/12: size changed to 3-4 cm with the explanation of pT3 (>4 cm in AJCC 8th). To be reviewed by a SIRM pancreatic radiologist.",
}
OP = [
 ("Ill-defined hypodense mass of the pancreatic head, about 3-4 cm (blurred margins, hard to measure), best seen in the pancreatic phase", "Arterial series, images 50-60, and portal, images 83-95: area hypodense to the enhancing parenchyma. Ductal adenocarcinoma is hypovascular: the contrast with normal pancreas is greatest in the pancreatic phase (about 40-45 seconds). The structured report asks for site, size and appearance."),
 ("Dilatation of intra- and extrahepatic bile ducts with a distended gallbladder and upstream pancreatic duct dilatation (double duct sign)", "Portal series, images 45-75: dilated intrahepatic ducts, large gallbladder, dilated duct in the body. A head mass obstructing both the common bile duct and the pancreatic duct is typical of adenocarcinoma."),
 ("Acute oedematous pancreatitis with peripancreatic collections", "There are no collections or oedema of the peripancreatic fat; the clinical picture (painless jaundice) and the hypodense mass with double duct point to tumour."),
 ("Hypervascular neuroendocrine tumour of the head", "The lesion is hypodense in the arterial phase: a well-differentiated neuroendocrine tumour is usually hypervascular and rarely dilates the bile ducts."),
 ("No contact with the superior mesenteric artery, coeliac trunk and common hepatic artery (preserved fat plane); the relation with the superior mesenteric and portal veins and arterial variants to be described in degrees", "Arterial series, images 54-62: the superior mesenteric artery is surrounded by fat. The SIRM structured report asks for each vessel the contact in degrees (≤180° or >180°), irregularities and venous thrombosis, and variants such as a replaced right hepatic artery from the SMA: these data decide resectability."),
 ("The tumour encases the superior mesenteric artery by more than 180°", "The fat around the superior mesenteric artery is preserved: contact >180° would make the tumour locally advanced."),
 ("Complete portal vein thrombosis", "The portal and superior mesenteric veins are patent in the portal phase."),
 ("No liver metastases or ascites: resectable or at most borderline on the venous side according to NCCN criteria; multidisciplinary discussion for pancreaticoduodenectomy (biliary drainage only if indicated)", "Without arterial contact and without metastases the tumour is a surgical candidate; limited venous contact can make it borderline and point to neoadjuvant therapy. The collection patient was operated on: pT3 N1 M0, stage IIB. In the AJCC 8th edition pT3 means more than 4 cm: on CT pancreatic adenocarcinoma often looks smaller than it is, because its margins blend into the inflamed parenchyma."),
 ("Unresectable tumour: palliative therapy only", "There is no extensive arterial contact and no metastases: there are no criteria for unresectability."),
 ("Inconclusive examination: repeat CT without contrast", "Multiphase CT is the reference examination for staging; without contrast neither the tumour nor the vessels can be assessed."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
