# casi_190_192.py (5/12/2026): tre bozze per le lacune del Programma, dal dataset TotalSegmentator v2.0.1 (Zenodo 10.5281/zenodo.10047292, CC BY 4.0).
# 190 = s0059 (pancreas e vie biliari in urgenza: pancreatite acuta), 191 = s0904 (calcoli della colecisti), 192 = s0078 (occlusione del tenue).
# Volumi a 1,5 mm convertiti con nifti2dcm.py in ~/rq/casi (VM), qui copiati senza _files.json. Scelti con lo screening visivo
# dei 24 casi «inflammation» con mezzo di contrasto (ts_fogli.py, ts_zoom.py). NESSUNO è stato rivisto dal medico: visibile False.
import json, os, shutil, sys
BASE = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/casi-free')
SRC = os.path.expanduser('~/rq/casi')
FONTE = lambda s: {'archivio': 'Zenodo', 'collezione': 'TotalSegmentator dataset v2.0.1 (Wasserthal et al., Ospedale universitario di Basilea)', 'soggetto': f'{s} (immagini convertite da NIfTI in DICOM: non sono DICOM originali)', 'doi': '10.5281/zenodo.10047292', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'citazione': 'Wasserthal J., Breit H.-C., Meyer M.T., et al. TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 2023;5(5):e230024. Dataset: Zenodo, doi:10.5281/zenodo.10047292 (CC BY 4.0). Immagini convertite dal formato NIfTI in DICOM per il visualizzatore (geometria e densità HU conservate).', 'url': 'https://doi.org/10.5281/zenodo.10047292'}
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
SEZ = lambda dom: [{'nome': 'Reperti', 'domanda': dom}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}]
CONV = " La storia clinica vera non è fornita dalla collezione (solo età, sesso, tipo di esame e la voce «infiammazione»). Le immagini sono state convertite da un altro formato (NIfTI) in DICOM: densità HU e misure sono conservate."
CASI = {}

CASI['caso-tcia-190'] = ('TC addome con mdc, fase venosa (1,5 mm, convertita da NIfTI)', {
 'titolo': 'Dolore epigastrico a sbarra e vomito',
 'titolo_interno': 'Pancreas aumentato di volume e disomogeneo con raccolte e liquido peripancreatico: quadro da pancreatite acuta (TotalSegmentator s0059) — DA CONFERMARE',
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Intermedio', 'quesito': 'dolore epigastrico, lipasi elevata: pancreatite? complicanze?',
 'anamnesi': "Donna di 48 anni. Scenario didattico: dolore epigastrico intenso irradiato al dorso da tre giorni, vomito, lipasi molto aumentata. Si esegue una TC dell'addome con mezzo di contrasto in fase venosa per valutare le complicanze." + CONV,
 'domanda': "Valuta il pancreas e lo spazio intorno, cerca le complicanze e concludi.",
 'sezioni': SEZ('Che cosa vedi nel pancreas e intorno?'),
 'opzioni': [
  o("Pancreas aumentato di volume, a margini sfumati, con struttura disomogenea", True, 'secondario', 0, "Immagini ~74-113: la ghiandola è grossa e mal delimitata dal grasso intorno. Le zone meno impregnate vanno descritte: in una TC precoce possono essere edema, dopo 72 ore fanno pensare a necrosi."),
  o("Raccolte di liquido e imbibizione del grasso intorno al pancreas, verso lo stomaco e lo spazio pararenale anteriore", True, 'secondario', 0, "Immagini ~91-106: tessuto e liquido davanti e intorno al pancreas. Nel referto: sede, dimensioni, se hanno parete o contengono parti non liquide (necrosi), se c'è aria (infezione)."),
  o("Stomaco molto disteso da liquido", True, 'secondario', 0, "Immagini ~66-91: lo stomaco pieno di liquido spiega il vomito; può essere compresso o paralizzato dall'infiammazione vicina."),
  o("Aria libera nell'addome (pneumoperitoneo)", False, 'distrattore', 0, "Non c'è aria fuori dalle anse. Aria nelle raccolte farebbe pensare a infezione o fistola."),
  o("Massa solida del pancreas che dilata il dotto di Wirsung", False, 'distrattore', 0, "Il pancreas è grosso in modo diffuso, con liquido intorno, senza una massa delimitata né un dotto dilatato a monte. Una massa va però cercata nei controlli, a infiammazione risolta, soprattutto se la causa non si trova."),
  o("Pancreatite acuta con raccolte peripancreatiche: va cercata la causa (calcoli della colecisti, alcol) e seguita l'evoluzione delle raccolte e della necrosi con un controllo", True, 'principale', 1, "La diagnosi di pancreatite si fa con clinica ed enzimi; la TC serve soprattutto per le complicanze e si fa idealmente dopo 72-96 ore. Si descrivono necrosi (percentuale della ghiandola), raccolte (classificazione di Atlanta), trombosi venose, pseudoaneurismi."),
  o("Quadro compatibile con un tumore del pancreas: serve subito la biopsia", False, 'distrattore', 1, "L'aumento diffuso con liquido intorno è il quadro della pancreatite acuta; la biopsia non è indicata in fase acuta."),
  o("TC normale: il dolore non è di origine pancreatica", False, 'distrattore', 1, "Il pancreas non è normale: è grosso, disomogeneo e circondato da liquido."),
  o("Intervento chirurgico urgente per drenare le raccolte", False, 'distrattore', 1, "Le raccolte delle prime settimane di solito si riassorbono o si organizzano; il drenaggio si valuta più tardi e soprattutto se infette o sintomatiche, preferendo le tecniche mini-invasive."),
 ],
 'spiegazione': "Pancreatite acuta: la diagnosi richiede due tra dolore tipico, lipasi o amilasi oltre tre volte il normale e immagini compatibili. La TC con mezzo di contrasto non serve per la diagnosi quando clinica ed enzimi sono chiari: si fa dopo 72-96 ore, o prima se la diagnosi è dubbia o il paziente peggiora, per le complicanze. Classificazione di Atlanta rivista: pancreatite edematosa interstiziale o necrotizzante; raccolte fluide acute e pseudocisti (edematosa), raccolte necrotiche acute e necrosi organizzata (necrotizzante); prima e dopo 4 settimane. Nel referto: dimensioni e impregnazione della ghiandola (percentuale di necrosi), raccolte (sede, dimensioni, contenuto, aria), vasi (trombosi della splenica o della porta, pseudoaneurismi), causa (calcoli, dotto biliare dilatato). L'ecografia cerca i calcoli della colecisti.",
 'regola': "Pancreatite acuta: la TC serve per le complicanze, non per la diagnosi; descrivi necrosi, raccolte (Atlanta), vasi e la causa.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 99, 'wc': 40, 'ww': 400, 'zoom': 1.6, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 85, 'y': 105}, 'b': {'x': 175, 'y': 160}}, 'nota': 'Pancreas grosso e disomogeneo con liquido intorno'},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente'], 'parole': ['pancreatite', 'raccolte'], 'motivo': "Il quadro conferma la pancreatite e ne descrive le complicanze: il richiedente lo usa per la gestione. Diventa urgente con aria nelle raccolte, sanguinamento o pseudoaneurisma."},
 'nota_docente': "Caso creato da Claude il 5/12/2026 per la lacuna del Programma «Dolore epigastrico e ittero: pancreas e vie biliari in urgenza», dal dataset TotalSegmentator v2.0.1 (CC BY 4.0; meta.csv: donna di 48 anni, «ct thorax-abdomen-pelvis», patologia «inflammation, abdomen»). Volume 1,5 mm convertito con nifti2dcm.py, fette 28-329 (dalla vescica al fegato); orientamento controllato (fegato a sinistra nell'immagine). Volume del pancreas segmentato 85 mL, densità media 70 HU. NON RIVISTO DAL MEDICO: Claude non è un medico e la diagnosi di pancreatite acuta con raccolte è una sua lettura delle immagini (la collezione dice solo «infiammazione»). Da confermare: la diagnosi (contro tumore o altra flogosi), se ci sono zone di necrosi, la natura delle raccolte, lo stato delle vie biliari e della colecisti, e se lo stomaco disteso va nelle risposte giuste. Lo scenario clinico è inventato.",
})

CASI['caso-tcia-191'] = ('TC addome con mdc, fase venosa (1,5 mm, convertita da NIfTI)', {
 'titolo': 'Dolore in ipocondrio destro in un uomo anziano',
 'titolo_interno': "Calcoli densi nell'infundibolo della colecisti (TotalSegmentator s0904) — DA CONFERMARE",
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base', 'quesito': 'dolore in ipocondrio destro: colecisti? vie biliari?',
 'anamnesi': "Uomo di 82 anni. Scenario didattico: dolore in ipocondrio destro dopo i pasti, nausea, febbre assente. L'ecografia non è disponibile in urgenza e si esegue una TC dell'addome con mezzo di contrasto." + CONV,
 'domanda': "Valuta la colecisti e le vie biliari e concludi.",
 'sezioni': SEZ('Che cosa vedi nella colecisti?'),
 'opzioni': [
  o("Calcoli densi (calcifici) raccolti nell'infundibolo, il collo della colecisti", True, 'secondario', 0, "Immagini ~85-97: focolai molto densi (circa 300 HU) all'estremità della colecisti verso l'ilo del fegato. In TC si vedono solo i calcoli calcifici: quelli di colesterolo possono avere la densità della bile ed essere invisibili."),
  o("Colecisti distesa, a contenuto liquido", True, 'secondario', 0, "Immagini ~76-99: la colecisti è piena di bile. Valuta la parete (spessore oltre 3 mm), il grasso intorno (imbibito?) e il liquido pericolecistico: sono i segni di colecistite."),
  o("Aria nella parete della colecisti (colecistite enfisematosa)", False, 'distrattore', 0, "Non c'è aria nella colecisti né nella sua parete; i focolai sono densi, non neri."),
  o("I focolai densi sono il mezzo di contrasto eliminato con la bile", False, 'distrattore', 0, "Il mezzo di contrasto iodato per via venosa passa nella bile solo in minima parte; focolai così densi nel collo della colecisti sono calcoli."),
  o("Vie biliari dentro e fuori dal fegato molto dilatate", False, 'distrattore', 0, "Non si vedono vie biliari dilatate. Se ci fossero, bisognerebbe cercare un calcolo nel coledoco."),
  o("Calcolosi della colecisti con calcoli nell'infundibolo; segni di colecistite da valutare in ecografia (parete, liquido, Murphy ecografico)", True, 'principale', 1, "La TC vede i calcoli calcifici ma è meno sensibile dell'ecografia per calcoli e colecistite. Con febbre, leucocitosi e parete ispessita si parla di colecistite acuta; un calcolo incuneato nel collo è la causa più frequente."),
  o("Colecistite acuta perforata con ascesso: intervento in emergenza", False, 'distrattore', 1, "Non ci sono raccolte né aria intorno alla colecisti."),
  o("Colecisti normale: il dolore non è biliare", False, 'distrattore', 1, "I calcoli nel collo della colecisti ci sono e possono spiegare il dolore dopo i pasti (colica biliare)."),
  o("Serve una colangio-RM in urgenza prima di qualsiasi altra valutazione", False, 'distrattore', 1, "La colangio-RM serve se si sospetta un calcolo nel coledoco (ittero, vie biliari dilatate, enzimi di colestasi alti); qui il primo passo è l'ecografia."),
 ],
 'spiegazione': "Dolore in ipocondrio destro: il primo esame è l'ecografia, che vede quasi tutti i calcoli (anche quelli non calcifici) e i segni di colecistite (parete ispessita, liquido pericolecistico, Murphy ecografico). La TC vede solo i calcoli calcifici o con gas; serve quando la diagnosi è incerta o si temono complicanze (perforazione, ascesso, colecistite enfisematosa, pancreatite). Nel referto: calcoli (sede, dimensione), parete, grasso e liquido intorno, dilatazione delle vie biliari, calcoli nel coledoco.",
 'regola': "Colecisti: in TC i calcoli non calcifici possono essere invisibili; descrivi parete, grasso e liquido intorno e le vie biliari, e indica l'ecografia.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 90, 'wc': 40, 'ww': 400, 'zoom': 1.8, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 89, 'y': 86}, 'b': {'x': 109, 'y': 106}}, 'nota': "Calcoli nell'infundibolo della colecisti"},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': [], 'parole': ['calcoli', 'colecisti'], 'motivo': "Senza segni di complicanza il referto segue la via ordinaria."},
 'nota_docente': "Caso creato da Claude il 5/12/2026 per la lacuna del Programma «Dolore epigastrico e ittero: pancreas e vie biliari in urgenza», dal dataset TotalSegmentator v2.0.1 (CC BY 4.0; meta.csv: uomo di 82 anni, «ct thorax-abdomen-pelvis», patologia «inflammation, abdomen»). Volume 1,5 mm convertito con nifti2dcm.py, fette 50-289; orientamento controllato. Foci di 300-360 HU attorno al collo della colecisti nelle fette 85-97, colecisti segmentata di 57 mL. NON RIVISTO DAL MEDICO: Claude non è un medico. Da confermare: che i focolai siano calcoli nell'infundibolo (contro calcificazioni vascolari o del dotto cistico), se ci sono segni di colecistite (parete, grasso, liquido) — la versione attuale non li dà per presenti — e gli altri reperti (la milza sembra molto grande: non è tra le risposte). Lo scenario clinico è inventato.",
})

CASI['caso-tcia-192'] = ('TC addome-pelvi con mdc (1,5 mm, convertita da NIfTI)', {
 'titolo': 'Addome disteso, vomito, alvo chiuso',
 'titolo_interno': "Anse del tenue distese con livelli idroaerei: occlusione o subocclusione del tenue (TotalSegmentator s0078) — DA CONFERMARE",
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base', 'quesito': 'addome disteso e vomito: occlusione? sede? complicanze?',
 'anamnesi': "Uomo di 75 anni. Scenario didattico: addome disteso e dolente, vomito, chiusura dell'alvo a feci e gas da due giorni. Si esegue una TC dell'addome e della pelvi con mezzo di contrasto." + CONV,
 'domanda': "Valuta le anse intestinali, cerca il punto di passaggio e i segni di sofferenza, e concludi.",
 'sezioni': SEZ("Che cosa vedi nell'intestino?"),
 'opzioni': [
  o("Anse del tenue distese da liquido e gas, con livelli idroaerei, oltre i 3 cm di diametro", True, 'secondario', 0, "Immagini ~60-140: anse piene di liquido con l'aria in alto. Il tenue si considera dilatato oltre 2,5-3 cm. Seguile fino a dove tornano di calibro normale: lì c'è il punto di passaggio."),
  o("Pneumoperitoneo", False, 'distrattore', 0, "L'aria è dentro le anse (livelli idroaerei), non libera sotto la parete o il diaframma: confrontala con finestra da polmone."),
  o("Aria nella parete delle anse e nelle vene del mesentere (pneumatosi)", False, 'distrattore', 0, "Non si vede aria nella parete né nei vasi del mesentere: sono segni di ischemia avanzata da cercare sempre."),
  o("Colon disteso fino al retto senza punto di passaggio (ileo paralitico del colon)", False, 'distrattore', 0, "La distensione riguarda soprattutto il tenue. Nell'ileo paralitico tenue e colon sono distesi insieme fino al retto, senza un punto di passaggio."),
  o("Occlusione o subocclusione del tenue: cerca il punto di passaggio e la causa (aderenze, ernie) e i segni di ischemia; avvisa il chirurgo", True, 'principale', 1, "Nel referto: sede del punto di passaggio, causa (aderenze nei pazienti operati, ernie della parete, tumori), segni di strangolamento (parete che non si impregna o ispessita, liquido nel mesentere, ansa chiusa, vortice dei vasi)."),
  o("Gastroenterite: anse con liquido senza significato", False, 'distrattore', 1, "Anse oltre 3 cm con livelli idroaerei e alvo chiuso non sono una gastroenterite."),
  o("Serve una risonanza dell'addome prima di decidere", False, 'distrattore', 1, "La TC con mezzo di contrasto è l'esame di riferimento per l'occlusione: dà sede, causa e complicanze."),
 ],
 'spiegazione': "Occlusione del tenue: TC con mezzo di contrasto in fase venosa. Domande del referto: c'è un'occlusione (tenue oltre 2,5-3 cm, colon a valle collassato)? dove è il punto di passaggio? quale la causa (aderenze nella maggior parte dei casi, ernie, tumori, invaginazione, calcolo biliare)? ci sono segni di strangolamento o ischemia (parete che non si impregna o ispessita, edema e liquido del mesentere, ansa chiusa, vortice dei vasi, pneumatosi, aria nelle vene portali)? Il «segno delle feci nel tenue» aiuta a trovare il punto di passaggio. Distingui dall'ileo paralitico: tenue e colon distesi insieme, nessun punto di passaggio.",
 'regola': "Occlusione: trova il punto di passaggio, dì la causa e cerca i segni di strangolamento; con quelli il chirurgo va avvisato subito.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 90, 'wc': 40, 'ww': 400, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 81, 'y': 82}, 'b': {'x': 121, 'y': 122}}, 'nota': 'Anse distese con livelli idroaerei'},
 'comunicazione': {'livello': 'urgente', 'accettabili': ['immediata'], 'destinatari': ['richiedente', 'chirurgo'], 'parole': ['occlusione', 'tenue'], 'motivo': "L'occlusione del tenue richiede la valutazione chirurgica in giornata; con segni di strangolamento la comunicazione è immediata."},
 'nota_docente': "Caso creato da Claude il 5/12/2026 per la lacuna del Programma «Addome disteso e vomito: occlusione», dal dataset TotalSegmentator v2.0.1 (CC BY 4.0; meta.csv: uomo di 75 anni, «ct abdomen-pelvis», patologia «inflammation, abdomen»). Volume 1,5 mm convertito con nifti2dcm.py, fette 20-265; orientamento controllato. Tenue segmentato 2003 mL, diametro massimo misurato sulla segmentazione circa 48 mm (immagine ~90). NON RIVISTO DAL MEDICO: Claude non è un medico e nelle note di screening del 4/12 era già scritto «occlusione o ileo, non chiaro». Da confermare: occlusione meccanica contro ileo paralitico, il punto di passaggio e la causa, se il colon è collassato, i segni di sofferenza; le anse nella vista potrebbero essere colon trasverso. Il rene sinistro nelle immagini ~85-100 sembra avere le cavità dilatate e opacizzate (fase tardiva?): da valutare, non è tra le risposte. Lo scenario clinico è inventato.",
})

for cid, (descr, c) in CASI.items():
    src = f'{SRC}/{cid}/serie/0001_TC_addome'
    files = json.load(open(f'{src}/_files.json'))
    files = files['files'] if isinstance(files, dict) else files
    dest = f'{BASE}/{cid}'
    os.makedirs(f'{dest}/serie', exist_ok=True)
    shutil.copytree(src, f'{dest}/serie/0001_TC_addome', dirs_exist_ok=True, ignore=shutil.ignore_patterns('_files.json'))
    c = {'id': cid, 'visibile': False, **c}
    c['fonte'] = FONTE({'caso-tcia-190': 's0059', 'caso-tcia-191': 's0904', 'caso-tcia-192': 's0078'}[cid])
    json.dump([{'descrizione': descr, 'numero': 1, 'files': files}], open(f'{dest}/serie.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(c, open(f'{dest}/caso.json', 'w'), ensure_ascii=False, indent=1)
    print(cid, len(files), files[:2])
