# caso_188.py (4/12/2026): aneurisma dell'aorta addominale sottorenale (AortaSeg-60, Anev_02, CC0), convertito da NIfTI
import json, os, glob, shutil
SRC = 'casi/caso-tcia-188'; DEST = '/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-188'
files = json.load(open(f'{SRC}/serie/0001_AngioTC_aorta/_files.json')); os.remove(f'{SRC}/serie/0001_AngioTC_aorta/_files.json')
serie = [{'descrizione': 'Angio-TC aorta toraco-addominale (2,4 mm, convertita da NIfTI)', 'numero': 1, 'files': files}]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
caso = {
 'id': 'caso-tcia-188', 'visibile': False,
 'titolo': "Angio-TC dell'aorta: aorta addominale dilatata all'ecografia",
 'titolo_interno': "Aneurisma dell'aorta addominale sottorenale di circa 5,5 cm, non complicato (AortaSeg-60 Anev_02)",
 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base', 'quesito': "aorta addominale dilatata all'ecografia: misura e pianificazione",
 'anamnesi': "Scenario didattico: all'ecografia l'aorta addominale è risultata dilatata; si esegue un'angio-TC dell'aorta toraco-addominale in fase arteriosa per misurarla e pianificare. Età, sesso e storia clinica non sono forniti dalla collezione. Le immagini sono state convertite da un altro formato (NIfTI) in DICOM: densità HU e misure sono conservate.",
 'domanda': "Descrivi l'aorta addominale (sede rispetto alle arterie renali, diametro massimo, estensione alle iliache, segni di rottura) e decidi la gestione.",
 'sezioni': [{'nome': 'Reperti', 'domanda': "Che cosa vedi nell'aorta e intorno?"}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Dilatazione aneurismatica dell'aorta addominale sotto le arterie renali, con un breve tratto di aorta normale (colletto) tra le renali e l'aneurisma", True, 'secondario', 0, "Arterie renali circa alle immagini 57-65, aneurisma dalle immagini ~71 alla biforcazione (~91). Il colletto (circa 1-1,5 cm) decide se si può trattare con un'endoprotesi."),
  o("Diametro massimo di circa 5,5 cm, misurato da parete esterna a parete esterna perpendicolarmente all'asse del vaso", True, 'secondario', 0, "Immagini ~79-83: il lume opacizzato misura circa 5 cm sull'asse corto, a cui si aggiungono parete e un sottile trombo. Nelle aorte tortuose l'asse lungo dell'ellisse sovrastima: si misura l'asse corto o sulle ricostruzioni perpendicolari all'asse."),
  o("Le arterie iliache comuni non sono aneurismatiche", True, 'secondario', 0, "Sotto la biforcazione (immagini ~93-99) le iliache comuni misurano circa 1,5-2 cm."),
  o("Nessun segno di rottura: niente ematoma retroperitoneale né spandimento del mezzo di contrasto", True, 'secondario', 0, "Grasso periaortico pulito e niente raccolte."),
  o("Protesi dell'anca destra con artefatti da metallo nella pelvi", True, 'secondario', 0, "Reperto collaterale (immagini ~140-160): gli artefatti riducono la valutazione della pelvi destra."),
  o("L'aneurisma coinvolge l'origine delle arterie renali (aneurisma iuxta- o soprarenale)", False, 'distrattore', 0, "Le renali nascono da aorta di calibro normale, sopra il colletto."),
  o("Flap intimale con due lumi: dissezione dell'aorta addominale", False, 'distrattore', 0, "Il lume è unico; non c'è flap."),
  o("Ematoma retroperitoneale sinistro: rottura contenuta", False, 'distrattore', 0, "Non ci sono raccolte né infiltrazione del grasso intorno all'aorta."),
  o("Aneurisma dell'aorta addominale sottorenale di circa 5,5 cm, non complicato: è raggiunta la soglia per valutare la riparazione elettiva, invio sollecito al chirurgo vascolare", True, 'principale', 1, "Le linee guida europee (ESVS) indicano la riparazione elettiva da 5,5 cm negli uomini e da 5,0 cm nelle donne, o se cresce più di 1 cm all'anno; sotto la soglia, sorveglianza con l'ecografia."),
  o("Ectasia aortica (sotto i 3 cm): nessun controllo", False, 'distrattore', 1, "Il diametro è quasi il doppio della soglia di 3 cm che definisce l'aneurisma."),
  o("Aneurisma piccolo: controllo ecografico tra un anno", False, 'distrattore', 1, "A questo diametro la sorveglianza annuale non basta: serve la valutazione chirurgica."),
  o("Aneurisma in rottura: sala operatoria in emergenza", False, 'distrattore', 1, "Non ci sono segni di rottura: la gestione è elettiva, anche se sollecita."),
 ],
 'spiegazione': "Aneurisma dell'aorta addominale (AAA): diametro di almeno 3 cm. Nel referto servono: sede rispetto alle arterie renali (sottorenale, iuxtarenale, soprarenale), lunghezza e forma del colletto, diametro massimo esterno (asse corto, perpendicolare all'asse del vaso), estensione alle iliache, trombo murale, segni di rottura o di instabilità (ematoma retroperitoneale, segno della falce iperdensa nel trombo, discontinuità della calcificazione parietale). Gestione: sorveglianza ecografica sotto la soglia (intervalli più brevi quanto più è grande), valutazione per la riparazione elettiva (endoprotesi o chirurgia aperta) da 5,5 cm negli uomini e da 5,0 cm nelle donne o con crescita rapida; con sintomi o rottura, intervento in urgenza.",
 'regola': "Aorta addominale: diametro massimo sull'asse corto, da parete esterna a parete esterna; sede rispetto alle renali e colletto decidono il tipo di trattamento.",
 'fonte': {'archivio': 'Zenodo', 'collezione': 'AortaSeg-60 – Open Real-World CT-Angiography Dataset of the Aorta (El Rahal, Rotzinger, Fahrni)', 'soggetto': 'Anev_02 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)', 'doi': '10.5281/zenodo.18147025', 'licenza': 'CC0 1.0', 'licenza_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'citazione': "El Rahal D., Rotzinger D.C., Fahrni G. (2026). AortaSeg-60: An Open Real-World CT-Angiography Dataset of the Aorta with Automated Segmentation Masks and Pathological Variability. Zenodo, doi:10.5281/zenodo.18147025. Immagini convertite dal formato NIfTI in DICOM per il visualizzatore (geometria e densità HU conservate).", 'url': 'https://doi.org/10.5281/zenodo.18147025'},
 'serie_iniziale': 0, 'riquadri': 1,
 'vista': {'serie': 0, 'idx': 78, 'wc': 100, 'ww': 700, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 160, 'y': 150}, 'b': {'x': 286, 'y': 276}}, 'nota': "Aneurisma dell'aorta addominale sottorenale nel punto di diametro massimo"},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente'], 'parole': ['aneurisma', 'aorta', 'sottorenale'], 'motivo': "Aneurisma non complicato ma alla soglia di trattamento: il richiedente va informato perché organizzi presto la valutazione chirurgica vascolare."},
 'nota_docente': "Caso creato il 4/12/2026 dalla collezione AortaSeg-60 (Zenodo 10.5281/zenodo.18147025, CC0, licenza verificata con l'API di Zenodo; categoria «Anev», aneurisma confermato da due radiologi secondo gli autori). Volume NIfTI convertito in DICOM con strumenti_claude/nuovi_casi/nifti2dcm.py (asse z dell'intestazione rovesciato rispetto all'anatomia: corretto con --inverti_z; controllato che il cuore stia sopra i reni e il fegato a destra), strati di 2,4 mm, campo dal cuore in giù (niente collo né volto). Diametri misurati sulle immagini con una soglia sul lume opacizzato (asse corto circa 5 cm alle immagini 79-83): NON ancora rivisto dal medico, da verificare in particolare il diametro esterno, il colletto e la protesi dell'anca destra.",
}
os.makedirs(DEST, exist_ok=True)
shutil.copytree(f'{SRC}/serie', f'{DEST}/serie', dirs_exist_ok=True)
json.dump(serie, open(f'{DEST}/serie.json', 'w'), ensure_ascii=False, indent=1)
json.dump(caso, open(f'{DEST}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(files))
