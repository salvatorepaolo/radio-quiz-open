# caso_217.py (10/12/2026): bozza per la radiologia interventistica (capitolo ESR B-I-8, prima senza casi): TC di
# controllo dopo chemioembolizzazione (TACE convenzionale con lipiodol) di un epatocarcinoma BCLC B. TCIA HCC-TACE-Seg
# (CC BY 4.0, DICOM originali), HCC_028. Risposta dei tre lettori della collezione: mRECIST risposta parziale
# (tumore vitale 90-104 → 24-31 mm), RECIST malattia stabile. Immagini: anonimizza.py (6 serie, 2 studi).
# NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'TC del fegato dopo chemioembolizzazione',
 'titolo_interno': "Epatocarcinoma multinodulare BCLC B dopo TACE convenzionale: lipiodol nelle lesioni del lobo destro; risposta parziale mRECIST (tumore vitale ridotto di circa il 70%), malattia stabile per RECIST 1.1 (HCC-TACE-Seg HCC_028) — DA CONFERMARE",
 'distretto': 'Fegato', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'quesito': 'epatocarcinoma trattato con chemioembolizzazione: valutazione della risposta',
 'anamnesi': "Uomo di 58 anni con cirrosi non virale (consumo di alcol), Child-Pugh B, in buone condizioni generali (ECOG 0). Epatocarcinoma multinodulare del lobo destro, lesione più grande 4,8 cm, senza invasione vascolare né metastasi; AFP 317 ng/mL: stadio BCLC B. Ha eseguito una chemioembolizzazione transarteriosa (TACE convenzionale con lipiodol, cisplatino, doxorubicina e mitomicina C). TC del fegato in tre fasi dopo la TACE, da confrontare con quella prima del trattamento.",
 'domanda': "Confronta la TC dopo la TACE con quella prima: com'è andato il trattamento?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Risposta', 'domanda': 'Come classifichi la risposta?', 'singola': True}],
 'opzioni': [
  o("Accumuli densi di lipiodol nelle lesioni trattate del lobo destro (il più grande di circa 3 cm, nella parte alta e posteriore), densi già nella fase senza contrasto", True, 'secondario', 0,
    "Il lipiodol (olio iodato) iniettato con i chemioterapici resta nel tumore ed è molto denso (spesso oltre 300 HU) in tutte le fasi, anche senza contrasto: non è presa di contrasto. Immagine 12 della serie senza contrasto e 21 della fase arteriosa dopo la TACE."),
  o("Le lesioni trattate hanno dimensioni complessive poco ridotte rispetto a prima del trattamento", True, 'secondario', 0,
    "La lesione trattata resta visibile (necrosi e lipiodol occupano lo spazio del tumore). I tre lettori della collezione hanno misurato con RECIST 1.1 una somma dei diametri passata da 95-108 a 78-90 mm: riduzione del 14-23%."),
  o("Il tessuto tumorale che prende contrasto in fase arteriosa, cioè il tumore vitale, è molto ridotto", True, 'secondario', 0,
    "Con mRECIST si misura solo la parte che prende contrasto in fase arteriosa, escluso il lipiodol e la necrosi: per i tre lettori la somma è passata da 90-104 a 24-31 mm (circa −70%)."),
  o("Le lesioni sono iperdense in fase arteriosa: è tutto tumore vitale", False, 'distrattore', 0,
    "Prima di chiamare «presa di contrasto» un'area densa dopo la TACE, guarda la fase senza contrasto: se è già densa è lipiodol. Il lipiodol denso può anche nascondere piccole parti di tumore vitale: in caso di dubbio aiutano la RM o le immagini di sottrazione."),
  o("Risposta parziale secondo mRECIST (tumore vitale ridotto di circa il 70%); con RECIST 1.1 sarebbe malattia stabile. Per l'epatocarcinoma dopo trattamenti locoregionali la risposta si misura sul tumore vitale (mRECIST o LI-RADS Treatment Response)", True, 'principale', 1,
    "mRECIST: risposta completa = scomparsa della presa di contrasto arteriosa nelle lesioni bersaglio; parziale = riduzione di almeno il 30% della somma dei diametri del tumore vitale; progressione = aumento di almeno il 20% o lesioni nuove. Qui −70%: risposta parziale. RECIST, che misura tutta la lesione, sottostima l'effetto della TACE."),
  o("Risposta completa: il lipiodol riempie le lesioni, non c'è più tumore", False, 'distrattore', 1,
    "Per la risposta completa non deve restare tumore che prende contrasto in fase arteriosa; qui i lettori hanno misurato 24-31 mm di tumore vitale residuo. Un buon accumulo di lipiodol è favorevole, ma non equivale alla risposta completa."),
  o("Malattia stabile: i diametri delle lesioni sono quasi invariati", False, 'distrattore', 1,
    "È la lettura con RECIST 1.1 (tutta la lesione): dopo la TACE il tumore morto resta al suo posto, quindi i diametri cambiano poco anche quando il trattamento ha funzionato."),
  o("Progressione di malattia: le lesioni sono ancora visibili", False, 'distrattore', 1,
    "La progressione richiede un aumento del tumore vitale (almeno +20%) o lesioni nuove; una lesione trattata resta visibile anche quando risponde."),
 ],
 'spiegazione': "La chemioembolizzazione transarteriosa (TACE) è il trattamento di riferimento dell'epatocarcinoma in stadio intermedio (BCLC B: multinodulare, funzione epatica conservata, senza invasione vascolare né metastasi). Nella TACE convenzionale i chemioterapici sono emulsionati nel lipiodol e iniettati nelle arterie del tumore, poi si embolizza. "
   "Alla TC di controllo il lipiodol è denso in tutte le fasi; il tumore vitale è quello che prende contrasto in fase arteriosa (con lavaggio in portale) e non contiene lipiodol. La risposta si misura sul tumore vitale con mRECIST (Lencioni e Llovet 2010), raccomandato dall'EASL, o con l'algoritmo di risposta al trattamento del LI-RADS: RECIST 1.1, che misura tutta la lesione, sottostima la risposta perché la parte necrotica resta. "
   "Qui i tre lettori della collezione concordano: risposta parziale con mRECIST, malattia stabile con RECIST. Limite della TC: il lipiodol denso può nascondere piccoli residui; per decidere un nuovo trattamento si può usare la RM. "
   "Nel referto: lesioni bersaglio con il diametro del tumore vitale, categoria di risposta (mRECIST o LR-TR), lesioni nuove, trombosi portale, complicanze (ascesso, biloma, infarto epatico). "
   "Nota: immagini e dati clinici dalla collezione pubblica HCC-TACE-Seg (MD Anderson Cancer Center, TCIA, CC BY 4.0).",
 'regola': "Dopo la TACE: denso già senza contrasto = lipiodol, non tumore. Misura solo il tumore che prende contrasto in fase arteriosa (mRECIST): la lesione resta, ma può aver risposto.",
 'serie_iniziale': 1, 'riquadri': 2, 'disposizione': [1, 4],
 'vista': {'serie': 1, 'idx': 20, 'wc': 80, 'ww': 400, 'zoom': 1.5, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 104, 'y': 275}, 'b': {'x': 144, 'y': 315}},
   'nota': 'Lesione trattata del lobo destro con accumulo denso di lipiodol (circa 3 cm)'},
 'esito_clinico': {'tipo': 'follow-up', 'testo': "Dalla collezione: progressione dopo circa 41 settimane (tempo alla progressione 40,9 settimane); sopravvivenza complessiva circa 128 settimane. Istologia: epatocarcinoma moderatamente differenziato."},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': ['richiedente'], 'parole': ['risposta parziale', 'mRECIST'],
   'motivo': "La risposta al trattamento si comunica con il referto al team multidisciplinare; serve contatto diretto solo per complicanze (per esempio ascesso)."},
 'riferimenti': [
   {'tipo': 'n', 'testo': "AIOM, AISF e altre società. Linee guida Epatocarcinoma (Sistema Nazionale Linee Guida, ISS).", 'url': 'https://www.aiom.it/linee-guida-aiom/'},
   {'tipo': 'i', 'testo': "Galle PR, et al. (EASL). EASL clinical practice guidelines: management of hepatocellular carcinoma. J Hepatol 2018;69:182-236.", 'doi': '10.1016/j.jhep.2018.03.019'},
   {'tipo': 'i', 'testo': "Reig M, et al. BCLC strategy for prognosis prediction and treatment recommendation: the 2022 update. J Hepatol 2022;76:681-693.", 'doi': '10.1016/j.jhep.2021.11.018'},
   {'tipo': 'i', 'testo': "American College of Radiology. LI-RADS CT/MRI Treatment Response Algorithm.", 'url': 'https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS'},
   {'tipo': 'l', 'testo': "Lencioni R, Llovet JM. Modified RECIST (mRECIST) assessment for hepatocellular carcinoma. Semin Liver Dis 2010;30:52-60.", 'doi': '10.1055/s-0030-1247132'},
   {'tipo': 'l', 'testo': "Moawad AW, et al. Multimodality annotated hepatocellular carcinoma data set including pre- and post-TACE with imaging segmentation. Sci Data 2023;10:33.", 'doi': '10.1038/s41597-023-01928-3'},
 ],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'HCC-TACE-Seg', 'soggetto': 'HCC_028', 'doi': '10.7937/TCIA.5FNA-0924', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/',
   'url': 'https://www.cancerimagingarchive.net/collection/hcc-tace-seg/',
   'citazione': 'Moawad AW, Fuentes D, Morshid A, et al. Multimodality annotated HCC cases with and without advanced imaging segmentation [Data set]. The Cancer Imaging Archive, 2021. doi:10.7937/TCIA.5FNA-0924. Dati clinici: HCC-TACE-Seg_clinical_data-V2.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 10/12/2026 per il capitolo ESR B-I-8 (radiologia interventistica), che non aveva casi. TCIA HCC-TACE-Seg HCC_028 (CC BY 4.0, DICOM originali): uomo di 58 anni, cirrosi non virale (alcol), Child-Pugh B, ECOG 0, HCC multinodulare 4,8 cm, BCLC B, AFP 317, TACE con cisplatino, doxorubicina e mitomicina C. "
   "Risposta secondo i tre lettori della collezione: mRECIST 104/90/95 → 31/24/24 mm (risposta parziale per tutti); RECIST 104/108/95 → 90/83/78 mm (malattia stabile per tutti). Fasi riconosciute da Claude dalla densità del fegato (senza contrasto 55 HU, arteriosa 61-80, portale 90-100). "
   "Da verificare: sede precisa del tumore vitale residuo (la lettura di Claude non la individua con sicurezza: il lipiodol denso la maschera), segmento della lesione principale (VII-VIII?), intervallo tra TACE e TC (il campo della collezione non è chiaro: le due TC distano 62 giorni).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
