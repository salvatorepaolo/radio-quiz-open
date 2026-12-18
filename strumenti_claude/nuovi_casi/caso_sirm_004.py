# caso_sirm_004.py (17/12/2026): caso della sezione SIRM sul referto strutturato della TC nella stadiazione del carcinoma
# del colon (Granata 2022). Paziente nuova: CMB-CRC MSB-03203 (TCIA via IDC, CC BY 4.0), sede «Colon» dai vetrini
# della collezione. TC torace-addome-pelvi con contrasto, due acquisizioni nella stessa serie (torace; addome e pelvi),
# separate qui in due serie. Lettura di Claude: massa del cieco e del colon ascendente, nessuna metastasi evidente.
# La collezione non fornisce età, sesso, stadio né referto.
import json, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-004'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(f'{Q}casi-free/{CID}/serie.json'))
NOMI = ['TC torace con contrasto (2,5 mm)', 'TC addome e pelvi con contrasto, fase portale (2,5 mm)']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': 'TC di stadiazione: carcinoma del colon destro', 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': "SIRM · referto strutturato della stadiazione del carcinoma del colon: massa stenosante del cieco e del colon ascendente, lunga circa 7 cm, senza metastasi epatiche o polmonari evidenti (CMB-CRC MSB-03203)",
 'quesito': 'stadiazione di carcinoma del colon',
 'anamnesi': "Anemia sideropenica e alvo irregolare. La colonscopia ha trovato una neoformazione vegetante del colon destro; la biopsia ha confermato un adenocarcinoma. TC del torace, dell'addome e della pelvi con mezzo di contrasto per la stadiazione. Scenario didattico: la collezione pubblica conferma il carcinoma del colon, ma non riporta età, sesso, storia né stadio.",
 'domanda': "Compila il referto strutturato SIRM della stadiazione: tumore primitivo, linfonodi, metastasi e conclusione.",
 'sezioni': [{'nome': 'Tumore', 'domanda': 'Tumore primitivo (T)'},
             {'nome': 'Metastasi', 'domanda': 'Fegato, polmoni e peritoneo (M)', 'singola': True},
             {'nome': 'Conclusione', 'domanda': 'Conclusione e indicazioni', 'singola': True}],
 'opzioni': [
  o("Ispessimento parietale circonferenziale e massa del cieco e del colon ascendente, lunghi circa 7 cm, con lume ristretto", True, 'principale', 0, "Serie addome e pelvi, immagini 85-115 circa: la parete del colon destro è ispessita in modo irregolare e circonferenziale, con aspetto «a torsolo di mela» (immagine 97) e una componente vegetante che riempie il cieco (immagine 108). Il referto strutturato chiede sede (segmento), lunghezza e morfologia."),
  o("Descrivere il margine esterno della parete e il grasso pericolico (liscio o con strie e noduli), il rapporto con gli organi vicini e la parete addominale, e i linfonodi lungo i vasi ileocolici", True, 'secondario', 0, "Sono le voci del T e dell'N nel referto strutturato SIRM: la TC distingue con fatica T2 da T3, ma deve segnalare l'estensione nel grasso (T3), l'infiltrazione del peritoneo viscerale (T4a) o degli organi vicini (T4b) e i linfonodi sospetti per forma, margini o disomogeneità, più che per dimensione."),
  o("Appendicite acuta con ascesso periappendicolare", False, 'distrattore', 0, "La lesione è un ispessimento parietale lungo e irregolare con lume ristretto, in un paziente con biopsia positiva: è il tumore, non un processo infiammatorio dell'appendice."),
  o("Ileite terminale da malattia di Crohn", False, 'distrattore', 0, "L'alterazione interessa il cieco e il colon ascendente con un aspetto a massa, non un lungo tratto di ileo con stratificazione della parete."),
  o("Nessuna metastasi evidente: fegato senza lesioni focali, polmoni senza noduli sospetti, nessuna ascite né noduli peritoneali", True, 'principale', 1, "Il referto strutturato chiede di scrivere sempre fegato (in fase portale), polmoni (la TC del torace fa parte della stadiazione) e peritoneo. Piccoli noduli polmonari non specifici, se presenti, vanno descritti e seguiti."),
  o("Metastasi epatiche multiple bilobari", False, 'distrattore', 1, "Il fegato in fase portale è omogeneo, senza lesioni ipodense."),
  o("Carcinosi peritoneale con ascite", False, 'distrattore', 1, "Non c'è liquido libero né ispessimento nodulare del peritoneo o dell'omento."),
  o("Carcinoma del colon destro senza metastasi a distanza evidenti alla TC: indicazione a discussione multidisciplinare per l'emicolectomia destra con linfoadenectomia; colonscopia completa (o colon-TC se la stenosi non si supera) per escludere tumori sincroni e dosaggio del CEA prima dell'intervento", True, 'principale', 2, "Nel carcinoma del colon non metastatico il trattamento standard è la chirurgia con asportazione dei linfonodi regionali; la TC serve a escludere metastasi e a segnalare T4 o linfonodi voluminosi, che possono cambiare la strategia (terapia neoadiuvante in casi selezionati). La conferma dello stadio è istologica (pT, pN)."),
  o("Tumore non operabile: solo chemioterapia palliativa", False, 'distrattore', 2, "Senza metastasi e senza invasione di strutture non resecabili, il tumore è candidato alla chirurgia."),
  o("RM del retto per completare la stadiazione locale", False, 'distrattore', 2, "La RM pelvica con protocollo dedicato serve per il retto, non per il colon destro: qui la stadiazione locale si fa con la TC."),
 ],
 'spiegazione': "Il referto strutturato SIRM della TC nella stadiazione del carcinoma del colon (consenso Delphi, 2022) raccoglie: tecnica (fase portale su addome e pelvi, torace incluso), sede e lunghezza del tumore, morfologia, estensione oltre la parete (grasso pericolico, peritoneo viscerale, organi vicini), invasione venosa extramurale se visibile, linfonodi regionali (sede e caratteristiche sospette), metastasi epatiche, polmonari, peritoneali e in altre sedi, complicanze (occlusione, perforazione), e la conclusione con lo stadio clinico ipotizzato.\n"
   "Qui la massa è nel cieco e nel colon ascendente, lunga circa 7 cm, con lume ristretto e una componente vegetante. Non si vedono metastasi epatiche, polmonari o peritoneali. Il passo successivo è la discussione multidisciplinare per l'emicolectomia destra; lo stadio definitivo lo darà l'esame istologico.\n"
   "Nella TC del colon la distinzione tra T2 e T3 è difficile: il referto deve dire con chiarezza ciò che si vede oltre la parete e ciò che cambierebbe la strategia (T4, linfonodi voluminosi, metastasi).",
 'regola': "Nella stadiazione del colon descrivi sede, lunghezza ed estensione del tumore oltre la parete, linfonodi regionali e sempre fegato, polmoni e peritoneo; concludi con ciò che conta per il chirurgo.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Paziente con adenocarcinoma del colon della collezione CMB-CRC (sede «colon» sui vetrini istologici della collezione); il trattamento e lo stadio patologico non sono disponibili nei dati pubblici."},
 'serie_iniziale': 1, 'riquadri': 1, 'localizza': True,
 'vista': {'serie': 1, 'idx': 107, 'wc': 60, 'ww': 360, 'zoom': 1.3, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 78, 'y': 128}, 'b': {'x': 180, 'y': 244}}, 'nota': "Massa del cieco e del colon ascendente"},
 'riferimenti': [
   R('n', "SIRM – referto strutturato di consenso: Granata V, et al. Structured reporting of computed tomography in the staging of colon cancer: a Delphi consensus proposal (panel SIRM). Radiol Med 2022;127:21-29.", '10.1007/s11547-021-01418-9'),
   R('n', "AIOM. Linee guida Tumori del colon e del retto (Sistema Nazionale Linee Guida, ISS).", url='https://www.aiom.it/linee-guida-aiom/'),
   R('i', "Argilés G, et al. Localised colon cancer: ESMO Clinical Practice Guidelines for diagnosis, treatment and follow-up. Ann Oncol 2020;31:1291-1305.", '10.1016/j.annonc.2020.06.022'),
   R('l', "Nerad E, et al. Diagnostic accuracy of CT for local staging of colon cancer: a systematic review and meta-analysis. AJR Am J Roentgenol 2016;207:984-995.", '10.2214/AJR.15.15785')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA), tramite NCI Imaging Data Commons', 'collezione': 'CMB-CRC (Cancer Moonshot Biobank – Colorectal Cancer)', 'soggetto': 'MSB-03203',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.7937/djg7-gz87',
   'citazione': "Cancer Moonshot Biobank. (2022). Cancer Moonshot Biobank – Colorectal Cancer Collection (CMB-CRC) [Data set]. The Cancer Imaging Archive. DOI 10.7937/djg7-gz87. Data used in this publication were generated by the National Cancer Institute's Cancer Moonshot Biobank."},
 'nota_docente': "Caso creato da Claude il 17/12/2026 per la sezione SIRM (paziente mai usato in altre sezioni). CMB-CRC MSB-03203: sede «Colon» dai metadati dei vetrini (sm_index di IDC); la collezione non dà età, sesso, stadio né referto. L'anamnesi è un contesto didattico. Serie originale unica con due acquisizioni (torace 112 immagini; addome e pelvi 188) separate in due serie. Lettura di Claude: massa circonferenziale del cieco-ascendente (immagini 85-115 della serie addome), nessuna lesione epatica focale, nessun nodulo polmonare evidente alla lettura rapida, nessuna ascite. Il T (T3 o T4a) e i linfonodi non sono stati stabiliti con sicurezza: le risposte corrette chiedono di descriverli, non li fissano. Da rivedere da un radiologo addominale SIRM.",
}
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'   # un solo reperto principale (verifica_casi.mjs)
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Staging CT: right colon carcinoma",
 c['titolo_interno']: "SIRM · structured colon cancer staging report: stenosing mass of the caecum and ascending colon, about 7 cm long, with no evident liver or lung metastases (CMB-CRC MSB-03203)",
 c['quesito']: "colon cancer staging",
 c['anamnesi']: "Iron-deficiency anaemia and altered bowel habit. Colonoscopy found a fungating lesion of the right colon; biopsy confirmed adenocarcinoma. Contrast-enhanced CT of the chest, abdomen and pelvis for staging. Teaching scenario: the public collection confirms colon cancer but reports no age, sex, history or stage.",
 c['domanda']: "Fill in the SIRM structured staging report: primary tumour, lymph nodes, metastases and conclusion.",
 'Tumore': 'Tumour', 'Tumore primitivo (T)': 'Primary tumour (T)', 'Metastasi': 'Metastases', 'Fegato, polmoni e peritoneo (M)': 'Liver, lungs and peritoneum (M)', 'Conclusione': 'Conclusion', 'Conclusione e indicazioni': 'Conclusion and recommendations',
 NOMI[0]: 'Chest CT with contrast (2.5 mm)', NOMI[1]: 'Abdomen and pelvis CT with contrast, portal venous phase (2.5 mm)',
 c['spiegazione']: "The SIRM structured CT report for colon cancer staging (Delphi consensus, 2022) collects: technique (portal phase of abdomen and pelvis, chest included), site and length of the tumour, morphology, extension beyond the wall (pericolic fat, visceral peritoneum, adjacent organs), extramural venous invasion if visible, regional nodes (site and suspicious features), liver, lung, peritoneal and other metastases, complications (obstruction, perforation), and the conclusion with the presumed clinical stage.\n"
   "Here the mass is in the caecum and ascending colon, about 7 cm long, with a narrowed lumen and a fungating component. No liver, lung or peritoneal metastases are seen. The next step is multidisciplinary discussion for right hemicolectomy; the final stage will come from histology.\n"
   "On colon CT the distinction between T2 and T3 is difficult: the report must state clearly what is seen beyond the wall and what would change the strategy (T4, bulky nodes, metastases).",
 c['regola']: "In colon staging describe site, length and extension of the tumour beyond the wall, regional nodes and always liver, lungs and peritoneum; conclude with what matters to the surgeon.",
 c['esito_clinico']['testo']: "Patient with colon adenocarcinoma from the CMB-CRC collection (site “colon” on the collection's histology slides); treatment and pathological stage are not available in the public data.",
 c['vista']['nota']: "Mass of the caecum and ascending colon",
 c['nota_docente']: "Case created by Claude on 17/12/2026 for the SIRM section (patient never used in other sections). CMB-CRC MSB-03203: site “Colon” from slide metadata (IDC sm_index); the collection gives no age, sex, stage or report. The history is a teaching context. Single original series with two acquisitions (chest 112 images; abdomen and pelvis 188) split into two series. Claude's reading: circumferential caecal-ascending mass (images 85-115 of the abdomen series), no focal liver lesions, no evident lung nodules on a quick read, no ascites. T (T3 or T4a) and nodes were not established with certainty: the correct answers ask to describe them, not to fix them. To be reviewed by a SIRM abdominal radiologist.",
}
OP = [
 ("Circumferential wall thickening and mass of the caecum and ascending colon, about 7 cm long, with a narrowed lumen", "Abdomen and pelvis series, images about 85-115: the right colon wall is irregularly and circumferentially thickened, with an apple-core appearance (image 97) and a fungating component filling the caecum (image 108). The structured report asks for site (segment), length and morphology."),
 ("Describe the outer margin of the wall and the pericolic fat (smooth or with strands and nodules), the relation to adjacent organs and the abdominal wall, and the nodes along the ileocolic vessels", "These are the T and N items of the SIRM structured report: CT struggles to separate T2 from T3, but must report extension into the fat (T3), visceral peritoneal infiltration (T4a) or adjacent organs (T4b) and nodes suspicious for shape, margins or heterogeneity rather than size."),
 ("Acute appendicitis with periappendiceal abscess", "The lesion is a long, irregular wall thickening with a narrowed lumen, in a patient with a positive biopsy: it is the tumour, not appendiceal inflammation."),
 ("Terminal ileitis from Crohn's disease", "The change involves the caecum and ascending colon with a mass-like appearance, not a long segment of ileum with wall stratification."),
 ("No evident metastases: liver without focal lesions, lungs without suspicious nodules, no ascites or peritoneal nodules", "The structured report asks always to state the liver (in portal phase), the lungs (chest CT is part of staging) and the peritoneum. Small non-specific lung nodules, if present, are described and followed up."),
 ("Multiple bilobar liver metastases", "The liver in the portal phase is homogeneous, without hypodense lesions."),
 ("Peritoneal carcinomatosis with ascites", "There is no free fluid or nodular thickening of the peritoneum or omentum."),
 ("Right colon carcinoma without evident distant metastases on CT: multidisciplinary discussion for right hemicolectomy with lymphadenectomy; complete colonoscopy (or CT colonography if the stenosis cannot be passed) to exclude synchronous tumours and CEA before surgery", "In non-metastatic colon cancer the standard treatment is surgery with removal of regional nodes; CT serves to exclude metastases and to flag T4 or bulky nodes, which can change the strategy (neoadjuvant therapy in selected cases). Stage is confirmed by histology (pT, pN)."),
 ("Inoperable tumour: palliative chemotherapy only", "With no metastases and no invasion of unresectable structures, the tumour is a surgical candidate."),
 ("Rectal MRI to complete local staging", "Dedicated pelvic MRI is for the rectum, not the right colon: here local staging is done with CT."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
