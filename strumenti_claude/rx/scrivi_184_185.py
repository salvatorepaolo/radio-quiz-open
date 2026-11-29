# scrivi_184_185.py (28/11/2026): due TC dell'encefalo REALI con patologia, dalla collezione TotalSegmentator v2
# (Zenodo 10047292, CC BY 4.0): s1150 (donna di 45 anni, «ct head», patologia «unclear») e s1409 (uomo di 87 anni,
# «ct head», test set). Immagini non modificate, NIfTI 1,5 mm convertito in DICOM (strumenti_claude/sim/encefalo_basi:
# prepara.py, scrivi_dicom.py; poi anonimizza.py e meta_serie.py). L'archivio NON dà storia clinica né diagnosi:
# i casi chiedono di descrivere i reperti e di ragionare sulla diagnosi differenziale; la lettura è di Claude.
import json, os
B = os.environ.get('RQ_BASE', '/Volumes/Caloggero/piattaforma-quiz/')
AGG = '2026-11-28 22:50'
FONTE = lambda s: {
    'archivio': 'Zenodo (TotalSegmentator v2), non TCIA',
    'collezione': 'TotalSegmentator dataset v2.0.1',
    'soggetto': s,
    'doi': '10.5281/zenodo.10047292',
    'licenza': 'CC BY 4.0',
    'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
    'citazione': 'Wasserthal J. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dataset v2.0.1, Zenodo, https://doi.org/10.5281/zenodo.10047292.',
    'url': 'https://zenodo.org/records/10047292',
    'nota': "Volume NIfTI della collezione (ricampionato a 1,5 mm) convertito in DICOM da radio-quiz.it: non è un DICOM originale. Immagini non modificate. La collezione non fornisce storia clinica né diagnosi.",
}


def scrivi(ID, fn, percorsi):
    T = {}

    def t(it, en):
        T[it] = en
        return it

    def opz(it, en, corretta, tipo, sezione, nota=None, nota_en=None):
        o = {'testo': t(it, en), 'corretta': corretta, 'tipo': tipo, 'sezione': sezione}
        if nota:
            o['nota'] = t(nota, nota_en)
        return o
    c = fn(t, opz)
    C = B + 'casi-free/' + ID + '/'
    json.dump(c, open(C + 'caso.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(T, open(B + 'cloud/web/lingua/casi/' + ID + '.json', 'w'), ensure_ascii=False)
    Ti = json.load(open(B + 'cloud/web/lingua/casi/_titoli.json'))
    Ti[c['titolo']] = T[c['titolo']]
    Ti[c['quesito']] = T[c['quesito']]
    json.dump(Ti, open(B + 'cloud/web/lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
    for f, ind in (('cloud/web/percorsi.json', 1), ('cloud/web/lingua/en/percorsi.json', None)):
        p = json.load(open(B + f))
        for x in p:
            if x['id'] in percorsi and ID not in x['casi']:
                x['casi'].append(ID)
        json.dump(p, open(B + f, 'w'), ensure_ascii=False, indent=ind)
    print(ID, 'ok', len(T))


def c184(t, opz):
    return {
        'id': 'caso-tcia-184', 'visibile': True, 'aggiornato': AGG,
        'titolo': t('TC encefalo senza mdc: donna di 45 anni', 'Non-contrast head CT: 45-year-old woman'),
        'titolo_interno': t("Caso reale: lesione intra-assiale frontale profonda destra di circa 4 cm, iso-lievemente iperdensa, che si estende oltre la linea mediana nel frontale sinistro (probabile ginocchio del corpo calloso), con edema vasogenico esteso ed effetto massa; diagnosi non nota (diagnosi differenziale: linfoma, metastasi, glioma di alto grado, ematoma subacuto) — TotalSegmentator s1150",
                            'Real case: deep right frontal intra-axial lesion of about 4 cm, iso- to slightly hyperdense, extending across the midline into the left frontal lobe (probably the genu of the corpus callosum), with extensive vasogenic oedema and mass effect; diagnosis unknown (differential: lymphoma, metastasis, high-grade glioma, subacute haematoma) — TotalSegmentator s1150'),
        'distretto': 'Encefalo', 'quesito': t('lesione encefalica da caratterizzare', 'brain lesion to characterise'),
        'modalita': 'TC', 'difficolta': 'Avanzato',
        'anamnesi': t("CASO REALE da archivio pubblico. L'archivio fornisce solo età e sesso: donna di 45 anni, TC dell'encefalo senza mezzo di contrasto. Nessuna storia clinica né diagnosi disponibili: il caso chiede di descrivere bene i reperti e di ragionare come se fosse il primo esame.",
                      "REAL CASE from a public archive. The archive only provides age and sex: 45-year-old woman, non-contrast head CT. No clinical history or diagnosis available: the case asks you to describe the findings well and to reason as if this were the first examination."),
        'domanda': t('Descrivi la lesione: sede, densità, edema, effetto massa. Quali diagnosi consideri e quale esame chiedi dopo?',
                     'Describe the lesion: site, density, oedema, mass effect. Which diagnoses do you consider and which test do you request next?'),
        'sezioni': [
            {'nome': t('Reperti', 'Findings'), 'domanda': t('Che cosa vedi?', 'What do you see?')},
            {'nome': t('Conclusioni', 'Conclusions'), 'domanda': t('Qual è la conclusione?', 'What is the conclusion?'), 'singola': True},
        ],
        'opzioni': [
            opz("Lesione rotondeggiante intra-assiale frontale profonda destra, accanto al corno frontale, di circa 4 cm, isodensa o lievemente iperdensa rispetto al parenchima (circa 35-40 HU contro 28 della sostanza bianca)",
                'Rounded intra-axial deep right frontal lesion, next to the frontal horn, about 4 cm, isodense or slightly hyperdense compared with brain parenchyma (about 35-40 HU versus 28 for white matter)',
                True, 'principale', 0,
                "Immagini circa 36-52 (dall'alto), più grande verso l'immagine 44. Misure di Claude, approssimative: circa 4 × 4 × 2,5-3 cm.",
                'Images about 36-52 (from the top), largest around image 44. Claude\'s measurements, approximate: about 4 × 4 × 2.5-3 cm.'),
            opz("Una componente con la stessa densità oltrepassa la linea mediana nel lobo frontale sinistro, davanti ai ventricoli (probabile coinvolgimento del ginocchio del corpo calloso, o seconda lesione)",
                'A component of the same density crosses the midline into the left frontal lobe, in front of the ventricles (probable involvement of the genu of the corpus callosum, or a second lesion)',
                True, 'secondario', 0,
                "Si vede bene verso le immagini 42-46: oltre la linea mediana la densità è 36-42 HU contro 28-30 della sostanza bianca sinistra lontana. Una lesione che attraversa il corpo calloso «a farfalla» fa pensare soprattutto a linfoma e glioblastoma.",
                'Best seen around images 42-46: beyond the midline the density is 36-42 HU versus 28-30 in the distant left white matter. A lesion crossing the corpus callosum in a «butterfly» pattern suggests above all lymphoma and glioblastoma.'),
            opz("Ampia ipodensità digitiforme della sostanza bianca frontale e parietale destra che risparmia la corteccia (edema vasogenico)",
                'Extensive finger-like hypodensity of the right frontal and parietal white matter sparing the cortex (vasogenic oedema)',
                True, 'secondario', 0),
            opz("Effetto massa: ventricolo laterale destro compresso e solchi dell'emisfero destro cancellati; atrio del ventricolo sinistro relativamente ampio",
                'Mass effect: compressed right lateral ventricle and effaced sulci of the right hemisphere; relatively wide atrium of the left ventricle',
                True, 'secondario', 0,
                "Lo spostamento della linea mediana va misurato sul setto pellucido, perpendicolare alla linea che unisce le inserzioni anteriore e posteriore della falce: qui la falce non è calcificata e la misura è difficile.",
                'Midline shift should be measured at the septum pellucidum, perpendicular to the line joining the anterior and posterior falx attachments: here the falx is not calcified and the measurement is difficult.'),
            opz("Ipodensità di corteccia e sostanza bianca in un territorio arterioso, con perdita della differenziazione grigio-bianca",
                'Hypodensity of cortex and white matter in an arterial territory, with loss of grey-white differentiation',
                False, 'distrattore', 0),
            opz("Raccolta extra-assiale a base durale con osso iperostosico", 'Dural-based extra-axial collection with hyperostotic bone',
                False, 'distrattore', 0),
            opz("Lesione cistica con parete sottile e contenuto liquido (densità acqua)", 'Cystic lesion with a thin wall and fluid content (water density)',
                False, 'distrattore', 0),
            opz("Lesione intra-assiale frontale destra con edema vasogenico ed effetto massa: diagnosi differenziale fra linfoma (sede profonda vicino ai ventricoli, densità spontaneamente alta), metastasi, glioma di alto grado ed ematoma subacuto in fase isodensa; RM con gadolinio, valutazione neurochirurgica; se si sospetta un linfoma, evitare i cortisonici prima della biopsia se le condizioni lo permettono",
                'Right frontal intra-axial lesion with vasogenic oedema and mass effect: differential diagnosis between lymphoma (deep site near the ventricles, spontaneously high density), metastasis, high-grade glioma and subacute haematoma in the isodense phase; gadolinium MRI, neurosurgical assessment; if lymphoma is suspected, avoid corticosteroids before biopsy if the clinical condition allows',
                True, 'secondario', 1),
            opz("Ictus ischemico acuto: trombolisi", 'Acute ischaemic stroke: thrombolysis', False, 'distrattore', 1),
            opz("Meningioma: controllo fra un anno", 'Meningioma: follow-up in one year', False, 'distrattore', 1),
            opz("Ascesso certo: solo terapia antibiotica, nessun altro esame", 'Definite abscess: antibiotics only, no further tests', False, 'distrattore', 1),
        ],
        'spiegazione': t("Davanti a una lesione con edema alla TC senza contrasto le domande sono: è dentro o fuori dal cervello? quanto è densa? che edema c'è? quanto spazio occupa? Qui la lesione è circondata da parenchima (intra-assiale), profonda, vicino al corno frontale, e una sua parte sembra attraversare la linea mediana (corpo calloso); l'edema è digitiforme e risparmia la corteccia (vasogenico, tipico dei tumori e degli ascessi, diverso dall'edema citotossico dell'ischemia che coinvolge anche la corteccia). Una densità spontanea uguale o un po' superiore a quella della corteccia indica una lesione molto cellulata (linfoma, alcune metastasi, medulloblastoma nei bambini) oppure sangue in fase subacuta. La TC non basta: serve la RM con gadolinio (con diffusione e perfusione) per distinguere linfoma (restrizione della diffusione, impregnazione omogenea), glioblastoma (necrosi, impregnazione ad anello irregolare), metastasi (spesso multiple, alla giunzione grigio-bianca) ed ematoma. Nel sospetto di linfoma i cortisonici possono far ridurre la lesione e rendere la biopsia non diagnostica. Una lesione con effetto massa va comunicata in modo urgente.",
                         "When a lesion with oedema is seen on non-contrast CT, the questions are: is it inside or outside the brain? how dense is it? what kind of oedema? how much space does it occupy? Here the lesion is surrounded by parenchyma (intra-axial), deep, near the frontal horn, and part of it seems to cross the midline (corpus callosum); the oedema is finger-like and spares the cortex (vasogenic, typical of tumours and abscesses, unlike the cytotoxic oedema of ischaemia which also involves the cortex). Spontaneous density equal to or slightly above that of the cortex indicates a highly cellular lesion (lymphoma, some metastases, medulloblastoma in children) or blood in the subacute phase. CT is not enough: gadolinium MRI (with diffusion and perfusion) is needed to distinguish lymphoma (restricted diffusion, homogeneous enhancement), glioblastoma (necrosis, irregular ring enhancement), metastases (often multiple, at the grey-white junction) and haematoma. If lymphoma is suspected, corticosteroids can shrink the lesion and make the biopsy non-diagnostic. A lesion with mass effect must be reported urgently."),
        'regola': t("Lesione con edema in TC: intra o extra-assiale, densità spontanea, tipo di edema, effetto massa; la diagnosi si fa con la RM.",
                    'Lesion with oedema on CT: intra- or extra-axial, spontaneous density, type of oedema, mass effect; the diagnosis is made with MRI.'),
        'esito_clinico': {'tipo': 'altro', 'testo': t("Diagnosi non disponibile: la collezione pubblica non fornisce storia clinica, istologia né controlli. I reperti sono una lettura di Claude, da confermare dal revisore.",
                                                      'Diagnosis not available: the public collection provides no clinical history, histology or follow-up. The findings are Claude\'s reading, to be confirmed by the reviewer.')},
        'fonte': FONTE('s1150'),
        'serie_iniziale': 0, 'riquadri': 1, 'checklist': 'obbligatoria',
        'vista': {'serie': 0, 'idx': 44, 'wc': 35, 'ww': 60, 'zoom': 1, 'panX': 0, 'panY': 0,
                  'segno': {'a': {'x': 68, 'y': 71}, 'b': {'x': 96, 'y': 71}},
                  'nota': t('Lesione frontale destra profonda, circa 4 cm, con edema attorno', 'Deep right frontal lesion, about 4 cm, with surrounding oedema')},
        'comunicazione': {
            'livello': 'urgente', 'accettabili': ['immediata'], 'destinatari': ['richiedente'],
            'parole': ['lesione', 'edema', 'effetto massa', 'RM'],
            'motivo': t("Lesione espansiva con edema ed effetto massa: il medico che ha chiesto l'esame va avvisato in giornata per la RM e la valutazione neurochirurgica.",
                        'Space-occupying lesion with oedema and mass effect: the requesting physician must be informed the same day for MRI and neurosurgical assessment.'),
        },
        'nota_docente': "CASO REALE inserito da Claude il 28/11/2026. Base: TotalSegmentator v2.0.1 s1150 (Zenodo 10047292, CC BY 4.0; meta.csv: donna di 45 anni, «ct head», Philips Ingenuity Core 128, 100 kV, patologia «unclear»), 101 fette a 1,5 mm, immagini NON modificate. La collezione non dà storia, diagnosi né esami successivi. Lettura di Claude (convenzione radiologica verificata dall'orientamento del NIfTI): lesione destra frontale profonda centrata circa a colonna 80, riga 72, fetta k 56 (immagine 44 dall'alto), 35-40 HU (bianca controlaterale circa 28-31, edema 17-22); edema vasogenico frontale e parietale destro (circa 60 mL, stima grezza); componente di 36-42 HU oltre la linea mediana nel frontale sinistro (fette k 54-62, colonne fino a circa 96; linea mediana della teca a colonna 86): probabile ginocchio del corpo calloso o seconda lesione; in alcune sezioni (k 66) centro un po' meno denso; ventricolo destro compresso, atrio sinistro relativamente ampio; falce non calcificata, spostamento della linea mediana non misurabile con certezza (verificato il 28/11 sera: tolta dalle risposte). Dubbi: corpo calloso o seconda lesione, possibilità che sia un ematoma subacuto isodenso. NON ancora rivisto dal medico.",
    }


def c185(t, opz):
    return {
        'id': 'caso-tcia-185', 'visibile': True, 'aggiornato': AGG,
        'titolo': t('TC encefalo senza mdc: uomo di 87 anni', 'Non-contrast head CT: 87-year-old man'),
        'titolo_interno': t("Caso reale: esiti di craniotomia frontale destra con area ipodensa frontale destra (cavità o edema), componente iperdensa ematica (circa 60-70 HU, 3 mL) al margine mediale, a ridosso della falce, e piccola raccolta iperdensa sotto il lembo osseo; atrofia e leucoaraiosi; diagnosi e intervento non noti — TotalSegmentator s1409",
                            'Real case: right frontal craniotomy with a right frontal hypodense area (cavity or oedema), a hyperdense haemorrhagic component (about 60-70 HU, 3 mL) at its medial margin, against the falx, and a small hyperdense collection under the bone flap; atrophy and leukoaraiosis; diagnosis and operation unknown — TotalSegmentator s1409'),
        'distretto': 'Encefalo', 'quesito': t('controllo dopo intervento neurochirurgico', 'follow-up after neurosurgery'),
        'modalita': 'TC', 'difficolta': 'Avanzato',
        'anamnesi': t("CASO REALE da archivio pubblico. L'archivio fornisce solo età e sesso: uomo di 87 anni, TC dell'encefalo senza mezzo di contrasto. Nessuna storia clinica né diagnosi disponibili: il caso chiede di riconoscere che cosa è stato fatto prima di questo esame e di descrivere i reperti con l'ordine di una TC postoperatoria.",
                      "REAL CASE from a public archive. The archive only provides age and sex: 87-year-old man, non-contrast head CT. No clinical history or diagnosis available: the case asks you to recognise what was done before this examination and to describe the findings in the order of a postoperative CT."),
        'domanda': t('Che cosa è stato fatto prima di questo esame? Descrivi i reperti come in una TC di controllo postoperatoria.',
                     'What was done before this examination? Describe the findings as in a postoperative follow-up CT.'),
        'sezioni': [
            {'nome': t('Reperti', 'Findings'), 'domanda': t('Che cosa vedi?', 'What do you see?')},
            {'nome': t('Conclusioni', 'Conclusions'), 'domanda': t('Qual è la conclusione?', 'What is the conclusion?'), 'singola': True},
        ],
        'opzioni': [
            opz("Esiti di craniotomia frontale destra: lembo osseo riposizionato con le linee di taglio e un foro di trapano (finestra per l'osso)",
                'Right frontal craniotomy: repositioned bone flap with saw cuts and a burr hole (bone window)',
                True, 'principale', 0,
                "Le linee di taglio si vedono bene con finestra per l'osso (centro 600, ampiezza 2800), immagini circa 13-37 dall'alto.",
                'The saw cuts are best seen with a bone window (centre 600, width 2800), images about 13-37 from the top.'),
            opz("Area ipodensa frontale destra sotto la craniotomia (circa 10-20 HU: cavità chirurgica o edema/encefalomalacia)",
                'Hypodense right frontal area under the craniotomy (about 10-20 HU: surgical cavity or oedema/encephalomalacia)',
                True, 'secondario', 0),
            opz("Componente iperdensa (circa 60-70 HU, circa 3 × 1,5 × 3 cm) al margine mediale dell'area ipodensa, a ridosso della falce e davanti al corno frontale destro: sangue",
                'Hyperdense component (about 60-70 HU, about 3 × 1.5 × 3 cm) at the medial margin of the hypodense area, against the falx and in front of the right frontal horn: blood',
                True, 'secondario', 0,
                "Immagini circa 26-46, più evidente verso l'immagine 38.",
                'Images about 26-46, clearest around image 38.'),
            opz("Sottile raccolta extra-assiale iperdensa sotto il lembo osseo e tumefazione dei tessuti molli del cuoio capelluto",
                'Thin hyperdense extra-axial collection under the bone flap and scalp soft-tissue swelling',
                True, 'secondario', 0),
            opz("Atrofia cerebrale e ipodensità della sostanza bianca periventricolare (malattia dei piccoli vasi) in rapporto all'età",
                'Cerebral atrophy and periventricular white matter hypodensity (small vessel disease) in keeping with age',
                True, 'secondario', 0),
            opz("Frattura scomposta della teca con avvallamento", 'Displaced depressed skull fracture', False, 'distrattore', 0),
            opz("Ematoma epidurale biconvesso di grandi dimensioni con erniazione", 'Large biconvex epidural haematoma with herniation', False, 'distrattore', 0),
            opz("Quadro postoperativo dopo craniotomia frontale destra: area ipodensa frontale con componente ematica al margine mediale e piccola raccolta sotto il lembo; da confrontare con la TC preoperatoria e con la descrizione dell'intervento, e da comunicare al neurochirurgo per decidere se il sangue è atteso o richiede un controllo",
                'Postoperative picture after right frontal craniotomy: frontal hypodense area with a haemorrhagic component at the medial margin and a small collection under the flap; to be compared with the preoperative CT and the operative report, and reported to the neurosurgeon to decide whether the blood is expected or needs follow-up',
                True, 'secondario', 1),
            opz("Esame negativo per un paziente di 87 anni", 'Negative scan for an 87-year-old patient', False, 'distrattore', 1),
            opz("Frattura cranica traumatica con contusione: nessun intervento eseguito", 'Traumatic skull fracture with contusion: no surgery performed', False, 'distrattore', 1),
        ],
        'spiegazione': t("Una TC postoperatoria si legge con un ordine fisso: (1) osso e accesso chirurgico (craniotomia, craniectomia, fori di trapano; con la finestra per l'osso le linee di taglio sono nette e regolari, diverse da una frattura); (2) tessuti molli e raccolte extra-assiali sotto il lembo (sangue epidurale o subdurale postoperatorio, aria); (3) letto chirurgico: cavità, sangue residuo o nuovo, edema; (4) effetto massa, linea mediana, ventricoli, cisterne; (5) il resto dell'encefalo. Un po' di sangue e di aria nel letto chirurgico nei primi giorni è atteso; ciò che conta è la quantità e il confronto con l'esame precedente. Senza la storia (che cosa è stato operato: ematoma, tumore, ascesso?) e senza la TC preoperatoria non si può dire se il sangue sia residuo, nuovo o in aumento: nel referto lo si scrive e si chiede il confronto. In un uomo di 87 anni atrofia e leucoaraiosi sono attese e vanno solo descritte.",
                         "A postoperative CT is read in a fixed order: (1) bone and surgical access (craniotomy, craniectomy, burr holes; with a bone window saw cuts are sharp and regular, unlike a fracture); (2) soft tissues and extra-axial collections under the flap (postoperative epidural or subdural blood, air); (3) surgical bed: cavity, residual or new blood, oedema; (4) mass effect, midline, ventricles, cisterns; (5) the rest of the brain. Some blood and air in the surgical bed in the first days is expected; what matters is the amount and the comparison with the previous examination. Without the history (what was operated on: haematoma, tumour, abscess?) and without the preoperative CT one cannot say whether the blood is residual, new or increasing: this is stated in the report and a comparison is requested. In an 87-year-old man atrophy and leukoaraiosis are expected and should only be described."),
        'regola': t("TC postoperatoria: osso, raccolte sotto il lembo, letto chirurgico, effetto massa, resto dell'encefalo; e sempre il confronto con l'esame precedente.",
                    'Postoperative CT: bone, collections under the flap, surgical bed, mass effect, rest of the brain; and always comparison with the previous examination.'),
        'esito_clinico': {'tipo': 'altro', 'testo': t("Diagnosi e intervento non disponibili: la collezione pubblica non fornisce storia clinica né esami precedenti. I reperti sono una lettura di Claude, da confermare dal revisore.",
                                                      'Diagnosis and operation not available: the public collection provides no clinical history or previous examinations. The findings are Claude\'s reading, to be confirmed by the reviewer.')},
        'fonte': FONTE('s1409'),
        'serie_iniziale': 0, 'riquadri': 1, 'checklist': 'obbligatoria',
        'vista': {'serie': 0, 'idx': 38, 'wc': 40, 'ww': 80, 'zoom': 1, 'panX': 0, 'panY': 0,
                  'segno': {'a': {'x': 59, 'y': 41}, 'b': {'x': 59, 'y': 54}},
                  'nota': t('Componente iperdensa al margine mediale dell\'area ipodensa frontale destra', 'Hyperdense component at the medial margin of the right frontal hypodense area')},
        'comunicazione': {
            'livello': 'urgente', 'accettabili': ['immediata'], 'destinatari': ['richiedente'],
            'parole': ['craniotomia', 'sangue', 'neurochirurg', 'confronto'],
            'motivo': t("Sangue nel letto chirurgico dopo craniotomia: il neurochirurgo deve saperlo in giornata per confrontarlo con il decorso atteso.",
                        'Blood in the surgical bed after craniotomy: the neurosurgeon must know the same day to compare it with the expected course.'),
        },
        'nota_docente': "CASO REALE inserito da Claude il 28/11/2026. Base: TotalSegmentator v2.0.1 s1409 (Zenodo 10047292, CC BY 4.0; meta.csv: uomo di 87 anni, «ct head», Siemens Somatom Definition Edge, test set), 105 fette a 1,5 mm, orientamento obliquo conservato, immagini NON modificate. La collezione non dà storia, diagnosi né esami precedenti. Lettura di Claude (convenzione radiologica verificata): craniotomia frontale destra con linee di taglio e foro di trapano; area ipodensa frontale destra 10-20 HU (cavità o edema; la stima di 54 mL include probabilmente parte del ventricolo); componente iperdensa 61 HU in media (fino a 70), 3,3 mL, AP 33 mm, LL 15 mm, CC 30 mm, sulla linea mediana o subito a destra, a ridosso della falce (colonne 56-62, falce a colonna 59 sopra i ventricoli), davanti al corno frontale destro (k 58-78): da distinguere dal sangue lungo la falce o nel setto; raccolta iperdensa 68-75 HU sotto il lembo (circa 10 mm alla fetta k 76, immagine 28); senza mezzo di contrasto (seno sagittale circa 60-70 HU); atrofia, leucoaraiosi; falce in asse. Dubbi: se l'area ipodensa sia cavità o edema; se la raccolta sotto il lembo sia epidurale o subdurale; tempo dall'intervento ignoto. NON ancora rivisto dal medico.",
    }


scrivi('caso-tcia-184', c184, ('neuro', 'oncologia'))
scrivi('caso-tcia-185', c185, ('neuro',))
