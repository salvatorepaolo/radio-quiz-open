"""Casi 229-231 (10/12/2026): argomento «Biopsia o drenaggio guidati: pianificare l'accesso» (ESR B-I-8).
Riusano le immagini dei casi 001 (LIDC-IDRI, solo la TC), 021 (Colorectal-Liver-Metastases) e 145 (B-mode-and-CEUS-Liver),
con domande nuove sulla pianificazione dell'accesso. Pubblicati (visibile True) dopo la revisione del 10/12 sera. PatientName/PatientID riscritti col nuovo id.
Uso: ~/.radioquiz-ia/venv/bin/python caso_procedure_229_231.py
"""
import json, os, shutil, pydicom
CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free/'; W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda x, doi: {'tipo': 'l', 'testo': x, 'doi': doi}
RI = lambda x, doi: {'tipo': 'i', 'testo': x, 'doi': doi}
RIF = {
 'bts': RI("Manhire A, et al. Guidelines for radiologically guided lung biopsy. British Thoracic Society. Thorax 2003;58:920-936.", '10.1136/thorax.58.11.920'),
 'heerink': R("Heerink WJ, et al. Complication rates of CT-guided transthoracic lung biopsy: meta-analysis. Eur Radiol 2017;27:138-148.", '10.1007/s00330-016-4357-8'),
 'cirse': RI("Veltri A, et al. CIRSE Guidelines on Percutaneous Needle Biopsy (PNB). Cardiovasc Intervent Radiol 2017;40:1501-1513.", '10.1007/s00270-017-1658-5'),
 'sir': RI("Patel IJ, et al. Society of Interventional Radiology consensus guidelines for the periprocedural management of thrombotic and bleeding risk in patients undergoing percutaneous image-guided interventions. J Vasc Interv Radiol 2019;30:1168-1184.", '10.1016/j.jvir.2019.04.017'),
 'fleischner': RI("MacMahon H, et al. Guidelines for management of incidental pulmonary nodules detected on CT images: from the Fleischner Society 2017. Radiology 2017;284:228-243.", '10.1148/radiol.2017161659'),
 'esmo': RI("Cervantes A, et al. Metastatic colorectal cancer: ESMO clinical practice guideline for diagnosis, treatment and follow-up. Ann Oncol 2023;34:10-32.", '10.1016/j.annonc.2022.10.003'),
 'bsg': RI("Neuberger J, et al. Guidelines on the use of liver biopsy in clinical practice from the British Society of Gastroenterology, the Royal College of Radiologists and the Royal College of Pathology. Gut 2020;69:1382-1403.", '10.1136/gutjnl-2020-321299'),
 'sirdren': RI("Wallace MJ, et al. Quality improvement guidelines for percutaneous drainage/aspiration of abscess and fluid collections. J Vasc Interv Radiol 2010;21:431-435.", '10.1016/j.jvir.2009.12.398'),
 'zerem': R("Zerem E, Hadzic A. Sonographically guided percutaneous catheter drainage versus needle aspiration in the management of pyogenic liver abscess. AJR 2007;189:W138-W142.", '10.2214/ajr.07.2173'),
 'ceus': RI("Dietrich CF, et al. Guidelines and good clinical practice recommendations for contrast-enhanced ultrasound (CEUS) in the liver – update 2020 – WFUMB in cooperation with EFSUMB, AFSUMB, AIUM, and FLAUS. Ultraschall Med 2020;41:562-585.", '10.1055/a-1177-0530'),
 'lardiere': R("Lardière-Deguelte S, et al. Hepatic abscess: diagnosis and management. J Visc Surg 2015;152:231-243.", '10.1016/j.jviscsurg.2015.01.013'),
}
SEZ = lambda a, b: [{'nome': a[0], 'domanda': a[1]}, {'nome': b[0], 'domanda': b[1]}, {'nome': 'Conclusioni', 'domanda': 'Che cosa proponi?', 'singola': True}]
NOTA = "Da controllare dal docente: caso creato da Claude il 10/12/2026 per l'argomento «Biopsia o drenaggio guidati: pianificare l'accesso» (capitolo ESR B-I-8), che non aveva casi. Immagini del caso {src} (stessa fonte e licenza), domande nuove sulla procedura; script strumenti_claude/nuovi_casi/caso_procedure_229_231.py. {extra}"
NOTA_EN = "To be checked by the teacher: case created by Claude on 10/12/2026 for the topic “Guided biopsy or drainage: planning the access” (ESR chapter B-I-8), which had no cases. Images from case {src} (same source and licence), new questions on the procedure; script strumenti_claude/nuovi_casi/caso_procedure_229_231.py. {extra}"

CASI_NUOVI = []
# ---------- 229: biopsia polmonare TC-guidata (da 001) ----------
CASI_NUOVI.append(dict(id='caso-tcia-229', src='caso-tcia-001', serie=[0],
 it=dict(
  titolo="TC del torace: nodulo da biopsiare, pianifica l'accesso",
  titolo_interno="Biopsia TC-guidata del nodulo spiculato di 1,5 cm del segmento posteriore del lobo superiore destro: accesso posteriore a paziente prono (immagini del caso 001, LIDC-IDRI-0183)",
  distretto='Torace', modalita='TC', difficolta='Avanzato', quesito='biopsia TC-guidata di nodulo polmonare',
  anamnesi="Uomo di 52 anni. Alla TC del torace con mezzo di contrasto c'è un nodulo solido spiculato di circa 1,5 cm nel lobo superiore destro. Il gruppo multidisciplinare chiede una biopsia percutanea TC-guidata. Coagulazione, farmaci e funzione respiratoria non ancora noti (scenario didattico).",
  domanda="Trova il nodulo e pianifica la biopsia: posizione del paziente, percorso dell'ago, rischi e controlli.",
  sezioni=SEZ(('Percorso dell\'ago', 'Quali scelte sul percorso sono corrette?'), ('Rischi e preparazione', 'Che cosa prepari e che cosa temi?')),
  opzioni=[
   o("Paziente prono, accesso posteriore paravertebrale tra la scapola e la colonna, dopo aver controllato sulle sezioni vicine che il tragitto non attraversi la scissura obliqua", True, 'principale', 0, "Il nodulo è nel segmento posteriore, a circa 3 cm dalla parete posteriore e con una sottile trazione verso la pleura: da dietro l'ago attraversa poco polmone. L'estremità alta della scissura obliqua si vede sulle sezioni vicine: se il tragitto la incrocia si inclina l'ago in senso cranio-caudale o si sceglie un accesso postero-laterale."),
   o("Una sola puntura della pleura, con tecnica coassiale: ago guida e più prelievi attraverso lo stesso accesso", True, 'secondario', 0, "Ogni nuova puntura della pleura aumenta il rischio di pneumotorace; con la tecnica coassiale si fanno più prelievi con un solo passaggio pleurico."),
   o("Paziente supino, accesso anteriore attraverso tutto il lobo superiore", False, 'distrattore', 0, "Il percorso sarebbe molto più lungo nel polmone aerato e il rischio di pneumotorace ed emorragia cresce con la lunghezza del tragitto."),
   o("Attraversare una scissura per arrivare al nodulo dal lobo inferiore", False, 'distrattore', 0, "Attraversare una scissura significa pungere due volte la pleura viscerale: più pneumotorace. Si scelgono percorsi che non la attraversano."),
   o("Passare attraverso la scapola per avere il tragitto più corto", False, 'distrattore', 0, "L'osso non si attraversa con l'ago da biopsia: si passa medialmente alla scapola, eventualmente abducendo il braccio."),
   o("La complicanza più frequente è il pneumotorace (circa 1 paziente su 4); serve un drenaggio in una minoranza (intorno al 5-7%); poi l'emorragia polmonare e l'emottisi", True, 'principale', 1, "Sono i dati della meta-analisi di Heerink 2017 per le biopsie con ago tranciante. Enfisema, nodulo piccolo e profondo e tragitto lungo aumentano il rischio."),
   o("Prima della procedura: coagulazione e piastrine, gestione di anticoagulanti e antiaggreganti secondo le linee guida, consenso informato e valutazione della funzione respiratoria", True, 'secondario', 1, "Le linee guida SIR 2019 indicano quali esami e quali sospensioni servono in base al rischio emorragico della procedura; una funzione respiratoria molto ridotta rende un eventuale pneumotorace pericoloso."),
   o("Controllo con TC a fine procedura e RX del torace dopo circa un'ora per il pneumotorace tardivo", True, 'secondario', 1, "Le linee guida BTS raccomandano una radiografia dopo la procedura; la maggior parte dei pneumotoraci compare entro la prima ora."),
   o("L'embolia gassosa sistemica è la complicanza più frequente", False, 'distrattore', 1, "È rara (meno dell'1%), anche se grave: va conosciuta, ma non è la più frequente."),
   o("Biopsia TC-guidata con ago tranciante coassiale per via posteriore, paziente prono; controllo del pneumotorace dopo la procedura", True, 'principale', 2, "Un nodulo solido spiculato di 1,5 cm richiede una diagnosi di tessuto (o la PET-TC) secondo la Fleischner Society; l'accesso posteriore è il più breve e sicuro."),
   o("Nessuna biopsia: TC di controllo tra 12 mesi", False, 'distrattore', 2, "Per un nodulo solido sopra 8 mm, per di più spiculato, la Fleischner suggerisce TC a 3 mesi, PET-TC o prelievo di tessuto, non il controllo a 12 mesi."),
   o("Agoaspirato per via anteriore attraverso il lobo medio", False, 'distrattore', 2, "Il nodulo è nel lobo superiore, posteriore: dal davanti si attraversano più polmone e una scissura."),
  ],
  spiegazione="Pianificare una biopsia polmonare TC-guidata vuol dire scegliere il tragitto più breve nel polmone aerato che eviti scissure, bolle, vasi e ossa, e mettere il paziente nella posizione che lo rende possibile. Qui il nodulo è nel segmento posteriore del lobo superiore destro, a circa 3 cm dalla parete posteriore; la scissura obliqua compare sulle sezioni vicine e va esclusa dal tragitto: paziente prono, ago paravertebrale tra la scapola e la colonna, tecnica coassiale (una sola puntura della pleura, più prelievi). "
   "La complicanza più frequente è il pneumotorace (circa un quarto dei pazienti, drenaggio in pochi), seguita dall'emorragia polmonare; l'embolia gassosa è rara ma grave. Prima: coagulazione e farmaci secondo le linee guida SIR, consenso, funzione respiratoria. Dopo: TC a fine procedura e radiografia del torace dopo circa un'ora. "
   "In questo paziente la biopsia ha dato una criptococcosi polmonare: un nodulo spiculato non è sempre un tumore, ed è proprio per questo che serve il tessuto.",
  regola="Biopsia polmonare: tragitto più breve nel polmone aerato, senza scissure; posizione del paziente scelta sul percorso; RX dopo un'ora per il pneumotorace.",
  riferimenti=[RIF['bts'], RIF['heerink'], RIF['cirse'], RIF['sir'], RIF['fleischner']],
  extra="Revisione di Claude come radiologo esperto (10/12, sera): nodulo a circa 3,4 cm dalla parete posteriore, con trazione pleurica sulle sezioni vicine; l'estremità della scissura obliqua compare sulle sezioni vicine, quindi la risposta chiede di verificarla. Coagulazione e funzione respiratoria sono scenario didattico. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò."),
 en=dict(
  titolo="Chest CT: nodule to be biopsied, plan the access",
  titolo_interno="CT-guided biopsy of the 1.5 cm spiculated nodule in the posterior segment of the right upper lobe: posterior approach with the patient prone (images of case 001, LIDC-IDRI-0183)",
  quesito='CT-guided lung nodule biopsy',
  anamnesi="52-year-old man. Contrast-enhanced chest CT shows a solid spiculated nodule of about 1.5 cm in the right upper lobe. The multidisciplinary team asks for a percutaneous CT-guided biopsy. Coagulation, medication and lung function not yet known (teaching scenario).",
  domanda="Find the nodule and plan the biopsy: patient position, needle path, risks and checks.",
  sez=["Needle path", "Which choices about the path are correct?", "Risks and preparation", "What do you prepare and what do you fear?"],
  opzioni=[
   ("Prone patient, posterior paravertebral approach between the scapula and the spine, after checking on the adjacent slices that the path does not cross the oblique fissure", "The nodule is in the posterior segment, about 3 cm from the posterior wall, with a thin tag towards the pleura: from behind the needle crosses little lung. The upper end of the oblique fissure is visible on the adjacent slices: if the path crosses it, the needle is angled craniocaudally or a posterolateral approach is chosen."),
   ("A single pleural puncture, with a coaxial technique: guide needle and several samples through the same access", "Every new pleural puncture increases the risk of pneumothorax; with the coaxial technique several samples are taken with a single pleural pass."),
   ("Supine patient, anterior approach through the whole upper lobe", "The path through aerated lung would be much longer, and the risk of pneumothorax and haemorrhage grows with path length."),
   ("Cross a fissure to reach the nodule from the lower lobe", "Crossing a fissure means puncturing the visceral pleura twice: more pneumothorax. Paths that do not cross it are chosen."),
   ("Go through the scapula to get the shortest path", "Bone is not crossed with a biopsy needle: the path goes medial to the scapula, abducting the arm if needed."),
   ("The most frequent complication is pneumothorax (about 1 patient in 4); a minority (around 5–7%) need a chest drain; then pulmonary haemorrhage and haemoptysis", "These are the figures of the Heerink 2017 meta-analysis for core-needle biopsies. Emphysema, a small deep nodule and a long path increase the risk."),
   ("Before the procedure: coagulation and platelets, management of anticoagulants and antiplatelet drugs according to guidelines, informed consent and assessment of lung function", "The SIR 2019 guidelines state which tests and which drug interruptions are needed according to the bleeding risk of the procedure; very poor lung function makes a pneumothorax dangerous."),
   ("CT check at the end of the procedure and chest X-ray after about one hour for delayed pneumothorax", "The BTS guidelines recommend a radiograph after the procedure; most pneumothoraces appear within the first hour."),
   ("Systemic air embolism is the most frequent complication", "It is rare (under 1%), though serious: it must be known, but it is not the most frequent."),
   ("CT-guided coaxial core-needle biopsy via a posterior approach, patient prone; check for pneumothorax after the procedure", "A 1.5 cm solid spiculated nodule needs a tissue diagnosis (or PET-CT) according to the Fleischner Society; the posterior approach is the shortest and safest."),
   ("No biopsy: follow-up CT in 12 months", "For a solid nodule over 8 mm, and spiculated too, Fleischner suggests CT at 3 months, PET-CT or tissue sampling, not follow-up at 12 months."),
   ("Fine-needle aspiration via an anterior approach through the middle lobe", "The nodule is in the upper lobe, posteriorly: from the front more lung and a fissure are crossed."),
  ],
  spiegazione="Planning a CT-guided lung biopsy means choosing the shortest path through aerated lung that avoids fissures, bullae, vessels and bone, and placing the patient in the position that makes it possible. Here the nodule is in the posterior segment of the right upper lobe, about 3 cm from the posterior wall; the oblique fissure appears on the adjacent slices and must be kept out of the path: patient prone, paravertebral needle between the scapula and the spine, coaxial technique (a single pleural puncture, several samples). "
   "The most frequent complication is pneumothorax (about a quarter of patients, a few needing a drain), followed by pulmonary haemorrhage; air embolism is rare but serious. Before: coagulation and medication according to the SIR guidelines, consent, lung function. After: CT at the end of the procedure and a chest radiograph after about one hour. "
   "In this patient the biopsy showed pulmonary cryptococcosis: a spiculated nodule is not always a tumour, which is exactly why tissue is needed.",
  regola="Lung biopsy: shortest path through aerated lung, no fissures; patient position chosen from the path; X-ray after one hour for pneumothorax.",
  extra="Review by Claude as an expert radiologist (10/12, evening): nodule about 3.4 cm from the posterior wall, with a pleural tag on the adjacent slices; the end of the oblique fissure appears on the adjacent slices, so the answer asks to check it. Coagulation and lung function are a teaching scenario. Published to students at the user's request without the Solazzo/Aricò review.")))
# ---------- 230: metastasi epatiche, biopsia sì/no e accesso (da 021) ----------
CASI_NUOVI.append(dict(id='caso-tcia-230', src='caso-tcia-021', serie=[0],
 it=dict(
  titolo="TC dell'addome: lesioni epatiche in un tumore del colon, serve la biopsia?",
  titolo_interno="Metastasi epatiche multiple da carcinoma del colon con istologia del primitivo: biopsia epatica di solito non necessaria; se necessaria, percorso attraverso fegato sano (immagini del caso 021, CRLM-CT-1088)",
  distretto='Fegato', modalita='TC', difficolta='Avanzato', quesito='biopsia epatica percutanea',
  anamnesi="Paziente di 52 anni con carcinoma del colon appena diagnosticato con la biopsia in colonscopia. TC dell'addome in fase portale per la stadiazione: lesioni epatiche multiple, la maggiore di circa 5,5 cm nel lobo destro. Il chirurgo chiede se fare una biopsia percutanea del fegato prima di decidere.",
  domanda="Decidi se la biopsia serve e, nel caso, come la faresti.",
  sezioni=SEZ(('Serve la biopsia?', 'Quali affermazioni sono corrette?'), ('Se servisse: accesso', 'Come pianifichi il percorso?')),
  opzioni=[
   o("Di solito no: il tumore primitivo ha già l'istologia e le lesioni hanno l'aspetto tipico delle metastasi; decide il gruppo multidisciplinare", True, 'principale', 0, "Con un carcinoma del colon istologicamente confermato e metastasi epatiche tipiche, la diagnosi è già sufficiente per la stadiazione e per decidere la terapia."),
   o("Se le metastasi possono essere asportate, la biopsia che non cambia la gestione si evita, anche per il rischio di disseminazione lungo il tragitto dell'ago", True, 'secondario', 0, "La disseminazione nel tragitto è rara ma può compromettere una resezione potenzialmente curativa."),
   o("La biopsia serve se la diagnosi è dubbia (aspetto atipico, sospetto di un secondo tumore) o se manca tessuto per i test molecolari (RAS, BRAF, MSI)", True, 'secondario', 0, "I test molecolari si fanno di regola sul tessuto del primitivo; la biopsia epatica serve quando questo non basta o quando il quadro non torna."),
   o("Ogni metastasi va sempre biopsiata prima della chirurgia", False, 'distrattore', 0, "Non è necessario e aggiunge rischi (emorragia, disseminazione) senza cambiare la decisione."),
   o("Guida ecografica o TC, con un percorso che attraversa almeno 1-2 cm di fegato sano prima di entrare nella lesione", True, 'principale', 1, "Il parenchima sano interposto fa da tampone sul tragitto e riduce emorragia e disseminazione rispetto alla puntura diretta di una lesione sotto la capsula."),
   o("Evitare grossi vasi, vie biliari, colecisti, recesso pleurico e colon; prelevare la periferia vitale della lesione, non il centro necrotico", True, 'secondario', 1, "Il centro delle metastasi grandi è spesso necrotico e non dà diagnosi; il recesso costofrenico si evita per non attraversare la pleura."),
   o("Pungere direttamente la lesione sotto la capsula, senza fegato sano interposto", False, 'distrattore', 1, "Senza parenchima interposto il sanguinamento verso il peritoneo e la disseminazione sono più probabili."),
   o("Attraversare la vena cava inferiore per raggiungere la lesione più grande", False, 'distrattore', 1, "Non si attraversano grossi vasi: si cerca un'altra finestra."),
   o("Nessuna biopsia per ora: discussione multidisciplinare sulla resecabilità, completando la stadiazione epatica con la RM con mezzo di contrasto epatospecifico", True, 'principale', 2, "Le linee guida ESMO indicano la RM epatica per contare e misurare le metastasi quando si valuta la chirurgia; la biopsia si riserva ai casi dubbi."),
   o("Biopsia percutanea della lesione maggiore prima di ogni altra decisione", False, 'distrattore', 2, "Non cambia la diagnosi e ritarda la decisione, con rischi."),
   o("Drenaggio percutaneo della lesione maggiore", False, 'distrattore', 2, "Non è una raccolta: è una metastasi solida, non si drena."),
  ],
  spiegazione="La prima domanda davanti a una richiesta di biopsia è se il risultato cambierà la gestione. In un carcinoma del colon con istologia del primitivo e metastasi epatiche tipiche la risposta di solito è no: la diagnosi c'è, e la decisione (resezione, chemioterapia) spetta al gruppo multidisciplinare dopo una stadiazione completa, con la RM epatica con mezzo epatospecifico. Se le lesioni sono resecabili, una biopsia inutile aggiunge rischio di emorragia e di disseminazione nel tragitto. "
   "La biopsia serve quando il quadro non torna (aspetto atipico, possibile secondo tumore) o manca tessuto per i test molecolari. In quel caso: guida ecografica o TC, percorso attraverso 1-2 cm di fegato sano, evitando grossi vasi, vie biliari, colecisti, recesso pleurico e colon, prelievo della periferia vitale; coagulazione e farmaci secondo le linee guida SIR (la biopsia epatica è una procedura ad alto rischio emorragico).",
  regola="Prima di pianificare l'accesso chiediti se la biopsia cambia la gestione; se sì, passa per il fegato sano.",
  riferimenti=[RIF['esmo'], RIF['bsg'], RIF['cirse'], RIF['sir']],
  extra="Scenario della richiesta del chirurgo didattico. Revisione di Claude (10/12, sera): risposta «nessuna biopsia ora» coerente con ESMO 2023 per lesioni tipiche con primitivo istologicamente noto; il caso lo dice esplicitamente come scelta del gruppo multidisciplinare. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò."),
 en=dict(
  titolo="Abdominal CT: liver lesions in colon cancer, is a biopsy needed?",
  titolo_interno="Multiple liver metastases from colon carcinoma with histology of the primary: liver biopsy usually not needed; if needed, path through normal liver (images of case 021, CRLM-CT-1088)",
  quesito='percutaneous liver biopsy',
  anamnesi="52-year-old patient with colon carcinoma just diagnosed by biopsy at colonoscopy. Portal-venous phase abdominal CT for staging: multiple liver lesions, the largest about 5.5 cm in the right lobe. The surgeon asks whether to do a percutaneous liver biopsy before deciding.",
  domanda="Decide whether the biopsy is needed and, if so, how you would do it.",
  sez=["Is the biopsy needed?", "Which statements are correct?", "If it were needed: access", "How do you plan the path?"],
  opzioni=[
   ("Usually not: the primary tumour already has histology and the lesions look like typical metastases; the multidisciplinary team decides", "With histologically confirmed colon carcinoma and typical liver metastases, the diagnosis is already sufficient for staging and for deciding treatment."),
   ("If the metastases can be resected, a biopsy that does not change management is avoided, also because of the risk of seeding along the needle tract", "Tract seeding is rare but can compromise a potentially curative resection."),
   ("A biopsy is needed if the diagnosis is doubtful (atypical appearance, suspicion of a second tumour) or if tissue is missing for molecular tests (RAS, BRAF, MSI)", "Molecular tests are usually done on the primary's tissue; liver biopsy is needed when that is not enough or when the picture does not fit."),
   ("Every metastasis must always be biopsied before surgery", "It is not necessary and adds risks (bleeding, seeding) without changing the decision."),
   ("Ultrasound or CT guidance, with a path crossing at least 1–2 cm of normal liver before entering the lesion", "Normal parenchyma along the tract acts as a tamponade and reduces bleeding and seeding compared with direct puncture of a subcapsular lesion."),
   ("Avoid large vessels, bile ducts, gallbladder, pleural recess and colon; sample the viable periphery of the lesion, not the necrotic centre", "The centre of large metastases is often necrotic and non-diagnostic; the costophrenic recess is avoided so as not to cross the pleura."),
   ("Puncture the subcapsular lesion directly, with no normal liver in between", "Without intervening parenchyma, bleeding into the peritoneum and seeding are more likely."),
   ("Cross the inferior vena cava to reach the largest lesion", "Large vessels are not crossed: another window is sought."),
   ("No biopsy for now: multidisciplinary discussion on resectability, completing liver staging with MRI with a liver-specific contrast agent", "The ESMO guidelines indicate liver MRI to count and measure metastases when surgery is considered; biopsy is reserved for doubtful cases."),
   ("Percutaneous biopsy of the largest lesion before any other decision", "It does not change the diagnosis and delays the decision, with risks."),
   ("Percutaneous drainage of the largest lesion", "It is not a collection: it is a solid metastasis and is not drained."),
  ],
  spiegazione="The first question when a biopsy is requested is whether the result will change management. In colon carcinoma with histology of the primary and typical liver metastases the answer is usually no: the diagnosis is there, and the decision (resection, chemotherapy) belongs to the multidisciplinary team after complete staging, with liver MRI with a liver-specific agent. If the lesions are resectable, an unnecessary biopsy adds a risk of bleeding and tract seeding. "
   "A biopsy is needed when the picture does not fit (atypical appearance, possible second tumour) or tissue for molecular tests is missing. In that case: ultrasound or CT guidance, a path through 1–2 cm of normal liver, avoiding large vessels, bile ducts, gallbladder, pleural recess and colon, sampling the viable periphery; coagulation and medication according to the SIR guidelines (liver biopsy is a high bleeding-risk procedure).",
  regola="Before planning the access, ask whether the biopsy changes management; if it does, go through normal liver.",
  extra="The surgeon's request is a teaching scenario. Claude's review (10/12, evening): the “no biopsy for now” answer is consistent with ESMO 2023 for typical lesions with a histologically known primary; the case states it explicitly as the multidisciplinary team's choice. Published to students at the user's request without the Solazzo/Aricò review.")))
# ---------- 231: ascesso epatico piccolo, aspirare o drenare (da 145) ----------
CASI_NUOVI.append(dict(id='caso-tcia-231', src='caso-tcia-145', serie=[0, 1],
 it=dict(
  titolo="Ecografia e CEUS del fegato: ascesso piccolo, aspirare o drenare?",
  titolo_interno="Ascesso epatico di circa 1,8 cm, mal visibile in B-mode: antibiotici e aspirazione con ago sotto guida CEUS, catetere non necessario (immagini del caso 145, LiverUS-92)",
  distretto='Addome', modalita='Ecografia', difficolta='Avanzato', quesito='ascesso epatico: aspirazione o drenaggio',
  anamnesi="Paziente adulto con febbre e una lesione focale del fegato. La CEUS mostra l'aspetto di un ascesso: anello che si impregna e centro che non si impregna mai, di circa 1,8 cm, poco visibile in B-mode. L'infettivologo chiede se va drenato. Età, sesso e dati clinici non disponibili: scenario didattico.",
  domanda="Trova la lesione e decidi trattamento e via di accesso.",
  sezioni=SEZ(('Trattamento', 'Quali affermazioni sono corrette?'), ('Accesso', 'Come raggiungi la lesione?')),
  opzioni=[
   o("Ascesso piccolo (sotto 3 cm): antibiotici; aspirazione con ago per la coltura o se non migliora; il catetere di solito non serve", True, 'principale', 0, "Sotto i 3 cm gli antibiotici bastano spesso, con l'aspirazione per identificare il germe; il catetere si riserva agli ascessi più grandi (soprattutto oltre 5 cm) o che non rispondono."),
   o("Emocolture e, se si aspira, invio del materiale per la coltura", True, 'secondario', 0, "Il germe guida la terapia antibiotica."),
   o("Catetere di drenaggio sempre, qualunque sia la dimensione", False, 'distrattore', 0, "In un ascesso di 1,8 cm un catetere è difficile da posizionare e non aggiunge beneficio rispetto all'aspirazione."),
   o("Resezione chirurgica come prima scelta", False, 'distrattore', 0, "La chirurgia si riserva ai fallimenti del trattamento percutaneo o a complicanze (rottura, peritonite)."),
   o("La lesione si vede poco in B-mode: usare la guida CEUS (o la fusione con TC o RM) per centrarla", True, 'principale', 1, "Con il contrasto il centro non impregnato si vede bene e l'ago si guida dentro la cavità."),
   o("Percorso attraverso fegato sano, evitando vasi, vie biliari e recesso pleurico; per via intercostale l'ago passa sul margine superiore della costa", True, 'secondario', 1, "Vasi e nervo intercostali corrono sul margine inferiore di ogni costa."),
   o("Ago lungo il margine inferiore della costa", False, 'distrattore', 1, "È lì che passano arteria, vena e nervo intercostali."),
   o("Passare attraverso la colecisti per avere un tragitto più breve", False, 'distrattore', 1, "La colecisti non si attraversa: rischio di peritonite biliare."),
   o("Antibiotici e aspirazione ecoguidata (guida CEUS) per la coltura; controllo ecografico; catetere solo se l'ascesso cresce o non risponde", True, 'principale', 2, "È l'approccio graduato suggerito per gli ascessi piccoli."),
   o("Catetere pigtail subito, poi antibiotici", False, 'distrattore', 2, "Per un ascesso di 1,8 cm è sproporzionato."),
   o("Nessun trattamento: è una cisti semplice", False, 'distrattore', 2, "Una cisti non ha l'anello che si impregna, e il paziente ha la febbre."),
  ],
  spiegazione="Nell'ascesso epatico piogenico la dimensione orienta la scelta: sotto i 3 cm spesso bastano gli antibiotici, con l'aspirazione con ago per la coltura o se non c'è risposta; tra 3 e 5 cm aspirazione o catetere; oltre i 5 cm, o se multiloculato o denso, il catetere di drenaggio dà risultati migliori dell'aspirazione (Zerem 2007). "
   "Qui l'ascesso è di circa 1,8 cm e si vede poco in B-mode: se si aspira, la guida CEUS (o la fusione con TC/RM) permette di centrare la cavità. Il percorso passa per fegato sano, evita vasi, vie biliari, colecisti e recesso pleurico; per via intercostale l'ago scorre sul margine superiore della costa sottostante. Prima: coagulazione e farmaci secondo le linee guida SIR. "
   "Nota: diagnosi finale della collezione (ascesso); febbre e richiesta dell'infettivologo sono scenario didattico.",
  regola="Ascesso epatico: sotto 3 cm antibiotici ± aspirazione, oltre 5 cm catetere; ago sul margine superiore della costa.",
  riferimenti=[RIF['ceus'], RIF['lardiere'], RIF['zerem'], RIF['sirdren'], RIF['sir']],
  extra="Soglie dimensionali da Lardière-Deguelte 2015. Revisione di Claude (10/12, sera): il riquadro del reperto, nel caso 145 una linea di misura, è stato allargato all'intera cavità (circa 70 pixel) per la domanda sulla figura. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò."),
 en=dict(
  titolo="Liver ultrasound and CEUS: small abscess, aspirate or drain?",
  titolo_interno="Liver abscess of about 1.8 cm, poorly visible on B-mode: antibiotics and CEUS-guided needle aspiration, catheter not needed (images of case 145, LiverUS-92)",
  quesito='liver abscess: aspiration or drainage',
  anamnesi="Adult patient with fever and a focal liver lesion. CEUS shows the appearance of an abscess: an enhancing rim and a centre that never enhances, about 1.8 cm, poorly visible on B-mode. The infectious disease specialist asks whether it should be drained. Age, sex and clinical data not available: teaching scenario.",
  domanda="Find the lesion and decide treatment and access route.",
  sez=["Treatment", "Which statements are correct?", "Access", "How do you reach the lesion?"],
  opzioni=[
   ("Small abscess (under 3 cm): antibiotics; needle aspiration for culture or if it does not improve; a catheter is usually not needed", "Under 3 cm antibiotics are often enough, with aspiration to identify the organism; a catheter is reserved for larger abscesses (especially over 5 cm) or those not responding."),
   ("Blood cultures and, if aspirated, the material sent for culture", "The organism guides antibiotic therapy."),
   ("Always a drainage catheter, whatever the size", "In a 1.8 cm abscess a catheter is hard to place and adds no benefit over aspiration."),
   ("Surgical resection as first choice", "Surgery is reserved for failure of percutaneous treatment or for complications (rupture, peritonitis)."),
   ("The lesion is poorly seen on B-mode: use CEUS guidance (or fusion with CT or MRI) to target it", "With contrast the non-enhancing centre is clearly seen and the needle is guided into the cavity."),
   ("Path through normal liver, avoiding vessels, bile ducts and pleural recess; with an intercostal route the needle passes over the upper margin of the rib", "The intercostal vessels and nerve run along the lower margin of each rib."),
   ("Needle along the lower margin of the rib", "That is where the intercostal artery, vein and nerve run."),
   ("Go through the gallbladder for a shorter path", "The gallbladder is not crossed: risk of bile peritonitis."),
   ("Antibiotics and ultrasound-guided (CEUS-guided) aspiration for culture; ultrasound follow-up; catheter only if the abscess grows or does not respond", "This is the stepwise approach suggested for small abscesses."),
   ("Pigtail catheter at once, then antibiotics", "For a 1.8 cm abscess it is disproportionate."),
   ("No treatment: it is a simple cyst", "A cyst has no enhancing rim, and the patient has fever."),
  ],
  spiegazione="In pyogenic liver abscess size guides the choice: under 3 cm antibiotics are often enough, with needle aspiration for culture or if there is no response; between 3 and 5 cm aspiration or catheter; over 5 cm, or if multiloculated or thick, catheter drainage gives better results than aspiration (Zerem 2007). "
   "Here the abscess is about 1.8 cm and poorly seen on B-mode: if aspirated, CEUS guidance (or fusion with CT/MRI) allows the cavity to be targeted. The path goes through normal liver, avoids vessels, bile ducts, gallbladder and pleural recess; with an intercostal route the needle runs over the upper margin of the rib below. Before: coagulation and medication according to the SIR guidelines. "
   "Note: final diagnosis of the collection (abscess); fever and the infectious disease specialist's request are a teaching scenario.",
  regola="Liver abscess: under 3 cm antibiotics ± aspiration, over 5 cm catheter; needle over the upper margin of the rib.",
  extra="Size thresholds from Lardière-Deguelte 2015. Claude's review (10/12, evening): the finding box, a measurement line in case 145, was widened to the whole cavity (about 70 pixels) for the image question. Published to students at the user's request without the Solazzo/Aricò review.")))

tit = json.load(open(W + 'lingua/casi/_titoli.json'))
for K in CASI_NUOVI:
    cid, src, it, en = K['id'], K['src'], K['it'], K['en']
    s = json.load(open(CASI + src + '/caso.json')); se = json.load(open(CASI + src + '/serie.json'))
    old_en = json.load(open(W + f'lingua/casi/{src}.json'))
    dst = CASI + cid; shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst + '/serie')
    nuove = []
    for i in K['serie']:
        S = se[i]; cart = S['files'][0].split('/')[1]; shutil.copytree(f'{CASI}{src}/serie/{cart}', f'{dst}/serie/{cart}')
        for f in S['files']:
            d = pydicom.dcmread(f'{dst}/{f}'); d.PatientName = 'ANONIMO^' + cid; d.PatientID = cid; d.save_as(f'{dst}/{f}')
        nuove.append(S)
    json.dump(nuove, open(dst + '/serie.json', 'w'), ensure_ascii=False, indent=1)
    vista = dict(s['vista'])
    if cid == 'caso-tcia-231': vista['segno'] = {'a': {'x': 855, 'y': 271}, 'b': {'x': 925, 'y': 341}}
    mappa = {v: n for n, v in enumerate(K['serie'])}; vista['serie'] = mappa.get(vista.get('serie', 0), 0)
    visto = False
    for op_ in it['opzioni']:
        if op_['tipo'] == 'principale':
            if visto: op_['tipo'] = 'secondario'
            visto = True
    c = {'id': cid, 'visibile': True, 'titolo': it['titolo'], 'titolo_interno': it['titolo_interno'], 'distretto': it['distretto'],
         'quesito': it['quesito'], 'modalita': it['modalita'], 'difficolta': it['difficolta'], 'anamnesi': it['anamnesi'], 'domanda': it['domanda'],
         'sezioni': it['sezioni'], 'opzioni': it['opzioni'], 'spiegazione': it['spiegazione'], 'regola': it['regola'],
         'esito_clinico': s['esito_clinico'], 'fonte': s['fonte'], 'serie_iniziale': mappa.get(s.get('serie_iniziale', 0), 0), 'riquadri': 1,
         'localizza': 'segno' in vista, 'vista': vista, 'riferimenti': it['riferimenti'],
         'nota_docente': NOTA.format(src=src, extra=it['extra'])}
    json.dump(c, open(dst + '/caso.json', 'w'), ensure_ascii=False, indent=1)
    EN = {}
    for k in (c['esito_clinico'].get('testo'), vista.get('nota'), c['fonte'].get('nota')):
        if k and k in old_en: EN[k] = old_en[k]
    for k in ('titolo', 'titolo_interno', 'quesito', 'anamnesi', 'domanda', 'spiegazione', 'regola'): EN[it[k]] = en[k]
    for (sz, (n, q)) in zip(it['sezioni'][:2], [(en['sez'][0], en['sez'][1]), (en['sez'][2], en['sez'][3])]): EN[sz['nome']] = n; EN[sz['domanda']] = q
    EN['Che cosa proponi?'] = 'What do you propose?'
    assert len(en['opzioni']) == len(it['opzioni']), cid
    for op_, (t, n) in zip(it['opzioni'], en['opzioni']): EN[op_['testo']] = t; EN[op_['nota']] = n
    EN[c['nota_docente']] = NOTA_EN.format(src=src, extra=en['extra'])
    json.dump(EN, open(W + f'lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    tit[it['titolo']] = en['titolo']; print(cid, 'serie', [x['descrizione'] for x in nuove], 'segno' in vista)
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
