# genera web/modelli-referto.json e web/lingua/en/modelli-referto.json (6/12/2026)
# Modelli di referto strutturato secondo le linee guida internazionali e SIRM:
#  - struttura del referto: ESR 2011 (good practice), ESR 2018 e 2023 (structured reporting), ACR 2020 (communication),
#    SIRM (atto medico radiologico 2024, modelli strutturati Delphi);
#  - classe di dose nel referto degli esami con radiazioni ionizzanti: D.Lgs. 101/2020 art. 161 c. 5,
#    raccomandazioni intersocietarie AIFM-AIMN-AINR-SIRM 2020;
#  - categorie e lessico dei sistemi RADS e delle linee guida di distretto (Fleischner, Lung-RADS, LI-RADS, Bosniak,
#    PI-RADS, BI-RADS v2025 (ACR, 2025), TI-RADS, O-RADS, FIGO, Lugano, SCMR...).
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
def modello(id_, nome, name, metodiche, distretti, sezioni, parole=()):
    # parole: chiavi per l'assegnazione automatica del modello (titolo, quesito, descrizione DICOM; minuscole, senza accenti)
    # modelli specifici (parole date qui): le loro parole pesano tre volte quelle dei modelli generali di distretto
    M.append(dict(id=id_, nome=nome, name=name, metodiche=metodiche, distretti=distretti, sezioni=sezioni, parole=list(parole), specifico=bool(parole)))

modello('tc-torace', 'TC torace', 'Chest CT', ['TC'], ['Torace'], [
    ("TECNICA", "TECHNIQUE"), MDC, DOSE, CONFR,
    ("PARENCHIMA POLMONARE", "LUNG PARENCHYMA"),
    ("NODULI (SEDE, DIAMETRO MEDIO, TIPO, FLEISCHNER O LUNG-RADS)", "NODULES (SITE, MEAN DIAMETER, TYPE, FLEISCHNER OR LUNG-RADS)"),
    ("VIE AEREE", "AIRWAYS"), ("PLEURA", "PLEURA"),
    ("MEDIASTINO E ILI (LINFONODI, ASSE CORTO, NODE-RADS)", "MEDIASTINUM AND HILA (NODES, SHORT AXIS, NODE-RADS)"),
    ("CUORE E GRANDI VASI", "HEART AND GREAT VESSELS"), ("PARETE TORACICA E OSSA", "CHEST WALL AND BONES"),
    ("ADDOME SUPERIORE INCLUSO", "INCLUDED UPPER ABDOMEN"), INCID, RECIST] + FINE)
modello('tc-addome', 'TC addome e pelvi', 'Abdomen and pelvis CT', ['TC'], ['Addome', 'Fegato', 'Rene', 'Pancreas', 'Stomaco', 'Surrene', 'Pelvi'], [
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), MDC, DOSE, CONFR,
    ("FEGATO (LI-RADS SE A RISCHIO DI HCC)", "LIVER (LI-RADS IF AT RISK OF HCC)"),
    ("VIE BILIARI E COLECISTI", "BILIARY TREE AND GALLBLADDER"), ("PANCREAS", "PANCREAS"), ("MILZA", "SPLEEN"),
    ("SURRENI", "ADRENALS"), ("RENI E VIE URINARIE (BOSNIAK PER LE CISTI)", "KIDNEYS AND URINARY TRACT (BOSNIAK FOR CYSTS)"),
    ("STOMACO E INTESTINO", "STOMACH AND BOWEL"), ("LINFONODI (ASSE CORTO, NODE-RADS 1-5)", "LYMPH NODES (SHORT AXIS, NODE-RADS 1-5)"),
    ("PERITONEO E VERSAMENTO", "PERITONEUM AND FLUID"), ("VASI", "VESSELS"), ("ORGANI PELVICI", "PELVIC ORGANS"),
    ("OSSA E PARETI", "BONES AND WALLS"), ("BASI POLMONARI", "LUNG BASES"), INCID, RECIST] + FINE)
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
    ("CAPSULA E VESCICOLE SEMINALI", "CAPSULE AND SEMINAL VESICLES"), ("LINFONODI (NODE-RADS) E OSSA", "LYMPH NODES (NODE-RADS) AND BONES")] + FINE)
modello('rm-pelvi', 'RM pelvi femminile (cervice, FIGO)', 'Female pelvis MRI (cervix, FIGO)', ['RM'], ['Pelvi'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC_SE, CONFR,
    ("UTERO E CERVICE", "UTERUS AND CERVIX"), ("LESIONE (SEDE E DIMENSIONI)", "LESION (SITE AND SIZE)"),
    ("PARAMETRI", "PARAMETRIA"), ("VAGINA", "VAGINA"), ("VESCICA E RETTO", "BLADDER AND RECTUM"),
    ("URETERI E IDRONEFROSI", "URETERS AND HYDRONEPHROSIS"),
    ("LINFONODI PELVICI E LOMBOAORTICI (NODE-RADS)", "PELVIC AND PARA-AORTIC NODES (NODE-RADS)"),
    ("OVAIE E ANNESSI (O-RADS MRI SE MASSA)", "OVARIES AND ADNEXA (O-RADS MRI IF A MASS)"),
    ("STADIO FIGO 2018", "FIGO 2018 STAGE")] + FINE)
modello('mammografia', 'Mammografia (BI-RADS)', 'Mammography (BI-RADS)', ['Mammografia'], ['Mammella'], [
    ("INDICAZIONE (SCREENING O CLINICA)", "INDICATION (SCREENING OR DIAGNOSTIC)"),
    ("TECNICA E PROIEZIONI", "TECHNIQUE AND VIEWS"), DOSE, CONFR,
    ("COMPOSIZIONE DELLA MAMMELLA (A-D)", "BREAST COMPOSITION (A-D)"),
    ("MAMMELLA DESTRA", "RIGHT BREAST"), ("MAMMELLA SINISTRA", "LEFT BREAST"),
    ("CALCIFICAZIONI (MORFOLOGIA E DISTRIBUZIONE)", "CALCIFICATIONS (MORPHOLOGY AND DISTRIBUTION)"),
    ("REPERTI SECONDARI (DISTORSIONE, CUTE, CAPEZZOLO)", "SECONDARY FINDINGS (DISTORTION, SKIN, NIPPLE)"),
    ("LINFONODI (INTRAMAMMARI E ASCELLARI)", "LYMPH NODES (INTRAMAMMARY AND AXILLARY)"),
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
    ("LINFONODI (ASSE CORTO, NODE-RADS 1-5)", "LYMPH NODES (SHORT AXIS, NODE-RADS 1-5)"), ("VASI", "VESSELS"), ("LIQUIDO LIBERO", "FREE FLUID"), INCID] + FINE)
modello('rm-mammella', 'RM mammella (BI-RADS)', 'Breast MRI (BI-RADS)', ['RM'], ['Mammella'], [
    ("INDICAZIONE", "INDICATION"), ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC, CONFR,
    ("TESSUTO FIBROGHIANDOLARE (A-D) ED ENHANCEMENT DI FONDO", "FIBROGLANDULAR TISSUE (A-D) AND BACKGROUND ENHANCEMENT"),
    ("MAMMELLA DESTRA", "RIGHT BREAST"), ("MAMMELLA SINISTRA", "LEFT BREAST"),
    ("SEGNALE T2 (IPERINTENSO / NON IPERINTENSO)", "T2 SIGNAL (HYPERINTENSE / NOT HYPERINTENSE)"),
    ("DIFFUSIONE (DWI), SE ACQUISITA", "DIFFUSION (DWI), IF ACQUIRED"),
    ("CINETICA DELL'ENHANCEMENT (FASE PRECOCE E TARDIVA)", "ENHANCEMENT KINETICS (EARLY AND DELAYED PHASE)"),
    ("LINFONODI (INTRAMAMMARI E ASCELLARI)", "LYMPH NODES (INTRAMAMMARY AND AXILLARY)"),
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

# ---- 16/12/2026: nuovi modelli (urgenze, oncologia addominale, cardiovascolare ed ecografia, muscolo-scheletrico e rachide)
NODI = ("LINFONODI (ASSE CORTO, NODE-RADS 1-5)", "LYMPH NODES (SHORT AXIS, NODE-RADS 1-5)")
# urgenze
modello('tc-embolia', 'Angio-TC polmonare (embolia)', 'CT pulmonary angiography (embolism)', ['TC'], ['Torace'], [
    ("TECNICA (FASE ARTERIOSA POLMONARE)", "TECHNIQUE (PULMONARY ARTERIAL PHASE)"), MDC, DOSE, CONFR,
    ("QUALITA' DELL'OPACIZZAZIONE (HU NEL TRONCO POLMONARE)", "OPACIFICATION QUALITY (HU IN THE PULMONARY TRUNK)"),
    ("TROMBI (CENTRALI, LOBARI, SEGMENTARI, SUBSEGMENTARI)", "THROMBI (CENTRAL, LOBAR, SEGMENTAL, SUBSEGMENTAL)"),
    ("CARICO TROMBOTICO", "CLOT BURDEN"),
    ("VENTRICOLO DESTRO (RAPPORTO VD/VS)", "RIGHT VENTRICLE (RV/LV RATIO)"),
    ("SETTO E REFLUSSO IN VENA CAVA INFERIORE", "SEPTUM AND REFLUX INTO THE INFERIOR VENA CAVA"),
    ("PARENCHIMA POLMONARE (INFARTI, ADDENSAMENTI)", "LUNG PARENCHYMA (INFARCTS, CONSOLIDATION)"),
    ("PLEURA E PERICARDIO", "PLEURA AND PERICARDIUM"), ("MEDIASTINO E ALTRI REPERTI", "MEDIASTINUM AND OTHER FINDINGS"), INCID] + FINE,
    parole=['embolia', 'embolism', 'tep ', 'tromboembol', 'arterie polmonari', 'arteria polmonare', 'pulmonary embol', 'ctpa', 'angio-tc polmon', 'angiotc polmon'])
modello('tc-aorta', 'Angio-TC aorta', 'CT angiography of the aorta', ['TC'], ['Torace', 'Addome', 'Vasi'], [
    ("TECNICA (BASALE, ARTERIOSA, TARDIVA, GATING ECG)", "TECHNIQUE (UNENHANCED, ARTERIAL, DELAYED, ECG GATING)"), MDC, DOSE, CONFR,
    ("DIAMETRI AORTICI (SEDI STANDARD, PIANO PERPENDICOLARE)", "AORTIC DIAMETERS (STANDARD LEVELS, PERPENDICULAR PLANE)"),
    ("SINDROME AORTICA ACUTA (DISSEZIONE, EMATOMA, ULCERA)", "ACUTE AORTIC SYNDROME (DISSECTION, HAEMATOMA, ULCER)"),
    ("CLASSIFICAZIONE (STANFORD, TEM EACTS/STS)", "CLASSIFICATION (STANFORD, EACTS/STS TEM)"),
    ("PORTA DI INGRESSO, LUME VERO E LUME FALSO", "ENTRY TEAR, TRUE AND FALSE LUMEN"),
    ("ESTENSIONE E COINVOLGIMENTO DEI RAMI", "EXTENT AND BRANCH INVOLVEMENT"),
    ("MALPERFUSIONE D'ORGANO", "ORGAN MALPERFUSION"),
    ("ANEURISMA (SEDE, DIAMETRO MASSIMO, TROMBO)", "ANEURYSM (SITE, MAXIMUM DIAMETER, THROMBUS)"),
    ("SEGNI DI ROTTURA O DI ROTTURA IMMINENTE", "SIGNS OF RUPTURE OR IMPENDING RUPTURE"),
    ("PERICARDIO, PLEURA E MEDIASTINO", "PERICARDIUM, PLEURA AND MEDIASTINUM"), INCID] + FINE,
    parole=['aort', 'dissezione aortica', 'aorta addominale', 'aorta toracica', 'aneurisma aortico', "aneurisma dell'aorta", 'ematoma intramural', 'ulcera penetrante', 'sindrome aortica', 'aortic', 'dolore toracico trafittivo'])
modello('tc-trauma', 'TC politrauma (total body)', 'Polytrauma CT (whole body)', ['TC'], ['Torace', 'Addome', 'Encefalo', 'Rachide', 'Pelvi'], [
    ("TECNICA (PROTOCOLLO E FASI)", "TECHNIQUE (PROTOCOL AND PHASES)"), MDC, DOSE,
    ("ENCEFALO E TECA CRANICA", "BRAIN AND SKULL"), ("MASSICCIO FACCIALE", "FACIAL BONES"), ("RACHIDE CERVICALE", "CERVICAL SPINE"),
    ("TORACE (PNEUMOTORACE, EMOTORACE, CONTUSIONI)", "CHEST (PNEUMOTHORAX, HAEMOTHORAX, CONTUSIONS)"),
    ("MEDIASTINO E AORTA", "MEDIASTINUM AND AORTA"),
    ("FEGATO (GRADO AAST)", "LIVER (AAST GRADE)"), ("MILZA (GRADO AAST)", "SPLEEN (AAST GRADE)"),
    ("RENI E SURRENI (GRADO AAST)", "KIDNEYS AND ADRENALS (AAST GRADE)"), ("PANCREAS E DUODENO", "PANCREAS AND DUODENUM"),
    ("INTESTINO E MESENTERE", "BOWEL AND MESENTERY"), ("VESCICA E URETRA", "BLADDER AND URETHRA"),
    ("EMOPERITONEO E SANGUINAMENTO ATTIVO", "HAEMOPERITONEUM AND ACTIVE BLEEDING"),
    ("RACHIDE TORACO-LOMBARE", "THORACOLUMBAR SPINE"), ("BACINO", "PELVIC RING"),
    ("DISPOSITIVI (TUBI, CATETERI, DRENAGGI)", "DEVICES (TUBES, CATHETERS, DRAINS)"), INCID] + FINE,
    parole=['politrauma', 'polytrauma', 'incidente strad', 'trauma maggiore', 'trauma grave', 'total body', 'whole-body', 'whole body', 'investito', 'precipitat'])
modello('tc-addome-acuto', 'TC addome acuto', 'Acute abdomen CT', ['TC'], ['Addome', 'Pelvi'], [
    ("TECNICA E FASI", "TECHNIQUE AND PHASES"), MDC_SE, DOSE, CONFR,
    ("ARIA LIBERA E PERFORAZIONE", "FREE AIR AND PERFORATION"),
    ("OCCLUSIONE (SEDE, PUNTO DI TRANSIZIONE, SOFFERENZA)", "OBSTRUCTION (SITE, TRANSITION POINT, ISCHAEMIA)"),
    ("APPENDICE", "APPENDIX"), ("COLON E DIVERTICOLI (CLASSE WSES)", "COLON AND DIVERTICULA (WSES CLASS)"),
    ("VIE BILIARI E COLECISTI", "BILIARY TREE AND GALLBLADDER"),
    ("PANCREAS (ATLANTA SE PANCREATITE)", "PANCREAS (ATLANTA IF PANCREATITIS)"),
    ("RENI E VIE URINARIE (CALCOLI, DILATAZIONE)", "KIDNEYS AND URINARY TRACT (STONES, DILATATION)"),
    ("VASI MESENTERICI E PARETE INTESTINALE", "MESENTERIC VESSELS AND BOWEL WALL"),
    ("LIQUIDO LIBERO E RACCOLTE", "FREE FLUID AND COLLECTIONS"), ("ORGANI PELVICI", "PELVIC ORGANS"),
    ("BASI POLMONARI", "LUNG BASES"), INCID] + FINE,
    parole=['addome acuto', 'appendic', 'occlusione intestinal', 'occlusione del tenue', 'perforaz', 'diverticolit', 'colica', 'pneumoperitoneo', 'ischemia mesenter',
            'dolore addominale', 'fossa iliaca', 'peritonit', 'acute abdomen', 'calcol', 'litiasi', 'idronefrosi', 'pancreatite', 'colecistit', 'subocclus', 'alvo chiuso', 'vomito'])
# oncologia e addome
modello('rm-retto', 'RM retto (stadiazione ESGAR)', 'Rectal MRI (ESGAR staging)', ['RM'], ['Pelvi', 'Retto', 'Addome'], [
    ("TECNICA (T2 AD ALTA RISOLUZIONE, DWI)", "TECHNIQUE (HIGH-RESOLUTION T2, DWI)"), MDC_SE, CONFR,
    ("SEDE (DISTANZA DAL MARGINE ANALE)", "LOCATION (DISTANCE FROM THE ANAL VERGE)"),
    ("MORFOLOGIA ED ESTENSIONE IN LUNGHEZZA", "MORPHOLOGY AND LENGTH"),
    ("STADIO T (T3 CON SOTTOSTADIO IN MM)", "T STAGE (T3 WITH SUBSTAGE IN MM)"),
    ("FASCIA MESORETTALE (MRF, DISTANZA MINIMA)", "MESORECTAL FASCIA (MRF, MINIMUM DISTANCE)"),
    ("INVASIONE VASCOLARE EXTRAMURALE (EMVI)", "EXTRAMURAL VASCULAR INVASION (EMVI)"),
    ("COMPLESSO SFINTERIALE (TUMORI BASSI)", "SPHINCTER COMPLEX (LOW TUMOURS)"),
    ("LINFONODI MESORETTALI E LATERALI (NODE-RADS)", "MESORECTAL AND LATERAL NODES (NODE-RADS)"),
    ("DEPOSITI TUMORALI", "TUMOUR DEPOSITS"),
    ("RISTADIAZIONE (MRTRG, DWI), SE DOPO TERAPIA", "RESTAGING (MRTRG, DWI), IF AFTER THERAPY")] + FINE,
    parole=['retto', 'rettal', 'rectal', 'rectum', 'mesorett'])
modello('tc-pancreas', 'TC pancreas (resecabilità)', 'Pancreas CT (resectability)', ['TC'], ['Pancreas'], [
    ("TECNICA (FASE PANCREATICA E PORTALE)", "TECHNIQUE (PANCREATIC AND PORTAL VENOUS PHASE)"), MDC, DOSE, CONFR,
    ("TUMORE (SEDE, DIMENSIONI, ATTENUAZIONE)", "TUMOUR (SITE, SIZE, ATTENUATION)"),
    ("DOTTO PANCREATICO E VIA BILIARE", "PANCREATIC DUCT AND BILE DUCT"),
    ("ARTERIA MESENTERICA SUPERIORE (CONTATTO IN GRADI)", "SUPERIOR MESENTERIC ARTERY (CONTACT IN DEGREES)"),
    ("TRIPODE CELIACO E ARTERIA EPATICA COMUNE", "COELIAC AXIS AND COMMON HEPATIC ARTERY"),
    ("VARIANTI ARTERIOSE", "ARTERIAL VARIANTS"),
    ("VENA PORTA E VENA MESENTERICA SUPERIORE", "PORTAL VEIN AND SUPERIOR MESENTERIC VEIN"), NODI,
    ("METASTASI (FEGATO, PERITONEO, ALTRE SEDI)", "METASTASES (LIVER, PERITONEUM, OTHER SITES)"),
    ("CATEGORIA DI RESECABILITA' (NCCN)", "RESECTABILITY CATEGORY (NCCN)"), INCID] + FINE,
    parole=['adenocarcinoma pancrea', 'neoplasia pancrea', 'massa pancrea', 'tumore pancrea', 'resecab', 'pancreatic cancer', 'pancreatic mass', 'testa del pancreas', 'carcinoma pancrea'])
modello('cisti-pancreas', 'Cisti pancreatiche (Fukuoka, linee guida europee)', 'Pancreatic cysts (Fukuoka, European guidelines)', ['TC', 'RM'], ['Pancreas'], [
    ("TECNICA E SEQUENZE (MRCP)", "TECHNIQUE AND SEQUENCES (MRCP)"), MDC_SE,
    ("CLASSE DI DOSE (SE TC)", "DOSE CLASS (IF CT)"), CONFR,
    ("CISTI (NUMERO, SEDE, DIMENSIONE MASSIMA)", "CYSTS (NUMBER, SITE, MAXIMUM SIZE)"),
    ("COMUNICAZIONE CON IL DOTTO", "COMMUNICATION WITH THE DUCT"),
    ("DOTTO PANCREATICO PRINCIPALE (CALIBRO)", "MAIN PANCREATIC DUCT (CALIBRE)"),
    ("PARETI E SETTI (ISPESSIMENTO, ENHANCEMENT)", "WALLS AND SEPTA (THICKENING, ENHANCEMENT)"),
    ("NODULI MURALI (DIMENSIONI, ENHANCEMENT)", "MURAL NODULES (SIZE, ENHANCEMENT)"),
    ("CRESCITA NEL TEMPO (MM ALL'ANNO)", "GROWTH OVER TIME (MM PER YEAR)"),
    ("STIGMATE AD ALTO RISCHIO", "HIGH-RISK STIGMATA"), ("CARATTERISTICHE PREOCCUPANTI", "WORRISOME FEATURES"),
    ("LINFONODI E ALTRI REPERTI", "LYMPH NODES AND OTHER FINDINGS"), CONCL,
    ("RACCOMANDAZIONI (SORVEGLIANZA O ECOENDOSCOPIA)", "RECOMMENDATIONS (SURVEILLANCE OR EUS)")],
    parole=['cisti pancrea', 'ipmn', 'cistica del pancreas', 'cystic', 'pancreatic cyst', 'neoplasia cistica', 'cisti del pancreas'])
# cardiovascolare ed ecografia
modello('tc-coronarie', 'TC coronarica (CAD-RADS 2.0)', 'Coronary CT angiography (CAD-RADS 2.0)', ['TC'], ['Cuore'], [
    ("TECNICA (GATING, FREQUENZA, NITRATI)", "TECHNIQUE (GATING, HEART RATE, NITRATES)"), MDC, DOSE,
    ("QUALITA' DELL'ESAME", "IMAGE QUALITY"), CONFR, ("CALCIO CORONARICO (AGATSTON, CAC-DRS)", "CORONARY CALCIUM (AGATSTON, CAC-DRS)"),
    ("DOMINANZA", "DOMINANCE"), ("TRONCO COMUNE", "LEFT MAIN"), ("DISCENDENTE ANTERIORE E DIAGONALI", "LEFT ANTERIOR DESCENDING AND DIAGONALS"),
    ("CIRCONFLESSA E MARGINALI", "CIRCUMFLEX AND OBTUSE MARGINALS"), ("CORONARIA DESTRA", "RIGHT CORONARY ARTERY"),
    ("PLACCHE (COMPOSIZIONE, CARATTERI AD ALTO RISCHIO)", "PLAQUES (COMPOSITION, HIGH-RISK FEATURES)"),
    ("CATEGORIA CAD-RADS (0-5)", "CAD-RADS CATEGORY (0-5)"), ("CARICO DI PLACCA (P1-P4)", "PLAQUE BURDEN (P1-P4)"),
    ("MODIFICATORI (N, HRP, I, S, G, E)", "MODIFIERS (N, HRP, I, S, G, E)"),
    ("REPERTI EXTRACARDIACI", "EXTRACARDIAC FINDINGS"), CONCL, RACC],
    parole=['coronar', 'cad-rads', 'calcium score', 'calcio coronar', 'ccta', 'cardio-tc', 'cardio tc', 'angio-tc cuore', 'cuore'])
modello('eco-tsa', 'Ecocolordoppler dei tronchi sovraortici', 'Carotid and vertebral duplex ultrasound', ['Ecografia'], ['Collo', 'Vasi'], [
    ("TECNICA (SONDA E DOPPLER)", "TECHNIQUE (PROBE AND DOPPLER)"), CONFR,
    ("CAROTIDE COMUNE DESTRA", "RIGHT COMMON CAROTID"), ("BIFORCAZIONE E CAROTIDE INTERNA DESTRA", "RIGHT BIFURCATION AND INTERNAL CAROTID"),
    ("CAROTIDE ESTERNA DESTRA", "RIGHT EXTERNAL CAROTID"), ("CAROTIDE COMUNE SINISTRA", "LEFT COMMON CAROTID"),
    ("BIFORCAZIONE E CAROTIDE INTERNA SINISTRA", "LEFT BIFURCATION AND INTERNAL CAROTID"), ("CAROTIDE ESTERNA SINISTRA", "LEFT EXTERNAL CAROTID"),
    ("PLACCHE (SEDE, MORFOLOGIA, SUPERFICIE)", "PLAQUES (SITE, MORPHOLOGY, SURFACE)"),
    ("VELOCITA' (PSV, EDV, RAPPORTO ICA/CCA)", "VELOCITIES (PSV, EDV, ICA/CCA RATIO)"),
    ("GRADO DI STENOSI (CRITERI SRU, NASCET)", "DEGREE OF STENOSIS (SRU CRITERIA, NASCET)"),
    ("ARTERIE VERTEBRALI (DIREZIONE DEL FLUSSO)", "VERTEBRAL ARTERIES (FLOW DIRECTION)"), ("SUCCLAVIE", "SUBCLAVIAN ARTERIES")] + FINE,
    parole=['carotid', 'tronchi sovraortici', 'tsa', 'vasi del collo', 'vertebral', 'stenosi carot', 'doppler collo', 'carotid'])
modello('eco-venosa', 'Ecocolordoppler venoso degli arti inferiori', 'Lower limb venous duplex ultrasound', ['Ecografia'], ['Vasi', 'Arti', 'Muscolo-scheletrico'], [
    ("TECNICA (COMPRESSIONE E DOPPLER)", "TECHNIQUE (COMPRESSION AND DOPPLER)"), ("LATO ESAMINATO", "SIDE EXAMINED"), CONFR,
    ("VENA FEMORALE COMUNE", "COMMON FEMORAL VEIN"), ("VENA FEMORALE", "FEMORAL VEIN"),
    ("VENA FEMORALE PROFONDA (TRATTO PROSSIMALE)", "DEEP FEMORAL VEIN (PROXIMAL SEGMENT)"), ("VENA POPLITEA", "POPLITEAL VEIN"),
    ("VENE DI GAMBA (TIBIALI, PERONIERE, MUSCOLARI)", "CALF VEINS (TIBIAL, PERONEAL, MUSCULAR)"),
    ("VENE SUPERFICIALI (GRANDE E PICCOLA SAFENA)", "SUPERFICIAL VEINS (GREAT AND SMALL SAPHENOUS)"),
    ("TROMBO (ESTENSIONE, ACUTO O CRONICO)", "THROMBUS (EXTENT, ACUTE OR CHRONIC)"),
    ("REPERTI ASSOCIATI (CISTI DI BAKER, EDEMA)", "ASSOCIATED FINDINGS (BAKER CYST, OEDEMA)")] + FINE,
    parole=['tvp', 'trombosi venosa', 'venos', 'dvt', 'deep vein', 'safena', 'femorale comune', 'arto inferiore'])
modello('eco-pelvi', 'Ecografia pelvica (annessi, O-RADS US)', 'Pelvic ultrasound (adnexa, O-RADS US)', ['Ecografia'], ['Pelvi'], [
    ("TECNICA (TRANSADDOMINALE, TRANSVAGINALE)", "TECHNIQUE (TRANSABDOMINAL, TRANSVAGINAL)"),
    ("STATO MENOPAUSALE E FASE DEL CICLO", "MENOPAUSAL STATUS AND CYCLE PHASE"), CONFR,
    ("UTERO (DIMENSIONI, MIOMETRIO)", "UTERUS (SIZE, MYOMETRIUM)"), ("ENDOMETRIO (SPESSORE)", "ENDOMETRIUM (THICKNESS)"),
    ("OVAIO DESTRO", "RIGHT OVARY"), ("OVAIO SINISTRO", "LEFT OVARY"),
    ("LESIONE ANNESSIALE (LESSICO O-RADS, DIMENSIONI)", "ADNEXAL LESION (O-RADS LEXICON, SIZE)"),
    ("COMPONENTE SOLIDA E VASCOLARIZZAZIONE (COLOR SCORE)", "SOLID COMPONENT AND VASCULARITY (COLOR SCORE)"),
    ("CATEGORIA O-RADS US", "O-RADS US CATEGORY"), ("LIQUIDO NEL DOUGLAS", "POUCH OF DOUGLAS FLUID"), CONCL,
    ("RACCOMANDAZIONI (GESTIONE SECONDO O-RADS)", "RECOMMENDATIONS (O-RADS MANAGEMENT)")],
    parole=['ovai', 'annes', 'pelvic', 'transvagin', 'adnex', 'cisti ovar', 'utero', 'endometri', 'ginecolog'])
# 29/12/2026: ostetrica (ISUOG), coronarografia (ACC/AHA/SCAI 2014) e angiografia (SIR)
modello('eco-ostetrica', 'Ecografia ostetrica', 'Obstetric ultrasound', ['Ecografia'], ['Ostetricia'], [
    ("TECNICA (TRANSADDOMINALE, TRANSVAGINALE)", "TECHNIQUE (TRANSABDOMINAL, TRANSVAGINAL)"),
    ("ETA' GESTAZIONALE (DATA E METODO DI DATAZIONE)", "GESTATIONAL AGE (DATE AND DATING METHOD)"), CONFR,
    ("NUMERO DI FETI (CORIONICITA' SE GEMELLARE)", "NUMBER OF FETUSES (CHORIONICITY IF TWINS)"),
    ("VITALITA' (ATTIVITA' CARDIACA)", "VIABILITY (CARDIAC ACTIVITY)"), ("PRESENTAZIONE", "PRESENTATION"),
    ("BIOMETRIA (CRL, OPPURE BPD, HC, AC, FL)", "BIOMETRY (CRL, OR BPD, HC, AC, FL)"),
    ("PESO STIMATO E CENTILE (CURVA USATA)", "ESTIMATED WEIGHT AND CENTILE (CHART USED)"),
    ("ANATOMIA, TESTA ED ENCEFALO", "ANATOMY, HEAD AND BRAIN"), ("ANATOMIA, FACCIA, COLLO E RACHIDE", "ANATOMY, FACE, NECK AND SPINE"),
    ("ANATOMIA, TORACE E CUORE (4 CAMERE, EFFLUSSI)", "ANATOMY, CHEST AND HEART (4 CHAMBERS, OUTFLOWS)"),
    ("ANATOMIA, ADDOME, RENI E VESCICA", "ANATOMY, ABDOMEN, KIDNEYS AND BLADDER"), ("ANATOMIA, ARTI", "ANATOMY, LIMBS"),
    ("PLACENTA (SEDE, DISTANZA DALL'ORIFIZIO INTERNO)", "PLACENTA (SITE, DISTANCE FROM INTERNAL OS)"),
    ("CORDONE OMBELICALE", "UMBILICAL CORD"), ("LIQUIDO AMNIOTICO", "AMNIOTIC FLUID"),
    ("CERVICE UTERINA (LUNGHEZZA, SE MISURATA)", "CERVIX (LENGTH, IF MEASURED)"),
    ("DOPPLER (SE INDICATO)", "DOPPLER (IF INDICATED)"), ("UTERO E ANNESSI", "UTERUS AND ADNEXA"),
    ("LIMITI DELL'ESAME", "LIMITATIONS OF THE EXAM")] + FINE,
    parole=['ostetric', 'obstetr', 'fetal', 'feto', 'gravidanz', 'pregnan', 'gestazion', 'gestational', 'translucenza nucale'])
DOSE_XA = ("DOSE (KERMA-AREA, KERMA IN ARIA, TEMPO DI SCOPIA)", "DOSE (KERMA-AREA, AIR KERMA, FLUOROSCOPY TIME)")
modello('xa-coronarografia', 'Coronarografia', 'Coronary angiography', ['Angiografia'], ['Cuore'], [
    ("INDICAZIONE (SINTOMI, ECG, TROPONINA)", "INDICATION (SYMPTOMS, ECG, TROPONIN)"), ("ACCESSO VASCOLARE", "VASCULAR ACCESS"),
    ("TECNICA E PROIEZIONI", "TECHNIQUE AND PROJECTIONS"), MDC, DOSE, DOSE_XA, CONFR, ("DOMINANZA", "DOMINANCE"),
    ("TRONCO COMUNE", "LEFT MAIN"), ("DISCENDENTE ANTERIORE E DIAGONALI", "LEFT ANTERIOR DESCENDING AND DIAGONALS"),
    ("CIRCONFLESSA E MARGINALI", "CIRCUMFLEX AND MARGINALS"), ("CORONARIA DESTRA", "RIGHT CORONARY ARTERY"),
    ("STENOSI (SEGMENTO, PERCENTUALE, LUNGHEZZA)", "STENOSIS (SEGMENT, PERCENTAGE, LENGTH)"),
    ("CARATTERI DELLA LESIONE (TROMBO, CALCIO, BIFORCAZIONE)", "LESION FEATURES (THROMBUS, CALCIUM, BIFURCATION)"),
    ("FLUSSO TIMI (0-3) E CIRCOLI COLLATERALI", "TIMI FLOW (0-3) AND COLLATERALS"), ("BYPASS E STENT PRECEDENTI", "PREVIOUS GRAFTS AND STENTS"),
    ("VALUTAZIONE FUNZIONALE O INTRAVASCOLARE, SE ESEGUITA", "FUNCTIONAL OR INTRAVASCULAR ASSESSMENT, IF PERFORMED"),
    ("VENTRICOLOGRAFIA, SE ESEGUITA", "VENTRICULOGRAPHY, IF PERFORMED"), ("PROCEDURA E RISULTATO, SE ESEGUITA", "PROCEDURE AND RESULT, IF PERFORMED"),
    ("COMPLICANZE", "COMPLICATIONS")] + FINE,
    parole=['coronar', 'stemi', 'infarto', 'cateterismo cardiac', 'cardiac cath'])
modello('xa-angiografia', 'Angiografia (periferica, viscerale, cerebrale)', 'Angiography (peripheral, visceral, cerebral)', ['Angiografia'], ['Vasi', 'Arti inferiori', 'Encefalo', 'Addome'], [
    ("INDICAZIONE", "INDICATION"), ("ACCESSO VASCOLARE ED EMOSTASI", "VASCULAR ACCESS AND HAEMOSTASIS"),
    ("CATETERI E VASI ESAMINATI", "CATHETERS AND VESSELS STUDIED"), MDC, DOSE, DOSE_XA, CONFR,
    ("ANATOMIA VASCOLARE E VARIANTI", "VASCULAR ANATOMY AND VARIANTS"),
    ("STENOSI E OCCLUSIONI (SEDE, GRADO, LUNGHEZZA)", "STENOSES AND OCCLUSIONS (SITE, GRADE, LENGTH)"),
    ("ANEURISMI, PSEUDOANEURISMI E DISSEZIONI", "ANEURYSMS, PSEUDOANEURYSMS AND DISSECTIONS"),
    ("STRAVASO DI CONTRASTO", "CONTRAST EXTRAVASATION"), ("FISTOLE E MALFORMAZIONI ARTERO-VENOSE", "ARTERIOVENOUS FISTULAS AND MALFORMATIONS"),
    ("CIRCOLI COLLATERALI E VASI A VALLE", "COLLATERALS AND RUN-OFF VESSELS"), ("FASE PARENCHIMALE E VENOSA", "PARENCHYMAL AND VENOUS PHASE"),
    ("PROCEDURA, MATERIALI E RISULTATO, SE ESEGUITA", "PROCEDURE, DEVICES AND RESULT, IF PERFORMED"),
    ("COMPLICANZE", "COMPLICATIONS")] + FINE,
    parole=['angiograf', 'angiograph', 'arteriograf', 'arteriograph', 'flebograf', 'venograph', 'dsa', 'emboliz'])
modello('eco-mammella', 'Ecografia mammaria (BI-RADS)', 'Breast ultrasound (BI-RADS)', ['Ecografia'], ['Mammella'], [
    ("INDICAZIONE", "INDICATION"), ("TECNICA", "TECHNIQUE"), CONFR,
    ("COMPOSIZIONE ECOGRAFICA DEL TESSUTO", "TISSUE COMPOSITION (ULTRASOUND)"),
    ("MAMMELLA DESTRA", "RIGHT BREAST"), ("MAMMELLA SINISTRA", "LEFT BREAST"),
    ("LESIONE (ORE, DISTANZA DAL CAPEZZOLO, DIMENSIONI)", "LESION (CLOCK FACE, DISTANCE FROM NIPPLE, SIZE)"),
    ("FORMA, ORIENTAMENTO E MARGINI", "SHAPE, ORIENTATION AND MARGIN"), ("ECOGENICITA' E REPERTI POSTERIORI", "ECHO PATTERN AND POSTERIOR FEATURES"),
    ("VASCOLARIZZAZIONE ED ELASTOGRAFIA", "VASCULARITY AND ELASTOGRAPHY"), ("LINFONODI ASCELLARI", "AXILLARY LYMPH NODES"),
    ("BI-RADS DESTRA", "BI-RADS RIGHT"), ("BI-RADS SINISTRA", "BI-RADS LEFT"), CONCL,
    ("RACCOMANDAZIONI (GESTIONE SECONDO BI-RADS)", "RECOMMENDATIONS (BI-RADS MANAGEMENT)")],
    parole=['mamm', 'seno', 'breast', 'ascell'])
# muscolo-scheletrico e rachide
modello('rm-ginocchio', 'RM ginocchio', 'Knee MRI', ['RM'], ['Muscolo-scheletrico', 'Ginocchio'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC_SE, CONFR, ("VERSAMENTO E SINOVIA", "EFFUSION AND SYNOVIUM"),
    ("MENISCO MEDIALE (CORNI, CORPO, RADICE)", "MEDIAL MENISCUS (HORNS, BODY, ROOT)"), ("MENISCO LATERALE (CORNI, CORPO, RADICE)", "LATERAL MENISCUS (HORNS, BODY, ROOT)"),
    ("LEGAMENTO CROCIATO ANTERIORE", "ANTERIOR CRUCIATE LIGAMENT"), ("LEGAMENTO CROCIATO POSTERIORE", "POSTERIOR CRUCIATE LIGAMENT"),
    ("LEGAMENTO COLLATERALE MEDIALE", "MEDIAL COLLATERAL LIGAMENT"), ("ANGOLO POSTERO-LATERALE", "POSTEROLATERAL CORNER"),
    ("APPARATO ESTENSORE E ROTULA", "EXTENSOR MECHANISM AND PATELLA"),
    ("CARTILAGINE (FEMORO-TIBIALE E FEMORO-ROTULEA)", "CARTILAGE (TIBIOFEMORAL AND PATELLOFEMORAL)"),
    ("OSSO SUBCONDRALE ED EDEMA", "SUBCHONDRAL BONE AND OEDEMA"), ("CISTI E PARTI MOLLI", "CYSTS AND SOFT TISSUES")] + FINE,
    parole=['ginocch', 'knee', 'menisc', 'crociat', 'rotul'])
modello('rm-spalla', 'RM spalla', 'Shoulder MRI', ['RM'], ['Muscolo-scheletrico', 'Spalla'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), ("MEZZO DI CONTRASTO (ARTRO-RM SE ESEGUITA)", "CONTRAST AGENT (MR ARTHROGRAPHY IF PERFORMED)"), CONFR,
    ("TENDINE SOVRASPINATO", "SUPRASPINATUS TENDON"), ("TENDINE SOTTOSPINATO", "INFRASPINATUS TENDON"),
    ("TENDINE SOTTOSCAPOLARE", "SUBSCAPULARIS TENDON"), ("PICCOLO ROTONDO", "TERES MINOR"),
    ("CAPO LUNGO DEL BICIPITE E PULEGGIA", "LONG HEAD OF BICEPS AND PULLEY"),
    ("MUSCOLI (ATROFIA E INFILTRAZIONE ADIPOSA)", "MUSCLES (ATROPHY AND FATTY INFILTRATION)"),
    ("LABBRO GLENOIDEO E LEGAMENTI GLENOOMERALI", "GLENOID LABRUM AND GLENOHUMERAL LIGAMENTS"),
    ("CARTILAGINE E OSSO (HILL-SACHS, BANKART OSSEO)", "CARTILAGE AND BONE (HILL-SACHS, BONY BANKART)"),
    ("ARTICOLAZIONE ACROMIOCLAVEARE E ACROMION", "ACROMIOCLAVICULAR JOINT AND ACROMION"),
    ("BORSA SUBACROMIALE E VERSAMENTO", "SUBACROMIAL BURSA AND EFFUSION")] + FINE,
    parole=['spalla', 'shoulder', 'cuffia', 'rotator', 'labbro glen', 'sovraspinat'])
modello('rm-rachide', 'RM rachide', 'Spine MRI', ['RM'], ['Rachide'], [
    ("TECNICA E SEQUENZE", "TECHNIQUE AND SEQUENCES"), MDC_SE, CONFR, ("ALLINEAMENTO", "ALIGNMENT"),
    ("SOMI VERTEBRALI E MIDOLLO OSSEO (MODIC)", "VERTEBRAL BODIES AND MARROW (MODIC)"),
    ("DISCHI PER LIVELLO (NOMENCLATURA NASS 2,0)", "DISCS BY LEVEL (NASS 2,0 NOMENCLATURE)"),
    ("CANALE VERTEBRALE (STENOSI)", "SPINAL CANAL (STENOSIS)"), ("FORAMI DI CONIUGAZIONE E RADICI", "NEURAL FORAMINA AND NERVE ROOTS"),
    ("FACCETTE ARTICOLARI E LEGAMENTI GIALLI", "FACET JOINTS AND LIGAMENTA FLAVA"), ("MIDOLLO SPINALE E CONO", "SPINAL CORD AND CONUS"),
    ("PARTI MOLLI PARAVERTEBRALI", "PARAVERTEBRAL SOFT TISSUES")] + FINE,
    parole=['rachid', 'colonna', 'spine', 'lombar', 'cervical', 'midollo spin', 'ernia', 'lombosacr', 'dorsal'])

# parole chiave dei modelli generali (6/12): servono all'assegnazione automatica quando l'autore non sceglie il modello
PAROLE = {'tc-torace': ['torac', 'polmon', 'chest', 'lung', 'nodul', 'mediastin'], 'tc-addome': ['addom', 'abdom', 'fegat', 'liver', 'rene', 'renal', 'kidney', 'surren', 'milza', 'ematuria', 'sangue nelle urine', 'chemioemboliz'],
  'tc-encefalo': ['encef', 'cranio', 'brain', 'head', 'ictus', 'stroke', 'emorrag', 'cerebr', 'ischemi', 'afasia', 'emiparesi', 'deficit neurolog', 'cefalea'], 'rm-encefalo': ['encef', 'brain', 'cerebr', 'sclerosi multipla', 'demenz', 'glioma'],
  'rm-prostata': ['prostat', 'pi-rads', 'psa'], 'rm-pelvi': ['cervice', 'cervical cancer', 'utero', 'figo', 'endometri', 'pelvi femminile'],
  'mammografia': ['mamm', 'seno', 'breast', 'screening'], 'rx-torace': ['torac', 'chest', 'polmon', 'lung'], 'pet-fdg': ['pet', 'fdg', 'linfom', 'lymphoma'],
  'eco-addome': ['addom', 'abdom', 'fegat', 'colecist', 'rene'], 'rx-msk': ['frattur', 'fracture', 'polso', 'caviglia', 'anca', 'femore', 'ginocch', 'spalla', 'mano', 'piede', 'trauma', 'eta ossea', 'bone age'],
  'rm-msk': ['articol', 'tendin', 'muscol', 'parti molli', 'caviglia', 'anca', 'gomito', 'polso'], 'tc-rachide': ['rachid', 'vertebr', 'spine', 'colonna', 'lombar', 'cervical'],
  'rm-addome': ['fegat', 'liver', 'colangio', 'mrcp', 'pancrea', 'rene', 'renal', 'surren'], 'rm-mammella': ['mamm', 'seno', 'breast'],
  'rm-cuore': ['cuore', 'cardi', 'miocard', 'heart'], 'eco-collo': ['tiroid', 'collo', 'neck', 'thyroid', 'paratiroid'], 'ecocardio': ['ecocard', 'cuore', 'echocard'],
  'anatomia-patologica': ['vetrin', 'istolog', 'slide'], 'rm-generica': []}
for m in M:
    if not m['parole']: m['parole'] = PAROLE.get(m['id'], [])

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

# 16/12/2026: ogni modello porta le sue fonti (testo dei riferimenti di riferimenti.html / .en.html) per il PDF del referto
import html as _h
def fonti_da(percorso):
    try: t = open(percorso, encoding='utf-8').read()
    except FileNotFoundError: return {}
    out = {}
    for m_ in re.finditer(r'<section id="(modello-[^"]+)">.*?<ol>(.*?)</ol></section>', t, re.S):
        out[m_.group(1)[8:]] = [_h.unescape(re.sub(r'<[^>]+>', '', li)).replace(' sito', '').replace(' website', '').strip() for li in re.findall(r'<li>(.*?)</li>', m_.group(2), re.S)]
    return out
FONTI = {'it': fonti_da(os.path.join(WEB, 'riferimenti.html')), 'en': fonti_da(os.path.join(WEB, 'riferimenti.en.html'))}
def scrivi(percorso, nota, lingua):
    out = {'nota': nota, 'modelli': [{'id': m['id'], 'nome': m['nome'] if lingua == 'it' else m['name'], 'metodiche': m['metodiche'],
           'distretti': m['distretti'], 'parole': m['parole'], **({'specifico': True} if m.get('specifico') else {}), 'fonti': f"/riferimenti.html#modello-{m['id']}", 'riferimenti': FONTI[lingua].get(m['id'], []),
           'testo': '\n'.join(f"{s[0 if lingua == 'it' else 1]}: …" for s in m['sezioni'])} for m in M]}
    with open(percorso, 'w') as f: json.dump(out, f, ensure_ascii=False, indent=1); f.write('\n')
scrivi(os.path.join(WEB, 'modelli-referto.json'), nota_it, 'it')
scrivi(os.path.join(WEB, 'lingua/en/modelli-referto.json'), nota_en, 'en')
print('modelli', len(M))
