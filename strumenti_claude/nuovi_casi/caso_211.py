# caso_211.py (6/12/2026): bozza di un caso VERO per lo strumento «Perfusione TC» (fino ad ora provato solo su un fantoccio),
# dal dataset UniToBrain (Zenodo 10.5281/zenodo.5109415, CC BY 4.0), paziente MOL-003 del gruppo di prova: perfusione TC
# grezza (GE LightSpeed VCT, 80 kV, 8 fette da 5 mm, 89 volumi in 44,5 s) e mappe di riferimento della collezione (CBF,
# CBV, MTT, TTP). DICOM riscritti da zero con unitobrain2caso.py (niente dati del paziente). NON rivisto dal medico.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Deficit neurologico acuto: perfusione TC',
 'titolo_interno': "Ipoperfusione posteriore destra (parieto-occipitale) alla perfusione TC, con CBF e CBV ridotti e ritardo del contrasto, nucleo e area ipoperfusa simili (poco mismatch) (UniToBrain MOL-003) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'TC', 'difficolta': 'Avanzato',
 'quesito': 'deficit neurologico acuto: ischemia? quanto tessuto è perso e quanto si può salvare?',
 'anamnesi': "Paziente di 47 anni. Scenario didattico (la collezione non fornisce la storia clinica né il sesso): deficit neurologico acuto, TC senza mezzo di contrasto senza emorragia. Si esegue una perfusione TC: 8 fette da 5 mm acquisite ogni mezzo secondo per 44,5 secondi durante l'iniezione del mezzo di contrasto.",
 'domanda': "Usa lo strumento «Perfusione TC» (Pf) sulla serie sorgente e confronta le mappe con quelle di riferimento: c'è un'area ipoperfusa? Dove? È soprattutto nucleo infartuale o tessuto da salvare?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Area con flusso (CBF) ridotto e contrasto in ritardo (Tmax, MTT e TTP allungati) nella parte posteriore dell'emisfero destro", True, 'secondario', 0,
    "Nelle mappe calcolate dallo strumento e in quelle di riferimento della collezione la zona alterata è posteriore e a destra (a sinistra nell'immagine, per la convenzione radiologica)."),
  o("Nella stessa area anche il volume ematico (CBV) è ridotto: buona parte della zona è già nucleo infartuale", True, 'secondario', 0,
    "CBV ridotto con CBF ridotto indica tessuto probabilmente già perso; CBV conservato con CBF ridotto e Tmax lungo indica penombra. Qui le due aree hanno volumi simili (lo strumento stima pochi mL di differenza)."),
  o("Le curve arteriosa (AIF) e venosa (VOF) sono riconoscibili: l'arteria ha il picco prima del tessuto, la vena dopo", True, 'secondario', 0,
    "Prima di leggere le mappe controlla le curve: un'AIF presa su un osso che si sposta o su un vaso sbagliato rende tutte le mappe false (apri «Curve arteriosa e venosa» nel pannello)."),
  o("Perfusione normale e simmetrica", False, 'distrattore', 0, "Confronta i due emisferi nella stessa fetta: la parte posteriore destra ha flusso ridotto e contrasto in ritardo."),
  o("Ipoperfusione di tutto l'emisfero sinistro", False, 'distrattore', 0, "Il lato sinistro dell'immagine è il lato destro del paziente; e l'alterazione è limitata alla parte posteriore."),
  o("Ischemia acuta posteriore destra con nucleo infartuale già esteso quanto l'area ipoperfusa (poco tessuto da salvare): avvisa subito lo stroke team e valuta i vasi con l'angio-TC", True, 'principale', 1,
    "La perfusione stima il nucleo (CBF molto ridotto) e la penombra (Tmax > 6 s). Con poco mismatch il beneficio della riperfusione oltre le prime ore è minore; la decisione resta clinica e richiede lo studio dei vasi (occlusione di un grosso vaso?)."),
  o("Ampio mismatch: tanta penombra e piccolo nucleo, profilo ideale per la trombectomia tardiva", False, 'distrattore', 1, "Qui nucleo e area ipoperfusa hanno volumi simili: il mismatch è piccolo."),
  o("Emorragia cerebrale", False, 'distrattore', 1, "L'emorragia si esclude con la TC senza mezzo di contrasto (già fatta); la perfusione serve per l'ischemia."),
  o("Artefatto da movimento: l'esame non è valutabile", False, 'distrattore', 1, "La testa è ruotata ma ferma abbastanza: le curve dei vasi sono regolari e l'alterazione c'è sia nelle mappe calcolate sia in quelle di riferimento."),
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
   "Tempi: la collezione dichiara 89 volumi in 44,5 s (uno ogni 0,5 s); l'ora del contenuto nei file originali è quella della ricostruzione e non è stata usata. "
   "Lo strumento (versione del 6/12, con la scelta dei vasi corretta su questo caso) trova l'AIF al centro della base e un'area con CBF basso e ritardo nella parte posteriore destra: nucleo circa 7 mL, Tmax > 6 s circa 7 mL (valori indicativi). Le mappe di riferimento della collezione mostrano la stessa zona. "
   "Da confermare: sede (parieto-occipitale destra, territorio), estensione, conclusione sul mismatch. La storia clinica è inventata (scenario didattico).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
