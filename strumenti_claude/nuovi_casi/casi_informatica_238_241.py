# casi_informatica_238_241.py (11/12/2026): domande su informatica, ricerca e sostenibilità (ESR B-I-16, B-I-18, B-I-19,
# B-II-14), richieste dall'utente: «fai riferimento alla piattaforma ed al visualizzatore dicom». Le immagini sono copie
# (cp -c, APFS) di serie già pubblicate: 238 ← 009 (TC 5 mm), 239 ← 237 (AMOS-MM convertita da NIfTI, CC BY-ND, intera),
# 240 ← 194 (RM Vestibular-Schwannoma-SEG con volto oscurato), 241 ← 236 (TC torace-addome in tre passaggi).
import json, os, shutil, subprocess
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CF = Q + 'casi-free/'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
SEZ = lambda d1, d2: [{'nome': 'Reperti', 'domanda': d1}, {'nome': 'Conclusioni', 'domanda': d2, 'singola': True}]
ESR = R('i', "European Society of Radiology. European Training Curriculum for Radiology, Levels I and II (2025 update).", url='https://www.myesr.org/app/uploads/2025/02/ESR_2025_European_Training_Curriculum_Level_I_II.pdf')
def copia(src, dst):
    if not os.path.exists(CF + dst + '/serie'):
        os.makedirs(CF + dst, exist_ok=True)
        subprocess.run(['cp', '-c', '-R', CF + src + '/serie', CF + dst + '/serie'], check=True)
    shutil.copy(CF + src + '/serie.json', CF + dst + '/serie.json')
def fonte(src):
    f = dict(json.load(open(CF + src + '/caso.json'))['fonte']); return f
NOTA = " Domanda di metodo scritta da Claude l'11/12/2026 su richiesta dell'utente (curriculum ESR: informatica, ricerca, sostenibilità), con immagini già pubblicate in un altro caso. Pubblicata senza la revisione di Solazzo/Aricò."
NOTA_EN = " Method question written by Claude on 11/12/2026 at the user's request (ESR curriculum: informatics, research, sustainability), using images already published in another case. Published without the Solazzo/Aricò review."
CASI = {}

# ---------------------------------------------------------------- 238: strati spessi, MPR, archivio PACS
CASI['caso-tcia-238'] = ('caso-tcia-009', {
 'titolo': 'Il chirurgo chiede una ricostruzione coronale', 'distretto': 'Informatica', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': "Informatica · strati spessi: da strati di 5 mm la coronale e la sagittale sono a gradini; servono ricostruzioni sottili dai dati grezzi, archiviate nel PACS",
 'quesito': 'ricostruzione multiplanare per il chirurgo',
 'anamnesi': "Grande massa del surrene destro. Nel PACS ci sono solo due serie assiali con strati di 5 mm (basale e fase venosa). Il chirurgo chiede immagini coronali e sagittali per vedere i rapporti con fegato, rene e vena cava.",
 'domanda': "Apri la coronale (tasto C), la sagittale (tasto S) e le «Ricostruzioni multiplanari e volume rendering». Che cosa vedi, e che cosa fai?",
 'sezioni': SEZ('Che cosa vedi nelle ricostruzioni?', 'Che cosa fai?'),
 'opzioni': [
  o("Coronale e sagittale sono «a gradini»: i contorni della massa e degli organi sono seghettati e i dettagli piccoli si perdono", True, 'secondario', 0, "Il pixel nel piano assiale è di circa 0,7 mm, ma gli strati sono di 5 mm: ogni voxel è circa 7 volte più alto che largo. Le ricostruzioni non possono avere più dettaglio dei dati di partenza."),
  o("Anche il volume rendering mostra gradini e superfici a scalini", True, 'secondario', 0, "Il volume rendering usa gli stessi voxel dell'MPR: con strati spessi il problema resta."),
  o("Le ricostruzioni sono nitide come l'assiale, perché il visualizzatore interpola i dati", False, 'distrattore', 0, "L'interpolazione ammorbidisce i gradini ma non crea informazione: un dettaglio più piccolo dello strato non si recupera."),
  o("Ingrandendo la coronale o aumentando lo spessore (MIP) si recupera il dettaglio", False, 'distrattore', 0, "Ingrandire mostra meglio i gradini; la MIP somma strati e peggiora ancora la risoluzione lungo l'asse."),
  o("Chiedere subito ai tecnici di ricostruire dai dati grezzi strati sottili (circa 1 mm) e di inviarli al PACS; nel protocollo, stabilire quali ricostruzioni sottili si archiviano sempre", True, 'principale', 1, "I dati grezzi restano sulla console della TC per un tempo limitato, spesso pochi giorni: dopo, l'unica possibilità sarebbe ripetere l'esame. Le serie sottili occupano più spazio, ma sono quelle che servono per MPR, 3D, misure di volume e confronti; quali archiviare è una scelta di protocollo tra radiologi, tecnici e informatici."),
  o("Fare le ricostruzioni dalle serie da 5 mm e mandarle al chirurgo così", False, 'distrattore', 1, "Sono a gradini: il chirurgo potrebbe valutare male i rapporti con la cava. Si chiedono strati sottili."),
  o("Ripetere la TC con strati sottili", False, 'distrattore', 1, "Prima si chiede la ricostruzione dai dati grezzi, che non dà altra dose. Si ripete solo se i dati grezzi non ci sono più."),
 ],
 'spiegazione': "In TC lo spessore dello strato decide quello che si può fare dopo. Un volume acquisito con strati sottili si può ricostruire in qualunque piano; se nel PACS arrivano solo strati di 5 mm, coronale, sagittale e 3D sono a gradini, e misure di volume o confronti nel tempo diventano imprecisi. "
   "La ricostruzione si fa sulla console della TC, partendo dai dati grezzi dell'acquisizione, che restano disponibili per un tempo limitato. Per questo i protocolli devono dire quali serie si archiviano: di solito le assiali spesse per la lettura rapida e le serie sottili (circa 1 mm) per MPR e 3D. "
   "È informatica radiologica: gestione di PACS e archivio, protocolli, spazio occupato, scambio delle serie in DICOM. Nel visualizzatore della piattaforma la coronale (C), la sagittale (S) e l'MPR mostrano subito se la serie è adatta.",
 'regola': "MPR e 3D non sono migliori dei dati di partenza: se servono, si chiedono subito ricostruzioni sottili dai dati grezzi e si archiviano nel PACS.",
 'serie_iniziale': 1, 'riquadri': 2,
 'vista': {'serie': 1, 'idx': 26, 'wc': 40, 'ww': 400, 'zoom': 1, 'panX': 0, 'panY': 0, 'nota': "Strati di 5 mm: prova la coronale (C)"},
 'riferimenti': [R('i', "ACR–AAPM–SIIM Technical Standard for Electronic Practice of Medical Imaging. American College of Radiology.", url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Practice-Parameters-and-Technical-Standards'),
   R('i', "NEMA. DICOM Standard PS3.3: Information Object Definitions (CT Image).", url='https://dicom.nema.org/medical/dicom/current/output/html/part03.html'), ESR],
 'nota_docente': "Immagini del caso 009 (Adrenal-ACC-Ki67-Seg 001), copiate." + NOTA,
}, {
 'titolo': "The surgeon asks for a coronal reconstruction",
 'titolo_interno': "Informatics · thick slices: from 5 mm slices coronal and sagittal images are stair-stepped; thin reconstructions from raw data, archived in PACS, are needed",
 'quesito': "multiplanar reconstruction for the surgeon",
 'anamnesi': "Large right adrenal mass. PACS holds only two axial series with 5 mm slices (unenhanced and venous phase). The surgeon asks for coronal and sagittal images to see the relationship with the liver, kidney and vena cava.",
 'domanda': "Open the coronal (C key), the sagittal (S key) and the “Multiplanar reconstructions and volume rendering”. What do you see, and what do you do?",
 'Che cosa vedi nelle ricostruzioni?': 'What do you see in the reconstructions?', 'Che cosa fai?': 'What do you do?',
 'spiegazione': "In CT the slice thickness decides what can be done afterwards. A volume acquired with thin slices can be reconstructed in any plane; if only 5 mm slices reach PACS, coronal, sagittal and 3D images are stair-stepped, and volume measurements or comparisons over time become imprecise. "
   "Reconstruction is done on the CT console from the raw acquisition data, which remain available for a limited time. That is why protocols must state which series are archived: usually thick axial images for quick reading and thin series (about 1 mm) for MPR and 3D. "
   "This is radiology informatics: PACS and archive management, protocols, storage space, exchange of series in DICOM. In the platform's viewer, coronal (C), sagittal (S) and MPR immediately show whether the series is suitable.",
 'regola': "MPR and 3D are no better than the source data: if needed, ask straight away for thin reconstructions from raw data and archive them in PACS.",
 'vista_nota': "5 mm slices: try the coronal (C)",
 'nota_docente': "Images of case 009 (Adrenal-ACC-Ki67-Seg 001), copied." + NOTA_EN,
 'opzioni': [
  ("Coronal and sagittal images are “stair-stepped”: the outlines of the mass and organs are jagged and small details are lost", "The in-plane pixel is about 0.7 mm, but slices are 5 mm: each voxel is about 7 times taller than it is wide. Reconstructions cannot have more detail than the source data."),
  ("Volume rendering also shows steps and stair-like surfaces", "Volume rendering uses the same voxels as MPR: with thick slices the problem remains."),
  ("The reconstructions are as sharp as the axial images, because the viewer interpolates the data", "Interpolation smooths the steps but creates no information: a detail smaller than the slice cannot be recovered."),
  ("Zooming the coronal or increasing the thickness (MIP) recovers the detail", "Zooming shows the steps better; MIP adds slices together and worsens resolution along the axis even more."),
  ("Ask the technologists straight away to reconstruct thin slices (about 1 mm) from the raw data and send them to PACS; in the protocol, decide which thin reconstructions are always archived", "Raw data stay on the CT console for a limited time, often a few days: afterwards the only option would be to repeat the exam. Thin series take more space, but they are the ones needed for MPR, 3D, volume measurements and comparisons; which ones to archive is a protocol decision between radiologists, technologists and IT."),
  ("Make the reconstructions from the 5 mm series and send them to the surgeon as they are", "They are stair-stepped: the surgeon might misjudge the relationship with the cava. Ask for thin slices."),
  ("Repeat the CT with thin slices", "First ask for a reconstruction from the raw data, which adds no dose. Repeat only if the raw data are no longer available."),
 ]})

# ---------------------------------------------------------------- 239: immagini convertite da NIfTI, ricerca e licenze
CASI['caso-tcia-239'] = ('caso-tcia-237', {
 'titolo': 'Un esame da una collezione di ricerca', 'distretto': 'Informatica', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': "Ricerca · immagini convertite da NIfTI: densità e misure conservate, parametri di acquisizione e identificativi originali persi; licenza CC BY-ND",
 'quesito': 'uso di immagini di una collezione pubblica',
 'anamnesi': "Queste immagini vengono da una collezione pubblica di ricerca (AMOS-MM, Università di Hong Kong), distribuita in formato NIfTI, il formato usato per l'analisi delle immagini e l'intelligenza artificiale. La piattaforma le ha convertite in DICOM per il visualizzatore. Licenza della collezione: CC BY-ND 4.0. Un collega vuole usarle per un lavoro scientifico e per un corso.",
 'domanda': "Misura con la ROI ellittica (E) la densità dell'aorta e del fegato e con il righello (R) un'ansa intestinale. Che cosa ti dice la conversione, e come si possono riusare queste immagini?",
 'sezioni': SEZ("Che cosa resta e che cosa si perde nella conversione?", "Come si possono riusare queste immagini?"),
 'opzioni': [
  o("Densità in HU e misure sono attendibili: la conversione conserva i valori dei pixel, la dimensione del pixel (circa 0,58 mm) e lo spessore dello strato (2 mm)", True, 'secondario', 0, "La ROI sull'aorta in fase venosa e sul fegato dà valori plausibili; il righello misura in millimetri veri. Una conversione fatta bene conserva la geometria e la scala dei valori."),
  o("Si perdono i dati dell'acquisizione: kV, mA, filtro di ricostruzione, dose (CTDI), orari delle fasi e identificativi originali dell'esame", True, 'secondario', 0, "Il NIfTI contiene solo la matrice di valori e la geometria. Senza questi dati non si possono confrontare dose o protocollo, né collegare l'esame all'originale. Il DICOM creato dalla piattaforma lo dichiara: immagine «DERIVED», con la provenienza scritta nell'intestazione."),
  o("La conversione comprime le immagini con perdita e abbassa le densità", False, 'distrattore', 0, "Le densità sono conservate; la piattaforma comprime le immagini senza perdita."),
  o("Per una ricerca o un corso si usano citando la collezione e rispettando la licenza: CC BY-ND permette di condividere le immagini anche in un altro formato, ma non di modificarle (per esempio ritagliarle); non vanno caricate nel PACS come esame di un paziente", True, 'principale', 1, "Il riuso dei dati di ricerca segue i principi FAIR (trovabili, accessibili, interoperabili, riutilizzabili) e la licenza della fonte: attribuzione sempre; con «NC» niente uso commerciale; con «ND» niente opere derivate. Le immagini di una collezione non sono documentazione clinica."),
  o("Essendo pubbliche, si possono usare e modificare liberamente, anche senza citare la fonte", False, 'distrattore', 1, "Pubbliche non vuol dire senza regole: la licenza chiede sempre di citare la fonte, e questa non ammette modifiche."),
  o("Si possono importare nel PACS dell'ospedale come esame di riferimento per i pazienti", False, 'distrattore', 1, "Il PACS contiene la documentazione clinica dei pazienti dell'ospedale; dati di ricerca convertiti non vanno mescolati con quelli."),
 ],
 'spiegazione': "Molte collezioni di ricerca distribuiscono le immagini in NIfTI, un formato semplice per l'analisi e l'intelligenza artificiale: un volume con la sua geometria. La conversione da DICOM a NIfTI, e ritorno, conserva valori e misure se è fatta bene, ma perde quasi tutta l'intestazione: parametri tecnici, dose, orari, identificativi. "
   "Per usare dati di ricerca: si legge la licenza (attribuzione; NC = non commerciale; ND = non modificabile; SA = stessa licenza per le opere derivate), si cita la collezione e il lavoro che la descrive, si dichiarano le trasformazioni fatte. Sono i principi FAIR. "
   "Nella piattaforma la fonte e la licenza di ogni caso compaiono dopo la risposta, e i casi convertiti lo dichiarano.",
 'regola': "Dati di ricerca convertiti: densità e misure sì, parametri di acquisizione no; si citano la fonte e la licenza, e non si mescolano con la documentazione clinica.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 60, 'wc': 40, 'ww': 400, 'zoom': 1, 'panX': 0, 'panY': 0, 'nota': "Misura la densità dell'aorta e del fegato con la ROI (E)"},
 'riferimenti': [R('l', "Wilkinson MD, et al. The FAIR Guiding Principles for scientific data management and stewardship. Sci Data 2016;3:160018.", '10.1038/sdata.2016.18'),
   R('l', "Li X, et al. The first step for neuroimaging data analysis: DICOM to NIfTI conversion. J Neurosci Methods 2016;264:47-56.", '10.1016/j.jneumeth.2016.03.001'),
   R('l', "Clark K, et al. The Cancer Imaging Archive (TCIA): maintaining and operating a public information repository. J Digit Imaging 2013;26:1045-1057.", '10.1007/s10278-013-9622-7'), ESR],
 'nota_docente': "Immagini del caso 237 (AMOS-MM amos_6569, CC BY-ND 4.0, volume intero non modificato), copiate." + NOTA,
}, {
 'titolo': "An exam from a research collection",
 'titolo_interno': "Research · images converted from NIfTI: attenuation and measurements preserved, acquisition parameters and original identifiers lost; CC BY-ND licence",
 'quesito': "use of images from a public collection",
 'anamnesi': "These images come from a public research collection (AMOS-MM, University of Hong Kong), distributed in NIfTI format, the format used for image analysis and artificial intelligence. The platform converted them into DICOM for the viewer. Collection licence: CC BY-ND 4.0. A colleague wants to use them for a scientific paper and a course.",
 'domanda': "Measure the attenuation of the aorta and liver with the elliptical ROI (E) and a bowel loop with the ruler (R). What does the conversion tell you, and how can these images be reused?",
 'Che cosa resta e che cosa si perde nella conversione?': 'What is kept and what is lost in the conversion?', 'Come si possono riusare queste immagini?': 'How can these images be reused?',
 'spiegazione': "Many research collections distribute images in NIfTI, a simple format for analysis and artificial intelligence: a volume with its geometry. Conversion from DICOM to NIfTI and back preserves values and measurements if done properly, but loses almost the whole header: technical parameters, dose, times, identifiers. "
   "To use research data: read the licence (attribution; NC = non-commercial; ND = no derivatives; SA = same licence for derivatives), cite the collection and the paper describing it, declare the transformations made. These are the FAIR principles. "
   "In the platform the source and licence of every case appear after the answer, and converted cases say so.",
 'regola': "Converted research data: attenuation and measurements yes, acquisition parameters no; cite source and licence, and do not mix them with clinical records.",
 'vista_nota': "Measure the attenuation of the aorta and liver with the ROI (E)",
 'nota_docente': "Images of case 237 (AMOS-MM amos_6569, CC BY-ND 4.0, whole volume unmodified), copied." + NOTA_EN,
 'opzioni': [
  ("Attenuation in HU and measurements are reliable: the conversion preserves pixel values, pixel size (about 0.58 mm) and slice thickness (2 mm)", "The ROI on the aorta in the venous phase and on the liver gives plausible values; the ruler measures real millimetres. A proper conversion preserves geometry and value scale."),
  ("Acquisition data are lost: kV, mA, reconstruction kernel, dose (CTDI), phase times and original exam identifiers", "NIfTI contains only the value matrix and the geometry. Without these data dose or protocol cannot be compared, nor the exam linked to the original. The DICOM created by the platform says so: a “DERIVED” image, with the provenance written in the header."),
  ("The conversion compresses images lossily and lowers attenuation values", "Attenuation is preserved; the platform compresses images losslessly."),
  ("For research or a course they are used citing the collection and respecting the licence: CC BY-ND allows sharing the images, also in another format, but not modifying them (for example cropping); they must not be loaded into PACS as a patient's exam", "Reuse of research data follows the FAIR principles (findable, accessible, interoperable, reusable) and the source licence: attribution always; with “NC” no commercial use; with “ND” no derivative works. Images from a collection are not clinical records."),
  ("Being public, they can be used and modified freely, even without citing the source", "Public does not mean without rules: the licence always requires citing the source, and this one does not allow modifications."),
  ("They can be imported into the hospital PACS as a reference exam for patients", "PACS holds the clinical records of the hospital's patients; converted research data must not be mixed with them."),
 ]})

# ---------------------------------------------------------------- 240: volto ricostruibile, anonimizzazione
CASI['caso-tcia-240'] = ('caso-tcia-194', {
 'titolo': 'Perché il volto è stato cancellato?', 'distretto': 'Informatica', 'modalita': 'RM', 'difficolta': 'Base',
 'titolo_interno': "Informatica · volto: RM 3D dell'encefalo con il volto oscurato (occhi, naso, bocca) per l'anonimato; togliere nome e dati dall'intestazione non basta",
 'quesito': 'anonimizzazione di un esame per la didattica',
 'anamnesi': "RM dell'encefalo con sequenze 3D ad alta risoluzione, preparata per la didattica: nell'intestazione non ci sono nome, data di nascita, età né data dell'esame. Guardando le immagini noti qualcosa di strano davanti al cranio.",
 'domanda': "Scorri le immagini assiali fino alle orbite e apri le «Ricostruzioni multiplanari e volume rendering» sulla serie T1 3D. Che cosa è successo al volto, e perché?",
 'sezioni': SEZ('Che cosa vedi davanti al cranio?', 'Perché è stato fatto?'),
 'opzioni': [
  o("Occhi, naso e bocca sono sostituiti da una zona uniforme: il volto è stato oscurato di proposito", True, 'secondario', 0, "Si vede bene nella sagittale e all'altezza delle orbite: i contorni del viso mancano, mentre encefalo, fossa cranica posteriore e condotti uditivi sono intatti."),
  o("Il resto dell'esame è leggibile: l'oscuramento non tocca le strutture che servono alla diagnosi", True, 'secondario', 0, "L'angolo ponto-cerebellare e i nervi dell'orecchio interno si valutano normalmente."),
  o("È un artefatto da movimento del paziente", False, 'distrattore', 0, "Un artefatto da movimento sfuma e ripete i contorni in tutta l'immagine, non sostituisce una regione con un'area uniforme a margini netti."),
  o("Un esame 3D della testa permette di ricostruire il volto e di riconoscere la persona: per condividerlo si toglie il volto oltre a nome, date e codici nell'intestazione, e si controlla il testo impresso nelle immagini", True, 'principale', 1, "È stato dimostrato che programmi di riconoscimento facciale identificano volontari di ricerca dalle ricostruzioni della loro RM. Il regolamento europeo (GDPR) protegge anche i dati che permettono di risalire alla persona indirettamente; lo standard DICOM elenca i campi da togliere (PS3.15, allegato E). Nella piattaforma l'esportazione «esame anonimizzato» annerisce il testo impresso, e chi carica un caso segue una checklist di anonimato."),
  o("Basta togliere nome e codice fiscale dall'intestazione: le immagini da sole non identificano nessuno", False, 'distrattore', 1, "Le immagini possono identificare: il volto ricostruito, il testo impresso, a volte un dispositivo o un tatuaggio."),
  o("Il volto si oscura per ridurre lo spazio occupato nel PACS", False, 'distrattore', 1, "Lo spazio non c'entra: è protezione dei dati. Negli esami clinici nel PACS il volto non si toglie."),
 ],
 'spiegazione': "Anonimizzare un esame per la didattica o la ricerca non vuol dire solo cancellare il nome. Ci sono tre livelli: l'intestazione DICOM (nome, codici, date, struttura, apparecchio), il testo impresso nei pixel (ecografie, catture dello schermo, riepiloghi della dose) e il contenuto dell'immagine stessa. "
   "Con sequenze 3D ad alta risoluzione della testa il volto si ricostruisce in pochi secondi, e un programma di riconoscimento facciale può identificare la persona. Per questo le collezioni pubbliche e questa piattaforma oscurano occhi, naso e bocca (defacing), lasciando intatto l'encefalo. "
   "Nel GDPR i dati sanitari sono categorie particolari: un dato è anonimo solo se non si può più risalire alla persona con mezzi ragionevoli; altrimenti è pseudonimizzato e resta un dato personale.",
 'regola': "Anonimizzare = intestazione + testo impresso + contenuto dell'immagine: negli esami 3D della testa si toglie anche il volto.",
 'serie_iniziale': 0, 'riquadri': 2,
 'vista': {'serie': 0, 'idx': 42, 'zoom': 1.3, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 150, 'y': 5}, 'b': {'x': 360, 'y': 110}}, 'nota': "Volto oscurato davanti alle orbite"},
 'riferimenti': [R('i', "European Society of Radiology (ESR). The new EU General Data Protection Regulation: what the radiologist should know. Insights Imaging 2017;8:295-299.", '10.1007/s13244-017-0552-7'),
   R('i', "NEMA. DICOM Standard PS3.15, Annex E: Attribute Confidentiality Profiles.", url='https://dicom.nema.org/medical/dicom/current/output/html/part15.html#chapter_E'),
   R('l', "Schwarz CG, et al. Identification of anonymous MRI research participants with face-recognition software. N Engl J Med 2019;381:1684-1686.", '10.1056/NEJMc1908881'), ESR],
 'nota_docente': "Immagini del caso 194 (Vestibular-Schwannoma-SEG, CC BY 4.0, volto oscurato), copiate." + NOTA,
}, {
 'titolo': "Why was the face removed?",
 'titolo_interno': "Informatics · face: 3D brain MRI with the face obscured (eyes, nose, mouth) for anonymity; removing the name and data from the header is not enough",
 'quesito': "anonymising an exam for teaching",
 'anamnesi': "Brain MRI with high-resolution 3D sequences, prepared for teaching: the header contains no name, date of birth, age or exam date. Looking at the images you notice something strange in front of the skull.",
 'domanda': "Scroll the axial images down to the orbits and open the “Multiplanar reconstructions and volume rendering” on the 3D T1 series. What happened to the face, and why?",
 'Che cosa vedi davanti al cranio?': 'What do you see in front of the skull?', 'Perché è stato fatto?': 'Why was it done?',
 'spiegazione': "Anonymising an exam for teaching or research does not just mean deleting the name. There are three levels: the DICOM header (name, IDs, dates, institution, device), text burned into the pixels (ultrasound, screen captures, dose summaries) and the image content itself. "
   "With high-resolution 3D head sequences the face can be reconstructed in a few seconds, and face-recognition software can identify the person. That is why public collections and this platform obscure eyes, nose and mouth (defacing), leaving the brain intact. "
   "Under the GDPR health data are special categories: data are anonymous only if the person can no longer be identified by reasonable means; otherwise they are pseudonymised and remain personal data.",
 'regola': "Anonymising = header + burned-in text + image content: in 3D head exams the face is removed too.",
 'vista_nota': "Face obscured in front of the orbits",
 'nota_docente': "Images of case 194 (Vestibular-Schwannoma-SEG, CC BY 4.0, face obscured), copied." + NOTA_EN,
 'opzioni': [
  ("Eyes, nose and mouth are replaced by a uniform area: the face was obscured on purpose", "It is clearly seen on the sagittal and at the level of the orbits: the facial outline is missing, while the brain, posterior fossa and auditory canals are intact."),
  ("The rest of the exam is readable: the obscuring does not touch the structures needed for diagnosis", "The cerebellopontine angle and the inner ear nerves can be assessed normally."),
  ("It is a patient motion artefact", "A motion artefact blurs and repeats outlines across the whole image; it does not replace a region with a uniform, sharply bounded area."),
  ("A 3D head exam allows the face to be reconstructed and the person recognised: to share it, the face is removed in addition to name, dates and IDs in the header, and burned-in text in the images is checked", "Face-recognition software has been shown to identify research volunteers from reconstructions of their MRI. The European regulation (GDPR) also protects data that allow the person to be identified indirectly; the DICOM standard lists the fields to remove (PS3.15, Annex E). In the platform the “anonymised exam” export blacks out burned-in text, and whoever uploads a case follows an anonymity checklist."),
  ("Removing the name and tax code from the header is enough: images alone identify nobody", "Images can identify: the reconstructed face, burned-in text, sometimes a device or a tattoo."),
  ("The face is obscured to reduce storage space in PACS", "Space has nothing to do with it: it is data protection. In clinical exams in PACS the face is not removed."),
 ]})

# ---------------------------------------------------------------- 241: sostenibilità e protocollo
CASI['caso-tcia-241'] = ('caso-tcia-236', {
 'titolo': 'Tre passaggi dal torace alla pelvi', 'distretto': 'Informatica', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'titolo_interno': "Sostenibilità · protocollo: basale e tardiva estese a torace-addome-pelvi quando per il surrene bastava la regione surrenalica; dose, energia, dati e mezzo di contrasto",
 'quesito': 'protocollo TC e sostenibilità',
 'anamnesi': "Uomo di 63 anni con una massa del surrene sinistro da caratterizzare. Sono stati fatti tre passaggi: senza contrasto e in fase venosa su torace, addome e pelvi (5 mm), e una scansione tardiva su addome e pelvi (7 mm). Fai parte del gruppo che rivede i protocolli del reparto, anche per la sostenibilità.",
 'domanda': "Scorri le tre serie e guarda quanto è lungo ognuno dei tre passaggi. Che cosa cambieresti nel protocollo, e perché?",
 'sezioni': SEZ('Che cosa vedi nelle tre serie?', 'Che cosa proponi?'),
 'opzioni': [
  o("La serie senza contrasto copre torace, addome e pelvi (138 immagini, come la venosa), e la tardiva tutto l'addome e la pelvi: per caratterizzare il surrene bastava la regione surrenalica", True, 'secondario', 0, "Per la densità senza contrasto e il washout servono pochi centimetri attorno ai surreni. Il torace e la pelvi senza contrasto e in tardiva non aggiungono nulla a questa domanda."),
  o("Ogni passaggio esteso aggiunge dose al paziente, tempo macchina, energia e centinaia di immagini da archiviare per anni", True, 'secondario', 0, "Dose e sostenibilità vanno nella stessa direzione: un passaggio utile in meno riduce tutto insieme."),
  o("Tutti e tre i passaggi su tutto il corpo sono indispensabili per una massa surrenalica", False, 'distrattore', 0, "Lo è la fase venosa per la stadiazione, se c'è un sospetto oncologico; basale e tardiva servono solo sui surreni."),
  o("Limitare basale e tardiva alla regione dei surreni, con la tardiva a 15 minuti; scrivere nei protocolli il volume da coprire per ogni quesito; insieme, spegnere o mettere in attesa le apparecchiature quando non si usano e scegliere l'esame più appropriato", True, 'principale', 1, "Il documento comune delle società radiologiche (ESR, RSNA, ACR e altre, 2025) chiede di includere la sostenibilità nella formazione e nei protocolli: appropriatezza, energia, rifiuti, mezzi di contrasto che finiscono nelle acque, dati archiviati. Le misure sul consumo di TC e RM mostrano che una parte importante dell'energia si spreca con le apparecchiature accese e ferme."),
  o("Per la sostenibilità conviene sostituire sempre la TC con la RM", False, 'distrattore', 1, "La RM consuma in genere più energia per esame della TC; la scelta dell'esame si fa per la domanda clinica, poi si ottimizza."),
  o("Il protocollo va bene così: archiviare immagini in più non costa nulla", False, 'distrattore', 1, "L'archivio consuma energia e spazio per anni, e ogni passaggio in più è dose per il paziente."),
 ],
 'spiegazione': "La sostenibilità è entrata nel curriculum europeo nel 2025. In radiologia riguarda soprattutto: esami appropriati (l'esame che non serve è quello che inquina di più), protocolli che coprono solo il volume necessario, energia di TC e RM (comprese le ore in cui sono accese senza pazienti), mezzi di contrasto iodati che finiscono nelle acque reflue, rifiuti e dati archiviati. "
   "In questo esame la massa del surrene chiedeva una serie senza contrasto e una tardiva solo sui surreni (con la tardiva a 15 minuti per il washout); estese a torace e pelvi aggiungono dose, tempo, energia e immagini senza rispondere a domande in più. Se il quesito clinico comprendeva anche la stadiazione, la fase venosa su torace-addome-pelvi resta giustificata. "
   "La revisione dei protocolli è un lavoro di gruppo: radiologi, tecnici, fisici e informatici.",
 'regola': "Ogni passaggio copre solo il volume che risponde al quesito: meno dose per il paziente e meno energia, tempo e dati per il reparto.",
 'serie_iniziale': 0, 'riquadri': 2,
 'vista': {'serie': 0, 'idx': 20, 'wc': -600, 'ww': 1500, 'zoom': 1, 'panX': 0, 'panY': 0, 'nota': "Serie senza contrasto: arriva fino al torace"},
 'riferimenti': [R('i', "Rockall AG, et al. Sustainability in radiology: position paper and call to action from ACR, AOSR, ASR, CAR, CIR, ESR, ESRNM, ISR, IS3R, RANZCR, and RSNA. Eur Radiol 2025.", '10.1007/s00330-025-11413-7'),
   R('l', "Heye T, et al. The energy consumption of radiology: energy- and cost-saving opportunities for CT and MRI operation. Radiology 2020;295:593-605.", '10.1148/radiol.2020192084'),
   R('i', "Fassnacht M, et al. European Society of Endocrinology clinical practice guidelines on the management of adrenal incidentalomas, in collaboration with ENSAT. Eur J Endocrinol 2023;189:G1-G42.", '10.1093/ejendo/lvad066'), ESR],
 'nota_docente': "Immagini del caso 236 (Adrenal-ACC-Ki67-Seg 049), copiate. Lo scopo dell'esame originale non è noto: la domanda assume che il quesito fosse la massa surrenalica." + NOTA,
}, {
 'titolo': "Three passes from chest to pelvis",
 'titolo_interno': "Sustainability · protocol: unenhanced and delayed passes extended to chest-abdomen-pelvis when the adrenal region was enough; dose, energy, data and contrast medium",
 'quesito': "CT protocol and sustainability",
 'anamnesi': "63-year-old man with a left adrenal mass to characterise. Three passes were acquired: unenhanced and venous phase over chest, abdomen and pelvis (5 mm), and a delayed scan over abdomen and pelvis (7 mm). You are part of the group reviewing the department's protocols, including for sustainability.",
 'domanda': "Scroll through the three series and see how long each pass is. What would you change in the protocol, and why?",
 'Che cosa vedi nelle tre serie?': 'What do you see in the three series?', 'Che cosa proponi?': 'What do you propose?',
 'spiegazione': "Sustainability entered the European curriculum in 2025. In radiology it mainly concerns: appropriate exams (the unnecessary exam is the most polluting one), protocols covering only the necessary volume, CT and MRI energy (including the hours they are on without patients), iodinated contrast media ending up in waste water, waste and archived data. "
   "In this exam the adrenal mass required an unenhanced and a delayed scan only over the adrenals (with the delayed scan at 15 minutes for washout); extending them to chest and pelvis adds dose, time, energy and images without answering more questions. If the clinical question also included staging, the venous phase over chest-abdomen-pelvis remains justified. "
   "Protocol review is teamwork: radiologists, technologists, physicists and IT.",
 'regola': "Each pass covers only the volume that answers the question: less dose for the patient and less energy, time and data for the department.",
 'vista_nota': "Unenhanced series: it reaches the chest",
 'nota_docente': "Images of case 236 (Adrenal-ACC-Ki67-Seg 049), copied. The purpose of the original exam is unknown: the question assumes the clinical question was the adrenal mass." + NOTA_EN,
 'opzioni': [
  ("The unenhanced series covers chest, abdomen and pelvis (138 images, like the venous one), and the delayed one the whole abdomen and pelvis: to characterise the adrenal the adrenal region was enough", "Unenhanced attenuation and washout need only a few centimetres around the adrenals. Unenhanced and delayed chest and pelvis add nothing to this question."),
  ("Each extended pass adds dose for the patient, scanner time, energy and hundreds of images to archive for years", "Dose and sustainability go in the same direction: one fewer pass reduces everything together."),
  ("All three whole-body passes are essential for an adrenal mass", "The venous phase is, for staging, if cancer is suspected; unenhanced and delayed scans are needed only over the adrenals."),
  ("Limit unenhanced and delayed scans to the adrenal region, with the delayed scan at 15 minutes; write in protocols the volume to cover for each question; at the same time, switch off or put scanners on standby when not in use and choose the most appropriate exam", "The joint paper of radiological societies (ESR, RSNA, ACR and others, 2025) calls for sustainability in training and protocols: appropriateness, energy, waste, contrast media reaching water, archived data. Measurements of CT and MRI consumption show that a large part of the energy is wasted with scanners switched on and idle."),
  ("For sustainability CT should always be replaced by MRI", "MRI generally uses more energy per exam than CT; the exam is chosen for the clinical question, then optimised."),
  ("The protocol is fine as it is: archiving extra images costs nothing", "The archive uses energy and space for years, and each extra pass is dose for the patient."),
 ]})

EN_SER = {}
for cid, (src, c, en) in CASI.items():
    copia(src, cid)
    vnota = en.pop('vista_nota'); OPEN = en.pop('opzioni')
    c = {'id': cid, 'visibile': True, **c, 'fonte': fonte(src)}
    json.dump(c, open(CF + cid + '/caso.json', 'w'), ensure_ascii=False, indent=1)
    E = {c['titolo']: en['titolo'], c['titolo_interno']: en['titolo_interno'], c['quesito']: en['quesito'], c['anamnesi']: en['anamnesi'], c['domanda']: en['domanda'],
         'Reperti': 'Findings', 'Conclusioni': 'Conclusions', c['spiegazione']: en['spiegazione'], c['regola']: en['regola'], c['vista']['nota']: vnota, c['nota_docente']: en['nota_docente']}
    for s in c['sezioni']: E[s['domanda']] = en[s['domanda']]
    for op_, (t, n) in zip(c['opzioni'], OPEN): E[op_['testo']] = t; E[op_['nota']] = n
    # testi della fonte copiata: le stesse traduzioni del caso d'origine
    try:
        orig = json.load(open(f'{W}lingua/casi/{src}.json'))
        for k in [v for v in c['fonte'].values() if isinstance(v, str)]:
            if k in orig: E[k] = orig[k]
    except FileNotFoundError: pass
    json.dump(E, open(f'{W}lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = en['titolo']; json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print('casi scritti')

# programma: due argomenti nuovi nell'area «Metodo e tecnica» e quattro capitoli ESR che prima erano esclusi
p = json.load(open(W + 'programma.json')); E = p['esr']
NUOVI_CAP = [{'codice': 'B-I-16', 'nome': "Principi di informatica dell'imaging medico", 'en': 'Principles of Medical Imaging Informatics', 'livello': 1},
             {'codice': 'B-I-18', 'nome': 'Ricerca e medicina basata sulle prove', 'en': 'Research and Evidence-Based Medicine', 'livello': 1},
             {'codice': 'B-I-19', 'nome': 'Sostenibilità in radiologia', 'en': 'Sustainability in Radiology', 'livello': 1},
             {'codice': 'B-II-14', 'nome': "Informatica dell'imaging medico (2° livello)", 'en': 'Medical Imaging Informatics (Level II)', 'livello': 2}]
cod = {c['codice'] for c in E['capitoli']}
for n in NUOVI_CAP:
    if n['codice'] not in cod: E['capitoli'].append(n)
num = lambda k: (k.startswith('B-II'), int(k.split('-')[-1]))
E['capitoli'].sort(key=lambda c: num(c['codice']))
E['nota'] = ("Livello I: capitoli clinici e trasversali; livello II: le stesse specialità approfondite, più l'imaging oncologico e l'informatica. "
             "Informatica, ricerca e sostenibilità si allenano con domande di metodo sulle immagini dei casi. "
             "Nel livello II vanno gli argomenti degli anni avanzati di ogni specialità. Corrispondenza tra argomenti e capitoli scritta per radio-quiz, da rivedere con i docenti.")
met = [a for a in p['aree'] if a['id'] == 'metodo'][0]; ids = {t['id'] for t in met['temi']}
T = [{'id': 'informatica-dati', 'nome': 'Immagini, archivio e protezione dei dati', 'anno': 3, 'casi': ['caso-tcia-238', 'caso-tcia-240', 'caso-tcia-239'], 'esr': ['B-I-16', 'B-II-14']},
     {'id': 'ricerca-sostenibilita', 'nome': 'Ricerca e sostenibilità', 'anno': 3, 'casi': ['caso-tcia-239', 'caso-tcia-241'], 'esr': ['B-I-18', 'B-I-19']}]
for t in T:
    if t['id'] not in ids: met['temi'].append(t)
open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
en = open(W + 'lingua/en.json').read(); d = json.loads(en); a = '"RX polso AP": "Wrist X-ray AP", '
N = {c['nome']: c['en'] for c in NUOVI_CAP}
N.update({'Immagini, archivio e protezione dei dati': 'Images, archiving and data protection', 'Ricerca e sostenibilità': 'Research and sustainability', 'Informatica': 'Informatics', E['nota']:
  "Level I: clinical and cross-cutting chapters; Level II: the same specialties in depth, plus oncologic imaging and informatics. Informatics, research and sustainability are trained with method questions on case images. Level II includes the topics of the advanced years of each specialty. Mapping between topics and chapters written for radio-quiz, to be reviewed with the teachers."})
for k, v in N.items():
    if k not in d: en = en.replace(a, a + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ', ')
json.loads(en); open(W + 'lingua/en.json', 'w').write(en)
print('programma ok')
