# caso_253.py (16/12/2026): ecografia pelvica transaddominale e transvaginale (modello «Ecografia pelvica»), endometrio.
# Fonte: CPTAC-UCEC (TCIA via IDC, CC BY 4.0), soggetto C3N-02436, donna di 51 anni con carcinoma dell'endometrio; 32 immagini US.
# anonimizza.py: tenute solo le regioni d'immagine dell'ecografo (intestazione e barre annerite).
import json
import os; Q = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/') if os.path.isdir(os.path.expanduser('~/mnt/Volumes--Caloggero')) else '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-253'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': False, 'aggiornato': '2026-12-16 21:30',
 'titolo': 'Ecografia pelvica transaddominale e transvaginale in una donna di 51 anni', 'distretto': 'Pelvi', 'modalita': 'Ecografia', 'difficolta': 'Intermedio',
 'titolo_interno': "Carcinoma dell'endometrio: endometrio ispessito e disomogeneo di circa 3 cm con vascolarizzazione interna al color Doppler (CPTAC-UCEC C3N-02436)",
 'quesito': 'sanguinamento uterino anomalo',
 'modello_referto': 'eco-pelvi',
 'anamnesi': "Donna di 51 anni. Scenario didattico: perdite di sangue vaginali anomale; si esegue un'ecografia pelvica prima per via transaddominale, poi transvaginale con color Doppler. Le misure sullo schermo sono quelle dell'operatore.",
 'domanda': "Descrivi l'utero e l'endometrio con il lessico IETA e indica il passo successivo.",
 'sezioni': [{'nome': 'Reperti', 'domanda': "Che cosa vedi nell'utero?"}, {'nome': 'Conclusioni', 'domanda': 'Qual è il passo successivo?', 'singola': True}],
 'opzioni': [
  o("Endometrio molto ispessito (circa 3 cm), disomogeneo, con margine endometrio-miometrio irregolare o non ben definibile", True, 'principale', 0, "Immagini transvaginali 19-28: l'eco endometriale non è una linea sottile ma una massa ecogena disomogenea che occupa la cavità; le misure dell'operatore sono di circa 2,9 cm (immagine 21) e 3,4 x 2,6 cm (immagine 28). Il lessico IETA chiede spessore, ecogenicità, linea mediana e aspetto della giunzione endometrio-miometrio."),
  o("Al color Doppler vasi numerosi all'interno dell'endometrio, con più vasi che entrano dalla base (pattern multifocale)", True, 'secondario', 0, "Immagini 22-24. Secondo IETA un unico vaso peduncolare fa pensare a un polipo; vasi multipli, multifocali e disordinati sono più frequenti nel carcinoma."),
  o("Utero ingrandito (diametro longitudinale di circa 10 cm alla scansione transaddominale)", True, 'secondario', 0, "Immagine 4: misure dell'operatore di circa 10 x 4,7 cm. Il referto riporta le dimensioni dell'utero e descrive il miometrio."),
  o("Endometrio sottile e regolare (sotto 4 mm), nella norma", False, 'distrattore', 0, "Lo spessore è di centimetri, non di millimetri."),
  o("Cisti ovarica semplice anecogena come causa del sanguinamento", False, 'distrattore', 0, "Il reperto principale è nell'endometrio; nelle scansioni degli annessi non c'è una cisti che spieghi il quadro."),
  o("Endometrio patologico: serve la valutazione istologica (biopsia endometriale o isteroscopia con biopsia); se si conferma un carcinoma, stadiazione con RM della pelvi secondo le linee guida ESGO/ESTRO/ESP", True, 'secondario', 1, "In una donna con sanguinamento anomalo, un endometrio ispessito e disomogeneo con vasi multipli richiede l'istologia. L'ecografia non fa diagnosi di tumore: indirizza alla biopsia. Dopo la diagnosi, la RM valuta l'invasione del miometrio e della cervice."),
  o("Ripetere l'ecografia tra 6 mesi senza altri accertamenti", False, 'distrattore', 1, "Con questo quadro e un sanguinamento anomalo, attendere ritarda una diagnosi che va fatta subito con l'istologia."),
  o("Assegnare una categoria O-RADS 5 all'utero", False, 'distrattore', 1, "O-RADS US classifica le lesioni degli annessi (ovaio e tuba), non l'endometrio. Per l'endometrio si usa il lessico IETA."),
 ],
 'spiegazione': "Il modello «Ecografia pelvica» separa l'utero e l'endometrio dagli annessi. Per l'endometrio il riferimento è il lessico del gruppo IETA (International Endometrial Tumor Analysis, 2010), ripreso dal consenso ISUOG 2026: spessore massimo misurato sul piano sagittale (le due pareti insieme), ecogenicità (uniforme o disomogenea), linea mediana, giunzione endometrio-miometrio (regolare, irregolare, interrotta, non definibile) e vascolarizzazione al color Doppler (nessun vaso, vaso singolo, vasi multipli a origine focale o multifocale). "
   "Nelle donne in postmenopausa con sanguinamento, un endometrio fino a 4 mm rende molto improbabile un carcinoma; sopra questa soglia, o se l'endometrio non si misura bene, serve l'istologia. In età perimenopausale lo spessore va letto con la fase del ciclo, ma un endometrio di centimetri, disomogeneo e con vasi multipli è sospetto in ogni caso. "
   "O-RADS US riguarda solo le lesioni degli annessi: non si usa per l'endometrio. "
   "Qui l'endometrio misura circa 3 cm ed è disomogeneo e vascolarizzato: il passo giusto è la biopsia. La paziente fa parte di una collezione di carcinomi dell'endometrio.",
 'regola': "Davanti a un sanguinamento anomalo misura l'endometrio, descrivilo con il lessico IETA e, se è ispessito o disomogeneo, indirizza all'istologia: O-RADS non si usa per l'endometrio.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Carcinoma dell'endometrio (paziente della collezione CPTAC-UCEC, donna di 51 anni). Nella collezione c'è anche una TC torace-addome-pelvi eseguita due mesi dopo; stadio e trattamento non sono riportati nei dati di questo caso."},
 'serie_iniziale': 0, 'riquadri': 1, 'localizza': True,
 'vista': {'serie': 0, 'idx': 22, 'wc': 127, 'ww': 255, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 160, 'y': 70}, 'b': {'x': 360, 'y': 230}}, 'nota': "Endometrio ispessito con vasi multipli al color Doppler"},
 'riferimenti': [
   R('i', "Leone FPG, et al. Terms, definitions and measurements to describe the sonographic features of the endometrium and intrauterine lesions: a consensus opinion from the IETA group. Ultrasound Obstet Gynecol 2010;35(1):103-112.", '10.1002/uog.7487'),
   R('i', "Van den Bosch T, et al. ISUOG Consensus Statement on sonographic assessment of the endometrium: how to perform a gynecological ultrasound scan and report the findings. Ultrasound Obstet Gynecol 2026.", '10.1002/uog.70163'),
   R('i', "Concin N, et al. ESGO/ESTRO/ESP guidelines for the management of patients with endometrial carcinoma. Int J Gynecol Cancer 2021;31(1):12-39.", '10.1136/ijgc-2020-002230'),
   R('i', "Andreotti RF, et al. O-RADS US risk stratification and management system: a consensus guideline from the ACR O-RADS Committee. Radiology 2020;294(1):168-185.", '10.1148/radiol.2019191150'),
   R('l', "National Cancer Institute CPTAC. The Clinical Proteomic Tumor Analysis Consortium Uterine Corpus Endometrial Carcinoma Collection (CPTAC-UCEC). The Cancer Imaging Archive, 2019.", '10.7937/k9/tcia.2018.3r3juisw')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA), tramite NCI Imaging Data Commons', 'collezione': 'CPTAC-UCEC', 'soggetto': 'C3N-02436 — ecografia pelvica (32 immagini, regioni d\'immagine dell\'ecografo)',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.7937/k9/tcia.2018.3r3juisw',
   'citazione': "National Cancer Institute Clinical Proteomic Tumor Analysis Consortium (CPTAC). (2019). The Clinical Proteomic Tumor Analysis Consortium Uterine Corpus Endometrial Carcinoma Collection (CPTAC-UCEC) (Version 13) [Data set]. The Cancer Imaging Archive. DOI 10.7937/k9/tcia.2018.3r3juisw. Immagini ripulite fuori dalle regioni dell'ecografo."},
 'nota_docente': "DA CONTROLLARE. Lasciato in bozza dopo il controllo di Claude del 16/12/2026: dalle immagini non è certo che le misure di 2,9 cm e 3,4 x 2,6 cm siano dell'endometrio e non di un mioma o del corpo dell'utero; serve un revisore esperto di ecografia ginecologica. Caso creato da Claude il 16/12/2026 per dare un caso al modello di referto «Ecografia pelvica». Fonte: CPTAC-UCEC C3N-02436 (CC BY 4.0), donna di 51 anni con carcinoma dell'endometrio; 32 immagini ecografiche (transaddominali 1-18, transvaginali 19-32, color Doppler 6-7 e 22-24). Anonimizzate con anonimizza.py: restano solo le regioni d'immagine dichiarate dall'ecografo; dentro restano scritte tecniche, etichette dell'operatore (SAG UT, TRV, ADNX), calibri con le misure e l'ora dell'acquisizione (senza data): da confermare che l'ora sia accettabile. Il sanguinamento anomalo è uno scenario didattico, non un dato della collezione; stato menopausale non noto. Da verificare dal revisore: che le misure 2,9 cm e 3,4 x 2,6 cm siano dell'endometrio, descrizione IETA, annessi (immagini 29-32) senza reperti di rilievo.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Transabdominal and transvaginal pelvic ultrasound in a 51-year-old woman",
 c['titolo_interno']: "Endometrial carcinoma: thickened, heterogeneous endometrium of about 3 cm with internal vascularity on colour Doppler (CPTAC-UCEC C3N-02436)",
 c['quesito']: "abnormal uterine bleeding",
 c['anamnesi']: "51-year-old woman. Teaching scenario: abnormal vaginal bleeding; a pelvic ultrasound is done first transabdominally, then transvaginally with colour Doppler. The on-screen measurements are the operator's.",
 c['domanda']: "Describe the uterus and the endometrium with the IETA lexicon and state the next step.",
 'Reperti': 'Findings', "Che cosa vedi nell'utero?": 'What do you see in the uterus?', 'Conclusioni': 'Conclusions', 'Qual è il passo successivo?': 'What is the next step?',
 c['spiegazione']: "The «Pelvic ultrasound» template keeps the uterus and endometrium separate from the adnexa. For the endometrium the reference is the lexicon of the IETA group (International Endometrial Tumor Analysis, 2010), taken up by the 2026 ISUOG consensus: maximum thickness measured on the sagittal plane (both layers together), echogenicity (uniform or non-uniform), midline, endometrial-myometrial junction (regular, irregular, interrupted, not defined) and colour Doppler vascularity (no vessels, single vessel, multiple vessels with focal or multifocal origin). "
   "In postmenopausal women with bleeding, an endometrium of 4 mm or less makes carcinoma very unlikely; above this threshold, or if the endometrium cannot be measured well, histology is needed. Around the menopause the thickness must be read with the phase of the cycle, but an endometrium of several centimetres, heterogeneous and with multiple vessels is suspicious in any case. "
   "O-RADS US applies only to adnexal lesions: it is not used for the endometrium. "
   "Here the endometrium measures about 3 cm and is heterogeneous and vascularised: the right step is biopsy. The patient belongs to a collection of endometrial carcinomas.",
 c['regola']: "With abnormal bleeding, measure the endometrium, describe it with the IETA lexicon and, if it is thickened or heterogeneous, refer for histology: O-RADS is not used for the endometrium.",
 c['esito_clinico']['testo']: "Endometrial carcinoma (patient from the CPTAC-UCEC collection, 51-year-old woman). The collection also contains a chest-abdomen-pelvis CT done two months later; stage and treatment are not reported in the data of this case.",
 c['vista']['nota']: "Thickened endometrium with multiple vessels on colour Doppler",
 c['nota_docente']: "TO BE CHECKED. Left as a draft after Claude's check on 16/12/2026: from the images it is not certain that the 2.9 cm and 3.4 x 2.6 cm measurements are of the endometrium rather than a fibroid or the uterine body; a reviewer expert in gynaecological ultrasound is needed. Case created by Claude on 16/12/2026 to give a case to the «Pelvic ultrasound» report template. Source: CPTAC-UCEC C3N-02436 (CC BY 4.0), 51-year-old woman with endometrial carcinoma; 32 ultrasound images (transabdominal 1-18, transvaginal 19-32, colour Doppler 6-7 and 22-24). Anonymised with anonimizza.py: only the image regions declared by the scanner remain; inside them technical text, operator labels (SAG UT, TRV, ADNX), calipers with measurements and the acquisition time (no date) remain: to confirm that the time is acceptable. Abnormal bleeding is a teaching scenario, not a collection datum; menopausal status unknown. To be checked by the reviewer: that the 2.9 cm and 3.4 x 2.6 cm measurements are of the endometrium, IETA description, adnexa (images 29-32) without significant findings.",
}
OP = [
 ("Markedly thickened endometrium (about 3 cm), heterogeneous, with an irregular or ill-defined endometrial-myometrial margin", "Transvaginal images 19-28: the endometrial echo is not a thin line but a heterogeneous echogenic mass filling the cavity; the operator's measurements are about 2.9 cm (image 21) and 3.4 x 2.6 cm (image 28). The IETA lexicon asks for thickness, echogenicity, midline and the appearance of the endometrial-myometrial junction."),
 ("On colour Doppler, numerous vessels inside the endometrium, with several vessels entering from the base (multifocal pattern)", "Images 22-24. According to IETA, a single pedicle vessel suggests a polyp; multiple, multifocal, disordered vessels are more frequent in carcinoma."),
 ("Enlarged uterus (longitudinal diameter of about 10 cm on the transabdominal scan)", "Image 4: operator's measurements of about 10 x 4.7 cm. The report gives the size of the uterus and describes the myometrium."),
 ("Thin, regular endometrium (below 4 mm), normal", "The thickness is in centimetres, not millimetres."),
 ("Simple anechoic ovarian cyst as the cause of bleeding", "The main finding is in the endometrium; the adnexal scans show no cyst explaining the picture."),
 ("Abnormal endometrium: histology is needed (endometrial biopsy or hysteroscopy with biopsy); if carcinoma is confirmed, staging with pelvic MRI according to the ESGO/ESTRO/ESP guidelines", "In a woman with abnormal bleeding, a thickened, heterogeneous endometrium with multiple vessels requires histology. Ultrasound does not diagnose the tumour: it leads to biopsy. After diagnosis, MRI assesses myometrial and cervical invasion."),
 ("Repeat the ultrasound in 6 months without further tests", "With this picture and abnormal bleeding, waiting delays a diagnosis that must be made now with histology."),
 ("Assign an O-RADS 5 category to the uterus", "O-RADS US classifies adnexal lesions (ovary and tube), not the endometrium. For the endometrium the IETA lexicon is used."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
p = json.load(open(W + 'programma.json'))
def giro(x):
    if isinstance(x, dict):
        if x.get('id') == 'massa-pelvica' and CID not in x['casi']: x['casi'].append(CID)
        for v in x.values(): giro(v)
    elif isinstance(x, list):
        for v in x: giro(v)
giro(p); open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
print(CID, 'ok')
