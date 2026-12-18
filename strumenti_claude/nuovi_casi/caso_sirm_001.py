# caso_sirm_001.py (17/12/2026): primo dei sei casi della sezione SIRM con pazienti diversi da quelli delle altre sezioni
# (richiesta dell'utente: «i casi sirm non devono essere uguali a quelli delle altre sezioni»). Argomento: referto
# strutturato SIRM della mammografia in prima diagnosi (Granata 2022). CMMD D2-0365 (TCIA, CC BY 4.0): donna di 56 anni,
# carcinoma della mammella sinistra (massa), Luminal B. Immagini: sirm_immagini_mammo.py. Domande costruite sulle voci
# del referto strutturato SIRM, con le correzioni della revisione «da socio SIRM esperto» (ecografia del cavo ascellare,
# discussione multidisciplinare). Scrive caso.json e le traduzioni inglesi.
import json, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-001'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': 'Mammografia: nodulo palpabile alla mammella sinistra', 'distretto': 'Mammella', 'modalita': 'Mammografia', 'difficolta': 'Intermedio',
 'titolo_interno': "SIRM · referto strutturato della mammografia: massa spiculata della mammella sinistra, quadranti interni, BI-RADS 5; carcinoma Luminal B (CMMD D2-0365)",
 'quesito': 'nodulo palpabile della mammella sinistra',
 'anamnesi': "Donna di 56 anni, in menopausa, senza familiarità nota per carcinoma mammario. Da qualche settimana avverte un nodulo duro nella mammella sinistra, nella metà interna. Nessuna secrezione dal capezzolo. Mammografia bilaterale in due proiezioni (CC e MLO); nessun esame precedente per il confronto. Il contesto clinico è didattico: della paziente l'archivio pubblico riporta età, lato e tipo del tumore.",
 'domanda': "Compila il referto seguendo lo schema del referto strutturato SIRM: composizione, reperti, sede, conclusione e indicazioni.",
 'sezioni': [{'nome': 'Composizione', 'domanda': 'Composizione della mammella (ACR)', 'singola': True},
             {'nome': 'Reperti', 'domanda': 'Che cosa descrivi nel referto?'},
             {'nome': 'Sede', 'domanda': 'Dove si trova il reperto principale?', 'singola': True},
             {'nome': 'Conclusione', 'domanda': 'Categoria BI-RADS e indicazioni', 'singola': True}],
 'opzioni': [
  o("ACR C: mammelle eterogeneamente dense, che possono nascondere piccole lesioni", True, 'secondario', 0, "Tessuto fibroghiandolare abbondante e disomogeneo in entrambe le mammelle. Il referto strutturato SIRM chiede di indicare la composizione perché la densità riduce la sensibilità della mammografia e orienta gli esami aggiuntivi."),
  o("ACR A: mammelle quasi completamente adipose", False, 'distrattore', 0, "Il tessuto ghiandolare è abbondante: non è una mammella adiposa."),
  o("ACR D: mammelle estremamente dense, la sensibilità è molto ridotta", False, 'distrattore', 0, "Ci sono ancora ampie aree adipose tra il tessuto: la massa si vede bene. La D si usa quando la densità è tale da poter nascondere anche una massa evidente."),
  o("Mammella sinistra: massa ad alta densità di circa 2 cm, di forma irregolare, a margini spiculati, visibile nelle due proiezioni", True, 'principale', 1, "LCC immagini centrali, LMLO in basso: nucleo denso di circa 1,5-2 cm con spicule che si irradiano nel tessuto intorno. I margini spiculati sono il descrittore BI-RADS con il valore predittivo positivo più alto."),
  o("Mammella destra: nessuna massa, calcificazione sospetta o distorsione", True, 'secondario', 1, "Il referto strutturato chiede di descrivere anche la mammella controlaterale: il confronto delle due mammelle è parte della lettura."),
  o("Microcalcificazioni pleomorfe raggruppate all'interno della massa", False, 'distrattore', 1, "Con lo zoom non si vedono calcificazioni associate alla massa. Se ci fossero andrebbero descritte a parte (morfologia e distribuzione) nel referto."),
  o("Massa ovale a margini circoscritti, compatibile con fibroadenoma o cisti", False, 'distrattore', 1, "La massa non è ovale né circoscritta: le spicule escludono un aspetto benigno tipico."),
  o("Linfonodi ascellari sinistri ingranditi, di aspetto patologico, ben visibili in MLO", False, 'distrattore', 1, "Nel prolungamento ascellare della MLO non si vedono linfonodi ingranditi. Il cavo ascellare però non si giudica bene con la sola mammografia: va studiato con l'ecografia."),
  o("Mammella sinistra, quadranti interni (circa ore 8-9), terzo medio, a circa 4 cm dal capezzolo", True, 'secondario', 2, "In CC la massa è sul versante mediale; in MLO è circa all'altezza del capezzolo, un po' più in basso. Lato, quadrante o ore, profondità e distanza dal capezzolo sono voci obbligatorie del referto strutturato: servono all'ecografia mirata e alla biopsia."),
  o("Mammella sinistra, quadrante supero-esterno, vicino al prolungamento ascellare", False, 'distrattore', 2, "In CC la massa è mediale, non laterale: per la sede si usano sempre le due proiezioni insieme."),
  o("Mammella destra, quadranti interni", False, 'distrattore', 2, "Il lato si legge dall'etichetta della proiezione (L = sinistra): un errore di lato nel referto è un errore grave."),
  o("BI-RADS 5: reperto altamente suggestivo di malignità. Ecografia mirata della mammella e del cavo ascellare sinistro, biopsia percutanea con ago (core biopsy) sotto guida ecografica, poi discussione multidisciplinare (Breast Unit)", True, 'principale', 3, "Una massa irregolare e spiculata in una donna con nodulo palpabile è BI-RADS 5 (probabilità di malignità ≥95%). L'ecografia dell'ascella fa parte della stadiazione iniziale: se un linfonodo è sospetto si fa la biopsia anche di quello. L'esito della biopsia va confrontato con l'immagine (concordanza radio-patologica)."),
  o("BI-RADS 3: probabilmente benigno, controllo mammografico a 6 mesi", False, 'distrattore', 3, "Il BI-RADS 3 vale solo per reperti con aspetto tipico (es. massa ovale circoscritta non palpabile). Una massa spiculata palpabile non va mai messa in controllo: sarebbe un ritardo diagnostico."),
  o("BI-RADS 4A: bassa probabilità di malignità, biopsia facoltativa", False, 'distrattore', 3, "Sottostima: i margini spiculati e la forma irregolare insieme portano a BI-RADS 5; e in ogni categoria 4 la biopsia è indicata, non facoltativa."),
  o("BI-RADS 0: esame incompleto, ripetere la mammografia", False, 'distrattore', 3, "La massa è ben caratterizzata in due proiezioni: la categoria è definitiva. Il BI-RADS 0 serve quando mancano proiezioni o confronti indispensabili."),
 ],
 'spiegazione': "Il referto strutturato SIRM della mammografia in prima diagnosi (consenso Delphi della sezione di radiologia senologica, 2022) segue un ordine fisso: indicazione clinica e tecnica, composizione della mammella (ACR A-D), descrizione dei reperti con il lessico BI-RADS (massa: forma, margini, densità; calcificazioni: morfologia e distribuzione; distorsione; asimmetrie; reperti associati come retrazione cutanea o del capezzolo, ispessimento cutaneo, linfonodi), sede (lato, quadrante o ore, profondità, distanza dal capezzolo), confronto con esami precedenti, categoria BI-RADS e raccomandazione.\n"
   "Qui la massa della mammella sinistra è irregolare e spiculata, nelle due proiezioni, in corrispondenza del nodulo palpabile: BI-RADS 5. Il passo successivo è l'ecografia mirata, compreso il cavo ascellare, con biopsia percutanea sotto guida ecografica; poi la discussione nel gruppo multidisciplinare della Breast Unit, dove si decidono eventuale stadiazione, RM e trattamento.\n"
   "La biopsia ha confermato un carcinoma di sottotipo Luminal B (dati clinici della collezione CMMD).",
 'regola': "Nel referto della mammografia: composizione, reperto descritto con il lessico BI-RADS, sede precisa, categoria e una raccomandazione coerente. Una massa spiculata è BI-RADS 5: ecografia mirata con ascella e biopsia, mai un controllo.",
 'esito_clinico': {'tipo': 'istologia', 'testo': "Carcinoma della mammella sinistra confermato con la biopsia, sottotipo molecolare Luminal B (dati clinici CMMD)."},
 'riquadri': 4, 'disposizione': [0, 1, 2, 3], 'localizza': True,
 'vista': {'serie': 1, 'idx': 0, 'zoom': 1, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 225, 'y': 1200}, 'b': {'x': 505, 'y': 1480}}, 'nota': "Massa spiculata della mammella sinistra, quadranti interni"},
 'riferimenti': [
   R('n', "SIRM – referto strutturato di consenso: Granata V, et al. Structured reporting of x-ray mammography in the first diagnosis of breast cancer: a Delphi consensus proposal (sezione SIRM di radiologia senologica). Radiol Med 2022;127:471-483.", '10.1007/s11547-022-01478-5'),
   R('n', "AIOM. Linee guida Carcinoma mammario (Sistema Nazionale Linee Guida, ISS).", url='https://www.aiom.it/linee-guida-aiom/'),
   R('i', "European Commission Initiative on Breast Cancer (ECIBC). European guidelines on breast cancer screening and diagnosis.", url='https://cancer-screening-and-care.jrc.ec.europa.eu/en/ecibc/european-breast-cancer-guidelines'),
   R('i', "American College of Radiology. ACR BI-RADS Atlas – Breast Imaging Reporting and Data System.", url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS'),
   R('l', "Mann RM, et al. Breast cancer screening in women with extremely dense breasts: recommendations of the European Society of Breast Imaging (EUSOBI). Eur Radiol 2022;32:4036-4045.", '10.1007/s00330-022-08617-6')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'CMMD (Chinese Mammography Database)', 'soggetto': 'D2-0365', 'doi': '10.7937/tcia.eqde-4b16',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://www.cancerimagingarchive.net/collection/cmmd/',
   'citazione': "Cui C., Li L., Cai H., Fan Z., Zhang L., Dan T., Li J., Wang J. (2021). The Chinese Mammography Database (CMMD): An online mammography database with biopsy confirmed types for machine diagnosis of breast. The Cancer Imaging Archive. doi:10.7937/tcia.eqde-4b16"},
 'nota_docente': "Caso creato da Claude il 17/12/2026 per la sezione SIRM (paziente mai usata in altre sezioni). CMMD D2-0365: tabella clinica «L, mass, Malignant, Luminal B», 56 anni. L'anamnesi (nodulo palpabile, menopausa) è un contesto didattico costruito per il referto clinico, non un dato della collezione. Lettura di Claude: massa spiculata di circa 1,5-2 cm (nucleo) nella mammella sinistra, versante mediale in CC, circa all'altezza del capezzolo in MLO; nessuna calcificazione associata visibile; composizione ACR C; in MLO lieve irregolarità del profilo cutaneo inferiore, non descritta come reperto. Sede e misure da confermare da un senologo SIRM.",
}
c['scale'] = [{'id': 'mammella', 'valori': {'sede': {'lato': 'sn', 'ora': 9, 'quad': 'unione dei quadranti interni', 'breve': 'unione dei quadranti interni', 'x': 250.1, 'y': 125.5, 'testo': 'mammella sinistra, unione dei quadranti interni, ore 9'}, 'acr': 'c', 'dist': 40, 'prof': 'medio', 'd': 20, 'br': '5'},
  'valore': 'BI-RADS 5', 'testo': "Mammella sinistra, unione dei quadranti interni (ore 8-9), a circa 4 cm dal capezzolo, terzo medio; massa spiculata di circa 2 cm. Composizione ACR C. BI-RADS 5: ecografia mirata con il cavo ascellare e biopsia (accettabile 4C)."}]
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'   # un solo reperto principale (verifica_casi.mjs)
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Mammography: palpable lump in the left breast",
 c['titolo_interno']: "SIRM · structured mammography report: spiculated mass of the left breast, inner quadrants, BI-RADS 5; Luminal B carcinoma (CMMD D2-0365)",
 c['quesito']: "palpable lump in the left breast",
 c['anamnesi']: "56-year-old postmenopausal woman with no known family history of breast cancer. For a few weeks she has felt a hard lump in the inner half of the left breast. No nipple discharge. Bilateral mammography in two views (CC and MLO); no previous examinations for comparison. The clinical context is for teaching: the public archive reports the patient's age, side and tumour type.",
 c['domanda']: "Fill in the report following the SIRM structured report: composition, findings, location, conclusion and recommendations.",
 'Composizione': 'Composition', 'Composizione della mammella (ACR)': 'Breast composition (ACR)', 'Reperti': 'Findings', 'Che cosa descrivi nel referto?': 'What do you describe in the report?',
 'Sede': 'Location', 'Dove si trova il reperto principale?': 'Where is the main finding?', 'Conclusione': 'Conclusion', 'Categoria BI-RADS e indicazioni': 'BI-RADS category and recommendations',
 c['spiegazione']: "The SIRM structured report for mammography at first diagnosis (Delphi consensus of the breast imaging section, 2022) follows a fixed order: clinical indication and technique, breast composition (ACR A-D), description of findings with the BI-RADS lexicon (mass: shape, margins, density; calcifications: morphology and distribution; distortion; asymmetries; associated features such as skin or nipple retraction, skin thickening, lymph nodes), location (side, quadrant or clock position, depth, distance from the nipple), comparison with previous examinations, BI-RADS category and recommendation.\n"
   "Here the mass in the left breast is irregular and spiculated, in both views, at the site of the palpable lump: BI-RADS 5. The next step is targeted ultrasound, including the axilla, with ultrasound-guided percutaneous biopsy; then discussion in the Breast Unit multidisciplinary team, where staging, MRI and treatment are decided.\n"
   "Biopsy confirmed a Luminal B carcinoma (CMMD collection clinical data).",
 c['regola']: "In the mammography report: composition, finding described with the BI-RADS lexicon, precise location, category and a consistent recommendation. A spiculated mass is BI-RADS 5: targeted ultrasound including the axilla and biopsy, never follow-up.",
 c['esito_clinico']['testo']: "Carcinoma of the left breast confirmed by biopsy, Luminal B molecular subtype (CMMD clinical data).",
 c['vista']['nota']: "Spiculated mass of the left breast, inner quadrants",
 c['nota_docente']: "Case created by Claude on 17/12/2026 for the SIRM section (patient never used in other sections). CMMD D2-0365: clinical table “L, mass, Malignant, Luminal B”, age 56. The history (palpable lump, menopause) is a teaching context built for the clinical report, not collection data. Claude's reading: spiculated mass of about 1.5-2 cm (core) in the left breast, medial side on CC, roughly at nipple level on MLO; no visible associated calcifications; ACR C composition; on MLO slight irregularity of the lower skin contour, not described as a finding. Location and measurements to be confirmed by a SIRM breast radiologist.",
}
EN[c['scale'][0]['testo']] = "Left breast, junction of the inner quadrants (8-9 o'clock), about 4 cm from the nipple, middle third; spiculated mass of about 2 cm. ACR C composition. BI-RADS 5: targeted ultrasound including the axilla and biopsy (4C acceptable)."
OP = [
 ("ACR C: heterogeneously dense breasts, which may obscure small lesions", "Abundant, heterogeneous fibroglandular tissue in both breasts. The SIRM structured report asks for composition because density lowers mammographic sensitivity and guides additional examinations."),
 ("ACR A: almost entirely fatty breasts", "Glandular tissue is abundant: this is not a fatty breast."),
 ("ACR D: extremely dense breasts, sensitivity is markedly reduced", "There are still wide fatty areas between the tissue: the mass is clearly visible. D is used when density could hide even an evident mass."),
 ("Left breast: high-density mass of about 2 cm, irregular in shape, with spiculated margins, visible in both views", "LCC central images, LMLO lower part: dense core of about 1.5-2 cm with spicules radiating into the surrounding tissue. Spiculated margins are the BI-RADS descriptor with the highest positive predictive value."),
 ("Right breast: no mass, suspicious calcification or distortion", "The structured report asks to describe the contralateral breast too: comparing the two breasts is part of the reading."),
 ("Grouped pleomorphic microcalcifications within the mass", "With magnification no calcifications associated with the mass are seen. If present they would be described separately (morphology and distribution) in the report."),
 ("Oval mass with circumscribed margins, consistent with fibroadenoma or cyst", "The mass is neither oval nor circumscribed: the spicules exclude a typically benign appearance."),
 ("Enlarged, abnormal-looking left axillary lymph nodes, clearly visible on MLO", "No enlarged lymph nodes are seen in the axillary tail on MLO. The axilla, however, is not well assessed with mammography alone: it must be studied with ultrasound."),
 ("Left breast, inner quadrants (about 8-9 o'clock), middle third, about 4 cm from the nipple", "On CC the mass is on the medial side; on MLO it is roughly at nipple level, slightly lower. Side, quadrant or clock position, depth and distance from the nipple are mandatory items of the structured report: they guide targeted ultrasound and biopsy."),
 ("Left breast, upper outer quadrant, near the axillary tail", "On CC the mass is medial, not lateral: location is always determined using both views together."),
 ("Right breast, inner quadrants", "Side is read from the view label (L = left): a side error in the report is a serious error."),
 ("BI-RADS 5: highly suggestive of malignancy. Targeted ultrasound of the breast and left axilla, ultrasound-guided percutaneous needle biopsy (core biopsy), then multidisciplinary discussion (Breast Unit)", "An irregular, spiculated mass in a woman with a palpable lump is BI-RADS 5 (probability of malignancy ≥95%). Axillary ultrasound is part of initial staging: if a node is suspicious it is biopsied too. The biopsy result must be compared with the imaging (radiologic-pathologic concordance)."),
 ("BI-RADS 3: probably benign, mammographic follow-up at 6 months", "BI-RADS 3 applies only to findings with a typical appearance (e.g. non-palpable oval circumscribed mass). A palpable spiculated mass must never be followed up: it would be a diagnostic delay."),
 ("BI-RADS 4A: low suspicion of malignancy, biopsy optional", "Underestimation: spiculated margins and irregular shape together lead to BI-RADS 5; and in every category 4 biopsy is indicated, not optional."),
 ("BI-RADS 0: incomplete examination, repeat mammography", "The mass is well characterised in two views: the category is final. BI-RADS 0 is for when essential views or comparisons are missing."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
