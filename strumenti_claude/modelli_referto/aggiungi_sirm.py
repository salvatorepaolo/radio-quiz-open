# aggiungi_sirm.py (18/12/2026): sei modelli di referto che ricalcano le sezioni dei documenti SIRM (richiesta dell'utente:
# «modelli che ricalcano le sezioni dei documenti SIRM … cita il documento SIRM corrispondente»). Inserisce i modelli in
# genera_modelli.py e i riferimenti in genera_riferimenti.py / en.py (una volta sola), poi si rilanciano i due generatori.
# Modelli in fondo all'elenco e con parola chiave «sirm»: si usano solo nei casi che li indicano (modello_referto).
import os, re
Q = os.path.dirname(os.path.abspath(__file__)); GM = os.path.join(Q, 'genera_modelli.py')
GR = os.path.join(Q, '../riferimenti/genera_riferimenti.py'); EN = os.path.join(Q, '../riferimenti/en.py')
MOD = r'''
# ---- 18/12/2026 modelli SIRM: stesse sezioni, nello stesso ordine, dei referti strutturati pubblicati dalla SIRM
# (Granata et al., Delphi; GIRCG-SIRM per lo stomaco). Si scelgono solo dal caso (modello_referto) o a mano.
SIRM_FINE = [("CONCLUSIONI (RISPOSTA AL QUESITO)", "CONCLUSIONS (ANSWER TO THE CLINICAL QUESTION)"), ("RACCOMANDAZIONI E COMUNICAZIONI", "RECOMMENDATIONS AND COMMUNICATION")]
modello('sirm-mammografia', 'Mammografia, prima diagnosi (modello SIRM)', 'Mammography, first diagnosis (SIRM template)', ['Mammografia'], ['Mammella'], [
    ("CONTESTO (SCREENING, DIAGNOSTICO, SINTOMATICO)", "SETTING (SCREENING, DIAGNOSTIC, SYMPTOMATIC)"),
    ("ANAMNESI E RISCHIO (FAMILIARITA, MUTAZIONI, TERAPIE)", "HISTORY AND RISK (FAMILY, MUTATIONS, THERAPIES)"),
    ("QUESITO CLINICO (NODULO, SECREZIONE, CUTE, ALTRO)", "CLINICAL QUESTION (LUMP, DISCHARGE, SKIN, OTHER)"),
    ("CONFRONTO CON ESAMI PRECEDENTI", "COMPARISON WITH PREVIOUS EXAMINATIONS"),
    ("TECNICA (BILATERALE, DIGITALE, TOMOSINTESI)", "TECHNIQUE (BILATERAL, DIGITAL, TOMOSYNTHESIS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"),
    ("COMPOSIZIONE DELLA MAMMELLA (ACR A-D)", "BREAST COMPOSITION (ACR A-D)"),
    ("SEDE (LATO, QUADRANTE, ORE, PROFONDITA, CAPEZZOLO)", "LOCATION (SIDE, QUADRANT, CLOCK, DEPTH, NIPPLE)"),
    ("TIPO DI REPERTO (MASSA, CALCIFICAZIONI, ASIMMETRIA)", "FINDING TYPE (MASS, CALCIFICATIONS, ASYMMETRY)"),
    ("DISTORSIONE ARCHITETTURALE", "ARCHITECTURAL DISTORTION"),
    ("DIMENSIONI (DIAMETRO MAGGIORE IN MM)", "SIZE (LARGEST DIAMETER IN MM)"),
    ("REPERTI ASSOCIATI (CUTE, CAPEZZOLO, LINFONODI)", "ASSOCIATED FEATURES (SKIN, NIPPLE, LYMPH NODES)"),
    ("CATEGORIA DIAGNOSTICA (BI-RADS 0-6)", "DIAGNOSTIC CATEGORY (BI-RADS 0-6)")] + SIRM_FINE, parole=['sirm'])
modello('sirm-polmone', 'TC stadiazione del tumore del polmone (modello SIRM)', 'CT staging of lung cancer (SIRM template)', ['TC'], ['Torace'], [
    ("DATI CLINICI E QUESITO", "CLINICAL DATA AND QUESTION"),
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"), ("CONFRONTO", "COMPARISON"),
    ("SEDE DEL TUMORE (LOBO, SEGMENTO)", "TUMOUR SITE (LOBE, SEGMENT)"),
    ("MORFOLOGIA, MARGINI E DENSITA (SOLIDO, VETRO)", "MORPHOLOGY, MARGINS AND DENSITY (SOLID, GROUND GLASS)"),
    ("IMPREGNAZIONE CONTRASTOGRAFICA", "CONTRAST ENHANCEMENT"),
    ("DIMENSIONI (DIAMETRO MAGGIORE)", "SIZE (LARGEST DIAMETER)"),
    ("INVASIONE LOCALE (PLEURA, PARETE, MEDIASTINO)", "LOCAL INVASION (PLEURA, CHEST WALL, MEDIASTINUM)"),
    ("NODULI SATELLITI", "SATELLITE NODULES"), ("PARAMETRO T (TNM 8)", "T CATEGORY (TNM 8)"),
    ("LINFONODI (STAZIONI IASLC, ASSE CORTO) E PARAMETRO N", "LYMPH NODES (IASLC STATIONS, SHORT AXIS) AND N"),
    ("METASTASI (SEDI) E PARAMETRO M", "METASTASES (SITES) AND M"),
    ("LESIONI BERSAGLIO (RECIST)", "TARGET LESIONS (RECIST)"), ("STADIO CLINICO", "CLINICAL STAGE"),
    ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")] + SIRM_FINE, parole=['sirm'])
modello('sirm-colon', 'TC stadiazione del carcinoma del colon (modello SIRM)', 'CT staging of colon cancer (SIRM template)', ['TC'], ['Addome'], [
    ("DATI CLINICI E QUESITO", "CLINICAL DATA AND QUESTION"),
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"), ("CONFRONTO", "COMPARISON"),
    ("SEDE DEL TUMORE (SEGMENTO DEL COLON)", "TUMOUR SITE (COLONIC SEGMENT)"),
    ("TIPO E DIMENSIONI (LUNGHEZZA, SPESSORE)", "TYPE AND SIZE (LENGTH, THICKNESS)"),
    ("PROTESI O STOMIA", "STENT OR STOMA"),
    ("INVASIONE LOCALE E PARAMETRO T", "LOCAL INVASION AND T CATEGORY"),
    ("INVASIONE VENOSA EXTRAMURALE", "EXTRAMURAL VENOUS INVASION"),
    ("LINFONODI REGIONALI E PARAMETRO N", "REGIONAL LYMPH NODES AND N CATEGORY"),
    ("METASTASI (FEGATO, POLMONE, ALTRE) E PARAMETRO M", "METASTASES (LIVER, LUNG, OTHER) AND M"),
    ("CARCINOSI PERITONEALE (PCI DI SUGARBAKER)", "PERITONEAL CARCINOMATOSIS (SUGARBAKER PCI)"),
    ("COMPLICANZE (OCCLUSIONE, PERFORAZIONE)", "COMPLICATIONS (OBSTRUCTION, PERFORATION)"),
    ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")] + SIRM_FINE, parole=['sirm'])
modello('sirm-linfoma', 'TC stadiazione del linfoma (modello SIRM)', 'CT staging of lymphoma (SIRM template)', ['TC'], ['Torace', 'Addome'], [
    ("DATI CLINICI E QUESITO (ISTOTIPO, SINTOMI B)", "CLINICAL DATA AND QUESTION (HISTOTYPE, B SYMPTOMS)"),
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"), ("CONFRONTO", "COMPARISON"),
    ("SEDI LINFONODALI (SOPRA E SOTTO IL DIAFRAMMA)", "NODAL SITES (ABOVE AND BELOW THE DIAPHRAGM)"),
    ("MALATTIA BULKY (DIAMETRO MAGGIORE)", "BULKY DISEASE (LARGEST DIAMETER)"),
    ("MILZA (DIMENSIONI, LESIONI FOCALI)", "SPLEEN (SIZE, FOCAL LESIONS)"),
    ("SEDI EXTRANODALI", "EXTRANODAL SITES"),
    ("DIMENSIONI (ASSE LUNGO E PERPENDICOLARE)", "SIZE (LONG AXIS AND PERPENDICULAR)"),
    ("ASPETTO (IMPREGNAZIONE, NECROSI)", "APPEARANCE (ENHANCEMENT, NECROSIS)"),
    ("RAPPORTI CON LE STRUTTURE VICINE", "RELATION TO ADJACENT STRUCTURES"),
    ("LESIONI NON MISURABILI", "NON-MEASURABLE LESIONS"),
    ("LESIONI BERSAGLIO (FINO A 6)", "TARGET LESIONS (UP TO 6)"),
    ("STADIO (LUGANO, LIMITATO O AVANZATO)", "STAGE (LUGANO, LIMITED OR ADVANCED)"),
    ("COMPLICANZE (COMPRESSIONI, TROMBOSI, VERSAMENTI)", "COMPLICATIONS (COMPRESSION, THROMBOSIS, EFFUSIONS)"),
    ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")] + SIRM_FINE, parole=['sirm'])
modello('sirm-stomaco', 'TC del carcinoma gastrico (modello GIRCG-SIRM)', 'CT of gastric cancer (GIRCG-SIRM template)', ['TC'], ['Addome'], [
    ("QUESITO (STADIAZIONE, RISTADIAZIONE, FOLLOW-UP)", "QUESTION (STAGING, RESTAGING, FOLLOW-UP)"),
    ("TECNICA (DISTENSIONE GASTRICA, FASI)", "TECHNIQUE (GASTRIC DISTENSION, PHASES)"),
    ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"), ("CONFRONTO", "COMPARISON"),
    ("PARAMETRO T (SEDE, ESTENSIONE, SIEROSA, ORGANI)", "T CATEGORY (SITE, EXTENT, SEROSA, ORGANS)"),
    ("PARAMETRO N (STAZIONI LINFONODALI)", "N CATEGORY (NODAL STATIONS)"),
    ("CARCINOSI PERITONEALE (ASCITE, NODULI)", "PERITONEAL CARCINOMATOSIS (ASCITES, NODULES)"),
    ("METASTASI EPATICHE", "LIVER METASTASES"), ("ALTRE METASTASI", "OTHER METASTASES"),
    ("INFORMAZIONI UTILI AL CHIRURGO", "INFORMATION USEFUL TO THE SURGEON"),
    ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")] + SIRM_FINE, parole=['sirm'])
modello('sirm-politrauma', 'TC politrauma (modello SIRM)', 'Polytrauma CT (SIRM template)', ['TC'], ['Encefalo', 'Torace', 'Addome'], [
    ("TIPO DI TRAUMA E CRITERI CLINICI", "TYPE OF TRAUMA AND CLINICAL CRITERIA"),
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"),
    ("CAPO - TECA E SPAZI EXTRA-ASSIALI", "HEAD - SKULL VAULT AND EXTRA-AXIAL SPACES"),
    ("CAPO - PARENCHIMA, LINEA MEDIANA E VENTRICOLI", "HEAD - PARENCHYMA, MIDLINE AND VENTRICLES"),
    ("COLLO E VASI CERVICALI", "NECK AND CERVICAL VESSELS"),
    ("TORACE - PLEURA, PERICARDIO E PNEUMOTORACE", "CHEST - PLEURA, PERICARDIUM AND PNEUMOTHORAX"),
    ("TORACE - POLMONE, VIE AEREE, PARETE E DIAFRAMMA", "CHEST - LUNG, AIRWAYS, WALL AND DIAPHRAGM"),
    ("TORACE - CUORE, AORTA E VASI", "CHEST - HEART, AORTA AND VESSELS"),
    ("ADDOME - VERSAMENTO, PNEUMOPERITONEO E VASI", "ABDOMEN - FLUID, PNEUMOPERITONEUM AND VESSELS"),
    ("MILZA E FEGATO (GRADO AAST)", "SPLEEN AND LIVER (AAST GRADE)"),
    ("PANCREAS, VISCERI CAVI E MESENTERE", "PANCREAS, HOLLOW VISCERA AND MESENTERY"),
    ("RENI, SURRENI E VIE URINARIE (GRADO AAST)", "KIDNEYS, ADRENALS AND URINARY TRACT (AAST GRADE)"),
    ("RACHIDE E BACINO (AO SPINE)", "SPINE AND PELVIS (AO SPINE)"),
    ("ARTI E VASI PERIFERICI", "LIMBS AND PERIPHERAL VESSELS"),
    ("ALTRI REPERTI", "OTHER FINDINGS")] + SIRM_FINE, parole=['sirm'])
'''
s = open(GM).read()
if "modello('sirm-mammografia'" not in s:
    k = s.index("# parole chiave dei modelli generali"); s = s[:k] + MOD.lstrip('\n') + '\n' + s[k:]; open(GM, 'w').write(s); print('modelli aggiunti')
REF = r'''  ('modello-sirm-mammografia', 'Modello: Mammografia, prima diagnosi (SIRM)', 'Stesse sezioni del referto strutturato SIRM della mammografia nella prima diagnosi di carcinoma: contesto, anamnesi, quesito, confronto, tecnica, dose, composizione, sede, tipo, dimensioni, reperti associati, categoria e conclusioni.',
   [R('Granata V. et al. Structured reporting of x-ray mammography in the first diagnosis of breast cancer: a Delphi consensus proposal (sezione SIRM di radiologia senologica). Radiol Med 2022;127(5):471-483.', '10.1007/s11547-022-01478-5'), R('American College of Radiology. ACR BI-RADS Atlas, Breast Imaging Reporting and Data System.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS')]),
  ('modello-sirm-polmone', 'Modello: TC stadiazione del tumore del polmone (SIRM)', 'Stesse sezioni del referto strutturato SIRM della stadiazione del tumore del polmone: sede, morfologia, margini, densità, impregnazione, dimensioni, invasione locale, T, N, M, lesioni bersaglio RECIST e conclusioni.',
   [R('Granata V. et al. Structured reporting of lung cancer staging: a consensus proposal (SIRM). Diagnostics 2021;11(9):1569.', '10.3390/diagnostics11091569'), R('Goldstraw P. et al. The IASLC Lung Cancer Staging Project: proposals for revision of the TNM stage groupings in the forthcoming (eighth) edition of the TNM classification for lung cancer. J Thorac Oncol 2016;11(1):39-51.', '10.1016/j.jtho.2015.09.009')]),
  ('modello-sirm-colon', 'Modello: TC stadiazione del carcinoma del colon (SIRM)', 'Stesse sezioni del referto strutturato SIRM della stadiazione del carcinoma del colon: sede, tipo e dimensioni, protesi o stomia, invasione locale, T, N, M, carcinosi peritoneale con il PCI di Sugarbaker e conclusioni.',
   [R('Granata V. et al. Structured reporting of computed tomography in the staging of colon cancer: a Delphi consensus proposal (SIRM). Radiol Med 2022;127(1):21-29.', '10.1007/s11547-021-01418-9')]),
  ('modello-sirm-linfoma', 'Modello: TC stadiazione del linfoma (SIRM)', 'Stesse sezioni del referto strutturato SIRM della stadiazione del linfoma: sedi linfonodali, malattia bulky, milza, sedi extranodali, dimensioni, aspetto, rapporti, lesioni non misurabili e bersaglio, stadio di Lugano, complicanze e conclusioni.',
   [R('Granata V. et al. Computed tomography structured reporting in the staging of lymphoma: a Delphi consensus proposal (SIRM). J Clin Med 2021;10(17):4007.', '10.3390/jcm10174007'), R('Cheson B.D. et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32(27):3059-3068.', '10.1200/JCO.2013.54.8800')]),
  ('modello-sirm-stomaco', 'Modello: TC del carcinoma gastrico (GIRCG-SIRM)', 'Stesse sezioni del referto strutturato condiviso dal Gruppo Italiano Ricerca Cancro Gastrico e dalla SIRM: quesito, tecnica, T, N, carcinosi peritoneale, metastasi epatiche e altre, informazioni utili al chirurgo, conclusioni.',
   [R('Mazzei M.A. et al. Structured and shared CT radiological report of gastric cancer: a consensus proposal by the Italian Research Group for Gastric Cancer (GIRCG) and the Italian Society of Medical and Interventional Radiology (SIRM). Eur Radiol 2022;32(2):938-949.', '10.1007/s00330-021-08205-0')]),
  ('modello-sirm-politrauma', 'Modello: TC politrauma (SIRM)', 'Stesse sezioni del referto strutturato SIRM della TC total body nel politrauma: capo, collo, torace, addome e pelvi per organo, rachide e bacino, arti, altri reperti e conclusioni; gradi AAST e classificazione AO Spine.',
   [R('Granata V. et al. Structured reporting of computed tomography in the polytrauma patient assessment: a Delphi consensus proposal (SIRM). Radiol Med 2023;128(2):222-233.', '10.1007/s11547-023-01596-8'), R('Kozar R.A. et al. Organ injury scaling 2018 update: spleen, liver, and kidney. J Trauma Acute Care Surg 2018;85(6):1119-1122.', '10.1097/TA.0000000000002058')]),
'''
s = open(GR).read()
if "modello-sirm-mammografia" not in s:
    k = s.index("  ('modello-tc-addome-acuto'"); s = s[:k] + REF + s[k:]; open(GR, 'w').write(s); print('riferimenti aggiunti')
VEN = r''' 'modello-sirm-mammografia': ('Template: Mammography, first diagnosis (SIRM)', 'Same sections as the SIRM structured report for mammography at the first diagnosis of breast cancer: setting, history, question, comparison, technique, dose, composition, location, type, size, associated features, category and conclusions.'),
 'modello-sirm-polmone': ('Template: CT staging of lung cancer (SIRM)', 'Same sections as the SIRM structured report for lung cancer staging: site, morphology, margins, density, enhancement, size, local invasion, T, N, M, RECIST target lesions and conclusions.'),
 'modello-sirm-colon': ('Template: CT staging of colon cancer (SIRM)', 'Same sections as the SIRM structured report for colon cancer staging: site, type and size, stent or stoma, local invasion, T, N, M, peritoneal carcinomatosis with the Sugarbaker PCI and conclusions.'),
 'modello-sirm-linfoma': ('Template: CT staging of lymphoma (SIRM)', 'Same sections as the SIRM structured report for lymphoma staging: nodal sites, bulky disease, spleen, extranodal sites, size, appearance, relations, non-measurable and target lesions, Lugano stage, complications and conclusions.'),
 'modello-sirm-stomaco': ('Template: CT of gastric cancer (GIRCG-SIRM)', 'Same sections as the structured report shared by the Italian Research Group for Gastric Cancer and SIRM: question, technique, T, N, peritoneal carcinomatosis, liver and other metastases, information useful to the surgeon, conclusions.'),
 'modello-sirm-politrauma': ('Template: Polytrauma CT (SIRM)', 'Same sections as the SIRM structured report for whole-body CT in polytrauma: head, neck, chest, abdomen and pelvis by organ, spine and pelvis, limbs, other findings and conclusions; AAST grades and AO Spine classification.'),
'''
s = open(EN).read()
if "modello-sirm-mammografia" not in s:
    k = s.index(" 'modello-tc-trauma':"); s = s[:k] + VEN + s[k:]; open(EN, 'w').write(s); print('inglese aggiunto')
