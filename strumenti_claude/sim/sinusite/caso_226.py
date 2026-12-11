# caso_226.py (10/12/2026): caso SIMULATO di sinusite mascellare acuta destra su TC del massiccio facciale
# TotalSegmentator s1406 (uomo di 47 anni, CC BY 4.0; simula.py, scrivi_dicom_ts.py, anonimizza.py). Scrive caso.json,
# la traduzione inglese e il titolo. NON rivisto dal medico: visibile False.
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-226'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi: {'tipo': t, 'testo': x, 'doi': doi}
c = {'id': CID, 'visibile': False,
 'titolo': '🧪 SIMULATO – TC del massiccio facciale: dolore al volto e febbre',
 'titolo_interno': "Caso simulato: rinosinusite mascellare acuta destra (ispessimento mucoso, livello idroaereo con bolle) su TC del massiccio facciale TotalSegmentator s1406 — DA CONFERMARE",
 'distretto': 'Testa-collo', 'modalita': 'TC', 'difficolta': 'Base',
 'quesito': 'dolore al volto e febbre: sinusite? complicanze?',
 'anamnesi': "🧪 Caso SIMULATO: la sinusite è stata aggiunta al computer su una TC vera senza patologie. Scenario didattico: uomo di 47 anni con dolore al volto a destra, ostruzione nasale e secrezione purulenta da 10 giorni, con febbre e peggioramento dopo un iniziale miglioramento. TC del massiccio facciale senza mezzo di contrasto.",
 'domanda': "Descrivi i seni paranasali e concludi: che cosa aggiunge la TC?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Livello idroaereo nel seno mascellare destro: liquido nella parte posteriore, aria davanti, con qualche bolla", True, 'principale', 0, "Con il paziente supino il liquido si raccoglie dietro e il livello è una linea dritta, orizzontale nell'immagine assiale. Il livello idroaereo, con le bolle nel secreto, è il segno TC che più si associa alla sinusite acuta."),
  o("Ispessimento della mucosa lungo le pareti del seno mascellare destro", True, 'secondario', 0, "La mucosa normale non si vede; qui c'è una banda di tessuto di circa 3 mm lungo tutte le pareti. Da solo l'ispessimento mucoso è frequente anche in chi non ha sintomi."),
  o("Seno mascellare sinistro, seni frontali e sfenoide aerati", True, 'secondario', 0, "Il confronto con il lato sano aiuta: il seno mascellare sinistro è nero (aria), senza livelli."),
  o("Massa che erode le pareti ossee del seno", False, 'distrattore', 0, "Le pareti ossee sono integre: niente erosione, che farebbe pensare a un tumore o a un'infezione aggressiva (fungina invasiva)."),
  o("Opacamento completo del seno con calcificazioni al centro", False, 'distrattore', 0, "È l'aspetto tipico della palla fungina (micetoma); qui il seno è pieno solo per metà e non ci sono calcificazioni."),
  o("Raccolta nell'orbita destra lungo la parete mediale", False, 'distrattore', 0, "L'orbita è normale. L'ascesso sottoperiosteo è una complicanza della sinusite etmoidale e va cercato quando ci sono edema palpebrale, dolore ai movimenti oculari o calo della vista."),
  o("Quadro compatibile con rinosinusite acuta mascellare destra, senza complicanze orbitarie o intracraniche visibili. La diagnosi e la terapia sono cliniche; la TC serve se si sospettano complicanze, se i sintomi non migliorano con la terapia o prima di un intervento", True, 'principale', 1, "Secondo EPOS 2020 e i criteri di appropriatezza ACR la rinosinusite acuta non complicata non richiede immagini: la TC si fa per le complicanze (orbita, cervello), nelle forme ricorrenti o croniche e per la chirurgia."),
  o("Rinosinusite cronica: intervento chirurgico endoscopico", False, 'distrattore', 1, "I sintomi durano da 10 giorni, non da più di 12 settimane: è una forma acuta, e la chirurgia non è il primo passo."),
  o("Tumore del seno mascellare: RM con mezzo di contrasto e biopsia", False, 'distrattore', 1, "Il livello idroaereo, le bolle e le pareti integre sono di un processo infiammatorio, non di un tumore."),
 ],
 'spiegazione': "La rinosinusite acuta si diagnostica con la clinica: ostruzione o secrezione nasale con dolore o pressione al volto o riduzione dell'olfatto per meno di 12 settimane. La forma batterica è più probabile con febbre alta, dolore forte da un lato, secrezione purulenta o peggioramento dopo un iniziale miglioramento («doppio peggioramento»). "
   "Le immagini non servono nella forma non complicata (EPOS 2020; ACR Appropriateness Criteria). Si chiede la TC del massiccio facciale quando si sospettano complicanze (orbita: edema palpebrale, proptosi, dolore ai movimenti oculari, calo della vista; cervello: cefalea intensa, segni neurologici), nelle forme ricorrenti o croniche e prima della chirurgia endoscopica; con le complicanze serve il mezzo di contrasto, e spesso la RM. "
   "Reperti: il livello idroaereo e il secreto con bolle sono i segni più legati alla fase acuta; l'ispessimento mucoso da solo è aspecifico (si trova in molte TC di persone senza sintomi). Nel referto: seni coinvolti, livelli, pervietà del complesso ostiomeatale, pareti ossee, orbite e fossa cranica anteriore. "
   "🧪 Caso simulato: ispessimento mucoso, liquido e bolle sono stati aggiunti al computer su una TC vera (TotalSegmentator, ricampionata a 1,5 mm e con molto rumore), quindi l'immagine è meno nitida di una TC clinica.",
 'regola': "Livello idroaereo in un seno = sinusite acuta probabile; la TC si fa per le complicanze o per la chirurgia, non per fare la diagnosi.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 46, 'wc': 50, 'ww': 350, 'zoom': 1.6, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 27, 'y': 30}, 'b': {'x': 49, 'y': 58}}, 'nota': 'Livello idroaereo nel seno mascellare destro'},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': ['richiedente'], 'parole': ['mascellare', 'livello'], 'motivo': 'Sinusite acuta senza complicanze: basta il referto.'},
 'riferimenti': [
   R('i', "Fokkens WJ, et al. European Position Paper on Rhinosinusitis and Nasal Polyps 2020. Rhinology 2020;58(Suppl S29):1-464.", '10.4193/Rhin20.600'),
   R('i', "Kirsch CFE, et al. ACR Appropriateness Criteria® Sinonasal Disease. J Am Coll Radiol 2017;14(11S):S550-S559.", '10.1016/j.jacr.2017.08.041'),
   R('i', "Chow AW, et al. IDSA clinical practice guideline for acute bacterial rhinosinusitis in children and adults (executive summary). Clin Infect Dis 2012;54:1041-1045.", '10.1093/cid/cir1043'),
   R('l', "Wasserthal J, et al. TotalSegmentator: robust segmentation of 104 anatomic structures in CT images. Radiol Artif Intell 2023;5:e230024.", '10.1148/ryai.230024')],
 'fonte': {'archivio': 'Zenodo (TotalSegmentator v2), non TCIA', 'collezione': 'TotalSegmentator dataset v2.0.1', 'soggetto': 's1406 (immagini modificate)', 'doi': '10.5281/zenodo.10047292',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://zenodo.org/records/10047292',
   'citazione': 'Wasserthal J. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dataset v2.0.1, Zenodo, https://doi.org/10.5281/zenodo.10047292. Immagini modificate per la didattica: ispessimento mucoso, livello idroaereo e bolle aggiunti al computer (caso simulato).',
   'nota': 'Volume NIfTI della collezione (ricampionato a 1,5 mm) convertito in DICOM da radio-quiz.it: non è un DICOM originale.'},
 'nota_docente': "Da controllare dal docente: caso SIMULATO creato da Claude il 10/12/2026 per l'argomento «Seni paranasali, orbita e massiccio facciale» (capitolo ESR B-I-7), che non aveva casi e per cui non c'è una fonte aperta con patologia. Base: TotalSegmentator s1406, uomo di 47 anni, «ct gesichtshead», senza patologie indicate (CC BY 4.0). Simulazione (sim/sinusite/simula.py): seno mascellare destro (17 ml) con mucosa di circa 3 mm (32 HU), liquido nella metà posteriore (18 HU, circa 5 ml) con livello orizzontale e 5 piccole bolle; rumore come quello dell'esame. Seno sinistro, frontali, sfenoide, orbite non modificati. Limiti: 1,5 mm e rumore alto; livello netto, senza menisco. La storia clinica è uno scenario didattico.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
s = json.load(open(f'{Q}casi-free/{CID}/serie.json')); s[0]['descrizione'] = 'TC massiccio facciale senza mezzo di contrasto (1,5 mm, simulata)'
json.dump(s, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: '🧪 SIMULATED – Facial CT: facial pain and fever',
 c['titolo_interno']: 'Simulated case: acute right maxillary rhinosinusitis (mucosal thickening, air-fluid level with bubbles) on facial CT TotalSegmentator s1406 — TO BE CONFIRMED',
 c['quesito']: 'facial pain and fever: sinusitis? complications?',
 c['anamnesi']: "🧪 SIMULATED case: the sinusitis was added by computer to a real CT without disease. Teaching scenario: 47-year-old man with right facial pain, nasal obstruction and purulent discharge for 10 days, with fever and worsening after initial improvement. Unenhanced CT of the facial bones.",
 c['domanda']: 'Describe the paranasal sinuses and conclude: what does CT add?',
 c['spiegazione']: "Acute rhinosinusitis is a clinical diagnosis: nasal obstruction or discharge with facial pain or pressure or reduced smell for less than 12 weeks. A bacterial form is more likely with high fever, severe one-sided pain, purulent discharge or worsening after initial improvement (“double sickening”). "
   "Imaging is not needed in uncomplicated disease (EPOS 2020; ACR Appropriateness Criteria). CT of the facial bones is requested when complications are suspected (orbit: eyelid oedema, proptosis, pain on eye movement, reduced vision; brain: severe headache, neurological signs), in recurrent or chronic disease and before endoscopic surgery; with complications contrast is needed, and often MRI. "
   "Findings: an air-fluid level and bubbly secretions are the signs most linked to the acute phase; mucosal thickening alone is non-specific (it is found in many CTs of people without symptoms). In the report: sinuses involved, levels, patency of the ostiomeatal complex, bony walls, orbits and anterior cranial fossa. "
   "🧪 Simulated case: mucosal thickening, fluid and bubbles were added by computer to a real CT (TotalSegmentator, resampled to 1.5 mm and very noisy), so the image is less sharp than a clinical CT.",
 c['regola']: 'Air-fluid level in a sinus = probable acute sinusitis; CT is done for complications or surgery, not to make the diagnosis.',
 c['vista']['nota']: 'Air-fluid level in the right maxillary sinus',
 c['comunicazione']['motivo']: 'Acute sinusitis without complications: the report is enough.',
 c['nota_docente']: "To be checked by the teacher: SIMULATED case created by Claude on 10/12/2026 for the topic “Paranasal sinuses, orbit and facial skeleton” (ESR chapter B-I-7), which had no cases and has no open source with disease. Base: TotalSegmentator s1406, 47-year-old man, “ct gesichtshead”, no disease indicated (CC BY 4.0). Simulation (sim/sinusite/simula.py): right maxillary sinus (17 ml) with ~3 mm mucosa (32 HU), fluid in the posterior half (18 HU, ~5 ml) with a horizontal level and 5 small bubbles; noise as in the scan. Left sinus, frontal, sphenoid and orbits unchanged. Limits: 1.5 mm and high noise; sharp level, no meniscus. The clinical history is a teaching scenario.",
 'TC massiccio facciale senza mezzo di contrasto (1,5 mm, simulata)': 'Facial CT without contrast (1.5 mm, simulated)',
}
OP = [
 ("Air-fluid level in the right maxillary sinus: fluid posteriorly, air in front, with a few bubbles", "With the patient supine, fluid collects posteriorly and the level is a straight line, horizontal on the axial image. An air-fluid level, with bubbles in the secretions, is the CT sign most associated with acute sinusitis."),
 ("Mucosal thickening along the walls of the right maxillary sinus", "Normal mucosa is not visible; here there is a band of tissue of about 3 mm along all the walls. On its own, mucosal thickening is also common in people without symptoms."),
 ("Left maxillary sinus, frontal sinuses and sphenoid aerated", "Comparison with the healthy side helps: the left maxillary sinus is black (air), with no levels."),
 ("Mass eroding the bony walls of the sinus", "The bony walls are intact: no erosion, which would suggest a tumour or an aggressive (invasive fungal) infection."),
 ("Complete opacification of the sinus with central calcifications", "This is the typical appearance of a fungus ball (mycetoma); here the sinus is only half full and there are no calcifications."),
 ("Collection in the right orbit along the medial wall", "The orbit is normal. A subperiosteal abscess is a complication of ethmoid sinusitis and should be looked for when there is eyelid oedema, pain on eye movement or reduced vision."),
 ("Findings consistent with acute right maxillary rhinosinusitis, without visible orbital or intracranial complications. Diagnosis and treatment are clinical; CT is useful if complications are suspected, if symptoms do not improve with treatment or before surgery", "According to EPOS 2020 and the ACR appropriateness criteria, uncomplicated acute rhinosinusitis does not require imaging: CT is done for complications (orbit, brain), in recurrent or chronic forms and for surgery."),
 ("Chronic rhinosinusitis: endoscopic surgery", "Symptoms have lasted 10 days, not more than 12 weeks: it is an acute form, and surgery is not the first step."),
 ("Maxillary sinus tumour: contrast-enhanced MRI and biopsy", "The air-fluid level, bubbles and intact walls point to an inflammatory process, not a tumour."),
]
for op, (t, n) in zip(c['opzioni'], OP): EN[op['testo']] = t; EN[op['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(f'{W}lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(f'{W}lingua/casi/_titoli.json', 'w'), ensure_ascii=False); print('ok')
