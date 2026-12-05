# caso_196.py (5/12/2026): bozza per la lacuna «Bambino con febbre e tosse» (1° anno), dal dataset di Kermany et al. 2018
# (Mendeley Data 10.17632/rscbjbr9sj.2, CC BY 4.0): RX del torace di bambini da 1 a 5 anni del Guangzhou Women and Children's
# Medical Center, etichettate «polmonite batterica» / «virale» / «normale». Immagine test/PNEUMONIA/person174_bacteria_832.jpeg
# convertita in DICOM DX con strumenti_claude/vm/rx2dcm.py (non è un DICOM originale; spaziatura dei pixel non nota: niente misure).
# NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
s = json.load(open(f'{C}/serie.json')); s[0]['descrizione'] = 'RX torace in proiezione antero-posteriore (convertita da JPEG)'; s[0].pop('eta', None); s[0].pop('data', None)
json.dump(s, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Bambino con febbre alta e tosse',
 'titolo_interno': "Polmonite batterica in età prescolare: opacità parenchimale nel campo medio-inferiore destro, a ridosso del margine destro del cuore (Kermany 2018, person174_bacteria_832) — DA CONFERMARE",
 'distretto': 'Torace', 'modalita': 'RX', 'difficolta': 'Base',
 'quesito': 'febbre e tosse in età prescolare: polmonite? sede? versamento?',
 'anamnesi': "Bambino in età prescolare (la collezione comprende bambini da 1 a 5 anni). Scenario didattico: febbre alta da tre giorni, tosse, respiro frequente; all'auscultazione rantoli a destra. Si esegue una RX del torace in proiezione antero-posteriore.",
 'domanda': "Guarda i campi polmonari e i margini del cuore e del diaframma: dove è il problema e che cosa è?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Opacità del parenchima nel campo medio-inferiore destro", True, 'secondario', 0, "La zona è più bianca del polmone di sinistra alla stessa altezza: l'aria degli alveoli è sostituita da essudato (consolidazione)."),
  o("Il margine destro del cuore è meno netto vicino all'opacità (segno della silhouette)", True, 'secondario', 0,
    "Quando un'opacità tocca il cuore, il margine si perde: a destra fa pensare al lobo medio; se si perde il profilo del diaframma, al lobo inferiore."),
  o("Grande versamento pleurico con spostamento del mediastino verso sinistra", False, 'distrattore', 0, "Gli angoli costo-frenici e il mediastino non mostrano un grande versamento né spostamento; un piccolo versamento va comunque cercato (eventualmente con l'ecografia)."),
  o("Pneumotorace a destra", False, 'distrattore', 0, "Il disegno polmonare arriva fino alla parete; non c'è una linea pleurica con aria senza vasi all'esterno."),
  o("Corpo estraneo radiopaco nei bronchi", False, 'distrattore', 0, "Non si vede materiale radiopaco nelle vie aeree; un corpo estraneo non radiopaco dà più spesso iperinsufflazione da un lato (meglio in espirio)."),
  o("Polmonite (probabilmente batterica) del polmone destro, campo medio-inferiore: terapia antibiotica secondo le linee guida; controllo radiografico solo se l'evoluzione non è buona", True, 'principale', 1,
    "Nel bambino la RX non serve per confermare ogni polmonite: si fa nei casi gravi, dubbi o che non migliorano. Il controllo dopo la guarigione non serve se il decorso è regolare."),
  o("Bronchiolite: nessuna opacità, solo iperinsufflazione", False, 'distrattore', 1, "La bronchiolite (sotto i 2 anni) dà iperinsufflazione e ispessimento peribronchiale senza consolidazione; qui c'è un'opacità focale."),
  o("Timo normale scambiato per opacità", False, 'distrattore', 1, "Il timo nei bambini piccoli allarga il mediastino in alto (segno della «vela»), non dà un'opacità del campo medio-inferiore che cancella il margine del cuore."),
  o("Massa del mediastino: serve una TC urgente", False, 'distrattore', 1, "L'opacità è nel polmone, non nel mediastino, e il quadro clinico (febbre, tosse, rantoli) è quello di un'infezione."),
 ],
 'spiegazione': "Polmonite nel bambino: la diagnosi è soprattutto clinica (febbre, tosse, respiro frequente, rantoli). La RX del torace serve nei casi gravi, se la diagnosi è dubbia, se non c'è miglioramento dopo 48-72 ore di terapia o per cercare complicanze (versamento, empiema, ascesso). "
   "Segni radiologici: consolidazione lobare o segmentaria (più spesso batterica, per esempio pneumococco), con broncogramma aereo; infiltrati interstiziali e peribronchiali bilaterali (più spesso virali). Il segno della silhouette localizza l'opacità: margine destro del cuore = lobo medio; emidiaframma = lobo inferiore. "
   "Nei bambini piccoli una polmonite «rotonda» può sembrare una massa. Nel referto: sede, estensione, versamento, linfonodi ilari, confronto con le RX precedenti. "
   "Nota: immagine da una collezione pubblica convertita in DICOM (non è un DICOM originale): la spaziatura dei pixel non è nota, quindi le misure in millimetri non sono affidabili. La storia clinica è uno scenario didattico.",
 'regola': "RX del bambino con febbre e tosse: cerca la consolidazione e usa il segno della silhouette per dire il lobo; poi cerca il versamento.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 0, 'zoom': 1.0, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 170, 'y': 420}, 'b': {'x': 570, 'y': 900}}, 'nota': 'Opacità nel campo medio-inferiore destro'},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': [], 'parole': ['polmonite', 'destro'],
   'motivo': "La polmonite senza complicanze è già gestita dal pediatra che ha chiesto l'esame: il referto segue la via ordinaria."},
 'fonte': {'archivio': 'Mendeley Data', 'collezione': 'Labeled Optical Coherence Tomography (OCT) and Chest X-Ray Images for Classification (Kermany, Zhang, Goldbaum)', 'soggetto': 'person174_bacteria_832 (immagine JPEG convertita in DICOM: non è un DICOM originale)',
   'doi': '10.17632/rscbjbr9sj.2', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.17632/rscbjbr9sj.2',
   'citazione': 'Kermany D., Zhang K., Goldbaum M. (2018). Labeled Optical Coherence Tomography (OCT) and Chest X-Ray Images for Classification. Mendeley Data, V2, doi:10.17632/rscbjbr9sj.2. Articolo: Kermany D. S. et al., Cell 172(5):1122-1131 (2018). Immagine convertita da JPEG in DICOM per il visualizzatore.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 5/12/2026 per la lacuna del Programma «Bambino con febbre e tosse», dal dataset di Kermany 2018 (CC BY 4.0), immagine test/PNEUMONIA/person174_bacteria_832.jpeg (etichetta della collezione: polmonite batterica; bambini da 1 a 5 anni, età esatta non nota). "
   "Lettura di Claude: opacità nel campo medio-inferiore destro che sfuma il margine destro del cuore (lobo medio?), disegno accentuato anche a sinistra. Da confermare: sede (lobo medio o inferiore), versamento, aspetto bilaterale. La storia clinica è inventata (scenario didattico).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
