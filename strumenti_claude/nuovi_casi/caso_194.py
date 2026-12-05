# caso_194.py (5/12/2026): bozza per la lacuna «Ipoacusia e angolo ponto-cerebellare» (3° anno), da TCIA Vestibular-Schwannoma-SEG
# (CC BY 4.0, doi 10.7937/TCIA.9YTJ-5Q73), paziente VS-SEG-010 (uomo di 70 anni, RM per radiochirurgia Gamma Knife),
# DICOM originali anonimizzati con anonimizza.py (immagini già senza volto nella collezione). NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
s = json.load(open(f'{C}/serie.json'))
s[0]['descrizione'] = 'RM encefalo - T1 3D dopo gadolinio (assiale 1,5 mm)'
s[1]['descrizione'] = 'RM encefalo - T2 3D CISS ad alta risoluzione (fossa cranica posteriore, 1,5 mm)'
json.dump(s, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Ipoacusia destra progressiva e instabilità',
 'titolo_interno': "Schwannoma vestibolare destro di grandi dimensioni, con componente intracanalicolare e cistica, che comprime il tronco encefalico (TCIA Vestibular-Schwannoma-SEG VS-SEG-010) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'RM', 'difficolta': 'Intermedio',
 'quesito': "ipoacusia neurosensoriale destra asimmetrica: lesione dell'angolo ponto-cerebellare?",
 'anamnesi': "Uomo di 70 anni. Scenario didattico: da alcuni anni sente sempre meno dall'orecchio destro, con un fischio continuo; da qualche mese è instabile camminando. L'esame audiometrico mostra un'ipoacusia neurosensoriale destra. Si esegue una RM dell'encefalo con mezzo di contrasto e sequenze ad alta risoluzione per i condotti uditivi.",
 'domanda': "Guarda l'angolo ponto-cerebellare e i condotti uditivi interni nelle due sequenze: che cosa vedi e qual è la diagnosi?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la diagnosi più probabile?', 'singola': True}],
 'opzioni': [
  o("Massa nell'angolo ponto-cerebellare destro, fuori dal parenchima, che si impregna dopo il gadolinio in modo disomogeneo, con parti cistiche", True, 'secondario', 0,
    "Immagini T1 ~25-40: massa di circa 2,5-3 cm, impregnazione non uniforme con aree che non si impregnano (cisti o necrosi), frequenti negli schwannomi grandi."),
  o("La massa entra nel condotto uditivo interno destro e lo allarga", True, 'secondario', 0,
    "In T2 ad alta risoluzione (immagini ~24-28) la parte nel condotto continua con quella nell'angolo: è l'aspetto «a cono gelato» dello schwannoma vestibolare."),
  o("La massa comprime il ponte e il peduncolo cerebellare medio di destra", True, 'secondario', 0,
    "Le dimensioni e il contatto con il tronco contano per la scelta della cura (classificazione di Koos: grado III con contatto, IV con spostamento del tronco)."),
  o("Massa a base larga sulla dura, con «coda durale», che non entra nel condotto uditivo", False, 'distrattore', 0,
    "È l'aspetto tipico del meningioma dell'angolo; qui la massa entra nel condotto uditivo interno."),
  o("Lesione che non si impregna, con segnale simile al liquor, che si insinua tra nervi e vasi", False, 'distrattore', 0,
    "È la cisti epidermoide (molto chiara in diffusione). Qui la massa si impregna."),
  o("Schwannoma vestibolare (neurinoma dell'acustico) destro di grandi dimensioni, che comprime il tronco: valutazione neurochirurgica e radiochirurgica", True, 'principale', 1,
    "Le opzioni sono l'osservazione con RM seriate (lesioni piccole), la radiochirurgia (Gamma Knife, per lesioni fino a circa 3 cm) e la chirurgia (lesioni grandi che comprimono il tronco)."),
  o("Meningioma dell'angolo ponto-cerebellare", False, 'distrattore', 1, "Il meningioma ha base larga sulla dura, coda durale e di solito non entra nel condotto uditivo."),
  o("Metastasi della fossa cranica posteriore", False, 'distrattore', 1, "Una massa extra-assiale con componente nel condotto uditivo, in un paziente con sintomi da anni, è uno schwannoma fino a prova contraria."),
  o("Cisti epidermoide", False, 'distrattore', 1, "L'epidermoide non si impregna ed è molto chiaro in diffusione."),
 ],
 'spiegazione': "Ipoacusia neurosensoriale asimmetrica: la RM con gadolinio (o con sequenze T2 3D ad alta risoluzione per lo screening) cerca una lesione dell'angolo ponto-cerebellare. Lo schwannoma vestibolare è la massa più frequente dell'angolo (circa 3 su 4); seguono meningioma ed epidermoide. "
   "Segni tipici: componente nel condotto uditivo interno che lo allarga, forma «a cono gelato» quando cresce nella cisterna, impregnazione intensa, spesso disomogenea con cisti nelle lesioni grandi. "
   "Nel referto: lato, dimensioni (diametro massimo nella cisterna e nel condotto), contatto o compressione del tronco e del IV ventricolo (idrocefalo?), rapporto con il fondo del condotto (liquor nel fondo: utile per la chirurgia), altro lato (bilaterale nella neurofibromatosi di tipo 2). "
   "Nota: le immagini vengono da una collezione pubblica di pazienti trattati con radiochirurgia; la storia clinica è uno scenario didattico.",
 'regola': "Angolo ponto-cerebellare: massa che entra nel condotto uditivo interno = schwannoma; base dura larga con coda = meningioma; non si impregna ed è chiara in diffusione = epidermoide.",
 'serie_iniziale': 0, 'riquadri': 2, 'disposizione': [0, 1],
 'vista': {'serie': 0, 'idx': 32, 'zoom': 2.0, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 150, 'y': 235}, 'b': {'x': 235, 'y': 320}}, 'nota': "Massa dell'angolo ponto-cerebellare destro"},
 'comunicazione': {'livello': 'differita', 'accettabili': ['nessuna'], 'destinatari': ['richiedente'], 'parole': ['schwannoma', 'angolo ponto-cerebellare'],
   'motivo': "Senza idrocefalo né sintomi acuti il referto segue la via ordinaria, con l'invio al neurochirurgo."},
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'Vestibular-Schwannoma-SEG', 'soggetto': 'VS-SEG-010', 'doi': '10.7937/TCIA.9YTJ-5Q73',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.7937/TCIA.9YTJ-5Q73',
   'citazione': 'Shapey J., Kujawa A., Dorent R. et al. (2021). Segmentation of vestibular schwannoma from MRI, an open annotated dataset and baseline algorithm. Scientific Data 8:286. Dati: The Cancer Imaging Archive, doi:10.7937/TCIA.9YTJ-5Q73.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 5/12/2026 per la lacuna del Programma «Ipoacusia e angolo ponto-cerebellare», da TCIA Vestibular-Schwannoma-SEG (CC BY 4.0), paziente VS-SEG-010 (uomo di 70 anni, Siemens Avanto 1,5 T; T1 3D dopo gadolinio e T2 CISS). "
   "Da confermare: lato destro, dimensioni (stimate a occhio circa 2,5-3 cm), componente nel condotto uditivo, compressione del ponte e del peduncolo cerebellare medio, grado di Koos, assenza di idrocefalo. La storia clinica è inventata (scenario didattico). La collezione fornisce anche la segmentazione del tumore (RTSTRUCT), non usata.",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
