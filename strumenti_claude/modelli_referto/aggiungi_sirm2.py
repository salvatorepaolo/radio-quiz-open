# aggiungi_sirm2.py (18/12/2026): altri due modelli SIRM (pancreas, retto), perché tutti i casi SIRM abbiano il loro modello.
import os
Q = os.path.dirname(os.path.abspath(__file__)); GM = os.path.join(Q, 'genera_modelli.py')
GR = os.path.join(Q, '../riferimenti/genera_riferimenti.py'); EN = os.path.join(Q, '../riferimenti/en.py')
MOD = r'''modello('sirm-pancreas', 'TC e RM stadiazione del carcinoma del pancreas (modello SIRM)', 'CT and MRI staging of pancreatic cancer (SIRM template)', ['TC', 'RM'], ['Pancreas'], [
    ("DATI CLINICI E QUESITO", "CLINICAL DATA AND QUESTION"),
    ("TECNICA (FASE PANCREATICA E PORTALE)", "TECHNIQUE (PANCREATIC AND PORTAL PHASE)"),
    ("MEZZO DI CONTRASTO (TIPO, VOLUME, REAZIONI)", "CONTRAST AGENT (TYPE, VOLUME, REACTIONS)"),
    ("CLASSE DI DOSE (I-IV)", "DOSE CLASS (I-IV)"), ("CONFRONTO", "COMPARISON"),
    ("SEDE E DIMENSIONI DEL TUMORE", "TUMOUR SITE AND SIZE"), ("DENSITA E MARGINI", "DENSITY AND MARGINS"),
    ("DOTTO PANCREATICO E VIE BILIARI", "PANCREATIC DUCT AND BILE DUCTS"),
    ("ARTERIE (TRIPODE, EPATICA, AMS), CONTATTO IN GRADI", "ARTERIES (COELIAC, HEPATIC, SMA), DEGREES OF CONTACT"),
    ("VENE (PORTA, VMS), CONTATTO IN GRADI E TROMBOSI", "VEINS (PORTAL, SMV), DEGREES OF CONTACT, THROMBOSIS"),
    ("VARIANTI ARTERIOSE", "ARTERIAL VARIANTS"), ("LINFONODI", "LYMPH NODES"),
    ("METASTASI (FEGATO, PERITONEO, ALTRE)", "METASTASES (LIVER, PERITONEUM, OTHER)"),
    ("RESECABILITA (RESECABILE, BORDERLINE, AVANZATO)", "RESECTABILITY (RESECTABLE, BORDERLINE, ADVANCED)"),
    ("REPERTI INCIDENTALI", "INCIDENTAL FINDINGS")] + SIRM_FINE, parole=['sirm'])
modello('sirm-retto', 'RM stadiazione e ristadiazione del retto (modello SIRM)', 'MRI staging and restaging of rectal cancer (SIRM template)', ['RM'], ['Pelvi'], [
    ("DATI CLINICI E QUESITO", "CLINICAL DATA AND QUESTION"),
    ("TECNICA (T2 NEI TRE PIANI, DWI)", "TECHNIQUE (T2 IN THREE PLANES, DWI)"),
    ("MEZZO DI CONTRASTO (SE SOMMINISTRATO)", "CONTRAST AGENT (IF GIVEN)"), ("CONFRONTO", "COMPARISON"),
    ("SEDE (DISTANZA DAL MARGINE ANALE E DALLA GIUNZIONE)", "SITE (DISTANCE FROM ANAL VERGE AND JUNCTION)"),
    ("LUNGHEZZA E MORFOLOGIA", "LENGTH AND MORPHOLOGY"), ("RIFLESSIONE PERITONEALE", "PERITONEAL REFLECTION"),
    ("STADIO T (ESTENSIONE EXTRAMURALE IN MM)", "T STAGE (EXTRAMURAL EXTENSION IN MM)"),
    ("FASCIA MESORETTALE (DISTANZA MINIMA)", "MESORECTAL FASCIA (MINIMUM DISTANCE)"),
    ("INVASIONE VENOSA EXTRAMURALE (EMVI)", "EXTRAMURAL VENOUS INVASION (EMVI)"),
    ("COMPLESSO SFINTERIALE (TUMORI BASSI)", "SPHINCTER COMPLEX (LOW TUMOURS)"),
    ("LINFONODI MESORETTALI E LATERALI", "MESORECTAL AND LATERAL LYMPH NODES"), ("DEPOSITI TUMORALI", "TUMOUR DEPOSITS"),
    ("RISTADIAZIONE (MRTRG, DWI), SE DOPO TERAPIA", "RESTAGING (MRTRG, DWI), IF AFTER THERAPY")] + SIRM_FINE, parole=['sirm'])
'''
s = open(GM).read()
if "modello('sirm-pancreas'" not in s:
    k = s.index("# parole chiave dei modelli generali"); s = s[:k] + MOD + '\n' + s[k:]; open(GM, 'w').write(s); print('modelli aggiunti')
REF = r'''  ('modello-sirm-pancreas', 'Modello: TC e RM del carcinoma del pancreas (SIRM)', 'Stesse sezioni del referto strutturato SIRM della stadiazione dell\'adenocarcinoma del pancreas: tumore, dotti, contatto in gradi con arterie e vene, varianti, linfonodi, metastasi, resecabilità e conclusioni.',
   [R('Granata V. et al. Structured reporting of computed tomography and magnetic resonance in the staging of pancreatic adenocarcinoma: a Delphi consensus proposal (SIRM). Diagnostics 2021;11(11):2033.', '10.3390/diagnostics11112033'), R('Al-Hawary M.M. et al. Pancreatic ductal adenocarcinoma radiology reporting template: consensus statement of the Society of Abdominal Radiology and the American Pancreatic Association. Radiology 2014;270(1):248-260.', '10.1148/radiol.13131184')]),
  ('modello-sirm-retto', 'Modello: RM del retto (SIRM)', 'Stesse sezioni del referto strutturato SIRM della stadiazione e ristadiazione del carcinoma del retto: sede, lunghezza, riflessione peritoneale, T in mm, fascia mesorettale, EMVI, sfinteri, linfonodi, depositi, ristadiazione e conclusioni.',
   [R('Granata V. et al. Structured reporting of rectal cancer staging and restaging: a consensus proposal (SIRM). Cancers 2021;13(9):2135.', '10.3390/cancers13092135'), R('Beets-Tan R.G.H. et al. Magnetic resonance imaging for clinical management of rectal cancer: updated recommendations from the 2016 European Society of Gastrointestinal and Abdominal Radiology (ESGAR) consensus meeting. Eur Radiol 2018;28(4):1465-1475.', '10.1007/s00330-017-5026-2')]),
'''
s = open(GR).read()
if "modello-sirm-pancreas" not in s:
    k = s.index("  ('modello-tc-addome-acuto'"); s = s[:k] + REF + s[k:]; open(GR, 'w').write(s); print('riferimenti aggiunti')
VEN = r''' 'modello-sirm-pancreas': ('Template: CT and MRI of pancreatic cancer (SIRM)', 'Same sections as the SIRM structured report for pancreatic adenocarcinoma staging: tumour, ducts, degrees of contact with arteries and veins, variants, nodes, metastases, resectability and conclusions.'),
 'modello-sirm-retto': ('Template: Rectal MRI (SIRM)', 'Same sections as the SIRM structured report for rectal cancer staging and restaging: site, length, peritoneal reflection, T in mm, mesorectal fascia, EMVI, sphincters, nodes, deposits, restaging and conclusions.'),
'''
s = open(EN).read()
if "modello-sirm-pancreas" not in s:
    k = s.index(" 'modello-tc-trauma':"); s = s[:k] + VEN + s[k:]; open(EN, 'w').write(s); print('inglese aggiunto')
