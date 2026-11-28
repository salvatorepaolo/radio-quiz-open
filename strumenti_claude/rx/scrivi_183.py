# scrivi_183.py (28/11/2026): caso simulato di emorragia subaracnoidea delle cisterne della base su TC encefalo
# TotalSegmentator v2 s1194 (CC BY 4.0, uomo di 18 anni). Immagini già in casi-free/caso-tcia-183
# (strumenti_claude/sim/encefalo_basi: prepara.py, simula_esa.py, scrivi_dicom.py; poi anonimizza.py e meta_serie.py).
# Scrive caso.json, la traduzione inglese e aggiunge il caso ai percorsi urgenze, neuro e simulati.
import json, os
B = os.environ.get('RQ_BASE', '/Volumes/Caloggero/piattaforma-quiz/')
ID = 'caso-tcia-183'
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
    'aggiornato': '2026-11-28 21:45',
    'titolo': t('🧪 SIMULATO – TC encefalo senza mdc: cefalea improvvisa «la peggiore della vita» in un ragazzo',
                '🧪 SIMULATED – Non-contrast head CT: sudden «worst headache of my life» in a young man'),
    'titolo_interno': t("Caso simulato: emorragia subaracnoidea acuta con sangue denso nelle cisterne della base (soprasellare, interpeduncolare, ambiens, quadrigeminale, prepontina) e nel tratto iniziale delle scissure silviane, senza sangue nei ventricoli (Fisher modificato 3); probabile origine aneurismatica (TotalSegmentator s1194, immagini modificate)",
                        'Simulated case: acute subarachnoid haemorrhage with thick blood in the basal cisterns (suprasellar, interpeduncular, ambient, quadrigeminal, prepontine) and in the proximal Sylvian fissures, without intraventricular blood (modified Fisher 3); probable aneurysmal origin (TotalSegmentator s1194, modified images)'),
    'distretto': 'Encefalo',
    'quesito': t('cefalea improvvisa', 'sudden headache'),
    'modalita': 'TC',
    'difficolta': 'Intermedio',
    'anamnesi': t("CASO SIMULATO: la TC è vera (archivio pubblico, uomo di 18 anni senza emorragia), il sangue è stato aggiunto al computer; storia clinica di fantasia. Ragazzo di 18 anni; la madre ha il rene policistico. Un'ora fa, mentre sollevava pesi in palestra, cefalea violentissima comparsa in un istante («la peggiore della mia vita»), vomito, rigidità del collo. Vigile e orientato (GCS 15), nessun deficit. TC dell'encefalo senza mezzo di contrasto dal Pronto soccorso.",
                  "SIMULATED CASE: the CT is real (public archive, 18-year-old man without haemorrhage), the blood was added by computer; the clinical history is fictional. 18-year-old man; his mother has polycystic kidney disease. One hour ago, while lifting weights at the gym, an extremely severe headache reaching its peak within an instant («the worst of my life»), vomiting, neck stiffness. Alert and oriented (GCS 15), no deficits. Non-contrast head CT requested by the Emergency department."),
    'domanda': t("C'è sangue? Dove si trova, che quadro è e quale esame serve subito dopo?",
                 'Is there blood? Where is it, what pattern is it, and which test is needed immediately afterwards?'),
    'sezioni': [
        {'nome': t('Reperti', 'Findings'), 'domanda': t('Che cosa vedi?', 'What do you see?')},
        {'nome': t('Conclusioni', 'Conclusions'), 'domanda': t('Qual è la conclusione?', 'What is the conclusion?'), 'singola': True},
    ],
    'opzioni': [
        opz("Iperdensità (circa 50-65 HU) al posto del liquor nelle cisterne della base: cisterna soprasellare «a stella», interpeduncolare, ambiens attorno al mesencefalo, quadrigeminale e prepontina: emorragia subaracnoidea acuta",
            'Hyperdensity (about 50-65 HU) replacing CSF in the basal cisterns: «star-shaped» suprasellar cistern, interpeduncular, ambient around the midbrain, quadrigeminal and prepontine: acute subarachnoid haemorrhage',
            True, 'principale', 0,
            "Immagini circa 56-93 (dall'alto); la stella soprasellare è più evidente verso l'immagine 69. Nella TC normale le stesse cisterne sono nere (liquor, circa 5 HU).",
            'Images about 56-93 (from the top); the suprasellar star is clearest around image 69. On a normal CT the same cisterns are black (CSF, about 5 HU).'),
        opz("Sangue anche nel tratto iniziale delle due scissure silviane",
            'Blood also in the proximal part of both Sylvian fissures',
            True, 'secondario', 0),
        opz("Ventricoli di dimensioni normali, senza sangue; corni temporali non dilatati (per ora nessun idrocefalo); nessun ematoma nel parenchima",
            'Normal-sized ventricles without blood; temporal horns not dilated (no hydrocephalus for now); no parenchymal haematoma',
            True, 'secondario', 0),
        opz("Raccolta extra-assiale a semiluna lungo la convessità", 'Crescent-shaped extra-axial collection along the convexity',
            False, 'distrattore', 0),
        opz("Livello liquido-sangue nei corni occipitali dei ventricoli laterali", 'Fluid-blood level in the occipital horns of the lateral ventricles',
            False, 'distrattore', 0),
        opz("Iperdensità limitata a un solco della convessità frontale (emorragia subaracnoidea della convessità)",
            'Hyperdensity limited to one frontal convexity sulcus (convexity subarachnoid haemorrhage)',
            False, 'distrattore', 0),
        opz("Emorragia subaracnoidea acuta delle cisterne della base e delle silviane, Fisher modificato 3, quadro tipico della rottura di un aneurisma: comunicare subito; angio-TC del circolo intracranico, neurochirurgo o neuroradiologo interventista, controllo della pressione",
            'Acute subarachnoid haemorrhage of the basal cisterns and Sylvian fissures, modified Fisher 3, typical of a ruptured aneurysm: report immediately; intracranial CT angiography, neurosurgeon or interventional neuroradiologist, blood pressure control',
            True, 'secondario', 1),
        opz("Emorragia perimesencefalica non aneurismatica: nessun altro esame, dimissione dopo 24 ore",
            'Non-aneurysmal perimesencephalic haemorrhage: no further tests, discharge after 24 hours',
            False, 'distrattore', 1),
        opz("TC negativa: puntura lombare fra 12 ore per cercare la xantocromia",
            'Negative CT: lumbar puncture in 12 hours to look for xanthochromia',
            False, 'distrattore', 1),
        opz("Meningite: antibiotico e puntura lombare subito", 'Meningitis: antibiotics and immediate lumbar puncture', False, 'distrattore', 1),
    ],
    'spiegazione': t("La cefalea «a rombo di tuono» (massima in meno di un minuto) va considerata un'emorragia subaracnoidea fino a prova contraria. La TC senza contrasto entro 6 ore dall'esordio è molto sensibile: il sangue acuto sostituisce il liquor e rende bianche cisterne e solchi che di solito sono neri. I punti da guardare: cisterna soprasellare (la «stella»), interpeduncolare, ambiens, quadrigeminale, prepontina, scissure silviane e interemisferica, corni temporali (idrocefalo precoce) e ventricoli (livelli di sangue nei corni occipitali). La scala di Fisher modificata (0-4) unisce lo spessore del sangue cisternale e la presenza di sangue nei ventricoli e stima il rischio di vasospasmo: qui sangue spesso senza ventricoli = grado 3. Un sangue diffuso nelle cisterne e nelle silviane fa pensare a un aneurisma rotto: serve subito l'angio-TC e la presa in carico per escluderlo dal circolo (spirale o clip) entro 24 ore. L'emorragia perimesencefalica non aneurismatica resta davanti al mesencefalo e al ponte, senza silviane né interemisferica, e richiede comunque l'angio-TC. Il rene policistico in famiglia aumenta il rischio di aneurismi; a 18 anni sono rari, ma il quadro va trattato come aneurismatico finché l'angio-TC non dice altro.",
                     "A thunderclap headache (peak intensity within one minute) must be considered a subarachnoid haemorrhage until proven otherwise. Non-contrast CT within 6 hours of onset is highly sensitive: acute blood replaces CSF and turns white the cisterns and sulci that are normally black. Areas to check: suprasellar cistern (the «star»), interpeduncular, ambient, quadrigeminal, prepontine, Sylvian and interhemispheric fissures, temporal horns (early hydrocephalus) and ventricles (blood levels in the occipital horns). The modified Fisher scale (0-4) combines the thickness of cisternal blood and the presence of intraventricular blood and estimates the risk of vasospasm: here thick blood without ventricular blood = grade 3. Diffuse blood in the cisterns and Sylvian fissures suggests a ruptured aneurysm: CT angiography is needed immediately, with treatment to exclude it from the circulation (coiling or clipping) within 24 hours. Non-aneurysmal perimesencephalic haemorrhage stays in front of the midbrain and pons, without Sylvian or interhemispheric blood, and still requires CT angiography. Polycystic kidney disease in the family increases the risk of aneurysms; at 18 they are rare, but the picture must be treated as aneurysmal until CT angiography says otherwise."),
    'regola': t("Cefalea a rombo di tuono: guarda una per una le cisterne della base (la stella soprasellare deve essere nera), le silviane, i corni temporali e i ventricoli; se c'è sangue, angio-TC subito.",
                'Thunderclap headache: check the basal cisterns one by one (the suprasellar star must be black), the Sylvian fissures, the temporal horns and the ventricles; if there is blood, CT angiography immediately.'),
    'esito_clinico': {'tipo': 'altro', 'testo': t("Caso simulato: emorragia subaracnoidea aggiunta al computer su una TC dell'encefalo senza emorragia (TotalSegmentator s1194, uomo di 18 anni).",
                                                  'Simulated case: subarachnoid haemorrhage added by computer to a head CT without haemorrhage (TotalSegmentator s1194, 18-year-old man).')},
    'fonte': {
        'archivio': 'Zenodo (TotalSegmentator v2), non TCIA',
        'collezione': 'TotalSegmentator dataset v2.0.1',
        'soggetto': 's1194 (immagini modificate)',
        'doi': '10.5281/zenodo.10047292',
        'licenza': 'CC BY 4.0',
        'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
        'citazione': 'Wasserthal J. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dataset v2.0.1, Zenodo, https://doi.org/10.5281/zenodo.10047292. Immagini modificate per la didattica: emorragia subaracnoidea aggiunta al computer (caso simulato).',
        'url': 'https://zenodo.org/records/10047292',
        'nota': "Volume NIfTI della collezione (1,5 mm) convertito in DICOM da radio-quiz.it: non è un DICOM originale.",
    },
    'serie_iniziale': 0,
    'riquadri': 1,
    'checklist': 'obbligatoria',
    'vista': {'serie': 0, 'idx': 69, 'wc': 40, 'ww': 80, 'zoom': 1, 'panX': 0, 'panY': 0,
              'segno': {'a': {'x': 70, 'y': 80}, 'b': {'x': 92, 'y': 80}},
              'nota': t('Cisterna soprasellare «a stella» piena di sangue', 'Suprasellar «star» cistern filled with blood')},
    'comunicazione': {
        'livello': 'immediata', 'accettabili': ['urgente'], 'destinatari': ['ps', 'richiedente'],
        'parole': ['subaracnoidea', 'aneurisma', 'angio'],
        'motivo': t("Emorragia subaracnoidea: rischio di nuovo sanguinamento nelle prime ore; va detta subito a voce al medico del Pronto soccorso per l'angio-TC, il controllo della pressione e il neurochirurgo; poi va scritta nel referto.",
                    'Subarachnoid haemorrhage: risk of rebleeding in the first hours; it must be told immediately by voice to the Emergency physician for CT angiography, blood pressure control and the neurosurgeon; then it is written in the report.'),
    },
    'richiesta': {'reparto': t('Pronto soccorso', 'Emergency department'), 'priorita': 'PS',
                  'lab': [[t('Pressione arteriosa', 'Blood pressure'), t('168/96 mmHg (dato di fantasia)', '168/96 mmHg (fictional value)')]],
                  'allergie': '', 'farmaci': t('Nessuno', 'None'),
                  'dispositivi': '', 'gravidanza': ''},
    'nota_docente': "CASO SIMULATO creato da Claude il 28/11/2026. Base: TotalSegmentator v2.0.1 s1194 (Zenodo 10047292, CC BY 4.0; meta.csv: uomo di 18 anni, «ct head», GE LightSpeed VCT, patologia «unclear»: alla lettura nessuna emorragia né lesione evidente), 147 fette a 1,5 mm, rumore circa 7 HU (più granulosa della TC del 177). Simulazione (strumenti_claude/sim/encefalo_basi/simula_esa.py): frazione di liquor per voxel dalla densità; il sangue (64 HU ± 3, rumore originale) parte dalla cisterna soprasellare e si espande lungo il liquor connesso (distanza geodetica): pieno entro 45 mm, poi cala fino a 100 mm; ventricoli esclusi con scatole fissate guardando le immagini. Risultato: circa 34 mL di sangue equivalente, immagini 56-93; cisterne della base e silviane prossimali, interemisferica e convessità quasi pulite. Limiti: niente aneurisma visibile (serve l'angio-TC, che non c'è), sangue nelle silviane meno abbondante che in molti casi reali, encefalo giovane con spazi liquorali piccoli. NON ancora rivisto dal medico.",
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
