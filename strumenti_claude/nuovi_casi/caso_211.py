# caso_211.py (6/12/2026): bozza di un caso VERO per lo strumento «Perfusione TC» (fino ad ora provato solo su un fantoccio),
# dal dataset UniToBrain (Zenodo 10.5281/zenodo.5109415, CC BY 4.0), paziente MOL-003 del gruppo di prova: perfusione TC
# grezza (GE LightSpeed VCT, 80 kV, 8 fette da 5 mm, 89 volumi in 44,5 s) e mappe di riferimento della collezione (CBF,
# CBV, MTT, TTP). Sorgente: la serie già registrata dalla collezione (MOL-003_Registered, movimento corretto; SORGENTE nell'ambiente
# di unitobrain2caso.py). DICOM riscritti da zero (niente dati del paziente). NON rivisto dal medico. Riletto in modo critico il 6/12.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Deficit neurologico acuto: perfusione TC',
 'titolo_interno': "Ipoperfusione posteriore destra (parieto-occipitale) alla perfusione TC: ritardo del contrasto (MTT e TTP allungati) e CBF ridotto con CBV conservato, cioè tessuto a rischio più che nucleo infartuale (UniToBrain MOL-003) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'quesito': 'deficit neurologico acuto: ischemia? quanto tessuto è perso e quanto si può salvare?',
 'anamnesi': "Paziente di 47 anni. Scenario didattico (la collezione non fornisce la storia clinica né il sesso): deficit neurologico acuto, TC senza mezzo di contrasto senza emorragia. Si esegue una perfusione TC: 8 fette da 5 mm (4 cm, dalla fossa posteriore ai ventricoli laterali, con la testa inclinata) acquisite ogni mezzo secondo per 44,5 secondi durante l'iniezione del mezzo di contrasto. La testa si è mossa un poco: le immagini sono già allineate (registrate) dalla collezione.",
 'domanda': "Usa lo strumento «Perfusione TC» (Pf) sulla serie sorgente e confronta le mappe con quelle di riferimento: c'è un'area ipoperfusa? Dove? È soprattutto nucleo infartuale o tessuto da salvare?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Area con flusso (CBF) ridotto e contrasto in ritardo (Tmax, MTT e TTP allungati) nella parte posteriore dell'emisfero destro", True, 'secondario', 0,
    "Nelle mappe di riferimento della collezione e in quelle calcolate dallo strumento la zona alterata è posteriore e a destra (a sinistra nell'immagine, per la convenzione radiologica), più evidente nelle fette alte: MTT circa 8 s contro 4-5 s del lato sano, TTP circa 2 s più lungo, CBF circa un terzo più basso."),
  o("Nella stessa area il volume ematico (CBV) è conservato, simile al lato sano", True, 'secondario', 0,
    "Confronta la mappa CBV dei due lati nelle fette in cui il ritardo è più evidente: qui il CBV a destra è simile (o appena più alto) a sinistra, mentre CBF è ridotto e MTT quasi raddoppiato. CBF ridotto con CBV conservato = tessuto ipoperfuso ma vitale (penombra o oligoemia); CBV ridotto = nucleo infartuale."),
  o("CBV nettamente ridotto in tutta l'area ipoperfusa: è già tutto nucleo infartuale", False, 'distrattore', 0,
    "Il CBV non è ridotto: nelle mappe di riferimento resta simile al lato sano. I valori assoluti del CBV dipendono dal software (lo strumento della piattaforma usa la soglia di 2 mL/100 g di Wintermark, che nella sostanza bianca è vicina ai valori normali): conta il confronto tra i due lati."),
  o("Le curve arteriosa (AIF) e venosa (VOF) sono riconoscibili: l'arteria ha il picco prima del tessuto, la vena dopo", True, 'secondario', 0,
    "Prima di leggere le mappe controlla le curve: un'AIF presa su un osso che si sposta o su un vaso sbagliato rende tutte le mappe false (apri «Curve arteriosa e venosa» nel pannello)."),
  o("Perfusione normale e simmetrica", False, 'distrattore', 0, "Confronta i due emisferi nella stessa fetta: la parte posteriore destra ha flusso ridotto e contrasto in ritardo."),
  o("Ipoperfusione di tutto l'emisfero sinistro", False, 'distrattore', 0, "Il lato sinistro dell'immagine è il lato destro del paziente; e l'alterazione è limitata alla parte posteriore."),
  o("Ipoperfusione acuta posteriore destra con CBV conservato: tessuto a rischio, senza un nucleo infartuale esteso. Avvisa subito lo stroke team e completa con l'angio-TC per cercare l'occlusione (arteria cerebrale posteriore destra o rami posteriori della cerebrale media)", True, 'principale', 1,
    "Ritardo e flusso ridotto con volume conservato indicano tessuto ancora salvabile se si riapre il vaso. La decisione sulla riperfusione (trombolisi, trombectomia se l'occlusione è prossimale) dipende dal tempo, dalla clinica e dall'angio-TC; la copertura di 4 cm non mostra tutto il cervello, quindi il volume reale può essere maggiore."),
  o("Infarto completo: tutta l'area è già nucleo, non c'è più tessuto da salvare", False, 'distrattore', 1, "Il CBV è conservato: l'area non è un nucleo infartuale esteso."),
  o("Emorragia cerebrale", False, 'distrattore', 1, "L'emorragia si esclude con la TC senza mezzo di contrasto (già fatta); la perfusione serve per l'ischemia."),
  o("Artefatto da movimento: l'esame non è valutabile", False, 'distrattore', 1, "La testa si è mossa un poco durante l'acquisizione, ma le immagini sono state allineate (registrate) e l'alterazione è nella stessa zona in tutte le mappe e in più fette. Il movimento resta però la prima cosa da controllare: nelle immagini non allineate i bordi dell'osso danno curve false."),
 ],
 'spiegazione': "La perfusione TC misura il passaggio del mezzo di contrasto nel cervello fetta per fetta. Dalle curve nel tempo, deconvolute con la curva arteriosa (AIF), si calcolano le mappe: CBF (flusso), CBV (volume), MTT (tempo di transito) e Tmax/TTP (ritardo). "
   "Nell'ictus acuto il nucleo infartuale ha CBF molto ridotto (per esempio < 30% del lato sano) e CBV ridotto; la penombra ha CBF ridotto e Tmax lungo (> 6 s) con CBV conservato. Il rapporto tra le due aree (mismatch) aiuta a scegliere i pazienti per la trombectomia oltre le 6 ore (studi DAWN e DEFUSE 3). "
   "Prima delle mappe: controlla movimento, AIF e VOF. I valori assoluti dipendono dal software: confronta soprattutto i due emisferi. "
   "Nota: immagini da una collezione pubblica di ricerca, convertite in nuovi DICOM; la storia clinica è uno scenario didattico. Le mappe di riferimento sono quelle della collezione, calcolate con un altro software.",
 'regola': "Perfusione TC: prima AIF e VOF, poi CBF, CBV e Tmax confrontando i due emisferi. CBV ridotto = nucleo; Tmax > 6 s con CBV conservato = penombra.",
 'serie_iniziale': 0, 'riquadri': 2, 'disposizione': [0, 3],
 'comunicazione': {'livello': 'immediata', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'neurologo'], 'parole': ['ischemia', 'perfusione', 'nucleo'],
   'motivo': "Un'ischemia acuta richiede la valutazione immediata dello stroke team per decidere la terapia di riperfusione."},
 'fonte': {'archivio': 'Zenodo', 'collezione': 'UniToBrain (perfusione TC, Università di Torino)', 'soggetto': 'MOL-003, gruppo di prova (immagini riscritte in nuovi DICOM: non sono DICOM originali)',
   'doi': '10.5281/zenodo.5109415', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.5281/zenodo.5109415',
   'citazione': "Perlo D., Tartaglione E., Gava U., D'Agata F., Benninck E., Bergui M. UniToBrain dataset: a Brain Perfusion Dataset. arXiv:2208.00650 (2022). Dati: Zenodo, doi:10.5281/zenodo.5109415. Immagini riscritte in nuovi DICOM per il visualizzatore, senza dati del paziente."},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 6/12/2026 per provare lo strumento «Perfusione TC» su dati veri (punto debole: c'era solo il fantoccio). UniToBrain (CC BY 4.0), paziente MOL-003, 47 anni (dalla data di nascita della collezione, poi tolta), sesso non indicato. "
   "RILETTURA CRITICA (6/12): la prima versione diceva «CBV ridotto, nucleo esteso quanto l'area ipoperfusa»: era sbagliato. Nelle mappe di riferimento della collezione, metà posteriore dell'encefalo, fette 43-63 mm: CBF a destra 8-14 contro 13-15 a sinistra, CBV 1,0-1,2 contro 0,9-1,0 (conservato), MTT 7-9 s contro 4-6, TTP circa 4 s contro 2. Quindi ipoperfusione con CBV conservato. La sorgente grezza aveva movimento (bordi dell'osso nelle immagini di differenza): ora il caso usa la serie già registrata dalla collezione. "
   "Tempi: la collezione dichiara 89 volumi in 44,5 s (uno ogni 0,5 s); l'ora del contenuto nei file originali è quella della ricostruzione e non è stata usata. "
   "Lo strumento della piattaforma sulla serie registrata: CBF del sano circa 41 mL/100 g/min, ritardo (Tmax fino a 4-8 s) nella parte posteriore destra, «nucleo» circa 10 mL e Tmax > 6 s circa 13 mL. Il suo nucleo usa anche CBV < 2 mL/100 g (Wintermark), che nella sostanza bianca è vicino al normale: su questo caso sovrastima il nucleo rispetto alle mappe di riferimento. Le domande quindi si basano sul confronto tra i lati, non sui volumi dello strumento. "
   "Da confermare: sede e territorio (arteria cerebrale posteriore destra o rami posteriori della cerebrale media), estensione, conclusione. La storia clinica è inventata (scenario didattico).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
