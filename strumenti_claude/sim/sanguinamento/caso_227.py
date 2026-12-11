# caso_227.py (10/12/2026): caso SIMULATO di sanguinamento attivo: ematoma vero della coscia destra con stravaso di
# contrasto aggiunto al computer, angio-TC TotalSegmentator s0774 (donna di 75 anni, CC BY 4.0; simula.py,
# scrivi_dicom_ts.py, anonimizza.py). Scrive caso.json, traduzione inglese e titolo. NON rivisto: visibile False.
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-227'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi: {'tipo': t, 'testo': x, 'doi': doi}
c = {'id': CID, 'visibile': False,
 'titolo': "🧪 SIMULATO – Angio-TC: coscia destra gonfia e calo dell'emoglobina",
 'titolo_interno': "Caso simulato: ematoma intramuscolare della coscia destra (vero) con stravaso attivo di contrasto (aggiunto al computer), angio-TC TotalSegmentator s0774 — DA CONFERMARE",
 'distretto': 'Arti inferiori', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'quesito': 'coscia destra gonfia in paziente anticoagulata: ematoma? sanguina ancora?',
 'anamnesi': "🧪 Caso SIMULATO: lo stravaso di contrasto è stato aggiunto al computer; l'ematoma della coscia è vero. Scenario didattico: donna di 75 anni in terapia anticoagulante orale, coscia destra gonfia e dolente da un giorno, emoglobina scesa da 12 a 8,5 g/dl, pressione 100/60. Angio-TC dell'aorta addominale e degli arti inferiori in fase arteriosa.",
 'domanda': "Che cosa vedi nella coscia destra? Il sanguinamento è ancora attivo? Che cosa proponi?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Voluminoso ematoma intramuscolare nella parte anteriore della coscia destra, che è aumentata di volume rispetto alla sinistra", True, 'secondario', 0, "I muscoli anteriori della coscia destra sono sostituiti da una raccolta disomogenea, di densità simile al muscolo o un po' più alta (sangue di qualche ora o giorno). Il confronto con la coscia sinistra rende evidente l'aumento di volume."),
  o("Dentro l'ematoma, una macchia irregolare di mezzo di contrasto fuori dai vasi, densa quasi come le arterie: stravaso attivo", True, 'principale', 0, "Lo spot (immagini 222-249, davanti al femore) non ha la forma di un vaso: è una nube irregolare che non si continua nelle fette vicine come un tubo. In un esame a due fasi si vedrebbe allargarsi nella fase tardiva: è il segno che il sanguinamento continua."),
  o("Arteria femorale superficiale destra pervia", True, 'secondario', 0, "Le arterie principali sono opacizzate: il sanguinamento viene da rami muscolari, che sono quelli da embolizzare."),
  o("Trombosi della vena femorale destra", False, 'distrattore', 0, "In fase arteriosa le vene non sono ancora opacizzate: non si possono giudicare, e comunque non spiegano lo spot di contrasto."),
  o("Ascesso dei muscoli della coscia con bolle d'aria", False, 'distrattore', 0, "Non ci sono bolle né una parete che prende contrasto; la storia (anticoagulante, calo dell'emoglobina) è quella di un ematoma."),
  o("Ematoma della coscia con sanguinamento attivo: comunicazione immediata; correggere la coagulazione (sospendere e antagonizzare l'anticoagulante), sostenere il circolo e proporre l'angiografia con embolizzazione dei rami che sanguinano", True, 'principale', 1, "Nei pazienti anticoagulati con ematomi spontanei dei tessuti molli e stravaso attivo l'embolizzazione arteriosa ferma il sanguinamento nella grande maggioranza dei casi (Dohan, AJR 2015); la chirurgia resta per i fallimenti o la sindrome compartimentale."),
  o("Ematoma senza sanguinamento in atto: osservazione e TC di controllo tra una settimana", False, 'distrattore', 1, "Lo spot di contrasto è un sanguinamento in atto, e l'emoglobina sta scendendo: aspettare non è sicuro."),
  o("Intervento chirurgico d'urgenza come primo passo in tutti i casi", False, 'distrattore', 1, "In un ematoma con stravaso la prima scelta, se c'è un'angiografia disponibile, è l'embolizzazione; la chirurgia è per la sindrome compartimentale o se l'embolizzazione non riesce."),
 ],
 'spiegazione': "Gli ematomi spontanei dei muscoli (coscia, ileopsoas, parete addominale) sono una complicanza dei farmaci anticoagulanti, soprattutto negli anziani. La TC serve a confermare l'ematoma, misurarlo e soprattutto a dire se sanguina ancora: il segno è lo stravaso attivo, una raccolta di mezzo di contrasto fuori dai vasi, irregolare, con densità vicina a quella delle arterie nella fase arteriosa, che in fase tardiva si allarga e cambia forma (in un'emorragia ferma, invece, l'ematoma è omogeneo e senza spot). "
   "Lo stravaso va distinto da un'arteria tagliata di traverso (rotonda, continua nelle fette vicine) e da calcificazioni (molto più dense, presenti anche senza contrasto): per questo il protocollo ideale ha la fase senza contrasto, l'arteriosa e la tardiva. "
   "Con lo stravaso attivo la gestione è multidisciplinare: correggere la coagulazione e sostenere il circolo (linee guida europee sul sanguinamento maggiore; documento ACC 2020 sui pazienti in anticoagulanti orali) e, se il sanguinamento continua o c'è lo spot, angiografia con embolizzazione dei rami muscolari che sanguinano. Nel referto: sede e dimensioni dell'ematoma, presenza e sede dello stravaso, arteria probabile di origine, segni di sindrome compartimentale; comunicazione immediata. "
   "🧪 Caso simulato: l'ematoma della coscia è vero (TotalSegmentator, angio-TC ricampionata a 1,5 mm, una sola fase); lo spot di contrasto è stato aggiunto al computer.",
 'regola': "Ematoma + macchia di contrasto fuori dai vasi, densa come le arterie = sanguinamento attivo: avvisa subito e pensa all'embolizzazione.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 231, 'wc': 100, 'ww': 500, 'zoom': 1.6, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 44, 'y': 84}, 'b': {'x': 70, 'y': 110}}, 'nota': 'Stravaso attivo di contrasto dentro l\'ematoma della coscia destra'},
 'comunicazione': {'livello': 'immediata', 'accettabili': [], 'destinatari': ['ps', 'richiedente'], 'parole': ['stravaso', 'ematoma'], 'motivo': "Sanguinamento in atto in una paziente anticoagulata con calo dell'emoglobina: serve una decisione subito (coagulazione, embolizzazione)."},
 'riferimenti': [
   R('i', "Rossaint R, et al. The European guideline on management of major bleeding and coagulopathy following trauma: sixth edition. Crit Care 2023;27:80.", '10.1186/s13054-023-04327-7'),
   R('i', "Tomaselli GF, et al. 2020 ACC expert consensus decision pathway on management of bleeding in patients on oral anticoagulants. J Am Coll Cardiol 2020;76:594-622.", '10.1016/j.jacc.2020.04.053'),
   R('l', "Dohan A, et al. Spontaneous soft-tissue hemorrhage in anticoagulated patients: safety and efficacy of embolization. AJR Am J Roentgenol 2015;204:1303-1310.", '10.2214/AJR.14.12578'),
   R('l', "Wasserthal J, et al. TotalSegmentator: robust segmentation of 104 anatomic structures in CT images. Radiol Artif Intell 2023;5:e230024.", '10.1148/ryai.230024')],
 'fonte': {'archivio': 'Zenodo (TotalSegmentator v2), non TCIA', 'collezione': 'TotalSegmentator dataset v2.0.1', 'soggetto': 's0774 (immagini modificate)', 'doi': '10.5281/zenodo.10047292',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://zenodo.org/records/10047292',
   'citazione': 'Wasserthal J. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dataset v2.0.1, Zenodo, https://doi.org/10.5281/zenodo.10047292. Immagini modificate per la didattica: stravaso di contrasto aggiunto al computer dentro un ematoma vero (caso simulato).',
   'nota': 'Volume NIfTI della collezione (ricampionato a 1,5 mm) convertito in DICOM da radio-quiz.it: non è un DICOM originale.'},
 'nota_docente': "Da controllare dal docente: caso SIMULATO creato da Claude il 10/12/2026 per l'argomento «Sanguinamento attivo: trovarlo e decidere il trattamento» (capitoli ESR B-I-8 e B-I-4), che non aveva casi. Base: TotalSegmentator s0774, donna di 75 anni, «ct angiography pelvis-leg», patologia indicata dalla collezione «bleeding» (CC BY 4.0). L'ematoma intramuscolare anteriore della coscia destra è VERO (lettura di Claude: coscia destra aumentata di volume, raccolta disomogenea nei muscoli anteriori; da confermare); Claude non ha trovato uno stravaso sicuro nell'esame originale. Simulazione (sim/sanguinamento/simula.py): spot irregolare di circa 8 ml, 70-350 HU, davanti al femore (immagini 222-249). Una sola fase arteriosa (la collezione non ha la tardiva). Anamnesi, anticoagulante ed emoglobina sono uno scenario didattico.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
s = json.load(open(f'{Q}casi-free/{CID}/serie.json')); s[0]['descrizione'] = 'Angio-TC aorta addominale e arti inferiori, fase arteriosa (1,5 mm, simulata)'
json.dump(s, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: '🧪 SIMULATED – CT angiography: swollen right thigh and falling haemoglobin',
 c['titolo_interno']: 'Simulated case: intramuscular haematoma of the right thigh (real) with active contrast extravasation (added by computer), CT angiography TotalSegmentator s0774 — TO BE CONFIRMED',
 c['quesito']: 'swollen right thigh in an anticoagulated patient: haematoma? still bleeding?',
 c['anamnesi']: "🧪 SIMULATED case: the contrast extravasation was added by computer; the thigh haematoma is real. Teaching scenario: 75-year-old woman on oral anticoagulants, swollen and painful right thigh for one day, haemoglobin down from 12 to 8.5 g/dl, blood pressure 100/60. Arterial-phase CT angiography of the abdominal aorta and lower limbs.",
 c['domanda']: 'What do you see in the right thigh? Is the bleeding still active? What do you propose?',
 c['spiegazione']: "Spontaneous muscle haematomas (thigh, iliopsoas, abdominal wall) are a complication of anticoagulants, especially in the elderly. CT confirms and measures the haematoma and, above all, shows whether it is still bleeding: the sign is active extravasation, a collection of contrast outside the vessels, irregular, with density close to that of the arteries in the arterial phase, which grows and changes shape in the delayed phase (in a bleed that has stopped the haematoma is homogeneous and without a spot). "
   "Extravasation must be told apart from an artery cut across (round, continuing on adjacent slices) and from calcifications (much denser, present without contrast too): that is why the ideal protocol has unenhanced, arterial and delayed phases. "
   "With active extravasation management is multidisciplinary: correct coagulation and support the circulation (European guideline on major bleeding; 2020 ACC pathway for patients on oral anticoagulants) and, if bleeding continues or there is a spot, angiography with embolization of the bleeding muscle branches. In the report: site and size of the haematoma, presence and site of extravasation, likely artery of origin, signs of compartment syndrome; immediate communication. "
   "🧪 Simulated case: the thigh haematoma is real (TotalSegmentator, CT angiography resampled to 1.5 mm, single phase); the contrast spot was added by computer.",
 c['regola']: 'Haematoma + contrast blush outside the vessels, as dense as the arteries = active bleeding: call at once and think of embolization.',
 c['vista']['nota']: 'Active contrast extravasation inside the right thigh haematoma',
 c['comunicazione']['motivo']: 'Ongoing bleeding in an anticoagulated patient with falling haemoglobin: a decision is needed now (coagulation, embolization).',
 c['nota_docente']: "To be checked by the teacher: SIMULATED case created by Claude on 10/12/2026 for the topic “Active bleeding: find it and decide the treatment” (ESR chapters B-I-8 and B-I-4), which had no cases. Base: TotalSegmentator s0774, 75-year-old woman, “ct angiography pelvis-leg”, pathology given by the collection “bleeding” (CC BY 4.0). The anterior intramuscular haematoma of the right thigh is REAL (Claude's reading: enlarged right thigh, heterogeneous collection in the anterior muscles; to be confirmed); Claude found no definite extravasation in the original scan. Simulation (sim/sanguinamento/simula.py): irregular spot of about 8 ml, 70-350 HU, anterior to the femur (images 222-249). Single arterial phase (the collection has no delayed phase). History, anticoagulant and haemoglobin are a teaching scenario.",
 'Angio-TC aorta addominale e arti inferiori, fase arteriosa (1,5 mm, simulata)': 'CT angiography of the abdominal aorta and lower limbs, arterial phase (1.5 mm, simulated)',
}
OP = [
 ("Large intramuscular haematoma in the anterior right thigh, which is enlarged compared with the left", "The anterior muscles of the right thigh are replaced by a heterogeneous collection, with density similar to or slightly higher than muscle (blood a few hours or days old). Comparison with the left thigh makes the enlargement obvious."),
 ("Inside the haematoma, an irregular blush of contrast outside the vessels, almost as dense as the arteries: active extravasation", "The spot (images 222-249, anterior to the femur) does not have the shape of a vessel: it is an irregular cloud that does not continue on adjacent slices like a tube. On a two-phase scan it would grow in the delayed phase: the sign that bleeding continues."),
 ("Right superficial femoral artery patent", "The main arteries are opacified: bleeding comes from muscle branches, which are the ones to embolize."),
 ("Thrombosis of the right femoral vein", "In the arterial phase the veins are not yet opacified: they cannot be assessed, and in any case they do not explain the contrast spot."),
 ("Abscess of the thigh muscles with gas bubbles", "There are no bubbles and no enhancing wall; the history (anticoagulant, falling haemoglobin) is that of a haematoma."),
 ("Thigh haematoma with active bleeding: immediate communication; correct coagulation (stop and reverse the anticoagulant), support the circulation and propose angiography with embolization of the bleeding branches", "In anticoagulated patients with spontaneous soft-tissue haematomas and active extravasation, arterial embolization stops the bleeding in the great majority of cases (Dohan, AJR 2015); surgery is kept for failures or compartment syndrome."),
 ("Haematoma without ongoing bleeding: observation and follow-up CT in one week", "The contrast spot is ongoing bleeding, and haemoglobin is falling: waiting is not safe."),
 ("Emergency surgery as the first step in all cases", "In a haematoma with extravasation the first choice, if angiography is available, is embolization; surgery is for compartment syndrome or if embolization fails."),
]
for op, (t, n) in zip(c['opzioni'], OP): EN[op['testo']] = t; EN[op['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(f'{W}lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(f'{W}lingua/casi/_titoli.json', 'w'), ensure_ascii=False); print('ok')
