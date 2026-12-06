# genera web/modelli-referto.json e web/lingua/en/modelli-referto.json (6/12/2026)
# Modelli di referto strutturato secondo le linee guida internazionali e SIRM:
#  - struttura del referto: ESR 2011 (good practice), ESR 2018 e 2023 (structured reporting), ACR 2020 (communication),
#    SIRM (atto medico radiologico 2024, modelli strutturati Delphi, SIRM-AIOM 2026 per la TC oncologica);
#  - classe di dose nel referto degli esami con radiazioni ionizzanti: D.Lgs. 101/2020 art. 161 c. 5,
#    raccomandazioni intersocietarie AIFM-AIMN-AINR-SIRM 2020;
#  - categorie e lessico dei sistemi RADS e delle linee guida di distretto (Fleischner, Lung-RADS, LI-RADS, Bosniak,
#    PI-RADS, BI-RADS, TI-RADS, O-RADS, FIGO, Lugano, SCMR...).
# I riferimenti di ogni modello sono in riferimenti.html#modello-<id> (genera_riferimenti.py, gruppo «refertazione»).
# Titoli: solo MAIUSCOLE, cifre, spazi e , / ' ( ) - (al massimo 61 caratteri) perché togliModello li riconosca
# e non li conti nella correzione del referto.
import json, os, re
QUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(QUI, '../../piattaforma-quiz/cloud/web')

# blocchi comuni (italiano, inglese)
MDC = ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)")
MDC_SE = ("MEZZO DI CONTRASTO (SE SOMMINISTRATO)", "CONTRAST AGENT (IF GIVEN)")
DOSE = ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)")
CONFR = ("CONFRONTO", "COMPARISON")
INCID = ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")
RECIST = ("RISPOSTA ALLA TERAPIA (RECIST), SE IN TRATTAMENTO", "TREATMENT RESPONSE (RECIST), IF ON TREATMENT")
CONCL = ("CONCLUSIONI (RISPOSTA AL QUESITO)", "CONCLUSIONS (ANSWER TO THE CLINICAL QUESTION)")
RACC = ("RACCOMANDAZIONI E COMUNICAZIONI", "RECOMMENDATIONS AND COMMUNICATION")
FINE = [CONCL, RACC]

M = []
def modello(id_, nome, name, metodiche, distretti, sezioni):
    M.append(dict(id=id_, nome=nome, name=name, metodiche=metodiche, distretti=distretti, sezioni=sezioni))

modello('tc-torace', 'TC torace', 'Chest CT', ['TC'], ['Torace'], [
    ("TECNICA", "TECHNIQUE"), MDC, DOSE, CONFR,
    ("PARENCHIMA POLMONARE", "LUNG PARENCHYMA"),
    ("NODULI (SEDE, DIAMETRO MEDIO, TIPO, FLEISCHNER O LUNG-RADS)", "NODULES (SITE, MEAN DIAMETER, TYPE, FLEISCHNER OR LUNG-RADS)"),
    ("VIE AEREE", "AIRWAYS"), ("PLEURA", "PLEURA"),
    ("MEDIASTINO E ILI (LINFONODI IN ASSE CORTO)", "MEDIASTINUM AND HILA (NODES, SHORT AXIS)"),
    ("CUORE E GRANDI VASI", "HEART AND GREAT VESSELS"), ("PARETE TORACICA E OSSA", "CHEST WALL AND BONES"),
    ("ADDOME SUPERIORE INCLUSO", "INCLUDED UPPER ABDOMEN"), INCID, RECIST] + FINE)
modello('tc-addome', 'TC addome e pelvi', 'Abdomen and pelvis CT', ['TC'], ['Addome', 'Fegato', 'Rene', 'Pancreas', 'Stomaco', 'Surrene', 'Pelvi'], [
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), MDC, DOSE, CONFR,
    ("FEGATO (LI-RADS SE A RISCHIO DI HCC)", "LIVER (LI-RADS IF AT RISK OF HCC)"),
    ("VIE BILIARI E COLECISTI", "BILIARY TREE AND GALLBLADDER"), ("PANCREAS", "PANCREAS"), ("MILZA", "SPLEEN"),
    ("SURRENI", "ADRENALS"), ("RENI E VIE URINARIE (BOSNIAK PER LE CISTI)", "KIDNEYS AND URINARY TRACT (BOSNIAK FOR CYSTS)"),
    ("STOMACO E INTESTINO", "STOMACH AND BOWEL"), ("LINFONODI (ASSE CORTO)", "LYMPH NODES (SHORT AXIS)"),
    ("PERITONEO E VERSAMENTO", "PERITONEUM AND FLUID"), ("VASI", "VESSELS"), ("ORGANI PELVICI", "PELVIC ORGANS"),
    ("OSSA E PARETI", "BONES AND WALLS"), ("BASI POLMONARI", "LUNG BASES"), INCID, RECIST] + FINE)
# SIRM-AIOM 2026: modello della TC nel paziente oncologico (stadiazione, valutazione della terapia, follow-up)
modello('tc-oncologica', 'TC oncologica (stadiazione e risposta, SIRM-AIOM)', 'Oncologic CT (staging and response, SIRM-AIOM)', ['TC'],
    ['Torace', 'Addome', 'Fegato', 'Rene', 'Pancreas', 'Stomaco', 'Surrene', 'Pelvi'], [
    ("FASE (STADIAZIONE, VALUTAZIONE DELLA TERAPIA, FOLLOW-UP)", "SETTING (STAGING, TREATMENT EVALUATION, FOLLOW-UP)"),
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), MDC, DOSE,
    ("CONFRONTO (DATA DELL'ESAME DI RIFERIMENTO)", "COMPARISON (DATE OF THE BASELINE EXAM)"),
    ("TUMORE PRIMITIVO (SEDE, DIMENSIONI, ESTENSIONE)", "PRIMARY TUMOUR (SITE, SIZE, EXTENT)"),
    ("LINFONODI LOCOREGIONALI", "REGIONAL LYMPH NODES"), ("LINFONODI A DISTANZA", "DISTANT LYMPH NODES"),
    ("METASTASI EPATICHE", "LIVER METASTASES"), ("METASTASI POLMONARI", "LUNG METASTASES"),
    ("METASTASI ENCEFALICHE (SE INCLUSO)", "BRAIN METASTASES (IF INCLUDED)"),
    ("ALTRI ORGANI E SCHELETRO", "OTHER ORGANS AND SKELETON"),
    ("PERITONEO (PERITONEAL CANCER INDEX)", "PERITONEUM (PERITONEAL CANCER INDEX)"),
    ("LESIONI BERSAGLIO E SOMMA DEI DIAMETRI (RECIST)", "TARGET LESIONS AND SUM OF DIAMETERS (RECIST)"),
    ("COMPLICANZE DELLA TERAPIA", "TREATMENT-RELATED COMPLICATIONS"), INCID] + FINE)
modello('tc-encefalo', 'TC encefalo', 'Head CT', ['TC'], ['Encefalo'], [
    ("TECNICA", "TECHNIQUE"), MDC_SE, DOSE, CONFR,
    ("PARENCHIMA CEREBRALE (ASPECTS SE ISCHEMIA ACUTA)", "BRAIN PARENCHYMA (ASPECTS IF ACUTE ISCHAEMIA)"),
    ("SOSTANZA BIANCA", "WHITE MATTER"), ("EMORRAGIE E RACCOLTE EXTRA-ASSIALI", "HAEMORRHAGE AND EXTRA-AXIAL COLLECTIONS"),
    ("SPAZI LIQUORALI E LINEA MEDIANA", "CSF SPACES AND MIDLINE"), ("FOSSA CRANICA POSTERIORE", "POSTERIOR FOSSA"),
    ("TECA CRANICA E SENI PARANASALI", "SKULL AND PARANASAL SINUSES")] + FINE)
modello('rm-encefalo', 'RM encefalo', 'Brain MRI', ['RM'], ['Encefalo'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC, CONFR,
    ("PARENCHIMA E SOSTANZA BIANCA (FAZEKAS)", "PARENCHYMA AND WHITE MATTER (FAZEKAS)"),
    ("DIFFUSIONE", "DIFFUSION"), ("SUSCETTIBILITA' (MICROSANGUINAMENTI)", "SUSCEPTIBILITY (MICROBLEEDS)"),
    ("IMPREGNAZIONE DOPO CONTRASTO", "CONTRAST ENHANCEMENT"),
    ("SPAZI LIQUORALI E LINEA MEDIANA", "CSF SPACES AND MIDLINE"), ("FOSSA CRANICA POSTERIORE", "POSTERIOR FOSSA"),
    ("VUOTI DI FLUSSO", "FLOW VOIDS")] + FINE)
modello('rm-prostata', 'RM prostata (PI-RADS v2.1)', 'Prostate MRI (PI-RADS v2.1)', ['RM'], ['Prostata'], [
    ("TECNICA (T2, DWI/ADC, DCE)", "TECHNIQUE (T2, DWI/ADC, DCE)"), MDC,
    ("QUALITA' DELL'ESAME", "EXAM QUALITY"), CONFR,
    ("VOLUME PROSTATICO E PSA-DENSITY", "PROSTATE VOLUME AND PSA DENSITY"),
    ("ZONA PERIFERICA", "PERIPHERAL ZONE"), ("ZONA DI TRANSIZIONE", "TRANSITION ZONE"),
    ("LESIONE INDICE (SETTORE E DIMENSIONI)", "INDEX LESION (SECTOR AND SIZE)"),
    ("T2", "T2"), ("DWI/ADC", "DWI/ADC"), ("DCE", "DCE"),
    ("CATEGORIA PI-RADS (PER LESIONE)", "PI-RADS CATEGORY (PER LESION)"),
    ("CAPSULA E VESCICOLE SEMINALI", "CAPSULE AND SEMINAL VESICLES"), ("LINFONODI E OSSA", "LYMPH NODES AND BONES")] + FINE)
modello('rm-pelvi', 'RM pelvi femminile (cervice, FIGO)', 'Female pelvis MRI (cervix, FIGO)', ['RM'], ['Pelvi'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC_SE, CONFR,
    ("UTERO E CERVICE", "UTERUS AND CERVIX"), ("LESIONE (SEDE E DIMENSIONI)", "LESION (SITE AND SIZE)"),
    ("PARAMETRI", "PARAMETRIA"), ("VAGINA", "VAGINA"), ("VESCICA E RETTO", "BLADDER AND RECTUM"),
    ("URETERI E IDRONEFROSI", "URETERS AND HYDRONEPHROSIS"),
    ("LINFONODI PELVICI E LOMBOAORTICI", "PELVIC AND PARA-AORTIC NODES"),
    ("OVAIE E ANNESSI (O-RADS MRI SE MASSA)", "OVARIES AND ADNEXA (O-RADS MRI IF A MASS)"),
    ("STADIO FIGO 2018", "FIGO 2018 STAGE")] + FINE)
modello('mammografia', 'Mammografia (BI-RADS)', 'Mammography (BI-RADS)', ['Mammografia'], ['Mammella'], [
    ("INDICAZIONE (SCREENING O CLINICA)", "INDICATION (SCREENING OR DIAGNOSTIC)"),
    ("TECNICA E PROIEZIONI", "TECHNIQUE AND VIEWS"), DOSE, CONFR,
    ("COMPOSIZIONE DELLA MAMMELLA (A-D)", "BREAST COMPOSITION (A-D)"),
    ("MAMMELLA DESTRA", "RIGHT BREAST"), ("MAMMELLA SINISTRA", "LEFT BREAST"),
    ("CALCIFICAZIONI (MORFOLOGIA E DISTRIBUZIONE)", "CALCIFICATIONS (MORPHOLOGY AND DISTRIBUTION)"),
    ("CUTE, CAPEZZOLO E CAVI ASCELLARI", "SKIN, NIPPLE AND AXILLAE"),
    ("BI-RADS DESTRA", "BI-RADS RIGHT"), ("BI-RADS SINISTRA", "BI-RADS LEFT"), CONCL,
    ("RACCOMANDAZIONI (GESTIONE SECONDO BI-RADS)", "RECOMMENDATIONS (BI-RADS MANAGEMENT)")])
modello('rx-torace', 'RX torace', 'Chest X-ray', ['RX'], ['Torace'], [
    ("TECNICA E PROIEZIONI (POSIZIONE, QUALITA')", "TECHNIQUE AND VIEWS (POSITION, QUALITY)"), DOSE, CONFR,
    ("PARENCHIMA POLMONARE", "LUNG PARENCHYMA"), ("SENI COSTOFRENICI E PLEURA", "COSTOPHRENIC ANGLES AND PLEURA"),
    ("ILI E MEDIASTINO", "HILA AND MEDIASTINUM"), ("OMBRA CARDIACA", "CARDIAC SILHOUETTE"),
    ("SCHELETRO E PARTI MOLLI", "BONES AND SOFT TISSUES"), ("DISPOSITIVI", "DEVICES")] + FINE)
modello('pet-fdg', 'PET-TC FDG', 'FDG PET-CT', ['Medicina nucleare'], [], [
    ("TECNICA (GLICEMIA, DIGIUNO, TEMPO DI ACQUISIZIONE)", "TECHNIQUE (GLYCAEMIA, FASTING, UPTAKE TIME)"),
    ("RADIOFARMACO E ATTIVITA' SOMMINISTRATA (MBQ)", "RADIOPHARMACEUTICAL AND ADMINISTERED ACTIVITY (MBQ)"),
    DOSE, ("TC (A BASSA DOSE O CON MEZZO DI CONTRASTO)", "CT (LOW-DOSE OR CONTRAST-ENHANCED)"), CONFR,
    ("RIFERIMENTI (SUV MEDIASTINO E FEGATO)", "REFERENCES (MEDIASTINAL AND LIVER SUV)"),
    ("COLLO", "NECK"), ("TORACE", "CHEST"), ("ADDOME E PELVI", "ABDOMEN AND PELVIS"),
    ("SCHELETRO E MIDOLLO", "SKELETON AND MARROW"),
    ("CAPTAZIONI FISIOLOGICHE O NON SPECIFICHE", "PHYSIOLOGICAL OR NON-SPECIFIC UPTAKE"),
    ("DEAUVILLE E LUGANO (LINFOMA)", "DEAUVILLE AND LUGANO (LYMPHOMA)"),
    ("RISPOSTA METABOLICA (PERCIST), SE IN TRATTAMENTO", "METABOLIC RESPONSE (PERCIST), IF ON TREATMENT")] + FINE)
modello('eco-addome', 'Ecografia addome', 'Abdominal ultrasound', ['Ecografia'], ['Addome'], [
    ("TECNICA (SONDA E CONDIZIONI DELL'ESAME)", "TECHNIQUE (PROBE AND SCANNING CONDITIONS)"), CONFR,
    ("FEGATO (US LI-RADS SE IN SORVEGLIANZA)", "LIVER (US LI-RADS IF ON SURVEILLANCE)"),
    ("VIE BILIARI E COLECISTI", "BILIARY TREE AND GALLBLADDER"), ("PANCREAS", "PANCREAS"), ("MILZA", "SPLEEN"),
    ("RENI", "KIDNEYS"), ("AORTA", "AORTA"), ("VESCICA", "BLADDER"), ("LIQUIDO LIBERO", "FREE FLUID")] + FINE)
modello('rx-msk', 'RX muscolo-scheletrico (trauma)', 'MSK X-ray (trauma)', ['RX'], ['Muscolo-scheletrico'], [
    ("TECNICA E PROIEZIONI", "TECHNIQUE AND VIEWS"), DOSE, CONFR,
    ("ALLINEAMENTO E RAPPORTI ARTICOLARI", "ALIGNMENT AND JOINT RELATIONSHIPS"),
    ("FRATTURE (SEDE, SCOMPOSIZIONE, CLASSE AO/OTA)", "FRACTURES (SITE, DISPLACEMENT, AO/OTA CLASS)"),
    ("CARTILAGINI DI ACCRESCIMENTO (ETA' EVOLUTIVA)", "GROWTH PLATES (CHILDREN)"),
    ("SPAZI ARTICOLARI", "JOINT SPACES"), ("PARTI MOLLI", "SOFT TISSUES")] + FINE)
modello('rm-msk', 'RM muscolo-scheletrica (articolazioni e parti molli)', 'MSK MRI (joints and soft tissues)', ['RM'], ['Muscolo-scheletrico'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC_SE, CONFR,
    ("OSSO E MIDOLLO OSSEO", "BONE AND MARROW"), ("CARTILAGINE E SPAZI ARTICOLARI", "CARTILAGE AND JOINT SPACES"),
    ("MENISCHI / LABBRO / FIBROCARTILAGINI", "MENISCI / LABRUM / FIBROCARTILAGE"),
    ("LEGAMENTI E TENDINI", "LIGAMENTS AND TENDONS"), ("MUSCOLI E PARTI MOLLI", "MUSCLES AND SOFT TISSUES"),
    ("VERSAMENTO E SINOVIA", "EFFUSION AND SYNOVIUM")] + FINE)
modello('tc-rachide', 'TC rachide', 'Spine CT', ['TC'], ['Rachide'], [
    ("TECNICA", "TECHNIQUE"), DOSE, CONFR, ("ALLINEAMENTO", "ALIGNMENT"),
    ("SOMI VERTEBRALI (FRATTURE, ALTEZZA)", "VERTEBRAL BODIES (FRACTURES, HEIGHT)"),
    ("ELEMENTI POSTERIORI", "POSTERIOR ELEMENTS"),
    ("DISCHI (PROTRUSIONE, ERNIA, ESTRUSIONE)", "DISCS (BULGE, PROTRUSION, EXTRUSION)"),
    ("CANALE VERTEBRALE E FORAMI DI CONIUGAZIONE", "SPINAL CANAL AND NEURAL FORAMINA"),
    ("PARTI MOLLI PARAVERTEBRALI", "PARAVERTEBRAL SOFT TISSUES")] + FINE)
modello('rm-addome', 'RM addome (fegato, vie biliari, pancreas, reni)', 'Abdominal MRI (liver, biliary tree, pancreas, kidneys)', ['RM'], ['Addome', 'Fegato', 'Rene', 'Pancreas', 'Surrene'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"),
    ("MEZZO DI CONTRASTO (EXTRACELLULARE O EPATOSPECIFICO)", "CONTRAST AGENT (EXTRACELLULAR OR HEPATOBILIARY)"), CONFR,
    ("FEGATO (LI-RADS SE A RISCHIO DI HCC)", "LIVER (LI-RADS IF AT RISK OF HCC)"),
    ("VIE BILIARI E COLECISTI", "BILIARY TREE AND GALLBLADDER"), ("PANCREAS", "PANCREAS"), ("MILZA", "SPLEEN"),
    ("SURRENI", "ADRENALS"), ("RENI (BOSNIAK PER LE CISTI)", "KIDNEYS (BOSNIAK FOR CYSTS)"),
    ("LINFONODI", "LYMPH NODES"), ("VASI", "VESSELS"), ("LIQUIDO LIBERO", "FREE FLUID"), INCID] + FINE)
modello('rm-mammella', 'RM mammella (BI-RADS)', 'Breast MRI (BI-RADS)', ['RM'], ['Mammella'], [
    ("INDICAZIONE", "INDICATION"), ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC, CONFR,
    ("TESSUTO FIBROGHIANDOLARE (A-D) ED ENHANCEMENT DI FONDO", "FIBROGLANDULAR TISSUE (A-D) AND BACKGROUND ENHANCEMENT"),
    ("MAMMELLA DESTRA", "RIGHT BREAST"), ("MAMMELLA SINISTRA", "LEFT BREAST"),
    ("CINETICA", "KINETICS"), ("CAVI ASCELLARI", "AXILLAE"),
    ("CATEGORIA BI-RADS", "BI-RADS CATEGORY"), CONCL,
    ("RACCOMANDAZIONI (GESTIONE SECONDO BI-RADS)", "RECOMMENDATIONS (BI-RADS MANAGEMENT)")])
modello('rm-cuore', 'RM cardiaca', 'Cardiac MRI', ['RM'], ['Cuore'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC,
    ("QUALITA' DELL'ESAME E RITMO", "IMAGE QUALITY AND RHYTHM"), CONFR,
    ("VENTRICOLO SINISTRO (VOLUMI, FE, MASSA)", "LEFT VENTRICLE (VOLUMES, EF, MASS)"),
    ("VENTRICOLO DESTRO", "RIGHT VENTRICLE"),
    ("CINETICA SEGMENTARIA (17 SEGMENTI)", "REGIONAL WALL MOTION (17 SEGMENTS)"),
    ("ATRI", "ATRIA"), ("VALVOLE E FLUSSI", "VALVES AND FLOW"),
    ("CARATTERIZZAZIONE TISSUTALE (T1, T2, T2 STAR, ECV)", "TISSUE CHARACTERISATION (T1, T2, T2 STAR, ECV)"),
    ("ENHANCEMENT TARDIVO (SEDE, PATTERN, ESTENSIONE)", "LATE ENHANCEMENT (SITE, PATTERN, EXTENT)"),
    ("PERICARDIO", "PERICARDIUM"), ("REPERTI EXTRACARDIACI", "EXTRACARDIAC FINDINGS")] + FINE)
modello('eco-collo', 'Ecografia del collo (tiroide)', 'Neck ultrasound (thyroid)', ['Ecografia'], ['Collo'], [
    ("TECNICA", "TECHNIQUE"), CONFR,
    ("TIROIDE (DIMENSIONI ED ECOSTRUTTURA)", "THYROID (SIZE AND ECHOTEXTURE)"),
    ("NODULI (SEDE, DIMENSIONI, TI-RADS)", "NODULES (SITE, SIZE, TI-RADS)"),
    ("PARATIROIDI", "PARATHYROIDS"), ("LINFONODI LATEROCERVICALI", "CERVICAL LYMPH NODES"),
    ("GHIANDOLE SALIVARI", "SALIVARY GLANDS"), CONCL,
    ("RACCOMANDAZIONI (AGOASPIRATO O CONTROLLO)", "RECOMMENDATIONS (FNA OR FOLLOW-UP)")])
modello('ecocardio', 'Ecocardiogramma', 'Echocardiogram', ['Altro', 'Ecocardio'], ['Cuore'], [
    ("FINESTRE E QUALITA'", "WINDOWS AND QUALITY"), CONFR,
    ("VENTRICOLO SINISTRO (DIMENSIONI, FE)", "LEFT VENTRICLE (SIZE, EF)"),
    ("CINETICA SEGMENTARIA", "REGIONAL WALL MOTION"), ("FUNZIONE DIASTOLICA", "DIASTOLIC FUNCTION"),
    ("VENTRICOLO DESTRO", "RIGHT VENTRICLE"), ("ATRI", "ATRIA"), ("VALVOLE", "VALVES"),
    ("PERICARDIO", "PERICARDIUM"), ("AORTA E VENA CAVA", "AORTA AND INFERIOR VENA CAVA")] + FINE)
modello('anatomia-patologica', 'Anatomia patologica (vetrino)', 'Pathology (slide)', ['Vetrini'], [], [
    ("MATERIALE E DATI CLINICI", "SPECIMEN AND CLINICAL INFORMATION"),
    ("DESCRIZIONE MICROSCOPICA", "MICROSCOPIC DESCRIPTION"), ("ISTOTIPO", "HISTOLOGICAL TYPE"),
    ("GRADO", "GRADE"), ("MITOSI", "MITOSES"),
    ("INVASIONE LINFOVASCOLARE E PERINEURALE", "LYMPHOVASCULAR AND PERINEURAL INVASION"),
    ("MARGINI", "MARGINS"), ("IMMUNOISTOCHIMICA E BIOMARCATORI", "IMMUNOHISTOCHEMISTRY AND BIOMARKERS"),
    ("STADIO PATOLOGICO (PTNM)", "PATHOLOGICAL STAGE (PTNM)"), ("DIAGNOSI", "DIAGNOSIS"),
    ("NOTE E COMMENTI", "NOTES AND COMMENTS")])
modello('rm-generica', 'Schema generico', 'Generic template', [], [], [
    ("TECNICA", "TECHNIQUE"), MDC_SE,
    ("CLASSE DI DOSE (SE RADIAZIONI IONIZZANTI)", "DOSE CLASS (IF IONISING RADIATION)"), CONFR,
    ("REPERTI", "FINDINGS")] + FINE)

TITOLO = re.compile(r"^[A-ZÀÈÉÌÒÙ][A-ZÀÈÉÌÒÙ0-9 ,/'’()\-]{1,60}$")   # come togliModello (api/logica.mjs)
for m in M:
    for it, en in m['sezioni']:
        for t in (it, en):
            assert TITOLO.match(t), f'titolo non valido per togliModello: {m["id"]}: {t}'
nota_it = ("Modelli di referto strutturato per distretto, secondo le linee guida internazionali (ESR, ACR, RSNA e i sistemi RADS) "
           "e della SIRM; i riferimenti di ogni modello sono in riferimenti.html#modello-<id>. I titoli in MAIUSCOLO seguiti da «:» "
           "e i segnaposto «…» non contano nella valutazione automatica del referto.")
nota_en = ("Structured report templates by body region, following international (ESR, ACR, RSNA and the RADS systems) and SIRM "
           "guidelines; the references of each template are in riferimenti.en.html#modello-<id>. Headings in CAPITAL LETTERS "
           "followed by «:» and the «…» placeholders are not counted in the automatic report evaluation.")
def scrivi(percorso, nota, lingua):
    out = {'nota': nota, 'modelli': [{'id': m['id'], 'nome': m['nome'] if lingua == 'it' else m['name'], 'metodiche': m['metodiche'],
           'distretti': m['distretti'], 'fonti': f"/riferimenti.html#modello-{m['id']}",
           'testo': '\n'.join(f"{s[0 if lingua == 'it' else 1]}: …" for s in m['sezioni'])} for m in M]}
    with open(percorso, 'w') as f: json.dump(out, f, ensure_ascii=False, indent=1); f.write('\n')
scrivi(os.path.join(WEB, 'modelli-referto.json'), nota_it, 'it')
scrivi(os.path.join(WEB, 'lingua/en/modelli-referto.json'), nota_en, 'en')
print('modelli', len(M))
