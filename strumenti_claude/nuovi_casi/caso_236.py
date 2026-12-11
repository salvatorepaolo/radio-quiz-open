# caso_236.py (11/12/2026): secondo caso dell'argomento «Massa del surrene» (ESR B-I-12, B-II-11, B-II-13).
# TCIA Adrenal-ACC-Ki67-Seg (CC BY 4.0, DICOM originali via IDC), Adrenal_Ki67_Seg_049: il carcinoma corticosurrenalico
# più piccolo della collezione tra quelli con fase senza contrasto (segmentazione ~17,5 mL, ~36 x 27 mm).
# Misure (ROI interna alla segmentazione): senza contrasto 38 HU, venosa 60 HU, tardiva (~6 min dopo la venosa) ~50 HU.
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-236'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(f'{Q}casi-free/{CID}/serie.json'))
NOMI = ['Torace-addome · senza contrasto (5 mm)', 'Torace-addome · fase venosa (5 mm)', 'Addome · scansione tardiva, circa 6 minuti dopo la venosa (7 mm)']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True,
 'titolo': 'TC torace-addome: piccola massa del surrene sinistro', 'distretto': 'Surrene', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'titolo_interno': "Massa surrenalica sinistra omogenea di circa 3,5 cm, 38 HU senza contrasto: indeterminata, non adenoma; istologia carcinoma corticosurrenalico (Adrenal-ACC-Ki67-Seg 049)",
 'quesito': 'massa del surrene sinistro: caratterizzazione',
 'anamnesi': "Uomo di 63 anni. Massa del surrene sinistro. TC torace-addome senza contrasto e in fase venosa, poi una scansione tardiva dell'addome eseguita circa 6 minuti dopo la fase venosa.",
 'domanda': 'Che cosa puoi dire di questa massa surrenalica, e che cosa proponi?',
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Che cosa concludi?', 'singola': True}],
 'opzioni': [
  o("Massa del surrene sinistro di circa 3,5 × 2,7 cm, rotonda, omogenea, a margini netti, tra aorta, pilastro diaframmatico e stomaco", True, 'secondario', 0, "Immagini 57-62 delle serie senza contrasto e venosa. Piccola, omogenea e ben delimitata: l'aspetto da solo non distingue un adenoma povero di lipidi da un tumore maligno."),
  o("Senza contrasto la massa misura circa 38 HU, quindi più di 10 HU: non è un adenoma ricco di lipidi", True, 'secondario', 0, "ROI ampia al centro della massa (immagine 59 della serie senza contrasto). Sotto 10 HU, in una massa omogenea, la diagnosi di adenoma è sicura e non servono altri esami di immagine; sopra 10 HU la massa è indeterminata."),
  o("La scansione tardiva è stata fatta circa 6 minuti dopo la fase venosa, non a 15 minuti dall'iniezione: il washout non si può calcolare in modo affidabile (circa 60 HU in venosa, circa 50 HU in tardiva)", True, 'secondario', 0, "Serie tardiva, immagini 16-18: la massa è un po' spostata per il respiro. Le soglie di washout (assoluto ≥ 60%, relativo ≥ 40%) valgono per la tardiva a 15 minuti; con questi valori il washout sarebbe comunque basso."),
  o("Densità senza contrasto inferiore a 10 HU: adenoma ricco di lipidi", False, 'distrattore', 0, "La densità è circa 38 HU. Misura con una ROI che copra almeno metà della massa, lontano dai bordi."),
  o("Washout assoluto superiore al 60%: adenoma", False, 'distrattore', 0, "Con 38, 60 e 50 HU il washout assoluto sarebbe circa 45%, ma la tardiva non è a 15 minuti: non è un dato valido. E anche un washout alto non esclude del tutto un carcinoma."),
  o("Grasso macroscopico nella massa (densità negativa): mielolipoma", False, 'distrattore', 0, "Nessuna area di densità negativa nella massa."),
  o("Massa surrenalica indeterminata (oltre 10 HU senza contrasto): non può essere chiamata adenoma. Servono valutazione ormonale completa, comprese le metanefrine, e discussione in un team multidisciplinare esperto per decidere tra ulteriore imaging, controllo a breve o chirurgia", True, 'principale', 1, "È la condotta delle linee guida ESE/ENSAT 2023 per le masse indeterminate. In questo paziente l'istologia ha mostrato un carcinoma corticosurrenalico: anche le masse sotto i 4 cm, omogenee, possono esserlo."),
  o("Adenoma non secernente scoperto per caso: nessun controllo", False, 'distrattore', 1, "Un adenoma non è dimostrato: 38 HU senza contrasto, washout non valutabile. Chiamarlo adenoma qui avrebbe fatto perdere un carcinoma."),
  o("Biopsia percutanea TC-guidata come primo passo", False, 'distrattore', 1, "Le linee guida la sconsigliano nelle masse surrenaliche, salvo casi scelti (sospetta metastasi di un altro tumore, quando cambia la cura), e solo dopo aver escluso il feocromocitoma. Nel carcinoma corticosurrenalico rischia la disseminazione e spesso non è conclusiva."),
  o("Carcinoma corticosurrenalico certo: surrenectomia subito, senza altri esami", False, 'distrattore', 1, "L'immagine non basta per dirlo, e prima di operare serve la valutazione ormonale: un feocromocitoma non riconosciuto mette a rischio l'intervento, e l'eccesso di cortisolo va gestito."),
 ],
 'spiegazione': "Davanti a una massa del surrene la prima domanda è: è certamente benigna? La risposta più forte è la densità senza contrasto. Sotto 10 HU, in una massa omogenea, è un adenoma ricco di lipidi e non servono altri esami di immagine. Sopra 10 HU la massa è indeterminata, anche se piccola e omogenea: può essere un adenoma povero di lipidi, un feocromocitoma, una metastasi o un carcinoma corticosurrenalico. "
   "Il washout si calcola solo con una tardiva a 15 minuti dall'iniezione: assoluto (venosa − tardiva)/(venosa − basale) ≥ 60% o relativo (venosa − tardiva)/venosa ≥ 40% fanno pensare a un adenoma. Qui la tardiva è a circa 6 minuti dalla venosa e il dato non è valido; anche quando è corretto, il washout ha valore limitato e non esclude del tutto un tumore maligno. "
   "Per le masse indeterminate le linee guida ESE/ENSAT 2023 chiedono valutazione ormonale (comprese le metanefrine) e discussione multidisciplinare; le opzioni sono un altro esame di immagine (TC con washout, RM con chemical shift, PET con FDG), un controllo a breve o la chirurgia. Dimensioni sopra 4 cm, disomogeneità e crescita aumentano il sospetto; la biopsia non è il primo passo. "
   "In questo paziente l'istologia ha mostrato un carcinoma corticosurrenalico. Nelle immagini di torace e addome non si vedono metastasi evidenti. "
   "Nota: immagini dalla collezione pubblica Adrenal-ACC-Ki67-Seg (CC BY 4.0), che contiene solo carcinomi corticosurrenalici confermati all'istologia.",
 'regola': "Oltre 10 HU senza contrasto una massa surrenalica non è un adenoma dimostrato, anche se piccola e omogenea: va completata in team multidisciplinare, con le metanefrine prima di qualsiasi intervento.",
 'esito_clinico': {'tipo': 'istologia', 'testo': "Carcinoma corticosurrenalico confermato all'istologia (collezione Adrenal-ACC-Ki67-Seg)."},
 'serie_iniziale': 0, 'riquadri': 2, 'localizza': True,
 'vista': {'serie': 0, 'idx': 58, 'wc': 40, 'ww': 350, 'zoom': 1.5, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 284, 'y': 263}, 'b': {'x': 332, 'y': 319}}, 'nota': "Massa surrenalica sinistra omogenea, circa 38 HU senza contrasto"},
 'riferimenti': [
   R('i', "Fassnacht M, et al. European Society of Endocrinology clinical practice guidelines on the management of adrenal incidentalomas, in collaboration with ENSAT. Eur J Endocrinol 2023;189:G1-G42.", '10.1093/ejendo/lvad066'),
   R('i', "Mayo-Smith WW, et al. Management of incidental adrenal masses: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14:1038-1044.", '10.1016/j.jacr.2017.05.001'),
   R('i', "Fassnacht M, et al. Adrenocortical carcinomas and malignant phaeochromocytomas: ESMO-EURACAN Clinical Practice Guidelines. Ann Oncol 2020;31:1476-1490.", '10.1016/j.annonc.2020.08.2099'),
   R('l', "Caoili EM, et al. Adrenal masses: characterization with combined unenhanced and delayed enhanced CT. Radiology 2002;222:629-633.", '10.1148/radiol.2223010766')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'Adrenal-ACC-Ki67-Seg', 'soggetto': 'Adrenal_Ki67_Seg_049', 'doi': '10.7937/1FPG-VM46', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
   'citazione': 'Moawad A. W. et al. (2023). Voxel-level segmentation of pathologically-proven Adrenocortical carcinoma with Ki-67 expression (Adrenal-ACC-Ki67-Seg) [Data set]. The Cancer Imaging Archive.', 'url': 'https://www.cancerimagingarchive.net/collection/adrenal-acc-ki67-seg/'},
 'nota_docente': "Caso creato da Claude l'11/12/2026 per rinforzare l'argomento «Massa del surrene» (prima solo il 009, carcinoma di 9-11 cm). Adrenal-ACC-Ki67-Seg 049 (CC BY 4.0), DICOM originali da IDC, anonimizza.py. Scelto misurando le 53 segmentazioni della collezione: è il carcinoma più piccolo con fase senza contrasto (17,5 mL; il 037 e il 018 sono più piccoli ma senza basale). Revisione severa di Claude: massa omogenea, ROI interna alla segmentazione 38 HU senza contrasto, 60 HU in venosa; tardiva acquisita alle 15:35 contro le 15:29 della venosa (orari DICOM), quindi non a 15 minuti, circa 50 HU; posizione diversa per il respiro. Torace e addome rivisti a campione: nessuna metastasi evidente. La collezione non riporta dati clinici oltre all'istologia e al Ki-67: anamnesi volutamente scarna. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Chest-abdomen CT: small left adrenal mass",
 c['titolo_interno']: "Homogeneous left adrenal mass of about 3.5 cm, 38 HU unenhanced: indeterminate, not an adenoma; histology adrenocortical carcinoma (Adrenal-ACC-Ki67-Seg 049)",
 c['quesito']: "left adrenal mass: characterisation",
 c['anamnesi']: "63-year-old man. Left adrenal mass. Unenhanced and venous-phase chest-abdomen CT, then a delayed abdominal scan acquired about 6 minutes after the venous phase.",
 c['domanda']: "What can you say about this adrenal mass, and what do you propose?",
 'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Che cosa concludi?': 'What do you conclude?',
 c['spiegazione']: "Faced with an adrenal mass, the first question is: is it certainly benign? The strongest answer is unenhanced attenuation. Below 10 HU, in a homogeneous mass, it is a lipid-rich adenoma and no further imaging is needed. Above 10 HU the mass is indeterminate, even if small and homogeneous: it may be a lipid-poor adenoma, a phaeochromocytoma, a metastasis or an adrenocortical carcinoma. "
   "Washout is calculated only with a delayed scan 15 minutes after injection: absolute (venous − delayed)/(venous − unenhanced) ≥ 60% or relative (venous − delayed)/venous ≥ 40% suggest an adenoma. Here the delayed scan is about 6 minutes after the venous phase and the value is not valid; even when correct, washout has limited value and does not fully exclude malignancy. "
   "For indeterminate masses the 2023 ESE/ENSAT guidelines require hormonal work-up (including metanephrines) and multidisciplinary discussion; options are further imaging (washout CT, chemical-shift MRI, FDG PET), short-term follow-up or surgery. Size above 4 cm, heterogeneity and growth increase suspicion; biopsy is not the first step. "
   "In this patient histology showed adrenocortical carcinoma. No obvious metastases are seen on the chest and abdomen images. "
   "Note: images from the public Adrenal-ACC-Ki67-Seg collection (CC BY 4.0), which contains only histologically confirmed adrenocortical carcinomas.",
 c['regola']: "Above 10 HU unenhanced an adrenal mass is not a proven adenoma, even if small and homogeneous: complete the work-up in a multidisciplinary team, with metanephrines before any intervention.",
 c['esito_clinico']['testo']: "Histologically confirmed adrenocortical carcinoma (Adrenal-ACC-Ki67-Seg collection).",
 c['vista']['nota']: "Homogeneous left adrenal mass, about 38 HU unenhanced",
 c['nota_docente']: "Case created by Claude on 11/12/2026 to reinforce the topic “Adrenal mass” (previously only case 009, a 9-11 cm carcinoma). Adrenal-ACC-Ki67-Seg 049 (CC BY 4.0), original DICOM from IDC, anonimizza.py. Chosen by measuring the collection's 53 segmentations: it is the smallest carcinoma with an unenhanced phase (17.5 mL; 037 and 018 are smaller but have no unenhanced scan). Strict review by Claude: homogeneous mass, ROI inside the segmentation 38 HU unenhanced, 60 HU venous; delayed scan acquired at 15:35 versus 15:29 for the venous phase (DICOM times), so not at 15 minutes, about 50 HU; position differs because of breathing. Chest and abdomen sampled: no obvious metastases. The collection gives no clinical data beyond histology and Ki-67: history deliberately brief. Published to students at the user's request without the Solazzo/Aricò review.",
}
OP = [
 ("Left adrenal mass of about 3.5 × 2.7 cm, round, homogeneous, well defined, between the aorta, the diaphragmatic crus and the stomach", "Images 57-62 of the unenhanced and venous series. Small, homogeneous and well defined: appearance alone does not distinguish a lipid-poor adenoma from a malignant tumour."),
 ("Unenhanced, the mass measures about 38 HU, i.e. more than 10 HU: it is not a lipid-rich adenoma", "Large ROI in the centre of the mass (image 59 of the unenhanced series). Below 10 HU, in a homogeneous mass, the diagnosis of adenoma is certain and no further imaging is needed; above 10 HU the mass is indeterminate."),
 ("The delayed scan was acquired about 6 minutes after the venous phase, not 15 minutes after injection: washout cannot be calculated reliably (about 60 HU venous, about 50 HU delayed)", "Delayed series, images 16-18: the mass is slightly displaced by breathing. Washout thresholds (absolute ≥ 60%, relative ≥ 40%) apply to the 15-minute delayed scan; with these values washout would be low anyway."),
 ("Unenhanced attenuation below 10 HU: lipid-rich adenoma", "Attenuation is about 38 HU. Measure with an ROI covering at least half of the mass, away from the edges."),
 ("Absolute washout above 60%: adenoma", "With 38, 60 and 50 HU absolute washout would be about 45%, but the delayed scan is not at 15 minutes: the value is not valid. And even high washout does not fully exclude carcinoma."),
 ("Macroscopic fat in the mass (negative attenuation): myelolipoma", "No area of negative attenuation in the mass."),
 ("Indeterminate adrenal mass (above 10 HU unenhanced): it cannot be called an adenoma. Full hormonal work-up, including metanephrines, and discussion in an expert multidisciplinary team are needed to choose between further imaging, short-term follow-up or surgery", "This is the approach of the 2023 ESE/ENSAT guidelines for indeterminate masses. In this patient histology showed adrenocortical carcinoma: homogeneous masses below 4 cm can be carcinomas too."),
 ("Non-functioning incidental adenoma: no follow-up", "An adenoma is not proven: 38 HU unenhanced, washout not assessable. Calling it an adenoma here would have missed a carcinoma."),
 ("CT-guided percutaneous biopsy as the first step", "Guidelines advise against it for adrenal masses, except selected cases (suspected metastasis of another cancer, when it changes management), and only after excluding phaeochromocytoma. In adrenocortical carcinoma it risks seeding and is often inconclusive."),
 ("Certain adrenocortical carcinoma: adrenalectomy at once, without further tests", "Imaging cannot establish it, and hormonal work-up is needed before surgery: an unrecognised phaeochromocytoma endangers the operation, and cortisol excess must be managed."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
en = open(W + 'lingua/en.json').read(); a = '"RX polso AP": "Wrist X-ray AP", '
TR = dict(zip(NOMI, ['Chest-abdomen · unenhanced (5 mm)', 'Chest-abdomen · venous phase (5 mm)', 'Abdomen · delayed scan, about 6 minutes after the venous phase (7 mm)']))
for k, v in TR.items():
    if json.dumps(k, ensure_ascii=False) not in en: en = en.replace(a, a + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ', ')
json.loads(en); open(W + 'lingua/en.json', 'w').write(en)
p = json.load(open(W + 'programma.json'))
def giro(x):
    if isinstance(x, dict):
        if x.get('id') == 'massa-surrenalica' and CID not in x['casi']: x['casi'].append(CID)
        for v in x.values(): giro(v)
    elif isinstance(x, list):
        for v in x: giro(v)
giro(p); open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n'); print(CID, 'ok')
