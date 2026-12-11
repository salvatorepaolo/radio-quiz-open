# caso_216.py (10/12/2026): bozza per l'argomento «Lesioni della sostanza bianca e nuove lesioni nei controlli» (era senza
# casi; capitolo ESR B-I-10). MSValid (Università di Catania, Ospedale Garibaldi; Zenodo 10875606, CC BY 4.0), paziente
# P1, sclerosi multipla recidivante-remittente: FLAIR del 2° e del 3° controllo. Complementare al 210 (lesione nuova):
# qui il controllo è stabile e la difficoltà è non scambiare per «nuova» una lesione tagliata a un livello diverso.
# Verifica di Claude: registrazione rigida e sottrazione (Moraal 2009) + lettura di tutte le fette allineate: nessuna
# lesione nuova o ingrandita ≥ 20 mm³ nella sostanza bianca profonda e periventricolare (casi_ms_nuove/). NON rivisto
# dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Sclerosi multipla: RM di controllo',
 'titolo_interno': "Sclerosi multipla recidivante-remittente: lesioni FLAIR periventricolari e del centro semiovale invariate al controllo, nessuna lesione nuova o ingrandita (MSValid P1, 2° e 3° studio) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'RM', 'difficolta': 'Intermedio',
 'quesito': 'sclerosi multipla recidivante-remittente in terapia: RM di controllo, attività di malattia?',
 'anamnesi': "Paziente con sclerosi multipla recidivante-remittente, seguito con RM periodiche. Scenario didattico: in terapia, senza ricadute cliniche dall'ultimo controllo. Si confronta la RM attuale con la precedente (la collezione non indica età, sesso né l'intervallo tra i due esami).",
 'domanda': "Confronta la FLAIR attuale con la precedente: ci sono lesioni nuove o ingrandite? Che cosa scrivi nella conclusione?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Lesioni ovali iperintense in FLAIR nella sostanza bianca periventricolare (vicino al corno frontale e al trigono) e nel centro semiovale di entrambi i lati", True, 'secondario', 0,
    "È il carico lesionale noto: lesioni ovali della sostanza bianca, in sedi tipiche della sclerosi multipla (periventricolare, centro semiovale)."),
  o("Le stesse lesioni c'erano già nell'esame precedente, con forma e dimensioni sovrapponibili", True, 'secondario', 0,
    "Allinea i due esami («Confronta con il precedente») e scorri insieme le stesse fette: ogni lesione dell'esame attuale si ritrova in quello precedente (per esempio le lesioni del centro semiovale, immagine 14 dell'esame attuale e 13 del precedente)."),
  o("Una lesione nuova di circa 1 cm nel centro semiovale", False, 'distrattore', 0,
    "È l'errore più frequente al controllo: con fette di 3 mm e la testa posizionata in modo diverso, una lesione nota può comparire su una fetta diversa o sembrare più grande per l'effetto di volume parziale. Ritrova la stessa lesione nel precedente prima di chiamarla nuova."),
  o("Lesioni a cuneo con base corticale, come infarti in un territorio arterioso", False, 'distrattore', 0,
    "Le lesioni sono ovali e nella sostanza bianca, non triangolari con base sulla corteccia."),
  o("Iperintensità confluenti e simmetriche della sostanza bianca, come nella malattia dei piccoli vasi", False, 'distrattore', 0,
    "Le lesioni sono focali e ovali, non bande confluenti simmetriche attorno ai ventricoli; la sede e la forma sono quelle della sclerosi multipla."),
  o("Nessuna lesione T2/FLAIR nuova o ingrandita rispetto al precedente: quadro radiologicamente stabile. Nel referto il confronto va scritto in modo esplicito (esame e data di riferimento)", True, 'principale', 1,
    "È il dato che il neurologo chiede: l'assenza di lesioni nuove o ingrandite è uno dei criteri di «nessuna evidenza di attività di malattia» (NEDA). Senza mezzo di contrasto non si può dire se una lesione stia prendendo contrasto adesso: nei controlli dei pazienti stabili il mezzo di contrasto di routine non è raccomandato (consenso MAGNIMS-CMSC-NAIMS 2021)."),
  o("Attività radiologica di malattia: lesioni nuove; da comunicare al neurologo per cambiare terapia", False, 'distrattore', 1,
    "Non ci sono lesioni nuove o ingrandite: un falso «attivo» può far cambiare una terapia che funziona."),
  o("Progressione verso la forma secondariamente progressiva", False, 'distrattore', 1,
    "La forma progressiva si definisce con la clinica (peggioramento della disabilità senza ricadute), non con un controllo RM stabile."),
  o("Lesioni non confrontabili: serve ripetere l'esame con lo stesso protocollo prima di concludere", False, 'distrattore', 1,
    "I due esami hanno lo stesso protocollo (FLAIR assiale 3 mm) e, una volta allineati, sono confrontabili: la conclusione si può dare. Un protocollo standard (meglio FLAIR 3D) aiuta, ma qui non manca."),
 ],
 'spiegazione': "Al controllo della sclerosi multipla il compito principale del radiologo è il confronto con l'esame precedente: lesioni T2/FLAIR nuove o ingrandite e, se si è fatto il mezzo di contrasto, lesioni che prendono contrasto. "
   "Qui tutte le lesioni dell'esame attuale si ritrovano nel precedente, con forma e dimensioni simili: il quadro è stabile. La difficoltà è opposta a quella del caso con lesioni nuove: con fette di 3 mm e la testa posizionata in modo diverso, la stessa lesione può cadere su una fetta diversa o sembrare più grande per il volume parziale. "
   "Per non sbagliare: allinea i due esami (registrazione), scorri fianco a fianco le stesse fette, cerca ogni lesione «nuova» nel precedente, e solo allora decidi. Il consenso MAGNIMS-CMSC-NAIMS 2021 raccomanda per i controlli un protocollo standard (FLAIR 3D se possibile) e il mezzo di contrasto solo quando serve. "
   "Nel referto: numero e sede delle lesioni nuove o ingrandite (qui nessuna), esame di confronto con la data, eventuale atrofia. "
   "Nota: queste immagini vengono da una collezione pubblica di ricerca (MSValid, Università di Catania), convertite in DICOM; della collezione sono noti solo la forma di malattia e l'ordine degli esami, la storia clinica è uno scenario didattico.",
 'regola': "SM al controllo: prima di chiamare «nuova» una lesione, ritrovala sulla stessa fetta del precedente (esami allineati). Lesioni invariate = quadro stabile; scrivi il confronto nel referto.",
 'serie_iniziale': 1, 'riquadri': 2, 'disposizione': [1, 0],
 'vista': {'serie': 1, 'idx': 13, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'nota': 'Lesioni del centro semiovale, invariate rispetto al precedente'},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': ['richiedente'], 'parole': ['stabile', 'nessuna lesione nuova'],
   'motivo': "Un controllo stabile si comunica con il referto: non serve avvisare a voce."},
 'fonte': {'archivio': 'Zenodo (Università di Catania, Ospedale Garibaldi), non TCIA', 'collezione': 'MSValid – MRI scans of patients with relapsing-remitting multiple sclerosis', 'soggetto': 'P1, studi T2 e T3 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://zenodo.org/records/10875606', 'doi': '10.5281/zenodo.10875606',
   'citazione': 'MSValid: dataset di RM di pazienti con sclerosi multipla recidivante-remittente, Università di Catania e Ospedale Garibaldi di Catania (progetto UE In Silico World, 101016503). Zenodo, 2024. doi:10.5281/zenodo.10875606. Immagini convertite dal formato NIfTI in DICOM per il visualizzatore.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 10/12/2026 per l'argomento «Lesioni della sostanza bianca e nuove lesioni nei controlli», che era senza casi (capitolo ESR B-I-10). Fonte MSValid (CC BY 4.0), paziente P1: FLAIR assiali 3 mm del 2° e del 3° studio della collezione, stesso protocollo; il 1° studio (512×512, 2,3 mm) è di un altro protocollo e non è usato. "
   "Verifica di Claude: registrazione rigida del controllo sul precedente, sottrazione dopo l'allineamento delle intensità (metodo di Moraal et al., Radiology 2009) e lettura di tutte le fette allineate: nessuna lesione nuova o ingrandita ≥ 20 mm³ nella sostanza bianca profonda e periventricolare; lesioni periventricolari (corno frontale e trigono) e del centro semiovale dei due lati invariate. Da confermare: sedi iuxtacorticali e sottotentoriali (lette solo a vista) e il lato delle lesioni. "
   "Età, sesso e intervallo tra gli esami non sono noti: la storia clinica è uno scenario didattico. Complementare al caso 210 (lesione nuova).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
