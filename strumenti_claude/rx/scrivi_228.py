"""Caso 228 (10/12/2026): RX ginocchio da FracAtlas IMG0002308 (CC BY 4.0; JPG 8 bit 2304×2880 → DICOM DX, logo coperto,
come scrivi_172_174.py) per l'argomento «Ginocchio o spalla dolenti dopo una distorsione» (ESR B-I-9). Scrive caso.json
in bozza, la traduzione inglese e il titolo. Uso: ~/.radioquiz-ia/venv/bin/python scrivi_228.py
"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from skimage import measure, morphology
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import ExplicitVRLittleEndian, generate_uid
CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free'; W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
FA = '/Volumes/Caloggero/_nuovi_grezzi/fracatlas/FracAtlas'; DX = '1.2.840.10008.5.1.4.1.1.1.1'; CID = 'caso-tcia-228'; JPG = 'IMG0002308.jpg'
coco = json.load(open(glob.glob(FA + '/Annotations/COCO JSON/*.json')[0])); idn = {i['id']: i['file_name'] for i in coco['images']}
BOX = {}
for a in coco['annotations']: BOX.setdefault(idn[a['image_id']], []).append(a['bbox'])
PATH = {p.split('/')[-1]: p for p in glob.glob(FA + '/images/*/*.jpg')}
def senza_logo(a):
    m = morphology.closing(a > 200, morphology.footprint_rectangle((9, 9))); tolti = 0
    for r in measure.regionprops(measure.label(m)):
        y0, x0, y1, x1 = r.bbox; h, w = y1 - y0, x1 - x0
        if 15000 < r.area < 40000 and 140 < w < 220 and 150 < h < 230:
            Y0, X0 = max(0, y0 - 8), max(0, x0 - 8); z = a[max(0, y0 - 40):y1 + 40, max(0, x0 - 40):x1 + 40]
            a[Y0:y1 + 8, X0:x1 + 8] = int(np.median(z[z < 120])); tolti += 1
    return a, tolti
a = np.asarray(Image.open(PATH[JPG]).convert('L'), dtype=np.uint8).copy(); a, tolti = senza_logo(a)
desc = 'RX ginocchio sinistro AP'; cart = os.path.join(CASI, CID, 'serie', '0001_RX_ginocchio_AP'); os.makedirs(cart, exist_ok=True)
fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = DX; fm.MediaStorageSOPInstanceUID = generate_uid(); fm.TransferSyntaxUID = ExplicitVRLittleEndian
ds = Dataset(); ds.file_meta = fm; ds.ImageType = ['DERIVED', 'SECONDARY']; ds.SOPClassUID = DX; ds.SOPInstanceUID = fm.MediaStorageSOPInstanceUID
ds.Modality = 'DX'; ds.PresentationIntentType = 'FOR PRESENTATION'; ds.SeriesDescription = desc
ds.DerivationDescription = 'Convertita da JPG a 8 bit della collezione FracAtlas, logo coperto: non e un DICOM originale'
ds.PatientName = 'ANONIMO^' + CID; ds.PatientID = CID; ds.PatientIdentityRemoved = 'YES'; ds.DeidentificationMethod = 'FracAtlas anonimizzata alla fonte; logo coperto'
ds.BodyPartExamined = 'KNEE'; ds.ViewPosition = 'AP'; ds.ImageLaterality = 'L'
ds.StudyInstanceUID = generate_uid(); ds.SeriesInstanceUID = generate_uid(); ds.SeriesNumber = 1; ds.InstanceNumber = 1
ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'; ds.Rows, ds.Columns = a.shape
ds.BitsAllocated = 8; ds.BitsStored = 8; ds.HighBit = 7; ds.PixelRepresentation = 0; ds.BurnedInAnnotation = 'NO'
lo, hi = np.percentile(a, [1, 99.5]); ds.WindowCenter = round((lo + hi) / 2); ds.WindowWidth = round(hi - lo)
ds.RescaleIntercept = 0; ds.RescaleSlope = 1; ds.RescaleType = 'US'; ds.ImageComments = 'FracAtlas ' + JPG; ds.PixelData = a.tobytes()
rel = 'serie/0001_RX_ginocchio_AP/img_00001.dcm'; ds.save_as(os.path.join(CASI, CID, rel), enforce_file_format=True)
json.dump([{'descrizione': 'RX ginocchio sinistro, proiezione AP', 'numero': 1, 'files': [rel]}], open(os.path.join(CASI, CID, 'serie.json'), 'w'), ensure_ascii=False, indent=1)
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi: {'tipo': t, 'testo': x, 'doi': doi}
x, y, w, h = BOX[JPG][0]
c = {'id': CID, 'visibile': True,
 'titolo': 'RX ginocchio sinistro dopo una distorsione: non riesce a caricare',
 'titolo_interno': 'Frattura della metafisi prossimale della tibia sinistra, linea obliqua dalla corticale mediale (FracAtlas IMG0002308)',
 'distretto': 'Muscolo-scheletrico', 'modalita': 'RX', 'difficolta': 'Base',
 'quesito': 'trauma distorsivo del ginocchio: frattura?',
 'anamnesi': "Dolore al ginocchio sinistro dopo una distorsione; il paziente non riesce a fare quattro passi caricando sulla gamba, quindi secondo le regole di Ottawa per il ginocchio la radiografia è indicata. RX del ginocchio in proiezione AP; la laterale non c'è. Età, sesso e dinamica non forniti dalla collezione: scenario didattico.",
 'domanda': "Descrivi il reperto, indicalo sull'immagine e decidi che cosa serve dopo.",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione e che cosa fai?', 'singola': True}],
 'opzioni': [
  o("Linea di frattura obliqua nella metafisi prossimale della tibia, che parte dalla corticale mediale", True, 'principale', 0, "Sottile linea radiotrasparente che interrompe la corticale mediale con un piccolo scalino, sotto il piatto tibiale, e sale obliqua verso il centro dell'osso; una seconda linea più fine scende verso il lato laterale. In questa proiezione non arriva alla superficie articolare."),
  o("Femore distale, rotula sovrapposta e perone senza fratture evidenti in questa proiezione", True, 'secondario', 0, "Le corticali del femore e del perone sono continue; la rotula nell'AP si vede sovrapposta al femore, va valutata nella laterale."),
  o("Piccola avulsione del margine laterale del piatto tibiale (frattura di Segond)", False, 'distrattore', 0, "Il margine laterale della tibia è integro. La frattura di Segond è un piccolo frammento laterale che si associa quasi sempre alla rottura del crociato anteriore."),
  o("Frattura trasversa della rotula", False, 'distrattore', 0, "La rotula non mostra linee di frattura; per studiarla serve la proiezione laterale (o assiale)."),
  o("Livello grasso-liquido nel recesso sovrarotuleo (lipoemartro)", False, 'distrattore', 0, "Il livello grasso-liquido si vede nella laterale a raggio orizzontale, non nell'AP: qui non si può valutare."),
  o("Frattura della tibia prossimale: completare con la proiezione laterale e con la TC per capire se arriva alla superficie articolare (piatto tibiale) e quanto è scomposta; valutazione ortopedica", True, 'secondario', 1, "Una frattura della tibia prossimale va sempre studiata in due proiezioni; la TC mostra l'estensione articolare, l'avvallamento del piatto (classificazione di Schatzker) e serve per il trattamento."),
  o("Distorsione senza fratture: ginocchiera e RM tra qualche settimana", False, 'distrattore', 1, "C'è una frattura: la gestione non è quella di una distorsione semplice."),
  o("Frattura di Segond: RM per il legamento crociato anteriore", False, 'distrattore', 1, "La frattura non è un'avulsione laterale del piatto: è una linea obliqua della metafisi."),
 ],
 'spiegazione': "Dopo una distorsione del ginocchio la radiografia serve solo se è probabile una frattura: le regole di Ottawa per il ginocchio la indicano con età ≥ 55 anni, dolore isolato alla rotula, dolore alla testa del perone, flessione impossibile oltre 90° o impossibilità di fare quattro passi caricando, subito e in Pronto soccorso (sensibilità vicina al 100%). Con la RX negativa e il ginocchio instabile o bloccato, l'esame successivo è la RM per legamenti e menischi (ACR Appropriateness Criteria). "
   "La RX del ginocchio comprende almeno l'AP e la laterale. Nell'AP si guardano il piatto tibiale (avvallamenti, linee), le spine tibiali, il margine laterale della tibia (frattura di Segond, spia del crociato anteriore), la testa del perone e i condili; nella laterale la rotula e il livello grasso-liquido del lipoemartro (frattura intra-articolare anche se la linea non si vede). "
   "Qui c'è una linea obliqua nella metafisi prossimale della tibia: serve la laterale e, per decidere il trattamento, la TC, che mostra se la frattura arriva al piatto e quanto lo avvalla. "
   "Nota: immagine dalla collezione FracAtlas (CC BY 4.0), convertita da JPG a DICOM, senza la proiezione laterale e senza dati clinici.",
 'regola': "Ginocchio dopo un trauma: RX solo se le regole di Ottawa lo indicano, sempre in due proiezioni; frattura del piatto tibiale = TC.",
 'esito_clinico': {'tipo': 'altro', 'testo': 'Annotazione della collezione FracAtlas: «fractured», riquadro della frattura. Nessun dato clinico né sul trattamento.'},
 'serie_iniziale': 0, 'riquadri': 1, 'localizza': True, 'checklist': 'obbligatoria',
 'vista': {'serie': 0, 'idx': 0, 'zoom': 1, 'panX': 0, 'panY': 0, 'nota': 'Frattura della metafisi prossimale della tibia', 'segno': {'a': {'x': round(x), 'y': round(y)}, 'b': {'x': round(x + w), 'y': round(y + h)}}},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente'], 'parole': ['frattura', 'tibia'], 'motivo': "Frattura in Pronto soccorso con paziente stabile: basta un referto tempestivo; la comunicazione diretta all'ortopedico è accettabile."},
 'riferimenti': [
   R('i', "Taljanovic MS, et al. ACR Appropriateness Criteria® Acute Trauma to the Knee. J Am Coll Radiol 2020;17(5S):S12-S25.", '10.1016/j.jacr.2020.01.041'),
   R('l', "Stiell IG, et al. Prospective validation of a decision rule for the use of radiography in acute knee injuries. JAMA 1996;275:611-615.", '10.1001/jama.1996.03530320035031'),
   R('l', "Bachmann LM, et al. The accuracy of the Ottawa knee rule to rule out knee fractures: a systematic review. Ann Intern Med 2004;140:121-124.", '10.7326/0003-4819-140-5-200403020-00013'),
   R('l', "Abedeen I, et al. FracAtlas: a dataset for fracture classification, localization and segmentation of musculoskeletal radiographs. Sci Data 2023;10:521.", '10.1038/s41597-023-02432-4')],
 'fonte': {'archivio': 'figshare (Scientific Data), non TCIA', 'collezione': 'FracAtlas', 'doi': '10.6084/m9.figshare.22363012', 'soggetto': JPG,
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
   'citazione': 'Abedeen I., Rahman M.A., Prottyasha F.Z., Ahmed T., Chowdhury T.M., Shatabda S. (2023). FracAtlas: A Dataset for Fracture Classification, Localization and Segmentation of Musculoskeletal Radiographs. Scientific Data 10, 521. https://doi.org/10.1038/s41597-023-02432-4',
   'url': 'https://doi.org/10.6084/m9.figshare.22363012', 'nota': 'Immagini convertite da JPG a 8 bit in DICOM da radio-quiz.it: non sono DICOM originali. Logo della struttura coperto.'},
 'nota_docente': f"Da controllare dal docente: caso creato da Claude il 10/12/2026 per l'argomento «Ginocchio o spalla dolenti dopo una distorsione» (capitolo ESR B-I-9), che non aveva casi. FracAtlas {JPG} (2304×2880, ginocchio sinistro AP, «fractured», 1 frattura), convertita da JPG 8 bit in DICOM DX senza spaziatura dei pixel con strumenti_claude/rx/scrivi_228.py; loghi coperti: {tolti}. Revisione di Claude come radiologo esperto (10/12, sera): scalino della corticale mediale alla giunzione metafiso-diafisaria, linea obliqua verso il centro e seconda linea fine inferolaterale; nell'AP non raggiunge il piatto, perone e piatto laterale integri. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò. Manca la laterale; età, sesso e dinamica non noti: la distorsione e le regole di Ottawa sono uno scenario didattico. Per la RM del ginocchio non c'è una fonte con licenza utilizzabile (KneeMRI e il set «ACL tear slices» derivato sono CC BY-NC-ND; MRNet solo per ricerca).",
}
json.dump(c, open(os.path.join(CASI, CID, 'caso.json'), 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: 'Left knee X-ray after a twisting injury: unable to bear weight',
 c['titolo_interno']: 'Fracture of the proximal metaphysis of the left tibia, oblique line from the medial cortex (FracAtlas IMG0002308)',
 c['quesito']: 'twisting knee injury: fracture?',
 c['anamnesi']: "Left knee pain after a twisting injury; the patient cannot take four weight-bearing steps, so according to the Ottawa knee rules radiography is indicated. Knee X-ray, AP view; there is no lateral view. Age, sex and mechanism not provided by the collection: teaching scenario.",
 c['domanda']: 'Describe the finding, mark it on the image and decide what is needed next.',
 'Qual è la conclusione e che cosa fai?': 'What is the conclusion and what do you do?',
 c['spiegazione']: "After a knee twisting injury, radiography is needed only if a fracture is likely: the Ottawa knee rules indicate it for age ≥ 55, isolated patellar tenderness, tenderness at the fibular head, inability to flex beyond 90° or inability to take four weight-bearing steps both immediately and in the emergency department (sensitivity close to 100%). With a negative X-ray and an unstable or locked knee, the next test is MRI for ligaments and menisci (ACR Appropriateness Criteria). "
   "Knee radiography includes at least AP and lateral views. On the AP look at the tibial plateau (depressions, lines), the tibial spines, the lateral tibial margin (Segond fracture, a marker of ACL tear), the fibular head and the condyles; on the lateral, the patella and the fat-fluid level of lipohaemarthrosis (intra-articular fracture even if the line is not visible). "
   "Here there is an oblique line in the proximal tibial metaphysis: a lateral view is needed and, to decide treatment, CT, which shows whether the fracture reaches the plateau and how much it is depressed. "
   "Note: image from the FracAtlas collection (CC BY 4.0), converted from JPG to DICOM, without the lateral view and without clinical data.",
 c['regola']: 'Knee after trauma: X-ray only if the Ottawa rules indicate it, always in two views; tibial plateau fracture = CT.',
 c['esito_clinico']['testo']: 'FracAtlas annotation: “fractured”, fracture box. No clinical or treatment data.',
 c['vista']['nota']: 'Fracture of the proximal tibial metaphysis',
 c['comunicazione']['motivo']: "Fracture in the emergency department in a stable patient: a timely report is enough; direct communication with the orthopaedic surgeon is acceptable.",
 c['nota_docente']: f"To be checked by the teacher: case created by Claude on 10/12/2026 for the topic “Knee or shoulder pain after a twisting injury” (ESR chapter B-I-9), which had no cases. FracAtlas {JPG} (2304×2880, left knee AP, “fractured”, 1 fracture), converted from 8-bit JPG to DICOM DX without pixel spacing with strumenti_claude/rx/scrivi_228.py; logos covered: {tolti}. Review by Claude as an expert radiologist (10/12, evening): step of the medial cortex at the metaphyseal-diaphyseal junction, oblique line towards the centre and a second fine inferolateral line; on the AP it does not reach the plateau, fibula and lateral plateau intact. Published to students at the user's request without the Solazzo/Aricò review. Lateral view missing; age, sex and mechanism unknown: the twisting injury and the Ottawa rules are a teaching scenario. For knee MRI there is no source with a usable licence (KneeMRI and the derived “ACL tear slices” set are CC BY-NC-ND; MRNet research only).",
 'RX ginocchio sinistro, proiezione AP': 'Left knee X-ray, AP view',
}
OP = [
 ("Oblique fracture line in the proximal metaphysis of the tibia, starting from the medial cortex", "A thin lucent line breaking the medial cortex with a small step, below the tibial plateau, running obliquely up towards the centre of the bone; a second, finer line runs down towards the lateral side. On this view it does not reach the articular surface."),
 ("Distal femur, superimposed patella and fibula without evident fractures on this view", "The femoral and fibular cortices are continuous; on the AP the patella is superimposed on the femur and must be assessed on the lateral view."),
 ("Small avulsion of the lateral margin of the tibial plateau (Segond fracture)", "The lateral tibial margin is intact. A Segond fracture is a small lateral fragment almost always associated with anterior cruciate ligament rupture."),
 ("Transverse fracture of the patella", "The patella shows no fracture lines; the lateral (or axial) view is needed to study it."),
 ("Fat-fluid level in the suprapatellar recess (lipohaemarthrosis)", "A fat-fluid level is seen on the horizontal-beam lateral view, not on the AP: it cannot be assessed here."),
 ("Proximal tibial fracture: complete with the lateral view and CT to see whether it reaches the articular surface (tibial plateau) and how displaced it is; orthopaedic assessment", "A proximal tibial fracture must always be studied in two views; CT shows articular extension, plateau depression (Schatzker classification) and guides treatment."),
 ("Sprain without fracture: knee brace and MRI in a few weeks", "There is a fracture: management is not that of a simple sprain."),
 ("Segond fracture: MRI for the anterior cruciate ligament", "The fracture is not a lateral plateau avulsion: it is an oblique line of the metaphysis."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(W + f'lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False); print(CID, 'loghi coperti', tolti)
