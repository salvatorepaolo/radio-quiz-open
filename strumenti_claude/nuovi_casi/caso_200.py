# caso_200.py (6/12/2026): bozza per l'argomento «Aorta addominale dilatata» (finora solo il caso 188, aneurisma di 7 cm da operare):
# aneurisma sottorenale di circa 5 cm, sotto la soglia di intervento → sorveglianza. TotalSegmentator dataset v2.0.1 (Zenodo
# 10.5281/zenodo.10047292, CC BY 4.0), soggetto s0286 (uomo, 74 anni, «ct abdomen-pelvis»; la collezione lo etichetta «no_pathology»).
# Trovato misurando l'aorta in 552 TC dell'addome della collezione (_nuovi_grezzi/lavoro/ts_aorta.py). NIfTI convertito con nifti2dcm.py.
# NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
fj = f'{C}/serie/0001_TC_addome/_files.json'
files = json.load(open(fj)) if os.path.exists(fj) else sorted(f'serie/0001_TC_addome/{x}' for x in os.listdir(f'{C}/serie/0001_TC_addome') if x.endswith('.dcm'))
if os.path.exists(fj): os.remove(fj)
json.dump([{'descrizione': 'TC addome e pelvi con mezzo di contrasto, fase venosa (1,5 mm, convertita da NIfTI)', 'numero': 1, 'eta': 74, 'files': files}], open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': "Uomo di 74 anni: aorta addominale dilatata trovata per caso",
 'titolo_interno': "Aneurisma fusiforme dell'aorta addominale sottorenale di circa 5,1-5,4 cm, con lume opacizzato, senza segni di rottura; aorta sovrarenale di calibro normale (TotalSegmentator s0286) — DA CONFERMARE",
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base',
 'quesito': "dolore addominale aspecifico: cause addominali?",
 'anamnesi': "Uomo di 74 anni. Scenario didattico: ex fumatore, iperteso; da qualche settimana dolori addominali vaghi, senza febbre, con pressione arteriosa ed emocromo nella norma. Il medico di famiglia chiede una TC dell'addome con mezzo di contrasto.",
 'domanda': "Guarda tutto l'addome, e in particolare l'aorta dall'alto fino alla biforcazione: che cosa trovi, quanto misura e che cosa consigli?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Dilatazione fusiforme dell'aorta addominale sotto le arterie renali", True, 'principale', 0,
    "Immagini ~100-135: l'aorta si allarga sotto i reni e torna più sottile prima della biforcazione. Sopra le renali il calibro è normale (circa 2,5 cm)."),
  o("Diametro massimo di circa 5-5,5 cm, misurato da parete esterna a parete esterna perpendicolarmente all'asse del vaso", True, 'secondario', 0,
    "Immagini ~115-120: circa 51 × 54 mm. Si misura il diametro esterno (comprese parete e trombo) sul piano perpendicolare all'asse: sulle immagini assiali un'aorta tortuosa sembra più larga di quanto è. Il valore decide la terapia."),
  o("Nessun segno di rottura: niente ematoma retroperitoneale né spandimento del mezzo di contrasto", True, 'secondario', 0,
    "Il grasso intorno all'aorta è pulito. In un aneurisma con dolore addominale i segni di rottura (o di rottura imminente: falce iperdensa nel trombo, aorta «drappeggiata» sulla colonna) vanno cercati per primi."),
  o("Aneurisma dell'aorta toracica che continua nell'addome (toraco-addominale)", False, 'distrattore', 0,
    "L'aorta sopra le renali ha calibro normale: l'aneurisma è solo sottorenale."),
  o("Flap intimale con due lumi: dissezione aortica", False, 'distrattore', 0, "Il lume è unico e omogeneo; non c'è un flap."),
  o("Ematoma retroperitoneale sinistro attorno all'aorta", False, 'distrattore', 0, "Non c'è sangue intorno all'aorta: l'aneurisma non è rotto."),
  o("Aneurisma dell'aorta addominale sottorenale di circa 5 cm, asintomatico per l'aorta e non rotto: visita del chirurgo vascolare e controlli ravvicinati (ecografia o TC ogni 3-6 mesi); intervento se arriva a 5,5 cm, se cresce più di 1 cm in un anno o se dà sintomi", True, 'principale', 1,
    "Nell'uomo la soglia per l'intervento elettivo è 5,5 cm (5,0 cm nella donna, secondo le linee guida europee ESVS 2024); sotto la soglia si sorveglia, con frequenza che aumenta con il diametro. Intanto si curano i fattori di rischio (fumo, pressione, statina). Nel referto: diametro massimo, colletto (distanza dalle arterie renali), arterie iliache, trombo."),
  o("Aneurisma in rottura: sala operatoria in emergenza", False, 'distrattore', 1, "Non ci sono segni di rottura: niente ematoma né spandimento del contrasto."),
  o("Ectasia dell'aorta, nessun controllo necessario", False, 'distrattore', 1, "Si parla di ectasia sotto i 3 cm; qui il diametro è di circa 5 cm: è un aneurisma, da seguire."),
  o("Intervento chirurgico urgente entro 24-48 ore", False, 'distrattore', 1, "Un aneurisma di circa 5 cm, non rotto e non chiaramente sintomatico, si sorveglia; l'urgenza riguarda aneurismi rotti o dolorosi (sintomatici)."),
 ],
 'spiegazione': "Aneurisma dell'aorta addominale: diametro di 3 cm o più (o più di 1,5 volte il normale). È più frequente negli uomini anziani, fumatori e ipertesi; spesso si scopre per caso. "
   "Il rischio di rottura cresce con il diametro: per questo il numero da scrivere nel referto è il diametro massimo esterno, misurato perpendicolarmente all'asse del vaso (meglio su ricostruzioni multiplanari). "
   "Gestione nell'uomo: sotto 5,5 cm sorveglianza con ecografia o TC, più ravvicinata con l'aumentare del diametro; intervento (endoprotesi EVAR o chirurgia aperta) a 5,5 cm, se cresce più di 1 cm all'anno o se dà sintomi. Nella donna la soglia è più bassa (5,0 cm). "
   "Un aneurisma doloroso o con segni di rottura è un'urgenza. Per scegliere la terapia servono anche il colletto (tratto sano sotto le renali), le iliache e gli accessi femorali. "
   "Nota: immagini vere da una collezione pubblica (TotalSegmentator), convertite da NIfTI in DICOM (densità e misure conservate); la storia clinica, oltre a età e sesso, è uno scenario didattico.",
 'regola': "Aneurisma dell'aorta addominale: misura il diametro esterno massimo perpendicolare all'asse. Uomo: sotto 5,5 cm si sorveglia, da 5,5 cm (o crescita rapida o sintomi) si tratta.",
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 117, 'wc': 50, 'ww': 400, 'zoom': 1.6, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 104, 'y': 97}, 'b': {'x': 147, 'y': 139}}, 'nota': "Aorta addominale sottorenale dilatata"},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'mmg'], 'parole': ['aneurisma', 'aorta', 'sottorenale'],
   'motivo': "Aneurisma non rotto sotto la soglia di intervento: va segnalato al medico che ha chiesto l'esame perché organizzi la visita del chirurgo vascolare e i controlli; non è un'urgenza."},
 'fonte': {'archivio': 'Zenodo', 'collezione': 'TotalSegmentator dataset v2.0.1 (Wasserthal et al., Ospedale universitario di Basilea)',
   'soggetto': 's0286 (NIfTI convertito in DICOM)', 'doi': '10.5281/zenodo.10047292', 'licenza': 'CC BY 4.0',
   'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.5281/zenodo.10047292',
   'citazione': 'Wasserthal J., Breit H.-C., Meyer M.T. et al. (2023). TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images. Radiology: Artificial Intelligence 5(5):e230024. Dati: Zenodo, doi:10.5281/zenodo.10047292. Immagini convertite dal formato NIfTI in DICOM per il visualizzatore (densità HU e misure conservate).'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 6/12/2026 per l'argomento «Aorta addominale dilatata» (complementare al caso 188, aneurisma di 7 cm da operare). TotalSegmentator s0286, uomo di 74 anni, TC addome-pelvi con contrasto in fase venosa; la collezione lo etichetta «no_pathology» (le etichette sono generiche). "
   "Misure di Claude dalla maschera dell'aorta della collezione: diametro massimo perpendicolare circa 51 mm, asse maggiore 54 mm (immagini ~115-120); dilatazione da circa 6 cm sopra la biforcazione fino a sotto i reni; aorta sovrarenale circa 25 mm. Iliaca comune destra forse ectasica (diametro equivalente fino a ~30 mm vicino alla biforcazione, probabilmente sovrastimato), sinistra ~21 mm. "
   "Da confermare: diametro esterno vero (MPR), trombo murale (sembra scarso), colletto e rapporto con le renali, iliache, eventuale altro reperto che giustifichi il dolore. Storia clinica inventata (scenario didattico).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
