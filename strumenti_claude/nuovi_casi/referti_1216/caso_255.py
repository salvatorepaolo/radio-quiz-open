# caso_255.py (16/12/2026): ecografia dei tronchi sovraortici in B-mode con placche calcifiche (modello «Ecocolordoppler dei TSA»).
# Ar-PlaqSegm1 n. 181 (Mendeley Data 10.17632/8srkpz52dy.2, CC BY 4.0; Centro Privado Blossom DMO, Córdoba), PNG convertito.
import json, os
Q = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/') if os.path.isdir(os.path.expanduser('~/mnt/Volumes--Caloggero')) else '/Volumes/Caloggero/piattaforma-quiz/'
W = Q + 'cloud/web/'; CID = 'caso-tcia-255'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': True, 'aggiornato': '2026-12-16 21:00',
 'titolo': 'Ecografia dei vasi del collo: controllo in paziente con fattori di rischio', 'distretto': 'Collo', 'modalita': 'Ecografia', 'difficolta': 'Base',
 'titolo_interno': 'Placche carotidee calcifiche della parete profonda e della parete vicina con cono d\'ombra: stenosi non graduabile in B-mode (Ar-PlaqSegm1 n. 181)',
 'quesito': 'controllo delle carotidi in paziente con fattori di rischio cardiovascolare',
 'modello_referto': 'eco-tsa',
 'anamnesi': "Adulto di mezza età o anziano con ipertensione e dislipidemia, senza sintomi neurologici. Scenario didattico: ecografia dei vasi del collo. Della scansione è disponibile una sola immagine longitudinale in B-mode, senza color e senza Doppler pulsato (così la fornisce la collezione pubblica). L'immagine è stata convertita da PNG in DICOM e non ha la calibrazione in millimetri.",
 'domanda': "Descrivi la parete della carotide e di' che cosa serve per completare l'esame.",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più corretta?', 'singola': True}],
 'opzioni': [
  o("Grossa placca iperecogena e irregolare della parete profonda, calcifica, che sporge nel lume", True, 'principale', 0, "Al centro dell'immagine: il materiale molto brillante, a contorni irregolari, che sporge nel lume nero è una placca calcifica."),
  o("Cono d'ombra posteriore sotto la placca calcifica, che nasconde la parete e una parte del lume", True, 'secondario', 0, "Il calcio riflette quasi tutti gli ultrasuoni: sotto la placca l'immagine è scura. Nell'ombra il lume e la parete non si valutano, ed è il motivo per cui la stenosi in B-mode non si misura."),
  o("Seconda placca ecogena della parete vicina, nello stesso tratto", True, 'secondario', 0, "In alto a destra della placca maggiore: anche la parete vicina è ispessita da una placca ecogena. Le placche si descrivono per sede, estensione, ecogenicità e superficie."),
  o("Flap intimale mobile con doppio lume: dissezione", False, 'distrattore', 0, "Non c'è una membrana sottile che divide il lume in due canali: il materiale è spesso, irregolare e calcifico."),
  o("Parete regolare, spessore medio-intimale normale, nessuna placca", False, 'distrattore', 0, "Le placche sono evidenti su entrambe le pareti."),
  o("Ateromasia carotidea con placche calcifiche; la stenosi non si gradua in B-mode: servono color Doppler e Doppler pulsato con PSV, EDV e rapporto ICA/CCA secondo i criteri SRU (metodo NASCET)", True, 'secondario', 1, "Il consenso SRU gradua la stenosi della carotide interna con le velocità (per esempio PSV ≥ 230 cm/s e rapporto ICA/CCA > 4 per la stenosi ≥ 70%), non con l'impressione in B-mode; le linee guida ESVS 2023 usano il metodo NASCET. Sotto una placca calcifica con ombra si misura la velocità subito a valle della placca; se non è valutabile si completa con angio-TC o angio-RM."),
  o("Stenosi superiore al 70% certa, da mandare direttamente all'endoarteriectomia", False, 'distrattore', 1, "Il B-mode da solo non basta per graduare la stenosi, a maggior ragione con un cono d'ombra; la decisione chirurgica tiene conto anche dei sintomi."),
  o("Esame completo e negativo: nessun controllo", False, 'distrattore', 1, "Le placche ci sono e l'esame non è completo senza il Doppler."),
 ],
 'spiegazione': "Il referto dell'ecocolordoppler dei tronchi sovraortici segue un ordine preciso: per ogni lato carotide comune, biforcazione e carotide interna, carotide esterna; poi le placche (sede, estensione, ecogenicità, superficie regolare o ulcerata), le velocità e il grado di stenosi, infine vertebrali e succlavie. "
   "Il grado di stenosi della carotide interna si stabilisce con le velocità, secondo il consenso della Society of Radiologists in Ultrasound: PSV < 125 cm/s senza placca visibile = normale; PSV < 125 cm/s con placca = stenosi < 50%; PSV 125-230 cm/s = stenosi 50-69%; PSV > 230 cm/s = stenosi ≥ 70%, con criteri aggiuntivi (EDV, rapporto ICA/CCA). L'impressione in B-mode non basta: il lume può essere nascosto dall'ombra delle calcificazioni, come qui. "
   "Le linee guida ESVS 2023 esprimono il grado di stenosi con il metodo NASCET e decidono la terapia tenendo conto dei sintomi; nei pazienti asintomatici la base è la terapia medica dei fattori di rischio. "
   "Nota: la collezione pubblica fornisce solo un'immagine in B-mode per esempio, senza velocità e senza calibrazione: il caso serve a riconoscere e descrivere le placche e a sapere che cosa manca per completare l'esame.",
 'regola': "In ecografia la stenosi carotidea si gradua con le velocità del Doppler (criteri SRU, metodo NASCET), non con il B-mode; un cono d'ombra da calcio nasconde il lume e va segnalato.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Collezione Ar-PlaqSegm1: immagine con placche segnate a mano da medici esperti (maschera di segmentazione); grado di stenosi e velocità non forniti."},
 'serie_iniziale': 0, 'riquadri': 1, 'localizza': True,
 'vista': {'serie': 0, 'idx': 0, 'wc': 127, 'ww': 255, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 285, 'y': 235}, 'b': {'x': 495, 'y': 335}}, 'nota': "Placca calcifica della parete profonda con cono d'ombra"},
 'riferimenti': [
   R('i', "Grant EG, et al. Carotid artery stenosis: gray-scale and Doppler US diagnosis. Society of Radiologists in Ultrasound Consensus Conference. Radiology 2003;229(2):340-346.", '10.1148/radiol.2292030516'),
   R('i', "Naylor R, et al. European Society for Vascular Surgery (ESVS) 2023 clinical practice guidelines on the management of atherosclerotic carotid and vertebral artery disease. Eur J Vasc Endovasc Surg 2023;65(1):7-111.", '10.1016/j.ejvs.2022.04.011'),
   R('l', "Ar-PlaqSegm1: First Argentine database of B-mode ultrasound images for atherosclerotic plaque segmentation. Mendeley Data, v2, 2026.", '10.17632/8srkpz52dy.2')],
 'fonte': {'archivio': 'Mendeley Data', 'collezione': 'Ar-PlaqSegm1 (Centro Privado Blossom DMO, Córdoba, Argentina)', 'soggetto': 'immagine n. 181 (PNG preelaborato, convertito in DICOM: non è un DICOM originale)',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.17632/8srkpz52dy.2',
   'citazione': 'Ar-PlaqSegm1: First Argentine database of B-mode ultrasound images for atherosclerotic plaque segmentation. Mendeley Data, versione 2, DOI 10.17632/8srkpz52dy.2, CC BY 4.0. Immagine convertita da PNG in DICOM, senza altre modifiche.'},
 'nota_docente': "Controllato da Claude il 16/12/2026 come radiologo esperto, su richiesta dell'utente: placca calcifica con cono d'ombra e seconda placca della parete vicina confermate nell'immagine; il caso non chiede di graduare la stenosi. Caso creato da Claude il 16/12/2026 per dare un caso al modello di referto «Ecocolordoppler dei tronchi sovraortici». Ar-PlaqSegm1 n. 181 (CC BY 4.0), scelta tra le 340 immagini con placca per l'area della maschera e la didattica (placca calcifica sporgente con ombra e seconda placca sulla parete vicina); le immagini 170 e 232 della collezione sono doppioni. Limiti dichiarati nel caso: una sola immagine B-mode, senza Doppler, senza calibrazione, senza età, sesso, lato né segmento (il pittogramma della collezione indica la biforcazione con la sonda sulla comune). Lo scenario clinico è didattico. Punti per un eventuale secondo parere: descrizione delle placche e sede (comune distale o bulbo).",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Neck vessel ultrasound: follow-up in a patient with risk factors",
 c['titolo_interno']: "Calcified carotid plaques of the far and near wall with acoustic shadowing: stenosis not gradable on B-mode (Ar-PlaqSegm1 no. 181)",
 c['quesito']: "carotid check in a patient with cardiovascular risk factors",
 c['anamnesi']: "Middle-aged or elderly adult with hypertension and dyslipidaemia, without neurological symptoms. Teaching scenario: neck vessel ultrasound. Only one longitudinal B-mode image of the scan is available, without colour or pulsed Doppler (as supplied by the public collection). The image was converted from PNG into DICOM and has no calibration in millimetres.",
 c['domanda']: "Describe the carotid wall and say what is needed to complete the exam.",
 'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più corretta?': 'What is the most correct conclusion?',
 c['spiegazione']: "The report of a carotid and vertebral duplex follows a precise order: for each side common carotid, bifurcation and internal carotid, external carotid; then the plaques (site, extent, echogenicity, smooth or ulcerated surface), the velocities and the degree of stenosis, and finally vertebral and subclavian arteries. "
   "The degree of internal carotid stenosis is set by velocities, according to the Society of Radiologists in Ultrasound consensus: PSV < 125 cm/s without visible plaque = normal; PSV < 125 cm/s with plaque = stenosis < 50%; PSV 125-230 cm/s = stenosis 50-69%; PSV > 230 cm/s = stenosis ≥ 70%, with additional criteria (EDV, ICA/CCA ratio). The B-mode impression is not enough: the lumen can be hidden by the shadow of calcifications, as here. "
   "The 2023 ESVS guidelines express the degree of stenosis with the NASCET method and decide treatment taking symptoms into account; in asymptomatic patients the basis is medical therapy of risk factors. "
   "Note: the public collection supplies only one B-mode image per example, without velocities or calibration: the case is for recognising and describing plaques and knowing what is missing to complete the exam.",
 c['regola']: "On ultrasound carotid stenosis is graded with Doppler velocities (SRU criteria, NASCET method), not with B-mode; an acoustic shadow from calcium hides the lumen and must be reported.",
 c['esito_clinico']['testo']: "Ar-PlaqSegm1 collection: image with plaques outlined by hand by expert physicians (segmentation mask); degree of stenosis and velocities not provided.",
 c['vista']['nota']: "Calcified plaque of the far wall with acoustic shadowing",
 c['nota_docente']: "Checked by Claude on 16/12/2026 as an expert radiologist, at the user's request: calcified plaque with acoustic shadow and second near-wall plaque confirmed on the image; the case does not ask to grade the stenosis. Case created by Claude on 16/12/2026 to give a case to the «Carotid and vertebral duplex ultrasound» report template. Ar-PlaqSegm1 no. 181 (CC BY 4.0), chosen among the 340 images with plaque for mask area and teaching value (protruding calcified plaque with shadowing and a second plaque on the near wall); images 170 and 232 of the collection are duplicates. Limits stated in the case: a single B-mode image, without Doppler, calibration, age, sex, side or segment (the collection's pictogram shows the bifurcation with the probe on the common carotid). The clinical scenario is a teaching one. Points for a possible second opinion: description of the plaques and site (distal common carotid or bulb).",
}
OP = [
 ("Large hyperechoic irregular plaque of the far wall, calcified, protruding into the lumen", "In the centre of the image: the very bright material with irregular margins protruding into the black lumen is a calcified plaque."),
 ("Posterior acoustic shadow under the calcified plaque, hiding the wall and part of the lumen", "Calcium reflects almost all the ultrasound: below the plaque the image is dark. In the shadow the lumen and wall cannot be assessed, which is why stenosis cannot be measured on B-mode."),
 ("Second echogenic plaque of the near wall, in the same segment", "Above and to the right of the main plaque: the near wall is also thickened by an echogenic plaque. Plaques are described by site, extent, echogenicity and surface."),
 ("Mobile intimal flap with a double lumen: dissection", "There is no thin membrane dividing the lumen into two channels: the material is thick, irregular and calcified."),
 ("Smooth wall, normal intima-media thickness, no plaque", "Plaques are evident on both walls."),
 ("Carotid atherosclerosis with calcified plaques; stenosis cannot be graded on B-mode: colour and pulsed Doppler with PSV, EDV and ICA/CCA ratio according to the SRU criteria (NASCET method) are needed", "The SRU consensus grades internal carotid stenosis by velocities (for example PSV ≥ 230 cm/s and ICA/CCA ratio > 4 for stenosis ≥ 70%), not by the B-mode impression; the 2023 ESVS guidelines use the NASCET method. Under a shadowing calcified plaque the velocity is measured just beyond the plaque; if it cannot be assessed, CT or MR angiography completes the study."),
 ("Certain stenosis above 70%, to be sent directly for endarterectomy", "B-mode alone is not enough to grade stenosis, even less so with an acoustic shadow; the surgical decision also takes symptoms into account."),
 ("Complete and negative exam: no follow-up", "The plaques are there and the exam is not complete without Doppler."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
p = json.load(open(W + 'programma.json'))
def giro(x):
    if isinstance(x, dict):
        if x.get('id') == 'ictus-vasi' and CID not in x['casi']: x['casi'].append(CID)
        for v in x.values(): giro(v)
    elif isinstance(x, list):
        for v in x: giro(v)
giro(p); open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
print(CID, 'ok')
