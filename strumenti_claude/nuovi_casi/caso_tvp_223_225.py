# caso_tvp_223_225.py (10/12/2026): tre bozze di ecografia venosa con compressione per sospetta trombosi venosa
# profonda, dalla collezione ThrombUS+ Dataset #1 (Zenodo 17659415, CC BY 4.0, DICOM originali, Philips EPIQ 7G,
# ospedale greco «GR1»). Per ogni gamba 4 filmati: vena femorale comune, giunzione safeno-femorale, vena femorale a metà
# coscia, vena poplitea, con il giudizio dell'esperto della collezione (comprimibilità 0-2, trombosi sì/no).
# Immagini: anonimizza.py e tvp_serie.py. Scrive caso.json, traduzioni e titoli. NON rivisti dal medico: visibile False.
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
RIF = [R('i', "Needleman L, et al. Ultrasound for lower extremity deep venous thrombosis: multidisciplinary recommendations from the Society of Radiologists in Ultrasound Consensus Conference. Circulation 2018;137:1505-1515.", '10.1161/CIRCULATIONAHA.117.030687'),
       R('i', "Kakkos SK, et al. European Society for Vascular Surgery (ESVS) 2021 clinical practice guidelines on the management of venous thrombosis. Eur J Vasc Endovasc Surg 2021;61:9-82.", '10.1016/j.ejvs.2020.09.023'),
       R('i', "Konstantinides SV, et al. 2019 ESC guidelines for the diagnosis and management of acute pulmonary embolism. Eur Heart J 2020;41:543-603.", '10.1093/eurheartj/ehz405'),
       R('l', "Wells PS, et al. Evaluation of D-dimer in the diagnosis of suspected deep-vein thrombosis. N Engl J Med 2003;349:1227-1235.", '10.1056/NEJMoa023153'),
       R('l', "Didaskalou S, et al. A dataset for benchmarking machine learning models for autonomous deep vein thrombosis detection based on compression ultrasound videos. BIOSTEC 2026, HEALTHINF: 853-862.", '10.5220/0014741500004070')]
FONTE = lambda sogg: {'archivio': 'Zenodo (ThrombUS+), non TCIA', 'collezione': 'ThrombUS+ Ultrasound Dataset #1 – Compression Ultrasound Videos (training set)', 'soggetto': sogg,
    'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://zenodo.org/records/17659415', 'doi': '10.5281/zenodo.17659415',
    'citazione': "ThrombUS+ Consortium. ThrombUS+ Ultrasound Dataset #1 – Compression Ultrasound Videos – Training Set. Zenodo, 2025 (CC BY 4.0). Didaskalou S, et al. BIOSTEC 2026. Immagini anonimizzate di nuovo e riordinate in un esame per gamba; testi e annotazioni di Quiz Radiologia."}
SEZ = [{'nome': 'Reperti', 'domanda': 'Che cosa vedi nei quattro punti di compressione?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}]
COME = "Guarda i quattro filmati uno alla volta (riproduci il filmato): una vena normale, premendo con la sonda, si chiude del tutto e le pareti si toccano; l'arteria accanto resta tonda e pulsa."
NOTA = lambda sogg, t: f"Da controllare dal docente: caso creato da Claude il 10/12/2026 per l'argomento «Gamba gonfia e dolente» (capitoli ESR B-I-2 e B-I-4), che era senza casi. Collezione ThrombUS+ (CC BY 4.0), {sogg}. {t} La collezione dà, per ogni filmato, la comprimibilità (2 completa, 1 parziale, 0 nessuna) e la trombosi secondo l'esperto che ha eseguito l'esame; mancano le vene del polpaccio, il Doppler (tranne un filmato) e la storia clinica oltre a età, sesso, peso e altezza."
casi = {}
casi['caso-tcia-223'] = {
 'titolo': 'Ecografia delle vene della gamba: polpaccio gonfio', 'distretto': 'Arti inferiori', 'modalita': 'Ecografia', 'difficolta': 'Base',
 'titolo_interno': "Trombosi venosa profonda prossimale estesa della gamba destra: femorale comune, femorale e poplitea non comprimibili; giunzione safeno-femorale comprimibile (ThrombUS+ GR1-0004) — DA CONFERMARE",
 'quesito': 'sospetta trombosi venosa profonda della gamba destra',
 'anamnesi': "Uomo di 55 anni con la gamba destra gonfia e dolente: sospetta trombosi venosa profonda. Ecografia venosa con compressione della gamba destra in quattro punti, dall'inguine al ginocchio. Scenario didattico per i sintomi: la collezione indica solo il sospetto clinico, età e sesso.",
 'domanda': "Le vene si comprimono? Dove c'è la trombosi e che cosa scrivi nella conclusione?",
 'sezioni': SEZ,
 'opzioni': [
  o("La vena femorale comune all'inguine non si chiude con la compressione e contiene materiale ecogeno", True, 'principale', 0, "Nel filmato della vena femorale comune la vena resta aperta e tonda anche quando la sonda preme: è il segno della trombosi (manca la comprimibilità). Il trombo può essere ecogeno o quasi anecogeno: decide la compressione, non l'aspetto."),
  o("Anche la vena femorale a metà coscia e la vena poplitea non si comprimono", True, 'secondario', 0, "La trombosi si estende lungo l'asse venoso profondo fino al ginocchio: l'estensione va scritta nel referto, perché orienta la durata e il tipo di terapia."),
  o("Alla giunzione safeno-femorale le vene si comprimono", True, 'secondario', 0, "Secondo l'esperto della collezione questo punto è comprimibile: la giunzione con la grande safena è libera."),
  o("Tutte le vene si comprimono completamente", False, 'distrattore', 0, "Tre punti su quattro non si comprimono: l'esame non è negativo."),
  o("Cisti di Baker rotta nel cavo popliteo", False, 'distrattore', 0, "Nei filmati non c'è una raccolta nel cavo popliteo dietro i condili: la struttura che non si chiude è la vena."),
  o("Trombosi venosa profonda prossimale (femorale comune, femorale e poplitea) della gamba destra: comunicazione nella stessa giornata al medico richiedente per la terapia anticoagulante; valutare i sintomi di embolia polmonare", True, 'principale', 1, "La trombosi venosa profonda prossimale si tratta: secondo le linee guida ESVS 2021 l'anticoagulazione si inizia subito. Se il paziente ha dispnea, dolore toracico o tachicardia va cercata l'embolia polmonare."),
  o("Trombosi venosa superficiale della grande safena: solo calze elastiche", False, 'distrattore', 1, "La grande safena alla giunzione si comprime; le vene non comprimibili sono quelle profonde."),
  o("Esame negativo: si può escludere la trombosi", False, 'distrattore', 1, "La vena femorale comune, la femorale e la poplitea non si comprimono."),
 ],
 'spiegazione': "L'ecografia con compressione è l'esame di primo livello nel sospetto di trombosi venosa profonda. Il criterio principale è uno solo: la vena normale, premuta con la sonda in sezione trasversale, si chiude del tutto; se le pareti non si toccano, nel lume c'è un trombo. Il colore e il Doppler aiutano, ma non sostituiscono la compressione. "
   "Si esamina almeno la vena femorale comune all'inguine e la vena poplitea (esame «a due punti», da ripetere dopo una settimana se negativo e la probabilità clinica resta alta), meglio tutto l'asse dall'inguine alla caviglia, comprese le vene del polpaccio (raccomandazioni della Society of Radiologists in Ultrasound, 2018). "
   "Qui la vena femorale comune, la femorale e la poplitea non si comprimono: trombosi venosa profonda prossimale estesa. Nel referto: vene coinvolte, estensione prossimale (se arriva all'inguine, valutare le vene iliache), trombo occlusivo o no, gamba controlaterale se indicato; comunicazione al medico nella stessa giornata. "
   "Nota: immagini dalla collezione pubblica ThrombUS+ (CC BY 4.0); la collezione non dà la storia clinica completa e non ha le vene del polpaccio.",
 'regola': "Vena che non si chiude sotto la sonda = trombosi, anche se il trombo non si vede. Scrivi quali vene e fin dove arriva.",
 'vista': {'serie': 0, 'idx': 20, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'nota': "Vena femorale comune destra: non si comprime"},
 'comunicazione': {'livello': 'urgente', 'accettabili': ['immediata'], 'destinatari': ['richiedente'], 'parole': ['trombosi', 'femorale'], 'motivo': "Trombosi venosa profonda prossimale: la terapia anticoagulante va iniziata subito, quindi il medico va avvisato nella stessa giornata."},
 'riferimenti': RIF, 'fonte': FONTE('GR1-0004, gamba destra'),
 'nota_docente': NOTA('soggetto GR1-0004, gamba destra (uomo, 55 anni)', "Esperto della collezione: femorale comune, femorale e poplitea comprimibilità 0, trombosi sì; giunzione safeno-femorale comprimibilità 2, trombosi no. Da confermare sulle immagini: aspetto del trombo, se è occlusivo, l'estensione prossimale."),
}
casi['caso-tcia-224'] = {
 'titolo': 'Ecografia delle vene della gamba: gamba sinistra gonfia', 'distretto': 'Arti inferiori', 'modalita': 'Ecografia', 'difficolta': 'Intermedio',
 'titolo_interno': "Trombosi venosa profonda femoro-poplitea della gamba sinistra con femorale comune e giunzione safeno-femorale comprimibili (ThrombUS+ GR1-0162) — DA CONFERMARE",
 'quesito': 'sospetta trombosi venosa profonda della gamba sinistra',
 'anamnesi': "Uomo di 77 anni con la gamba sinistra gonfia: sospetta trombosi venosa profonda. Ecografia venosa con compressione della gamba sinistra in quattro punti, dall'inguine al ginocchio. Scenario didattico per i sintomi: la collezione indica solo il sospetto clinico, età e sesso.",
 'domanda': "Quali vene si comprimono e quali no? Che cosa concludi?",
 'sezioni': SEZ,
 'opzioni': [
  o("La vena femorale comune all'inguine e la giunzione safeno-femorale si comprimono", True, 'secondario', 0, "All'inguine le vene si chiudono: la parte più prossimale dell'asse è libera."),
  o("La vena femorale a metà coscia e la vena poplitea non si comprimono", True, 'principale', 0, "Qui la vena resta aperta sotto la sonda: trombosi. Nel filmato della femorale c'è anche il riquadro del colore."),
  o("Tutte le vene si comprimono completamente", False, 'distrattore', 0, "La femorale e la poplitea non si chiudono."),
  o("La vena femorale comune non si comprime", False, 'distrattore', 0, "All'inguine la compressione è completa, secondo l'esperto della collezione."),
  o("Trombosi venosa profonda prossimale femoro-poplitea della gamba sinistra, con femorale comune libera: comunicazione nella stessa giornata per la terapia anticoagulante", True, 'principale', 1, "La trombosi della femorale e della poplitea è prossimale (sopra le vene del polpaccio): si tratta come la trombosi più estesa. Un esame a due punti (inguine e poplitea) l'avrebbe trovata grazie alla poplitea; l'esame di tutto l'asse ne mostra l'estensione."),
  o("Esame negativo perché la femorale comune all'inguine si comprime", False, 'distrattore', 1, "È l'errore di guardare solo l'inguine: la trombosi può iniziare più in basso. La poplitea va sempre esaminata."),
  o("Trombosi distale isolata delle vene del polpaccio: controllo a una settimana", False, 'distrattore', 1, "La femorale e la poplitea sono vene prossimali, non del polpaccio."),
 ],
 'spiegazione': "La trombosi venosa profonda non comincia sempre all'inguine: spesso parte dalle vene del polpaccio e sale. Per questo l'esame minimo comprende due punti, la vena femorale comune e la vena poplitea; l'esame completo segue tutto l'asse fino alla caviglia (Society of Radiologists in Ultrasound, 2018). "
   "Qui l'inguine è libero, ma la femorale a metà coscia e la poplitea non si comprimono: trombosi prossimale femoro-poplitea. Fermarsi alla femorale comune avrebbe dato un falso negativo. "
   "Nel referto: vene comprimibili e non comprimibili, estremo prossimale del trombo (qui sotto l'inguine), vene del polpaccio se esaminate; comunicazione al medico nella stessa giornata. Nell'anziano conviene anche ricordare le cause secondarie (immobilità, tumore). "
   "Nota: immagini dalla collezione pubblica ThrombUS+ (CC BY 4.0); la collezione non ha le vene del polpaccio.",
 'regola': "Inguine comprimibile non vuol dire niente trombosi: guarda sempre anche la poplitea (e, se puoi, tutto l'asse).",
 'vista': {'serie': 3, 'idx': 20, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'nota': 'Vena poplitea sinistra: non si comprime'},
 'comunicazione': {'livello': 'urgente', 'accettabili': ['immediata'], 'destinatari': ['richiedente'], 'parole': ['trombosi', 'poplitea'], 'motivo': "Trombosi venosa profonda prossimale: va trattata subito, il medico va avvisato nella stessa giornata."},
 'riferimenti': RIF, 'fonte': FONTE('GR1-0162, gamba sinistra'),
 'nota_docente': NOTA('soggetto GR1-0162, gamba sinistra (uomo, 77 anni)', "Esperto della collezione: femorale e poplitea comprimibilità 0, trombosi sì; femorale comune e giunzione safeno-femorale comprimibilità 2, trombosi no. Il filmato della femorale ha il riquadro del colore. Da confermare sulle immagini."),
}
casi['caso-tcia-225'] = {
 'titolo': 'Ecografia delle vene della gamba: dolore al polpaccio', 'distretto': 'Arti inferiori', 'modalita': 'Ecografia', 'difficolta': 'Base',
 'titolo_interno': "Ecografia venosa con compressione negativa della gamba destra: femorale comune, giunzione safeno-femorale, femorale e poplitea comprimibili (ThrombUS+ GR1-0001) — DA CONFERMARE",
 'quesito': 'sospetta trombosi venosa profonda della gamba destra',
 'anamnesi': "Donna di 46 anni con dolore e gonfiore della gamba destra: sospetta trombosi venosa profonda. Ecografia venosa con compressione della gamba destra in quattro punti, dall'inguine al ginocchio. Scenario didattico per i sintomi: la collezione indica solo il sospetto clinico, età e sesso.",
 'domanda': "Le vene si comprimono? Che cosa concludi e che cosa consigli?",
 'sezioni': SEZ,
 'opzioni': [
  o("In tutti e quattro i punti la vena si chiude completamente con la compressione", True, 'principale', 0, "Nei filmati le pareti della vena si toccano quando la sonda preme, mentre l'arteria accanto resta tonda: compressione completa."),
  o("La vena poplitea non si comprime", False, 'distrattore', 0, "Secondo l'esperto della collezione la poplitea si comprime completamente."),
  o("Materiale ecogeno nella vena femorale comune", False, 'distrattore', 0, "Il lume si annulla con la compressione: non c'è trombo."),
  o("Nessuna trombosi venosa profonda prossimale nella gamba destra; le vene del polpaccio non sono state esaminate: se la probabilità clinica resta alta o il D-dimero è positivo, ripetere l'esame dopo circa una settimana (o esaminare tutto l'asse) e cercare altre cause del dolore", True, 'principale', 1, "È la conclusione corretta di un esame limitato ai segmenti prossimali: esclude la trombosi prossimale, non quella del polpaccio. Le raccomandazioni SRU 2018 prevedono la ripetizione a 5-7 giorni dell'esame a due punti negativo quando il sospetto resta."),
  o("Trombosi venosa profonda esclusa in tutta la gamba, nessun altro esame", False, 'distrattore', 1, "Le vene del polpaccio non sono state esaminate: si può escludere solo la trombosi prossimale."),
  o("Trombosi venosa profonda prossimale: terapia anticoagulante", False, 'distrattore', 1, "Tutte le vene esaminate si comprimono."),
 ],
 'spiegazione': "Un esame negativo è una risposta utile se dice chiaramente che cosa esclude. Qui la vena femorale comune, la giunzione safeno-femorale, la femorale e la poplitea si chiudono completamente: niente trombosi venosa profonda prossimale. "
   "Con l'esame a due o quattro punti restano escluse solo le vene prossimali: le vene del polpaccio non sono state viste. In un paziente con probabilità clinica bassa (score di Wells) e D-dimero negativo la trombosi è esclusa; se la probabilità è alta o il D-dimero è positivo, si ripete l'esame dopo 5-7 giorni o si fa subito l'esame di tutto l'asse (SRU 2018, ESVS 2021). "
   "Nel referto: vene esaminate e comprimibili, vene non esaminate, eventuali altre cause (cisti di Baker, ematoma muscolare, linfonodi, edema sottocutaneo). "
   "Nota: immagini dalla collezione pubblica ThrombUS+ (CC BY 4.0); la collezione non ha le vene del polpaccio.",
 'regola': "Esame negativo: scrivi che cosa hai escluso (le vene prossimali) e che cosa no (il polpaccio), e quando ripetere.",
 'vista': {'serie': 0, 'idx': 20, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'nota': 'Vena femorale comune destra: si comprime'},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': ['richiedente'], 'parole': ['comprimibil', 'prossimale'], 'motivo': "Esame negativo per trombosi prossimale: basta il referto, con l'indicazione a ripetere se il sospetto resta."},
 'riferimenti': RIF, 'fonte': FONTE('GR1-0001, gamba destra'),
 'nota_docente': NOTA('soggetto GR1-0001, gamba destra (donna, 46 anni)', "Esperto della collezione: tutti e quattro i punti comprimibilità 2, trombosi no. Da confermare sulle immagini."),
}
for cid, c in casi.items():
    c = {'id': cid, 'visibile': False, 'serie_iniziale': 0, 'riquadri': 1, **c}
    json.dump(c, open(f'{Q}casi-free/{cid}/caso.json', 'w'), ensure_ascii=False, indent=1); print('ok', cid)
