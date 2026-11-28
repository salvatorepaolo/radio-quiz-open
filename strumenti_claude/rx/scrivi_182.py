# scrivi_182.py (28/11/2026): caso simulato di ematoma subdurale acuto della convessità destra su TC encefalo
# TotalSegmentator v2 s1417 (CC BY 4.0, donna di 70 anni). Immagini già in casi-free/caso-tcia-182
# (strumenti_claude/sim/encefalo_basi: prepara.py, simula_sdh.py, scrivi_dicom.py; poi anonimizza.py e meta_serie.py).
# Scrive caso.json, la traduzione inglese e aggiunge il caso ai percorsi urgenze, neuro e simulati.
import json, os
B = os.environ.get('RQ_BASE', '/Volumes/Caloggero/piattaforma-quiz/')
ID = 'caso-tcia-182'
C = B + 'casi-free/' + ID + '/'
T = {}


def t(it, en):
    T[it] = en
    return it


def opz(it, en, corretta, tipo, sezione, nota=None, nota_en=None):
    o = {'testo': t(it, en), 'corretta': corretta, 'tipo': tipo, 'sezione': sezione}
    if nota:
        o['nota'] = t(nota, nota_en)
    return o


c = {
    'id': ID,
    'visibile': True,
    'aggiornato': '2026-11-28 21:30',
    'titolo': t('🧪 SIMULATO – TC encefalo senza mdc: caduta in casa in donna anziana in terapia anticoagulante',
                '🧪 SIMULATED – Non-contrast head CT: fall at home in an elderly woman on anticoagulants'),
    'titolo_interno': t("Caso simulato: ematoma subdurale acuto della convessità destra fronto-parieto-temporale, spessore massimo circa 10 mm, senza spostamento della linea mediana, in encefalo atrofico (TotalSegmentator s1417, immagini modificate)",
                        'Simulated case: acute subdural haematoma over the right fronto-parieto-temporal convexity, maximum thickness about 10 mm, without midline shift, in an atrophic brain (TotalSegmentator s1417, modified images)'),
    'distretto': 'Encefalo',
    'quesito': t('trauma cranico minore in terapia anticoagulante', 'minor head injury on anticoagulants'),
    'modalita': 'TC',
    'difficolta': 'Intermedio',
    'anamnesi': t("CASO SIMULATO: la TC è vera (archivio pubblico, donna di 70 anni senza emorragia), l'ematoma è stato aggiunto al computer; storia clinica di fantasia. Donna di 70 anni in terapia con apixaban per fibrillazione atriale. Tre ore fa è caduta in casa battendo il lato destro della testa, senza perdita di coscienza. Ora cefalea e lieve confusione (GCS 14), nessun deficit di forza. TC dell'encefalo senza mezzo di contrasto dal Pronto soccorso.",
                  "SIMULATED CASE: the CT is real (public archive, 70-year-old woman without haemorrhage), the haematoma was added by computer; the clinical history is fictional. 70-year-old woman on apixaban for atrial fibrillation. Three hours ago she fell at home, hitting the right side of her head, without loss of consciousness. Now headache and mild confusion (GCS 14), no motor deficit. Non-contrast head CT requested by the Emergency department."),
    'domanda': t("C'è sangue? Se sì, in quale compartimento, quanto è spesso e che cosa va fatto subito?",
                 'Is there blood? If so, in which compartment, how thick is it, and what must be done immediately?'),
    'sezioni': [
        {'nome': t('Reperti', 'Findings'), 'domanda': t('Che cosa vedi?', 'What do you see?')},
        {'nome': t('Conclusioni', 'Conclusions'), 'domanda': t('Qual è la conclusione?', 'What is the conclusion?'), 'singola': True},
    ],
    'opzioni': [
        opz("Raccolta extra-assiale iperdensa (circa 65-70 HU) a semiluna lungo la convessità destra, dalla regione frontale a quella parietale e temporale, spessore massimo circa 10 mm: ematoma subdurale acuto",
            'Hyperdense extra-axial crescent-shaped collection (about 65-70 HU) along the right convexity, from the frontal to the parietal and temporal regions, maximum thickness about 10 mm: acute subdural haematoma',
            True, 'principale', 0,
            "Immagini circa 23-75 (dall'alto), più spesso verso l'immagine 54. Concavo verso il cervello e non limitato dalle suture: subdurale, non epidurale. Con finestra 40/80 il sangue si confonde con l'osso: usare anche una finestra «subdurale» (centro 70-80, ampiezza 200-300).",
            'Images about 23-75 (from the top), thickest around image 54. Concave towards the brain and not limited by the sutures: subdural, not epidural. With a 40/80 window the blood blends with the bone: also use a «subdural» window (centre 70-80, width 200-300).'),
        opz("Solchi della convessità destra meno evidenti rispetto alla sinistra (lieve effetto massa); linea mediana in asse, nessuna erniazione, ventricoli simmetrici",
            'Sulci of the right convexity less visible than on the left (mild mass effect); midline central, no herniation, symmetric ventricles',
            True, 'secondario', 0),
        opz("Allargamento dei solchi e dei ventricoli in rapporto all'età (atrofia), che lascia spazio alla raccolta",
            'Widening of sulci and ventricles in keeping with age (atrophy), which leaves room for the collection',
            True, 'secondario', 0),
        opz("Raccolta biconvessa (a lente) limitata dalle suture, sotto una frattura della squama temporale",
            'Biconvex (lens-shaped) collection limited by the sutures, under a fracture of the temporal squama',
            False, 'distrattore', 0),
        opz("Raccolta a semiluna ipodensa come il liquor (ematoma cronico)",
            'Crescent-shaped collection as hypodense as CSF (chronic haematoma)',
            False, 'distrattore', 0),
        opz("Iperdensità lineari nei solchi e nelle cisterne della base (subaracnoidea)",
            'Linear hyperdensities in the sulci and basal cisterns (subarachnoid)',
            False, 'distrattore', 0),
        opz("Focolaio iperdenso intraparenchimale frontale (contusione emorragica)",
            'Intraparenchymal frontal hyperdense focus (haemorrhagic contusion)',
            False, 'distrattore', 0),
        opz("Ematoma subdurale acuto destro di circa 10 mm senza spostamento della linea mediana, in paziente anticoagulata: comunicare subito al Pronto soccorso; antagonizzare l'anticoagulante, consulenza neurochirurgica urgente, controllo clinico e TC ravvicinato",
            'Acute right subdural haematoma of about 10 mm without midline shift, in an anticoagulated patient: report immediately to the Emergency department; reverse the anticoagulant, urgent neurosurgical consultation, close clinical monitoring and repeat CT',
            True, 'secondario', 1),
        opz("Ematoma epidurale da lacerazione dell'arteria meningea media: craniotomia in urgenza senza altre valutazioni",
            'Epidural haematoma from a middle meningeal artery tear: emergency craniotomy without further assessment',
            False, 'distrattore', 1),
        opz("Igroma subdurale da atrofia, senza importanza: dimissione",
            'Subdural hygroma due to atrophy, of no importance: discharge',
            False, 'distrattore', 1),
        opz("TC negativa per lesioni traumatiche: proseguire l'anticoagulante e osservare 24 ore",
            'CT negative for traumatic lesions: continue the anticoagulant and observe for 24 hours',
            False, 'distrattore', 1),
    ],
    'spiegazione': t("Nell'anziano in terapia anticoagulante anche una caduta banale richiede la TC dell'encefalo: il rischio di emorragia è alto e i segni clinici possono essere sfumati. L'ematoma subdurale acuto sta tra dura e aracnoide, nasce di solito dalle vene a ponte (tese nell'encefalo atrofico), è iperdenso, ha forma a semiluna concava verso il cervello, attraversa le suture ma non la falce né il tentorio. L'epidurale invece è biconvesso, limitato dalle suture, spesso sotto una frattura. Con la finestra standard (40/80) una raccolta sottile si confonde con la teca: va guardata con una finestra più larga (centro 70-80, ampiezza 200-300) e nelle ricostruzioni coronali. Nel referto servono sede, estensione, spessore massimo perpendicolare alla teca, spostamento della linea mediana, erniazioni, cisterne. Le linee guida della Brain Trauma Foundation indicano l'evacuazione per spessore oltre 10 mm o spostamento oltre 5 mm, indipendentemente dal GCS; qui siamo al limite, con atrofia che compensa: la decisione è del neurochirurgo, intanto si antagonizza l'anticoagulante e si ripete la TC se la clinica cambia.",
                     "In elderly patients on anticoagulants even a trivial fall requires a head CT: the risk of bleeding is high and clinical signs may be subtle. Acute subdural haematoma lies between the dura and arachnoid, usually arises from bridging veins (stretched in an atrophic brain), is hyperdense, crescent-shaped and concave towards the brain, crosses sutures but not the falx or tentorium. Epidural haematoma is instead biconvex, limited by sutures, often under a fracture. With the standard window (40/80) a thin collection blends with the skull: it must be viewed with a wider window (centre 70-80, width 200-300) and on coronal reconstructions. The report must give site, extent, maximum thickness perpendicular to the skull, midline shift, herniation and cisterns. Brain Trauma Foundation guidelines recommend evacuation for thickness over 10 mm or shift over 5 mm regardless of GCS; here we are at the threshold, with atrophy compensating: the decision lies with the neurosurgeon; meanwhile the anticoagulant is reversed and CT is repeated if the clinical picture changes."),
    'regola': t("Trauma cranico in anticoagulato: cerca il sangue extra-assiale con una finestra larga oltre a quella standard; misura lo spessore massimo e lo spostamento della linea mediana (soglie 10 mm e 5 mm).",
                'Head injury on anticoagulants: look for extra-axial blood with a wide window as well as the standard one; measure maximum thickness and midline shift (thresholds 10 mm and 5 mm).'),
    'esito_clinico': {'tipo': 'altro', 'testo': t("Caso simulato: ematoma subdurale destro aggiunto al computer su una TC dell'encefalo senza emorragia (TotalSegmentator s1417, donna di 70 anni).",
                                                  'Simulated case: right subdural haematoma added by computer to a head CT without haemorrhage (TotalSegmentator s1417, 70-year-old woman).')},
    'fonte': {
        'archivio': 'Zenodo (TotalSegmentator v2), non TCIA',
        'collezione': 'TotalSegmentator dataset v2.0.1',
        'soggetto': 's1417 (immagini modificate)',
        'doi': '10.5281/zenodo.10047292',
        'licenza': 'CC BY 4.0',
        'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
        'citazione': 'Wasserthal J. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dataset v2.0.1, Zenodo, https://doi.org/10.5281/zenodo.10047292. Immagini modificate per la didattica: ematoma subdurale aggiunto al computer (caso simulato).',
        'url': 'https://zenodo.org/records/10047292',
        'nota': "Volume NIfTI della collezione (ricampionato a 1,5 mm) convertito in DICOM da radio-quiz.it: non è un DICOM originale.",
    },
    'serie_iniziale': 0,
    'riquadri': 1,
    'checklist': 'obbligatoria',
    'vista': {'serie': 0, 'idx': 54, 'wc': 75, 'ww': 215, 'zoom': 1, 'panX': 0, 'panY': 0,
              'segno': {'a': {'x': 20.5, 'y': 59}, 'b': {'x': 27.5, 'y': 59}},
              'nota': t('Ematoma subdurale acuto della convessità destra, circa 10 mm in questa sezione', 'Acute subdural haematoma over the right convexity, about 10 mm on this slice')},
    'comunicazione': {
        'livello': 'immediata', 'accettabili': ['urgente'], 'destinatari': ['ps', 'richiedente'],
        'parole': ['subdurale', 'ematoma', 'anticoagulante', 'neurochirurg'],
        'motivo': t("Emorragia intracranica in una paziente anticoagulata: va detta subito a voce al medico del Pronto soccorso, perché bisogna antagonizzare l'anticoagulante e chiamare il neurochirurgo; poi va scritta nel referto.",
                    'Intracranial haemorrhage in an anticoagulated patient: it must be told immediately by voice to the Emergency physician, because the anticoagulant must be reversed and the neurosurgeon called; then it is written in the report.'),
    },
    'richiesta': {'reparto': t('Pronto soccorso', 'Emergency department'), 'priorita': 'PS',
                  'lab': [[t('Emoglobina', 'Haemoglobin'), t('12,1 g/dL (dato di fantasia)', '12.1 g/dL (fictional value)')],
                          [t('Piastrine', 'Platelets'), t('210.000/µL (dato di fantasia)', '210,000/µL (fictional value)')]],
                  'allergie': '', 'farmaci': t('Apixaban 5 mg due volte al giorno (ultima dose stamattina), bisoprololo', 'Apixaban 5 mg twice daily (last dose this morning), bisoprolol'),
                  'dispositivi': '', 'gravidanza': ''},
    'nota_docente': "CASO SIMULATO creato da Claude il 28/11/2026. Base: TotalSegmentator v2.0.1 s1417 (Zenodo 10047292, CC BY 4.0; meta.csv: donna di 70 anni, «ct head», test set, nessuna patologia dichiarata; atrofia e lieve leucoaraiosi visibili), 114 fette a 1,5 mm, orientamento obliquo conservato dall'affine. Simulazione (strumenti_claude/sim/encefalo_basi/simula_sdh.py): spazio intracranico dal cervello dilatato fino alla teca; spessore come funzione liscia della direzione dal centro della testa (massimo verso destra, poco sopra il centro, più esteso in senso antero-posteriore), solo nell'emisfero destro a oltre 10 mm dalla linea mediana; sangue 68 HU ± 3 con il rumore originale; cervello sottostante compresso verso l'interno in una fascia di 40 mm (spostamento massimo 9,4 mm), linea mediana non spostata. Risultato: 50 mL, spessore massimo perpendicolare circa 9,5-10 mm (7 pixel sull'assiale all'immagine 54), estensione cranio-caudale 80 mm (immagini 23-75), antero-posteriore 137 mm. Limiti: niente sangue lungo falce e tentorio, niente spostamento della linea mediana (plausibile con l'atrofia), risoluzione 1,5 mm. NON ancora rivisto dal medico.",
}

json.dump(c, open(C + 'caso.json', 'w'), ensure_ascii=False, indent=1)
json.dump(T, open(B + 'cloud/web/lingua/casi/' + ID + '.json', 'w'), ensure_ascii=False)
Ti = json.load(open(B + 'cloud/web/lingua/casi/_titoli.json'))
Ti[c['titolo']] = T[c['titolo']]
Ti[c['quesito']] = T[c['quesito']]
json.dump(Ti, open(B + 'cloud/web/lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
for f, ind in (('cloud/web/percorsi.json', 1), ('cloud/web/lingua/en/percorsi.json', None)):
    p = json.load(open(B + f))
    for x in p:
        if x['id'] in ('urgenze', 'neuro', 'simulati') and ID not in x['casi']:
            x['casi'].append(ID)
    json.dump(p, open(B + f, 'w'), ensure_ascii=False, indent=ind)
print('ok', len(T))
