# caso_sirm_006.py (17/12/2026): caso della sezione SIRM sul referto strutturato della RM del retto (Granata 2021,
# stadiazione e ristadiazione). Paziente nuovo: CMB-CRC MSB-09498 (TCIA via IDC, CC BY 4.0), studio «MRI_Rectum»
# (diverso dal caso 251, MSB-07414). Tenute T2 assiale, sagittale e coronale, DWI con b alto, ADC e T1 dopo contrasto;
# tolte le due DWI con b basso (stessa serie DICOM). La collezione non fornisce età, stadio né referto.
import json, os, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-006'; B = f'{Q}casi-free/{CID}/'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(B + 'serie.json'))
if len(S) == 8:   # ordine di anonimizza: Sag, Cor, AX T2, 3 TRACEW (b crescente per intensità: 5 basso, 3 medio, 4 alto), ADC, Vibe post
    via = [S[3], S[5]]
    for s in via:
        for f in s['files']:
            if os.path.exists(B + f): os.remove(B + f)
    S = [S[2], S[0], S[1], S[4], S[6], S[7]]
NOMI = ['RM T2 assiale', 'RM T2 sagittale', 'RM T2 coronale', 'Diffusione (DWI), b alto', 'Mappa ADC', 'T1 con soppressione del grasso dopo contrasto']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(B + 'serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': 'RM del retto per la stadiazione', 'distretto': 'Pelvi', 'modalita': 'RM', 'difficolta': 'Avanzato',
 'titolo_interno': "SIRM · referto strutturato della RM del retto: neoplasia del retto medio-alto a segnale intermedio in T2, con restrizione della diffusione (CMB-CRC MSB-09498)",
 'quesito': 'stadiazione locale di adenocarcinoma del retto',
 'anamnesi': "Uomo con rettorragia. La colonscopia ha trovato una neoformazione del retto; la biopsia ha confermato un adenocarcinoma. RM della pelvi con protocollo per il retto per la stadiazione locale. Scenario didattico: la collezione pubblica non riporta età, storia, distanza dal margine anale né stadio.",
 'domanda': "Compila il referto strutturato SIRM della RM del retto: tumore, voci da misurare e conclusione.",
 'sezioni': [{'nome': 'Tumore', 'domanda': 'Che cosa descrivi?'},
             {'nome': 'Voci del referto', 'domanda': 'Che cosa va misurato e riportato?', 'singola': True},
             {'nome': 'Conclusione', 'domanda': 'Conclusione e indicazioni', 'singola': True}],
 'opzioni': [
  o("Ispessimento parietale del retto medio-alto, a segnale intermedio in T2 (più alto della muscolare, più basso della mucosa), dietro la vescica e sopra la prostata", True, 'principale', 0, "T2 assiale, immagini 16-22, e sagittale, immagini 16-19: il tumore sostituisce la parete del retto. Il T2 ad alta risoluzione perpendicolare all'asse del tumore è la sequenza su cui si fa la stadiazione T."),
  o("Il tumore ha segnale alto nella diffusione con b alto e basso nella mappa ADC (restrizione della diffusione)", True, 'secondario', 0, "La DWI aiuta a trovare il tumore e soprattutto, dopo la terapia, il tumore residuo; la stadiazione T e la distanza dalla fascia si misurano sul T2."),
  o("Ascesso perirettale con raccolta a segnale liquido", False, 'distrattore', 0, "Non c'è una raccolta liquida con parete: la lesione è un ispessimento solido della parete, a segnale intermedio in T2."),
  o("Le strutture a grappolo davanti al retto nelle immagini più basse sono linfonodi mesorettali metastatici", False, 'distrattore', 0, "Sono le vescicole seminali, simmetriche e a segnale alto in T2. Nel referto i linfonodi si giudicano per bordi irregolari e segnale disomogeneo, non solo per dimensione, e vanno distinti dalle strutture normali."),
  o("Altezza del tumore (distanza del margine inferiore dalla giunzione anorettale o dal margine anale) e lunghezza; rapporto con la riflessione peritoneale; estensione extramurale in mm (cT); distanza minima dalla fascia mesorettale (MRF); invasione venosa extramurale (EMVI); linfonodi e depositi tumorali; linfonodi laterali", True, 'principale', 1, "Sono le voci obbligatorie del referto strutturato SIRM per il retto (e del consenso ESGAR): decidono tra chirurgia diretta, radio-chemioterapia o terapia totale neoadiuvante. Una MRF a ≤1 mm dal tumore, un'EMVI o linfonodi laterali sospetti cambiano la strategia."),
  o("Basta indicare «neoplasia del retto», le misure le fa il chirurgo", False, 'distrattore', 1, "Le misure servono al gruppo multidisciplinare prima di decidere il trattamento: senza MRF, EMVI e altezza il referto non è utilizzabile."),
  o("Neoplasia del retto medio-alto da stadiare con le voci del referto strutturato; completare la stadiazione con TC del torace e dell'addome con contrasto e discutere il caso nel gruppo multidisciplinare prima di qualsiasi trattamento", True, 'principale', 2, "La RM dà lo stadio locale; le metastasi si cercano con la TC del torace e dell'addome. La scelta tra chirurgia e terapia neoadiuvante si fa in base a cT, MRF, EMVI, linfonodi e altezza."),
  o("Proctite attinica: nessuna indicazione oncologica", False, 'distrattore', 2, "Il paziente non ha avuto radioterapia e la biopsia ha confermato un adenocarcinoma."),
  o("Basta l'ecografia transrettale: la RM non serve", False, 'distrattore', 2, "L'ecoendoscopia è utile nei tumori iniziali (T1-T2), ma non vede bene la fascia mesorettale e i linfonodi laterali: la RM è l'esame di riferimento per la stadiazione locale."),
 ],
 'spiegazione': "Il referto strutturato SIRM della RM del retto (proposta di consenso per stadiazione e ristadiazione, 2021) segue l'ordine delle decisioni: tecnica (T2 ad alta risoluzione nei tre piani, perpendicolare al tumore, DWI), sede e altezza del tumore (dal margine anale e dalla giunzione anorettale), lunghezza, morfologia (polipoide, semi-anulare, anulare), rapporto con la riflessione peritoneale, cT con estensione extramurale in mm, distanza minima dalla fascia mesorettale, EMVI, linfonodi mesorettali e laterali, depositi tumorali, coinvolgimento degli sfinteri nei tumori bassi; poi la conclusione.\n"
   "Qui il tumore è nel retto medio-alto, a segnale intermedio in T2 con restrizione della diffusione. Lo stadio esatto (cT, MRF, EMVI, linfonodi) non è nei dati pubblici della collezione: per questo le risposte chiedono di sapere che cosa misurare e come si conclude.\n"
   "Attenzione alle trappole: le vescicole seminali non sono linfonodi, e il T si misura sul T2, non sulla DWI.",
 'regola': "Nella RM del retto non basta trovare il tumore: misura altezza, estensione extramurale, distanza dalla fascia mesorettale, EMVI e linfonodi, perché da queste voci dipende il trattamento.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Paziente con adenocarcinoma del colon-retto della collezione CMB-CRC (studio RM «retto»); stadio, trattamento ed esito non sono disponibili nei dati pubblici."},
 'serie_iniziale': 0, 'riquadri': 2, 'localizza': True,
 'vista': {'serie': 0, 'idx': 19, 'zoom': 1.3, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 110, 'y': 158}, 'b': {'x': 182, 'y': 240}}, 'nota': "Neoplasia del retto medio-alto"},
 'riferimenti': [
   R('n', "SIRM – referto strutturato di consenso: Granata V, Caruso D, Grassi R, et al. Structured reporting of rectal cancer staging and restaging: a consensus proposal (panel SIRM). Cancers 2021;13:2135.", '10.3390/cancers13092135'),
   R('n', "AIOM. Linee guida Tumori del colon e del retto (Sistema Nazionale Linee Guida, ISS).", url='https://www.aiom.it/linee-guida-aiom/'),
   R('i', "Beets-Tan RGH, et al. Magnetic resonance imaging for clinical management of rectal cancer: updated recommendations from the 2016 ESGAR consensus meeting. Eur Radiol 2018;28(4):1465-1475.", '10.1007/s00330-017-5026-2'),
   R('i', "Glynne-Jones R, et al. Rectal cancer: ESMO Clinical Practice Guidelines for diagnosis, treatment and follow-up. Ann Oncol 2017;28(suppl 4):iv22-iv40.", '10.1093/annonc/mdx224')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA), tramite NCI Imaging Data Commons', 'collezione': 'CMB-CRC (Cancer Moonshot Biobank – Colorectal Cancer)', 'soggetto': 'MSB-09498',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.7937/djg7-gz87',
   'citazione': "Cancer Moonshot Biobank. (2022). Cancer Moonshot Biobank – Colorectal Cancer Collection (CMB-CRC) [Data set]. The Cancer Imaging Archive. DOI 10.7937/djg7-gz87. Data used in this publication were generated by the National Cancer Institute's Cancer Moonshot Biobank."},
 'nota_docente': "Caso creato da Claude il 17/12/2026 per la sezione SIRM (paziente mai usato in altre sezioni; diverso dal 251). CMB-CRC MSB-09498, studio «MRI_Rectum»; i vetrini della collezione hanno sede «Colon» (possibile giunzione retto-sigma o codifica generica). La collezione non dà età, stadio né referto; anamnesi didattica. Lettura di Claude: ispessimento tumorale della parete del retto medio-alto (T2 assiale 16-22), segnale intermedio in T2, restrizione della diffusione; vescicole seminali davanti al retto nelle immagini più basse. cT, MRF, EMVI e linfonodi non stabiliti: le risposte corrette non li fissano. DWI: tenuta la serie con b più alto (scelta per intensità media, le b non sono nei tag). Da rivedere da un radiologo SIRM esperto di retto.",
}
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'   # un solo reperto principale (verifica_casi.mjs)
json.dump(c, open(B + 'caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Rectal MRI for staging",
 c['titolo_interno']: "SIRM · structured rectal MRI report: tumour of the mid-upper rectum with intermediate T2 signal and restricted diffusion (CMB-CRC MSB-09498)",
 c['quesito']: "local staging of rectal adenocarcinoma",
 c['anamnesi']: "Man with rectal bleeding. Colonoscopy found a rectal tumour; biopsy confirmed adenocarcinoma. Pelvic MRI with rectal protocol for local staging. Teaching scenario: the public collection reports no age, history, distance from the anal verge or stage.",
 c['domanda']: "Fill in the SIRM structured rectal MRI report: tumour, items to measure and conclusion.",
 'Tumore': 'Tumour', 'Che cosa descrivi?': 'What do you describe?', 'Voci del referto': 'Report items', 'Che cosa va misurato e riportato?': 'What must be measured and reported?', 'Conclusione': 'Conclusion', 'Conclusione e indicazioni': 'Conclusion and recommendations',
 NOMI[0]: 'Axial T2 MRI', NOMI[1]: 'Sagittal T2 MRI', NOMI[2]: 'Coronal T2 MRI', NOMI[3]: 'Diffusion (DWI), high b', NOMI[4]: 'ADC map', NOMI[5]: 'Fat-suppressed T1 after contrast',
 c['spiegazione']: "The SIRM structured rectal MRI report (consensus proposal for staging and restaging, 2021) follows the order of decisions: technique (high-resolution T2 in three planes, perpendicular to the tumour, DWI), tumour site and height (from the anal verge and the anorectal junction), length, morphology (polypoid, semi-annular, annular), relation to the peritoneal reflection, cT with extramural extension in mm, minimum distance to the mesorectal fascia, EMVI, mesorectal and lateral nodes, tumour deposits, sphincter involvement in low tumours; then the conclusion.\n"
   "Here the tumour is in the mid-upper rectum, with intermediate T2 signal and restricted diffusion. The exact stage (cT, MRF, EMVI, nodes) is not in the collection's public data: so the answers ask to know what to measure and how to conclude.\n"
   "Beware of pitfalls: seminal vesicles are not lymph nodes, and T is measured on T2, not on DWI.",
 c['regola']: "In rectal MRI finding the tumour is not enough: measure height, extramural extension, distance to the mesorectal fascia, EMVI and nodes, because treatment depends on these items.",
 c['esito_clinico']['testo']: "Patient with colorectal adenocarcinoma from the CMB-CRC collection (MRI study “rectum”); stage, treatment and outcome are not available in the public data.",
 c['vista']['nota']: "Tumour of the mid-upper rectum",
 c['nota_docente']: "Case created by Claude on 17/12/2026 for the SIRM section (patient never used in other sections; different from 251). CMB-CRC MSB-09498, study “MRI_Rectum”; the collection's slides have site “Colon” (possibly rectosigmoid junction or generic coding). The collection gives no age, stage or report; teaching history. Claude's reading: tumorous wall thickening of the mid-upper rectum (axial T2 16-22), intermediate T2 signal, restricted diffusion; seminal vesicles anterior to the rectum on the lower images. cT, MRF, EMVI and nodes not established: the correct answers do not fix them. DWI: kept the series with the highest b (chosen by mean intensity, b-values are not in the tags). To be reviewed by a SIRM rectal radiologist.",
}
OP = [
 ("Wall thickening of the mid-upper rectum with intermediate T2 signal (higher than the muscularis, lower than the mucosa), behind the bladder and above the prostate", "Axial T2, images 16-22, and sagittal, images 16-19: the tumour replaces the rectal wall. High-resolution T2 perpendicular to the tumour axis is the sequence on which T staging is done."),
 ("The tumour has high signal on high-b diffusion and low signal on the ADC map (restricted diffusion)", "DWI helps find the tumour and above all, after therapy, residual tumour; T stage and distance to the fascia are measured on T2."),
 ("Perirectal abscess with a fluid-signal collection", "There is no fluid collection with a wall: the lesion is a solid wall thickening with intermediate T2 signal."),
 ("The grape-like structures in front of the rectum on the lower images are metastatic mesorectal nodes", "They are the seminal vesicles, symmetric and T2-bright. In the report nodes are judged by irregular borders and heterogeneous signal, not only size, and must be distinguished from normal structures."),
 ("Tumour height (distance of the lower margin from the anorectal junction or anal verge) and length; relation to the peritoneal reflection; extramural extension in mm (cT); minimum distance to the mesorectal fascia (MRF); extramural venous invasion (EMVI); nodes and tumour deposits; lateral nodes", "These are the mandatory items of the SIRM structured rectal report (and the ESGAR consensus): they decide between upfront surgery, chemoradiotherapy or total neoadjuvant therapy. An MRF ≤1 mm from the tumour, EMVI or suspicious lateral nodes change the strategy."),
 ("It is enough to state “rectal tumour”; the surgeon takes the measurements", "The measurements are needed by the multidisciplinary team before treatment is decided: without MRF, EMVI and height the report cannot be used."),
 ("Tumour of the mid-upper rectum to be staged with the structured report items; complete staging with contrast-enhanced chest and abdomen CT and discuss the case in the multidisciplinary team before any treatment", "MRI gives the local stage; metastases are sought with chest and abdomen CT. The choice between surgery and neoadjuvant therapy is based on cT, MRF, EMVI, nodes and height."),
 ("Radiation proctitis: no oncological indication", "The patient has not had radiotherapy and biopsy confirmed adenocarcinoma."),
 ("Transrectal ultrasound is enough: MRI is not needed", "Endoscopic ultrasound is useful in early tumours (T1-T2), but does not show the mesorectal fascia and lateral nodes well: MRI is the reference examination for local staging."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
