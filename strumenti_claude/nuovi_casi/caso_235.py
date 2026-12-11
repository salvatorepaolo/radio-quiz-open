# caso_235.py (11/12/2026): secondo caso dell'argomento «Fegato dopo un trattamento locoregionale» (ESR B-I-8, B-II-11).
# TCIA HCC-TACE-Seg (CC BY 4.0, DICOM originali via IDC), HCC_079: epatocarcinoma unico ~5,8 cm, BCLC B, fegato non cirrotico.
# Tre lettori della collezione: mRECIST risposta COMPLETA (57/64/43 → 0 mm), RECIST malattia stabile (66/64/52 → 51/51/50 mm);
# progressione dopo 5,6 mesi. Immagini: anonimizza.py (6 serie, 2 studi; date conservate). Riscrive caso.json e serie.json.
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-235'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
S = json.load(open(f'{Q}casi-free/{CID}/serie.json'))
NOMI = ['Studio 1 · lug 2004 · prima del trattamento · senza contrasto', 'Studio 1 · lug 2004 · prima del trattamento · fase arteriosa',
        'Studio 1 · lug 2004 · prima del trattamento · fase portale', 'Studio 2 · set 2004 · dopo la TACE · senza contrasto',
        'Studio 2 · set 2004 · dopo la TACE · fase arteriosa', 'Studio 2 · set 2004 · dopo la TACE · fase portale']
for s, n in zip(S, NOMI): s['descrizione'] = n
json.dump(S, open(f'{Q}casi-free/{CID}/serie.json', 'w'), ensure_ascii=False, indent=1)
c = {'id': CID, 'visibile': True,
 'titolo': 'TC del fegato prima e dopo chemioembolizzazione', 'distretto': 'Fegato', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'titolo_interno': "Epatocarcinoma unico di circa 5 cm, BCLC B, dopo chemioembolizzazione: risposta completa mRECIST (nessuna presa di contrasto arteriosa residua per i tre lettori), malattia stabile per RECIST 1.1 (HCC-TACE-Seg HCC_079)",
 'quesito': 'epatocarcinoma trattato con chemioembolizzazione: valutazione della risposta',
 'anamnesi': "Uomo di 76 anni, fegato non cirrotico, nessuna epatite virale, condizioni generali buone. Epatocarcinoma ben differenziato, nodulo unico di circa 5,8 cm senza invasione vascolare né metastasi (BCLC B). Trattato con chemioembolizzazione arteriosa (TACE) con doxorubicina. TC trifasica prima del trattamento (luglio) e circa nove settimane dopo (settembre).",
 'domanda': "Confronta la TC dopo la TACE con quella prima: com'è andato il trattamento?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Come classifichi la risposta?', 'singola': True}],
 'opzioni': [
  o("Dopo la TACE la lesione è occupata da materiale molto denso, già denso nella fase senza contrasto: è il materiale iniettato durante la chemioembolizzazione, non presa di contrasto", True, 'principale', 0, "Studio 2, immagini 25-37 della fase senza contrasto: accumulo di circa 400 HU dentro la lesione, uguale nelle tre fasi. Prima di chiamare «presa di contrasto» un'area densa dopo la TACE, si guarda sempre la fase senza contrasto."),
  o("Prima del trattamento il tumore era poco evidente: lievemente disomogeneo in fase arteriosa e ipodenso in fase portale (lavaggio), vicino alla vena cava", True, 'secondario', 0, "Studio 1, immagini 20-30 delle fasi con contrasto: il nodulo è sottile, va cercato con una finestra stretta e confrontando le fasi. I lettori della collezione hanno misurato la parte che prende contrasto in fase arteriosa in 43-64 mm."),
  o("In fase arteriosa non si vedono aree di presa di contrasto attorno o dentro l'accumulo denso", True, 'secondario', 0, "È il criterio della risposta completa mRECIST: nessun tessuto tumorale che prende contrasto in fase arteriosa nelle lesioni bersaglio. I tre lettori della collezione hanno misurato 0 mm di tumore vitale."),
  o("La lesione è più piccola di oltre il 30%: risposta parziale per dimensioni", False, 'distrattore', 0, "Le dimensioni complessive sono poco cambiate (RECIST da 52-66 a 50-51 mm, circa −10/−25%): l'accumulo occupa lo spazio del tumore."),
  o("Il materiale denso nella lesione è tumore che prende molto contrasto", False, 'distrattore', 0, "È già denso senza contrasto: non è presa di contrasto. Il tumore vitale si cerca come presa arteriosa al margine o tra l'accumulo, confrontando con la fase senza contrasto."),
  o("Risposta completa secondo mRECIST (nessun tumore vitale in fase arteriosa), pur con dimensioni quasi invariate (malattia stabile per RECIST 1.1); controlli con TC o RM multifase, perché il materiale denso può nascondere piccoli residui e la malattia può ripresentarsi", True, 'secondario', 1, "Dopo i trattamenti locoregionali dell'epatocarcinoma la risposta si misura sul tumore vitale (mRECIST o LI-RADS «treatment response»), non sulle dimensioni: la necrosi e il materiale iniettato restano. In questo paziente la malattia è progredita dopo circa sei mesi: la risposta completa non chiude il follow-up."),
  o("Malattia stabile: la lesione ha quasi le stesse dimensioni, va ripetuta la TACE", False, 'distrattore', 1, "È la lettura RECIST, che non è adatta dopo la TACE: ciò che conta è la presa di contrasto arteriosa, assente."),
  o("Progressione: la lesione è molto più densa di prima", False, 'distrattore', 1, "La densità è il materiale iniettato, non tumore; la progressione richiederebbe aumento del tumore vitale o nuove lesioni."),
 ],
 'spiegazione': "Dopo la chemioembolizzazione (TACE) di un epatocarcinoma la lesione trattata non sparisce: necrosi e materiale iniettato ne occupano lo spazio, e le dimensioni cambiano poco. Per questo la risposta si valuta sul tumore vitale, cioè sulla parte che prende contrasto in fase arteriosa: criteri mRECIST (EASL/AASLD) o LI-RADS «treatment response» (non vitale, equivoca, vitale). "
   "Metodo: si confronta la fase senza contrasto con quella arteriosa e portale. Ciò che è già denso senza contrasto (lipiodol, materiale iniettato) non è presa di contrasto; il tumore vitale si cerca come presa arteriosa nodulare o a margine spesso, di solito alla periferia, con lavaggio in portale. Il materiale molto denso può nascondere piccoli residui: in caso di dubbio serve la RM con sottrazione. "
   "Qui i tre lettori della collezione concordano: risposta completa mRECIST, ma malattia stabile con RECIST 1.1. La malattia è poi progredita dopo circa sei mesi: la risposta completa va seguita con controlli multifase regolari. "
   "Nota: immagini dalla collezione pubblica HCC-TACE-Seg (CC BY 4.0). La tabella clinica della collezione riporta chemioembolizzazione con doxorubicina su microsfere; nelle immagini il materiale nella lesione è molto denso come il lipiodol.",
 'regola': "Dopo la TACE misura il tumore che prende contrasto in fase arteriosa (mRECIST), non la lesione intera; ciò che è denso già senza contrasto non è presa di contrasto.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Tabella clinica della collezione HCC-TACE-Seg: tre lettori, mRECIST risposta completa (57/64/43 mm → 0), RECIST 1.1 malattia stabile (66/64/52 → 51/51/50 mm); progressione dopo circa 5,6 mesi."},
 'serie_iniziale': 4, 'riquadri': 2, 'localizza': True,
 'vista': {'serie': 4, 'idx': 30, 'wc': 120, 'ww': 400, 'zoom': 1.5, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 158, 'y': 192}, 'b': {'x': 216, 'y': 256}}, 'nota': "Lesione trattata: accumulo denso, nessuna presa di contrasto arteriosa residua"},
 'riferimenti': [
   R('n', "AIOM, AISF e altre società. Linee guida Epatocarcinoma (Sistema Nazionale Linee Guida, ISS).", url='https://www.aiom.it/linee-guida-aiom/'),
   R('i', "Galle PR, et al. (EASL). EASL clinical practice guidelines: management of hepatocellular carcinoma. J Hepatol 2018;69:182-236.", '10.1016/j.jhep.2018.03.019'),
   R('i', "Reig M, et al. BCLC strategy for prognosis prediction and treatment recommendation: the 2022 update. J Hepatol 2022;76:681-693.", '10.1016/j.jhep.2021.11.018'),
   R('i', "American College of Radiology. LI-RADS CT/MRI Treatment Response Algorithm.", url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS'),
   R('l', "Lencioni R, Llovet JM. Modified RECIST (mRECIST) assessment for hepatocellular carcinoma. Semin Liver Dis 2010;30:52-60.", '10.1055/s-0030-1247132'),
   R('l', "Moawad AW, et al. Multimodality annotated hepatocellular carcinoma data set including pre- and post-TACE with imaging segmentation. Sci Data 2023;10:33.", '10.1038/s41597-023-01928-3')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'HCC-TACE-Seg', 'soggetto': 'HCC_079', 'doi': '10.7937/TCIA.5FNA-0924',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://www.cancerimagingarchive.net/collection/hcc-tace-seg/',
   'citazione': 'Moawad AW, Fuentes D, Morshid A, et al. Multimodality annotated HCC cases with and without advanced imaging segmentation [Data set]. The Cancer Imaging Archive, 2021. doi:10.7937/TCIA.5FNA-0924.'},
 'nota_docente': "Caso creato da Claude l'11/12/2026 per rinforzare l'argomento «Fegato dopo un trattamento locoregionale» (prima solo il 217, risposta parziale con lipiodol). HCC-TACE-Seg HCC_079 (CC BY 4.0), DICOM originali da IDC, anonimizza.py. Scelto tra i pazienti con giudizio concorde dei tre lettori: mRECIST risposta completa, RECIST stabile. Revisione severa di Claude: tumore basale sottile (lievemente disomogeneo in arteriosa, ipodenso in portale, vicino alla cava; posizione confermata con la segmentazione corretta dal radiologo della collezione); dopo la TACE accumulo di circa 400 HU già senza contrasto, senza presa arteriosa visibile. Discrepanza da notare: la tabella riporta doxorubicina su microsfere (LC beads), ma il materiale è denso come il lipiodol. Da confermare il riferimento alla fase (Recon 2 = arteriosa, Recon 3 = portale, dedotto dalle immagini). Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Liver CT before and after chemoembolisation",
 c['titolo_interno']: "Single hepatocellular carcinoma of about 5 cm, BCLC B, after chemoembolisation: complete response by mRECIST (no residual arterial enhancement for the three readers), stable disease by RECIST 1.1 (HCC-TACE-Seg HCC_079)",
 c['quesito']: "hepatocellular carcinoma treated with chemoembolisation: response assessment",
 c['anamnesi']: "76-year-old man, non-cirrhotic liver, no viral hepatitis, good general condition. Well-differentiated hepatocellular carcinoma, single nodule of about 5.8 cm without vascular invasion or metastases (BCLC B). Treated with transarterial chemoembolisation (TACE) with doxorubicin. Triphasic CT before treatment (July) and about nine weeks later (September).",
 c['domanda']: "Compare the CT after TACE with the one before: how did the treatment go?",
 'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Come classifichi la risposta?': 'How do you classify the response?',
 c['spiegazione']: "After chemoembolisation (TACE) of a hepatocellular carcinoma the treated lesion does not disappear: necrosis and the injected material occupy its space, and size changes little. That is why response is assessed on viable tumour, i.e. the part enhancing in the arterial phase: mRECIST criteria (EASL/AASLD) or LI-RADS treatment response (non-viable, equivocal, viable). "
   "Method: compare the unenhanced phase with the arterial and portal phases. What is already dense without contrast (lipiodol, injected material) is not enhancement; viable tumour is sought as nodular or thick marginal arterial enhancement, usually at the periphery, with washout in the portal phase. Very dense material can hide small residues: if in doubt, MRI with subtraction is needed. "
   "Here the three readers of the collection agree: complete response by mRECIST, but stable disease by RECIST 1.1. The disease then progressed after about six months: a complete response must be followed with regular multiphase checks. "
   "Note: images from the public HCC-TACE-Seg collection (CC BY 4.0). The collection's clinical table reports chemoembolisation with doxorubicin on microspheres; on the images the material in the lesion is as dense as lipiodol.",
 c['regola']: "After TACE measure the tumour enhancing in the arterial phase (mRECIST), not the whole lesion; what is dense already without contrast is not enhancement.",
 c['esito_clinico']['testo']: "HCC-TACE-Seg clinical table: three readers, mRECIST complete response (57/64/43 mm → 0), RECIST 1.1 stable disease (66/64/52 → 51/51/50 mm); progression after about 5.6 months.",
 c['vista']['nota']: "Treated lesion: dense deposit, no residual arterial enhancement",
 c['nota_docente']: "Case created by Claude on 11/12/2026 to reinforce the topic “Liver after locoregional treatment” (previously only case 217, partial response with lipiodol). HCC-TACE-Seg HCC_079 (CC BY 4.0), original DICOM from IDC, anonimizza.py. Chosen among patients with concordant judgement by the three readers: mRECIST complete response, RECIST stable. Strict review by Claude: subtle baseline tumour (slightly heterogeneous in arterial phase, hypodense in portal phase, near the cava; position confirmed with the collection's radiologist-corrected segmentation); after TACE a deposit of about 400 HU already without contrast, with no visible arterial enhancement. Discrepancy to note: the table reports doxorubicin on microspheres (LC beads), but the material is as dense as lipiodol. To be confirmed: phase assignment (Recon 2 = arterial, Recon 3 = portal, inferred from the images). Published to students at the user's request without the Solazzo/Aricò review.",
}
for n in NOMI: pass
OP = [
 ("After TACE the lesion is filled with very dense material, already dense in the unenhanced phase: it is the material injected during chemoembolisation, not enhancement", "Study 2, images 25-37 of the unenhanced phase: deposit of about 400 HU within the lesion, the same in all three phases. Before calling a dense area after TACE “enhancement”, always look at the unenhanced phase."),
 ("Before treatment the tumour was not very conspicuous: slightly heterogeneous in the arterial phase and hypodense in the portal phase (washout), near the vena cava", "Study 1, images 20-30 of the contrast phases: the nodule is subtle and must be sought with a narrow window, comparing phases. The collection's readers measured the arterially enhancing part at 43-64 mm."),
 ("In the arterial phase there are no areas of enhancement around or within the dense deposit", "This is the criterion for complete response by mRECIST: no tumour tissue enhancing in the arterial phase in the target lesions. The three readers of the collection measured 0 mm of viable tumour."),
 ("The lesion is more than 30% smaller: partial response by size", "Overall size changed little (RECIST from 52-66 to 50-51 mm, about −10/−25%): the deposit occupies the space of the tumour."),
 ("The dense material in the lesion is strongly enhancing tumour", "It is already dense without contrast: it is not enhancement. Viable tumour is sought as arterial enhancement at the margin or between the deposit, compared with the unenhanced phase."),
 ("Complete response by mRECIST (no viable tumour in the arterial phase), despite almost unchanged size (stable disease by RECIST 1.1); follow-up with multiphase CT or MRI, because the dense material can hide small residues and the disease can recur", "After locoregional treatments of hepatocellular carcinoma response is measured on viable tumour (mRECIST or LI-RADS treatment response), not on size: necrosis and the injected material remain. In this patient the disease progressed after about six months: complete response does not end follow-up."),
 ("Stable disease: the lesion is almost the same size, TACE should be repeated", "That is the RECIST reading, which is not suited after TACE: what matters is arterial enhancement, which is absent."),
 ("Progression: the lesion is much denser than before", "The density is the injected material, not tumour; progression would require growth of viable tumour or new lesions."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
en = open(W + 'lingua/en.json').read(); a = '"RX polso AP": "Wrist X-ray AP", '
TR = {'Studio 1 · lug 2004 · prima del trattamento · senza contrasto': 'Study 1 · Jul 2004 · before treatment · unenhanced', 'Studio 1 · lug 2004 · prima del trattamento · fase arteriosa': 'Study 1 · Jul 2004 · before treatment · arterial phase',
      'Studio 1 · lug 2004 · prima del trattamento · fase portale': 'Study 1 · Jul 2004 · before treatment · portal phase', 'Studio 2 · set 2004 · dopo la TACE · senza contrasto': 'Study 2 · Sep 2004 · after TACE · unenhanced',
      'Studio 2 · set 2004 · dopo la TACE · fase arteriosa': 'Study 2 · Sep 2004 · after TACE · arterial phase', 'Studio 2 · set 2004 · dopo la TACE · fase portale': 'Study 2 · Sep 2004 · after TACE · portal phase'}
for k, v in TR.items():
    if json.dumps(k, ensure_ascii=False) not in en: en = en.replace(a, a + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ', ')
json.loads(en); open(W + 'lingua/en.json', 'w').write(en); print(CID, 'ok')
