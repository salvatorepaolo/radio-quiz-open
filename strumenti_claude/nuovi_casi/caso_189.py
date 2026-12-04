# caso_189.py (4/12/2026): colica renale destra, TC senza mezzo di contrasto a bassa dose (TotalSegmentator v2.0.1 s0179, CC BY 4.0),
# convertita da NIfTI con nifti2dcm.py. Lacuna del Programma «Dolore al fianco: colica renale». NON ancora rivisto dal medico.
import json, os, shutil
SRC = 'casi/caso-tcia-189'; DEST = '/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-189'
fj = f'{SRC}/serie/0001_TC_addome/_files.json'
files = json.load(open(fj)); os.remove(fj)
serie = [{'descrizione': 'TC addome-pelvi senza mdc, bassa dose (1,5 mm, convertita da NIfTI)', 'numero': 1, 'files': files}]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': 'caso-tcia-189', 'visibile': False,
 'titolo': 'TC senza mezzo di contrasto: dolore al fianco destro',
 'titolo_interno': 'Calcolo di circa 9 mm nella pelvi renale destra e piccolo calcolo renale sinistro, senza ostruzione (TotalSegmentator s0179)',
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base', 'quesito': 'colica renale destra: calcoli? ostruzione?',
 'anamnesi': "Donna di 39 anni. Scenario didattico: dolore al fianco destro a ondate da alcune ore, irradiato in basso; febbre assente. Si esegue una TC dell'addome e della pelvi senza mezzo di contrasto, a bassa dose. La storia clinica vera non è fornita dalla collezione (solo età, sesso e il tipo di esame). Le immagini sono state convertite da un altro formato (NIfTI) in DICOM: densità HU e misure sono conservate.",
 'domanda': "Cerca i calcoli nei reni e lungo gli ureteri fino alla vescica, valuta se c'è ostruzione e concludi.",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi nelle vie urinarie?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o('Calcolo di circa 9 mm nella pelvi del rene destro, molto denso (circa 1400 HU)', True, 'secondario', 0, "Immagini ~51-55: focolaio molto denso nel seno renale destro, circa 7-9 mm nei tre piani. Nel referto: sede, diametro maggiore e densità (orienta il trattamento)."),
  o('Piccolo calcolo (circa 5 mm) nelle cavità del rene sinistro', True, 'secondario', 0, "Immagine ~55: calcolo caliceale sinistro di circa 4-7 mm. I calcoli spesso sono più d'uno: si cercano in entrambi i reni."),
  o('Cavità escretrici non dilatate e grasso intorno ai reni pulito: nessun segno di ostruzione in atto', True, 'secondario', 0, "Pelvi e calici non sono dilatati e manca l'infiltrazione del grasso perirenale: i segni indiretti dell'ostruzione (idronefrosi, edema perirenale, rene ingrandito) vanno cercati sempre, anche quando il calcolo si vede."),
  o("Calcolo nell'uretere distale destro con idroureteronefrosi a monte", False, 'distrattore', 0, "Lungo l'uretere destro fino alla vescica non si vedono calcoli e la pelvi destra non è dilatata. Attenzione ai fleboliti della pelvi: tondeggianti, spesso con centro più chiaro, fuori dal decorso dell'uretere."),
  o("Aria libera nell'addome (pneumoperitoneo)", False, 'distrattore', 0, "Non c'è aria fuori dalle anse intestinali."),
  o('Calcolosi renale bilaterale, maggiore nella pelvi destra (circa 9 mm), senza ostruzione: terapia del dolore e valutazione urologica programmata', True, 'principale', 1, "Un calcolo pielico di circa 1 cm difficilmente passa da solo: l'urologo valuta il trattamento (litotrissia extracorporea, ureteroscopia flessibile). Senza ostruzione né infezione non c'è urgenza."),
  o('Calcolo ureterale ostruente: derivazione urinaria urgente (nefrostomia o stent)', False, 'distrattore', 1, "La derivazione urgente serve con ostruzione e infezione (febbre, sepsi) o con insufficienza renale: qui non c'è ostruzione."),
  o('Esame negativo: il dolore è di origine muscoloscheletrica', False, 'distrattore', 1, 'I calcoli ci sono, in entrambi i reni.'),
  o('Serve subito una TC con mezzo di contrasto per vedere meglio i calcoli', False, 'distrattore', 1, "I calcoli si vedono meglio senza mezzo di contrasto, che anzi li nasconderebbe nelle vie escretrici opacizzate. Il contrasto serve per altri dubbi (per esempio una massa o un'infezione complicata)."),
 ],
 'spiegazione': "Colica renale: l'esame di riferimento nell'adulto è la TC senza mezzo di contrasto a bassa dose (in gravidanza e nei giovani si parte dall'ecografia). Quasi tutti i calcoli sono densi (anche quelli di acido urico, a densità più bassa); il mezzo di contrasto non serve e li nasconderebbe. Nel referto: numero, sede (calice, pelvi, giunto pielo-ureterale, uretere prossimale, medio, distale, giunto uretero-vescicale), diametro maggiore, densità in HU, segni di ostruzione (idronefrosi, edema e liquido perirenale, rene ingrandito), complicanze (raccolte, gas). Un calcolo ureterale fino a circa 5 mm passa spesso da solo; oltre i 10 mm raramente. Urgenza: ostruzione con febbre o sepsi, rene unico, insufficienza renale.",
 'regola': "Colica renale: TC senza mezzo di contrasto a bassa dose; calcolo (sede, mm, HU) e segni di ostruzione, in entrambi i reni e lungo tutto l'uretere.",
 'fonte': {'archivio': 'Zenodo', 'collezione': 'TotalSegmentator dataset v2.0.1 (Wasserthal et al., Ospedale universitario di Basilea)', 'soggetto': 's0179 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)', 'doi': '10.5281/zenodo.10047292', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'citazione': 'Wasserthal J., Breit H.-C., Meyer M.T., et al. TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 2023;5(5):e230024. Dataset: Zenodo, doi:10.5281/zenodo.10047292 (CC BY 4.0). Immagini convertite dal formato NIfTI in DICOM per il visualizzatore (geometria e densità HU conservate).', 'url': 'https://doi.org/10.5281/zenodo.10047292'},
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 52, 'wc': 40, 'ww': 400, 'zoom': 1.6, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 64, 'y': 134}, 'b': {'x': 100, 'y': 170}}, 'nota': 'Calcolo nella pelvi del rene destro'},
 'comunicazione': {'livello': 'nessuna', 'accettabili': ['differita'], 'destinatari': [], 'parole': ['calcolo', 'pelvi', 'destro'], 'motivo': "Calcoli senza ostruzione né segni di infezione: nessuna comunicazione urgente, il referto basta."},
 'nota_docente': "Caso creato il 4/12/2026 per la lacuna del Programma «Dolore al fianco: colica renale», dal dataset TotalSegmentator v2.0.1 (Zenodo 10.5281/zenodo.10047292, CC BY 4.0; nel meta.csv: donna di 39 anni, «ct abdomen», patologia «other, abdomen»), scelto con lo screening automatico di strumenti_claude/nuovi_casi/ts_scarica.py (TC senza contrasto con densità > 350 HU nei reni). Volume a 1,5 mm convertito con nifti2dcm.py; orientamento controllato (fegato a sinistra nell'immagine, calcolo nel rene destro all'immagine 53). Lo scenario clinico è inventato: la collezione non dà sintomi. Reperti letti da Claude, NON ancora rivisti dal medico: da verificare in particolare l'assenza di idronefrosi e di calcoli lungo gli ureteri (immagini rumorose a bassa dose; vicino all'apofisi trasversa sinistra L3 c'è un focolaio denso attribuito all'osso) e la colecisti, che non è stata segmentata (forse asportata).",
}
os.makedirs(DEST, exist_ok=True)
shutil.copytree(f'{SRC}/serie', f'{DEST}/serie', dirs_exist_ok=True)
json.dump(serie, open(f'{DEST}/serie.json', 'w'), ensure_ascii=False, indent=1)
json.dump(caso, open(f'{DEST}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(files))
