# caso_197.py (5/12/2026): bozza per lo strumento «Lesioni nuove» (sclerosi multipla al controllo), dal database
# Ljubljana long-MR-MS (Lesjak et al. 2016, Neuroinformatics, CC BY), patient05: donna di 35 anni, forma recidivante-remittente,
# due RM a 380 giorni. FLAIR grezze (volto rimosso dalla collezione) convertite da NIfTI con caso_197_dicom.py.
# NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Sclerosi multipla: controllo annuale',
 'titolo_interno': "Sclerosi multipla recidivante-remittente: nuove lesioni FLAIR della sostanza bianca al controllo a 380 giorni (attività radiologica) (Ljubljana long-MR-MS patient05) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'RM', 'difficolta': 'Intermedio',
 'quesito': 'sclerosi multipla recidivante-remittente in terapia: controllo annuale, attività di malattia?',
 'anamnesi': "Donna di 35 anni con sclerosi multipla recidivante-remittente. Scenario didattico: in terapia, nell'ultimo anno nessuna ricaduta clinica evidente. Si esegue la RM di controllo e la si confronta con quella di circa un anno prima (380 giorni).",
 'domanda': "Confronta la FLAIR attuale con la precedente: ci sono lesioni nuove o ingrandite? Che cosa significa per la terapia?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Più lesioni iperintense in FLAIR nella sostanza bianca, già presenti nell'esame precedente (carico lesionale noto)", True, 'secondario', 0,
    "Le lesioni della SM sono ovali, nella sostanza bianca periventricolare, iuxtacorticale e sottotentoriale; molte erano già presenti un anno prima."),
  o("Alcune lesioni nuove o ingrandite rispetto all'esame precedente; la più evidente, di circa 1,5 cm, è nel centro semiovale destro", True, 'secondario', 0,
    "Usa «Confronta con il precedente» e poi «Lesioni nuove»: lo strumento allinea i due esami e mostra le zone comparse o più intense. Immagini 11-17 dell'esame attuale: lesione ovale di circa 1,5 cm sul piano assiale (circa 2 cm in altezza) nella sostanza bianca sopraventricolare destra (a sinistra nell'immagine). Un anno prima lì c'erano al massimo piccoli focolai: è nuova o molto ingrandita. I due esami non hanno le fette nella stessa posizione: confrontali dopo l'allineamento («Confronta con il precedente»). Lo strumento «Lesioni nuove» la trova per prima, ma segnala anche zone false nel grasso delle orbite e nel cuoio capelluto, da scartare."),
  o("Alcune lesioni sono più piccole o meno evidenti di un anno fa", True, 'secondario', 0,
    "È frequente: le lesioni attive si riducono nei mesi successivi. Una lesione più piccola non cambia il giudizio se ne compaiono di nuove."),
  o("Lesioni nuove a forma di cuneo nella corteccia, come infarti", False, 'distrattore', 0,
    "Le lesioni nuove sono ovali e nella sostanza bianca, non triangolari con base corticale come gli infarti in un territorio arterioso."),
  o("Nessuna differenza rispetto all'esame precedente", False, 'distrattore', 0,
    "Confrontando le due FLAIR fetta per fetta (o con lo strumento «Lesioni nuove») compaiono alcune lesioni che un anno prima non c'erano."),
  o("Attività radiologica di malattia: lesioni T2/FLAIR nuove rispetto a 380 giorni prima. Riportarle con numero e sede e comunicarlo al neurologo, perché può indicare una terapia non abbastanza efficace", True, 'principale', 1,
    "Nella SM in terapia le lesioni nuove o ingrandite in T2/FLAIR sono il segno principale di attività (insieme alle lesioni che prendono contrasto). Anche senza ricadute cliniche, il neurologo può decidere di cambiare la terapia (concetto di NEDA, «nessuna evidenza di attività di malattia»)."),
  o("Quadro stabile: nessun cambiamento", False, 'distrattore', 1, "Ci sono lesioni nuove: il quadro non è stabile."),
  o("Progressione verso la forma secondariamente progressiva", False, 'distrattore', 1,
    "La forma progressiva si definisce con la clinica (peggioramento della disabilità senza ricadute), non con le immagini: qui le lesioni nuove indicano attività infiammatoria."),
  o("Leucoencefalopatia multifocale progressiva (PML) da farmaco", False, 'distrattore', 1,
    "La PML (rischio con alcuni farmaci, per esempio il natalizumab) dà lesioni ampie, spesso iuxtacorticali e confluenti, che crescono rapidamente; qui le lesioni nuove sono ovali e simili a quelle note. In un paziente a rischio va comunque considerata."),
 ],
 'spiegazione': "Nel controllo della sclerosi multipla il compito principale del radiologo è il confronto con l'esame precedente: contare le lesioni T2/FLAIR nuove o ingrandite e, se si fa il mezzo di contrasto, quelle che prendono contrasto. "
   "Per farlo bene servono esami confrontabili (stesso protocollo, FLAIR 3D se possibile) e la lettura fianco a fianco o con strumenti di sottrazione dopo l'allineamento. Le lesioni nuove indicano attività di malattia anche senza sintomi e possono portare a cambiare la terapia. "
   "Nel referto: numero e sede delle lesioni nuove o ingrandite, lesioni che prendono contrasto, eventuale atrofia; segni di complicanze dei farmaci (PML). In questo esame non c'è la T1 dopo mezzo di contrasto: non si può dire quali lesioni siano attive in questo momento, e una lesione nuova grande merita il confronto con la clinica e, se serve, il mezzo di contrasto. "
   "Nota: queste immagini vengono da una collezione pubblica di ricerca, convertite in DICOM; la storia clinica è uno scenario didattico (della paziente sono noti età, sesso, forma di malattia e intervallo tra gli esami).",
 'regola': "SM al controllo: confronta sempre con il precedente. Lesioni T2/FLAIR nuove = malattia attiva, anche senza sintomi: avvisa il neurologo.",
 'serie_iniziale': 1, 'riquadri': 2, 'disposizione': [1, 0],
 'vista': {'serie': 1, 'idx': 12, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 90, 'y': 120}, 'b': {'x': 118, 'y': 148}}, 'nota': 'Lesione nuova o ingrandita nel centro semiovale destro'},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'neurologo'], 'parole': ['nuove', 'attività'],
   'motivo': "L'attività di malattia può portare a cambiare la terapia: va riportata chiaramente al neurologo, ma non è un'emergenza."},
 'fonte': {'archivio': 'open_ms_data (GitHub), dati dell\'Università di Lubiana', 'collezione': 'Longitudinal MRI dataset of multiple sclerosis patients (Ljubljana)', 'soggetto': 'patient05 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)',
   'licenza': 'CC BY', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://github.com/muschellij2/open_ms_data', 'doi': '10.1007/s12021-016-9301-1',
   'citazione': 'Lesjak Ž., Pernuš F., Likar B., Špiclin Ž. (2016). Validation of White-Matter Lesion Change Detection Methods on a Novel Publicly Available MRI Image Database. Neuroinformatics 14:403-420. doi:10.1007/s12021-016-9301-1. Immagini convertite dal formato NIfTI in DICOM per il visualizzatore.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 5/12/2026 per lo strumento «Lesioni nuove» (punto debole: mancava un caso vero di SM con controllo), dal database longitudinale di Lubiana (CC BY), patient05 (donna, 35 anni al primo esame, SM recidivante-remittente, 380 giorni tra gli esami). "
   "Secondo la segmentazione dei cambiamenti della collezione: tre lesioni nuove principali (circa 2,6 cm³ e 0,6 cm³ a sinistra, 0,5 cm³ a destra) e alcune piccole lesioni ridotte. Rilettura critica di Claude (6/12): la lesione nuova principale è nel centro semiovale DESTRO (immagini 11-17 dell'esame attuale, circa 1,5 × 2 cm, 1,7 cm³ con una soglia semplice; il lato è dall'orientamento DICOM: righe verso la sinistra del paziente). Nello studio 1 nella stessa zona ci sono al massimo piccoli focolai, ma le fette dei due esami non coincidono. Lesioni note: poche (meno di una decina), piccole, ovali, nel centro semiovale dei due lati; nessuna sottotentoriale evidente. Manca la T1 dopo contrasto. Lo strumento «Lesioni nuove» la trova per prima (circa 3 cm³), più falsi segnali in orbite e cuoio capelluto. Comunicazione: differita (al neurologo), non immediata. Da confermare dal docente: numero delle lesioni nuove e conclusione. "
   "La storia clinica è inventata (scenario didattico). FLAIR 2D assiali 3 mm, volto rimosso dalla collezione.",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
