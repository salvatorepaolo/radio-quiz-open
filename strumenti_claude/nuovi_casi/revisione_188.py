# revisione_188.py (5/12/2026): correzioni del caso 188 dopo la revisione immagine per immagine (Claude, non medico).
# La prima versione dava 5,5 cm, che è il diametro del solo lume opacizzato: con l'ampio trombo murale il diametro
# esterno è di circa 7-7,5 cm. Corretti anche renali, colletto, iliache, segno sulla figura e livello di difficoltà.
import json
F = '/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-188/caso.json'
c = json.load(open(F))
o = lambda t, ok, tipo, sez, nota: {'testo': t, 'corretta': ok, 'tipo': tipo, 'sezione': sez, 'nota': nota}
c['titolo_interno'] = "Aneurisma dell'aorta addominale sottorenale di circa 7-7,5 cm con ampio trombo murale, non complicato (AortaSeg-60 Anev_02)"
c['difficolta'] = 'Intermedio'
c['domanda'] = "Descrivi l'aorta addominale (sede rispetto alle arterie renali, diametro massimo esterno, trombo, estensione alle iliache, segni di rottura) e decidi la gestione."
c['opzioni'] = [
 o("Dilatazione aneurismatica dell'aorta addominale sotto le arterie renali, con un tratto di aorta non dilatata (colletto) di circa 2 cm tra le renali e l'aneurisma", True, 'secondario', 0, "Arterie renali circa alle immagini 56-61; colletto alle immagini ~62-69 (lume di 21-28 mm); aneurisma dalle immagini ~70 alla biforcazione (~91-92). Lunghezza, calibro e forma del colletto decidono se si può trattare con un'endoprotesi."),
 o("Diametro massimo esterno di circa 7-7,5 cm, misurato da parete esterna a parete esterna e comprendendo il trombo", True, 'secondario', 0, "Immagini ~79-85: circa 73 mm in senso trasversale e 75-80 mm in senso antero-posteriore. Le calcificazioni della parete stanno sul bordo esterno del tessuto ipodenso: la parete è lì, non intorno al lume."),
 o("Ampio trombo murale eccentrico, anteriore e destro, spesso fino a circa 1,5-2 cm", True, 'secondario', 0, "Tessuto ipodenso che non si opacizza tra il lume e la parete calcifica. Dove la parete non è calcificata non va confuso con la vena cava o con le anse vicine: seguilo nelle immagini adiacenti."),
 o("Diametro massimo di circa 5,5 cm, misurato sul lume opacizzato", False, 'distrattore', 0, "Errore frequente: il lume misura circa 5,5 cm, ma il diametro dell'aneurisma si misura sulla parete esterna, trombo compreso. Misurando il lume si sottostima l'aneurisma di quasi 2 cm."),
 o("Le arterie iliache comuni non hanno aneurismi di rilievo; la destra arriva a circa 2 cm", True, 'secondario', 0, "Biforcazione spostata a sinistra all'immagine ~92; iliaca comune destra obliqua con asse corto di circa 17-21 mm alle immagini ~104-114 (ectasica, al limite), sinistra di circa 15-17 mm. Il calibro delle iliache serve per scegliere l'endoprotesi e gli accessi."),
 o("Nessun segno di rottura: niente ematoma retroperitoneale né spandimento del mezzo di contrasto", True, 'secondario', 0, "Grasso periaortico pulito e niente raccolte; il trombo è omogeneo, senza la falce iperdensa che indica un sanguinamento recente nel trombo."),
 o("Protesi dell'anca destra con artefatti da metallo nella pelvi", True, 'secondario', 0, "Reperto collaterale (immagini ~141-167): gli artefatti riducono la valutazione della pelvi destra."),
 o("L'aneurisma coinvolge l'origine delle arterie renali (aneurisma iuxta- o soprarenale)", False, 'distrattore', 0, "Le renali nascono da aorta di calibro normale, sopra il colletto."),
 o("Flap intimale con due lumi: dissezione dell'aorta addominale", False, 'distrattore', 0, "Il lume è unico; il tessuto ipodenso intorno è trombo, senza un secondo lume che si opacizza."),
 o("Aneurisma dell'aorta addominale sottorenale di circa 7-7,5 cm con ampio trombo murale, non complicato: ben oltre la soglia di riparazione elettiva, valutazione chirurgica vascolare sollecita", True, 'principale', 1, "Le linee guida europee (ESVS) indicano la riparazione elettiva da 5,5 cm negli uomini e da 5,0 cm nelle donne, o se cresce più di 1 cm all'anno. Il rischio di rottura cresce con il diametro: sopra i 7 cm è alto, per questo la valutazione va organizzata in tempi brevi."),
 o("Ectasia aortica (sotto i 3 cm): nessun controllo", False, 'distrattore', 1, "Il diametro esterno è più del doppio della soglia di 3 cm che definisce l'aneurisma."),
 o("Aneurisma piccolo: controllo ecografico tra un anno", False, 'distrattore', 1, "A questo diametro la sorveglianza non è più indicata: serve la valutazione chirurgica."),
 o("Aneurisma in rottura: sala operatoria in emergenza", False, 'distrattore', 1, "Non ci sono segni di rottura: la gestione è programmata, anche se sollecita. Con dolore addominale o lombare, ipotensione o ematoma la gestione diventerebbe d'emergenza."),
]
c['spiegazione'] = ("Aneurisma dell'aorta addominale (AAA): diametro di almeno 3 cm. Il diametro si misura da parete esterna a parete esterna, "
 "trombo compreso, sull'asse corto o sulle ricostruzioni perpendicolari all'asse del vaso: misurare solo il lume opacizzato sottostima, a volte di centimetri. "
 "Nel referto servono: sede rispetto alle arterie renali (sottorenale, iuxtarenale, soprarenale), lunghezza, calibro e forma del colletto, diametro massimo esterno, "
 "trombo murale, estensione e calibro delle iliache, segni di rottura o di instabilità (ematoma retroperitoneale, segno della falce iperdensa nel trombo, "
 "discontinuità della calcificazione parietale). Gestione: sorveglianza ecografica sotto la soglia (intervalli più brevi quanto più è grande), "
 "valutazione per la riparazione elettiva (endoprotesi o chirurgia aperta) da 5,5 cm negli uomini e da 5,0 cm nelle donne o con crescita rapida; con sintomi o rottura, intervento in urgenza.")
c['regola'] = "Aorta addominale: diametro massimo da parete esterna a parete esterna, trombo compreso, sull'asse corto; sede rispetto alle renali e colletto decidono il tipo di trattamento."
c['vista'] = {'serie': 0, 'idx': 80, 'wc': 60, 'ww': 500, 'zoom': 1.3, 'panX': 0, 'panY': 0,
              'segno': {'a': {'x': 130, 'y': 118}, 'b': {'x': 320, 'y': 308}}, 'nota': "Aneurisma dell'aorta addominale sottorenale con trombo murale, nel punto di diametro massimo"}
c['comunicazione'] = {'livello': 'urgente', 'accettabili': ['differita'], 'destinatari': ['richiedente'], 'parole': ['aneurisma', 'aorta', 'sottorenale', 'trombo'],
                      'motivo': "Aneurisma non complicato ma di circa 7 cm, con rischio di rottura alto: il richiedente va informato subito perché organizzi in tempi brevi la valutazione chirurgica vascolare."}
c['nota_docente'] = (c['nota_docente'].split(' Diametri misurati')[0] +
 " RIVISTO DA CLAUDE il 5/12/2026 immagine per immagine (non è la revisione del medico): la prima versione dava 5,5 cm, che è il diametro del solo lume opacizzato; "
 "le calcificazioni parietali sul bordo esterno del tessuto ipodenso mostrano che si tratta di trombo murale, e il diametro esterno è di circa 73 mm trasversale e 75-80 mm antero-posteriore (profili sulle immagini 80 e 84). "
 "Renali alle immagini ~56-61, colletto ~62-69 (lume 21-28 mm, circa 2 cm), aneurisma ~70-91, biforcazione ~92 spostata a sinistra; iliaca comune destra con asse corto di 17-21 mm (immagini ~104-114), sinistra 15-17 mm. "
 "Comunicazione portata a «urgente» (accettata «differita») per il diametro. Da verificare dal medico: diametro esterno sulle ricostruzioni perpendicolari all'asse, colletto, iliaca comune destra, livello di comunicazione.")
json.dump(c, open(F, 'w'), ensure_ascii=False, indent=1)
print('ok', len(c['opzioni']))
