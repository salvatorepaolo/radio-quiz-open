# revisione_216_221.py (10/12): correzioni della revisione «da radiologo» di Claude sui casi in bozza 216-221, con le
# traduzioni inglesi. Da eseguire dopo caso_216.py, caso_217.py, caso_nc_218_221.py e traduci_nc_218_221.py
# (che riscrivono i caso.json da zero).
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'
def apri(n):
    return json.load(open(f'{Q}casi-free/caso-tcia-{n}/caso.json')), json.load(open(f'{Q}cloud/web/lingua/casi/caso-tcia-{n}.json'))
def salva(n, c, t):
    open(f'{Q}casi-free/caso-tcia-{n}/caso.json', 'w').write(json.dumps(c, ensure_ascii=False, indent=1))
    open(f'{Q}cloud/web/lingua/casi/caso-tcia-{n}.json', 'w').write(json.dumps(t, ensure_ascii=False, separators=(',', ':')))
def cambia(c, t, vecchio, nuovo, en_vecchio=None, en_nuovo=None):
    """sostituisce una frase italiana ovunque nel caso e aggiorna le chiavi (e i valori) del dizionario inglese"""
    s = json.dumps(c, ensure_ascii=False); assert vecchio in s, vecchio[:60]
    c2 = json.loads(s.replace(json.dumps(vecchio, ensure_ascii=False)[1:-1], json.dumps(nuovo, ensure_ascii=False)[1:-1]))
    t2 = {}
    for k, v in t.items():
        if vecchio in k:
            k = k.replace(vecchio, nuovo)
            if en_vecchio: assert en_vecchio in v, (en_vecchio, v[:80]); v = v.replace(en_vecchio, en_nuovo)
        t2[k] = v
    return c2, t2
def aggiungi(c, t, campo, frase, en):
    """aggiunge una frase in fondo a un testo (spiegazione) e alla sua traduzione"""
    vecchio = c[campo]; nuovo = vecchio + ' ' + frase
    assert vecchio in t, campo; v = t.pop(vecchio); t[nuovo] = v + ' ' + en; c[campo] = nuovo
def rif(c, *voci):
    l = c.setdefault('riferimenti', []); gia = {x.get('doi') for x in l}
    l.extend(v for v in voci if v.get('doi') not in gia)
def nota(c, testo):
    c['nota_docente'] = (c.get('nota_docente') or '').rstrip() + '\n\n' + testo

KOTHARI = {'tipo': 'l', 'testo': 'Kothari RU, et al. The ABCs of measuring intracerebral hemorrhage volumes. Stroke 1996;27(8):1304-1305.', 'doi': '10.1161/01.STR.27.8.1304'}

# ---- 216: mancava la bibliografia
c, t = apri(216)
rif(c,
    {'tipo': 'i', 'testo': 'Wattjes MP, et al. 2021 MAGNIMS–CMSC–NAIMS consensus recommendations on the use of MRI in patients with multiple sclerosis. Lancet Neurol 2021;20(8):653-670.', 'doi': '10.1016/S1474-4422(21)00095-8'},
    {'tipo': 'i', 'testo': 'Montalban X, et al. Diagnosis of multiple sclerosis: 2024 revisions of the McDonald criteria. Lancet Neurol 2025;24(10):850-865.', 'doi': '10.1016/S1474-4422(25)00270-4'},
    {'tipo': 'l', 'testo': 'Moraal B, et al. Subtraction MR images in a multiple sclerosis multicenter clinical trial setting. Radiology 2009;250(2):506-514.', 'doi': '10.1148/radiol.2501080480'})
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): confronto fetta per fetta delle due FLAIR: la testa è inclinata in modo diverso e lo stesso livello cade circa 2 fette più in alto o più in basso (la lesione accanto al corno frontale sinistro è alla fetta 34 del precedente e alla 32-33 dell'attuale): con questo scarto nessuna lesione risulta nuova. Le lesioni prevalgono a sinistra (trigono e corno frontale); a destra lesioni più piccole del centro semiovale. Il precedente ha un contrasto più basso: è il motivo per allineare gli esami prima di decidere. Aggiunta la bibliografia (MAGNIMS 2021, McDonald 2024, Moraal 2009), che mancava.")
salva(216, c, t)

# ---- 217: Child-Pugh B e indicazione alla TACE
c, t = apri(217)
aggiungi(c, t, 'spiegazione',
    "Attenzione all'indicazione: lo stadio BCLC B presuppone una funzione epatica conservata; questo paziente è Child-Pugh B, e per la strategia BCLC 2022 in questi casi la scelta della TACE va discussa nel gruppo multidisciplinare (rischio di scompenso dopo il trattamento).",
    "Mind the indication: BCLC stage B assumes preserved liver function; this patient is Child-Pugh B, and under the 2022 BCLC strategy the choice of TACE in such cases should be discussed by the multidisciplinary team (risk of decompensation after treatment).")
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): l'accumulo di lipiodol più grande misura circa 3 cm (31 mm sulla TC senza contrasto, segmento VII, posteriore alta): il testo è corretto. Aggiunta alla discussione la nota su Child-Pugh B e indicazione alla TACE. Resta da individuare il tumore vitale residuo in fase arteriosa (mascherato dal lipiodol).")
salva(217, c, t)

# ---- 218: sede dell'ematoma (frontale, non frontotemporale) e ABC/2
c, t = apri(218)
c, t = cambia(c, t, 'Raccolta extra-assiale iperdensa biconvessa (a lente) frontotemporale sinistra',
              'Raccolta extra-assiale iperdensa biconvessa (a lente) frontale sinistra, sulla convessità anterolaterale',
              'left frontotemporal', 'left frontal, over the anterolateral convexity')
c, t = cambia(c, t, 'Ematoma epidurale frontotemporale sinistro', 'Ematoma epidurale frontale sinistro', 'Left frontotemporal', 'Left frontal')
c, t = cambia(c, t, 'Ematoma epidurale acuto frontotemporale sinistro', 'Ematoma epidurale acuto frontale sinistro', 'left frontotemporal', 'left frontal')
rif(c, KOTHARI)
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): l'ematoma è frontale sinistro, sulla convessità anterolaterale, dalle fette 14 alle 23 da 5 mm (circa 5 cm in altezza); la sede «frontotemporale» è stata corretta in «frontale». Frattura: nella serie da 0,625 mm in finestra per l'osso la discontinuità più convincente è alta, nella squama frontale sinistra sotto una tumefazione dei tessuti molli con bollicine d'aria (fette 225-240 circa); altre irregolarità più in basso (fette 110-125) possono essere suture. Da confermare la sede esatta; se confermata si può aggiungere un reperto sulla tumefazione dei tessuti molli epicranici.")
salva(218, c, t)

# ---- 219: solo note
c, t = apri(219)
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): sottodurale destro esteso a tutta la convessità, con densità moderatamente alta e omogenea (compatibile con fase acuta, ma meno denso di un ematoma di poche ore: valutare una fase iperacuta-subacuta o anemia); compressione del ventricolo laterale destro, spostamento della linea mediana verso sinistra e appianamento dei solchi a destra. Nella fossa cranica media destra (fette 10-12) c'è una zona iperdensa al polo temporale: sottodurale della fossa media o contusione temporale? Da guardare; i tre lettori della collezione non segnalano emorragia intraparenchimale.")
salva(219, c, t)

# ---- 220: Fisher modificata e idrocefalo
c, t = apri(220)
aggiungi(c, t, 'spiegazione',
    "Qui il sangue è spesso nelle cisterne della base e manca nei ventricoli: scala di Fisher modificata 3, con rischio di vasospasmo elevato. Guarda anche i corni temporali dei ventricoli laterali: se sono visibili e arrotondati, è il primo segno di idrocefalo.",
    "Here the blood is thick in the basal cisterns and absent from the ventricles: modified Fisher grade 3, with a high risk of vasospasm. Also look at the temporal horns of the lateral ventricles: if they are visible and rounded, it is the earliest sign of hydrocephalus.")
rif(c, {'tipo': 'l', 'testo': 'Frontera JA, et al. Prediction of symptomatic vasospasm after subarachnoid hemorrhage: the modified Fisher scale. Neurosurgery 2006;59(1):21-27.', 'doi': '10.1227/01.NEU.0000218821.34014.1B'})
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): sangue spesso nella cisterna soprasellare, nella fessura interemisferica anteriore e alla base della fessura silviana destra: distribuzione da aneurisma del complesso della comunicante anteriore. Corni temporali visibili (fetta 12): possibile idrocefalo iniziale, non indicato dai lettori della collezione: se confermato, aggiungere un reperto. Fisher modificata 3 aggiunta alla discussione.")
salva(220, c, t)

# ---- 221: criteri di Edimburgo
c, t = apri(221)
aggiungi(c, t, 'spiegazione',
    "In questo ematoma guarda la forma: proiezioni digitiformi (a dita) che si allungano dalla raccolta. Con il sangue subaracnoideo associato sono i criteri TC di Edimburgo per l'emorragia lobare da angiopatia amiloide; la conferma della causa resta alla RM (Boston 2.0) e agli esami vascolari.",
    "In this haematoma look at the shape: finger-like projections extending from the collection. Together with associated subarachnoid blood they are the Edinburgh CT criteria for lobar haemorrhage due to amyloid angiopathy; confirmation of the cause still relies on MRI (Boston 2.0) and vascular imaging.")
rif(c, {'tipo': 'l', 'testo': 'Rodrigues MA, et al. The Edinburgh CT and genetic diagnostic criteria for lobar intracerebral haemorrhage associated with cerebral amyloid angiopathy. Lancet Neurol 2018;17(3):232-240.', 'doi': '10.1016/S1474-4422(18)30006-1'}, KOTHARI)
nota(c, "Revisione di Claude (10/12, lettura da radiologo, da confermare): ematoma lobare parieto-occipitale destro paramediano, multilobato con proiezioni digitiformi (fette 17-25), edema intorno. Il sangue nei ventricoli (3 lettori su 3) a 5 mm si vede poco: forse nel trigono destro, vicino all'ematoma (fette 18-19); lo spostamento della linea mediana è modesto. Differenziale da tenere: infarto venoso emorragico (trombosi del seno trasverso o della vena di Labbé), malformazione, tumore. Aggiunti alla discussione i criteri TC di Edimburgo.")
salva(221, c, t)
print('ok')
