# caso_186.py: caso 186, due vetrini della stessa paziente (ACROBAT, Karolinska): ematossilina-eosina e Ki-67 dello stesso carcinoma mammario
import json, os, sys
R = sys.argv[1]
C = os.path.join(R, 'casi-free', 'caso-tcia-186')
IT_EN = {}
def t(it, en): IT_EN[it] = en; return it

sez = [{"nome": t("Ematossilina-eosina", "Haematoxylin-eosin"), "domanda": t("Vetrino 1 (ematossilina-eosina): cosa osservi?", "Slide 1 (haematoxylin-eosin): what do you see?")},
       {"nome": t("Confronto con il Ki-67", "Comparison with Ki-67"), "domanda": t("Affianca il vetrino 2 (Ki-67) al vetrino 1: cosa osservi?", "Place slide 2 (Ki-67) next to slide 1: what do you see?")},
       {"nome": t("Conclusioni", "Conclusions"), "domanda": t("Quale conclusione è corretta?", "Which conclusion is correct?"), "singola": True}]
op = [
 {"testo": t("Lesione a margini stellati, con ghiandole e cordoni di cellule epiteliali che infiltrano uno stroma fibroso",
             "Lesion with stellate margins, with glands and cords of epithelial cells infiltrating a fibrous stroma"),
  "corretta": True, "tipo": "secondario", "sezione": 0,
  "nota": t("Le propaggini che si irradiano nel grasso sono il corrispettivo istologico della massa spiculata in mammografia.",
            "The extensions radiating into the fat are the histological counterpart of the spiculated mass on mammography.")},
 {"testo": t("Tessuto adiposo mammario attorno alla lesione", "Breast adipose tissue around the lesion"), "corretta": True, "tipo": "secondario", "sezione": 0},
 {"testo": t("Lesione ben delimitata, capsulata, con stroma lasso e dotti compressi a fessura", "Well-circumscribed, encapsulated lesion with loose stroma and slit-like compressed ducts"),
  "corretta": False, "tipo": "distrattore", "sezione": 0,
  "nota": t("È l'aspetto del fibroadenoma; qui i margini sono irregolari e infiltrativi.", "That is the appearance of a fibroadenoma; here the margins are irregular and infiltrative.")},
 {"testo": t("Ampie aree di necrosi con nidi solidi di cellule molto pleomorfe", "Large areas of necrosis with solid nests of highly pleomorphic cells"),
  "corretta": False, "tipo": "distrattore", "sezione": 0},
 {"testo": t("Nel tumore i nuclei colorati in marrone (Ki-67 positivi) sono pochi: la maggior parte dei nuclei è solo blu",
             "In the tumour few nuclei are stained brown (Ki-67 positive): most nuclei are blue only"),
  "corretta": True, "tipo": "secondario", "sezione": 1,
  "nota": t("Il Ki-67 marca i nuclei delle cellule in ciclo; il blu è la controcolorazione con ematossilina dei nuclei che non lo esprimono.",
            "Ki-67 marks the nuclei of cycling cells; the blue is the haematoxylin counterstain of nuclei that do not express it.")},
 {"testo": t("Il tessuto di controllo sul lato sinistro del vetrino ha molti nuclei marroni", "The control tissue on the left side of the slide has many brown nuclei"),
  "corretta": True, "tipo": "secondario", "sezione": 1,
  "nota": t("Un controllo positivo sullo stesso vetrino dimostra che la reazione ha funzionato: un tumore con pochi nuclei positivi è davvero poco proliferante, non un errore tecnico.",
            "A positive control on the same slide shows that the reaction worked: a tumour with few positive nuclei is truly poorly proliferative, not a technical failure.")},
 {"testo": t("La forma della lesione nel vetrino 2 ricalca quella del vetrino 1", "The shape of the lesion on slide 2 matches that on slide 1"),
  "corretta": True, "tipo": "secondario", "sezione": 1,
  "nota": t("Sono sezioni successive dello stesso blocchetto: la stessa lesione, con piccole differenze di taglio.", "They are consecutive sections of the same block: the same lesion, with small differences due to cutting.")},
 {"testo": t("Più di un terzo dei nuclei tumorali è marrone", "More than a third of the tumour nuclei are brown"), "corretta": False, "tipo": "distrattore", "sezione": 1},
 {"testo": t("Nessun nucleo è marrone, neppure nel tessuto di controllo", "No nucleus is brown, not even in the control tissue"), "corretta": False, "tipo": "distrattore", "sezione": 1,
  "nota": t("In quel caso la colorazione sarebbe non valutabile e andrebbe ripetuta; qui il controllo è positivo.", "In that case the stain would be unassessable and would have to be repeated; here the control is positive.")},
 {"testo": t("Carcinoma mammario infiltrante con indice di proliferazione Ki-67 basso", "Invasive breast carcinoma with a low Ki-67 proliferation index"),
  "corretta": True, "tipo": "principale", "sezione": 2},
 {"testo": t("Carcinoma mammario infiltrante con indice di proliferazione Ki-67 alto", "Invasive breast carcinoma with a high Ki-67 proliferation index"),
  "corretta": False, "tipo": "distrattore", "sezione": 2},
 {"testo": t("Colorazione Ki-67 non riuscita, da ripetere", "Failed Ki-67 stain, to be repeated"), "corretta": False, "tipo": "distrattore", "sezione": 2,
  "nota": t("Il controllo interno sul vetrino è positivo.", "The internal control on the slide is positive.")},
 {"testo": t("Lesione benigna: il Ki-67 basso esclude un carcinoma", "Benign lesion: a low Ki-67 excludes carcinoma"), "corretta": False, "tipo": "distrattore", "sezione": 2,
  "nota": t("La diagnosi di malignità viene dalla morfologia (infiltrazione dello stroma); il Ki-67 descrive solo quanto il tumore prolifera.",
            "The diagnosis of malignancy comes from the morphology (stromal infiltration); Ki-67 only describes how much the tumour proliferates.")},
]
spieg = t(
 "In anatomia patologica lo stesso tumore si studia su più vetrini: sezioni successive dello stesso blocchetto, colorate in modo diverso. "
 "L'ematossilina-eosina mostra la morfologia e dà la diagnosi (qui un carcinoma che infiltra lo stroma con margini stellati); l'immunoistochimica aggiunge informazioni biologiche. "
 "Il Ki-67 è una proteina presente nel nucleo delle cellule in ciclo: la percentuale di nuclei tumorali positivi (indice di proliferazione) aiuta a distinguere i tumori a crescita lenta da quelli rapidi "
 "e, insieme a recettori ormonali e HER2, a definire il sottotipo (per esempio luminale A, con Ki-67 basso, o luminale B, con Ki-67 più alto). "
 "Le soglie variano: molti centri considerano basso un valore sotto il 10-15% e alto sopra il 25-30%; il conteggio si fa sulle zone più rappresentative, idealmente contando centinaia di nuclei. "
 "Prima di leggere un risultato basso si controlla sempre il controllo positivo: se il tessuto di controllo non si colora, la reazione non è valutabile.\n"
 "Usa il pulsante «Affianca» del visualizzatore per vedere i due vetrini uno accanto all'altro.",
 "In pathology the same tumour is studied on several slides: consecutive sections of the same block, stained differently. "
 "Haematoxylin-eosin shows the morphology and gives the diagnosis (here a carcinoma infiltrating the stroma with stellate margins); immunohistochemistry adds biological information. "
 "Ki-67 is a protein present in the nucleus of cycling cells: the percentage of positive tumour nuclei (proliferation index) helps distinguish slow-growing from fast-growing tumours "
 "and, together with hormone receptors and HER2, to define the subtype (for example luminal A, with low Ki-67, or luminal B, with higher Ki-67). "
 "Thresholds vary: many centres consider a value below 10-15% low and above 25-30% high; counting is done in the most representative areas, ideally counting hundreds of nuclei. "
 "Before reading a low result, always check the positive control: if the control tissue does not stain, the reaction cannot be assessed.\n"
 "Use the viewer's «Side by side» button to see the two slides next to each other.")
caso = {
 "titolo": t("Vetrini: ematossilina-eosina e Ki-67 di un tumore della mammella", "Slides: haematoxylin-eosin and Ki-67 of a breast tumour"),
 "titolo_interno": t("Carcinoma mammario infiltrante, Ki-67 basso con controllo positivo: due vetrini della stessa paziente (ACROBAT, paziente 95 del set di validazione)",
                     "Invasive breast carcinoma, low Ki-67 with positive control: two slides from the same patient (ACROBAT, patient 95 of the validation set)"),
 "distretto": "Mammella", "quesito": "massa mammaria", "modalita": "Vetrini", "difficolta": "Intermedio",
 "anamnesi": t("Pezzo operatorio di un carcinoma mammario primitivo. Due vetrini dello stesso tumore: ematossilina-eosina e immunoistochimica per Ki-67, scansione a 10×. Età e dati clinici non sono forniti dalla fonte.",
               "Surgical specimen of a primary breast carcinoma. Two slides of the same tumour: haematoxylin-eosin and immunohistochemistry for Ki-67, scanned at 10×. Age and clinical data are not provided by the source."),
 "domanda": t("Confronta i due vetrini: cosa osservi e quale conclusione è corretta?", "Compare the two slides: what do you see and which conclusion is correct?"),
 "sezioni": sez, "opzioni": op, "spiegazione": spieg,
 "regola": t("Il Ki-67 si legge solo se il controllo positivo si colora; la diagnosi di carcinoma viene dalla morfologia, non dal Ki-67.",
             "Ki-67 is read only if the positive control stains; the diagnosis of carcinoma comes from the morphology, not from Ki-67."),
 "fonte": {"archivio": "ACROBAT (AutomatiC Registration Of Breast cAncer Tissue), Karolinska Institutet, tramite Swedish National Data Service", "collezione": "ACROBAT (set di validazione)", "soggetto": "95",
           "licenza": "CC BY 4.0", "licenza_url": "https://creativecommons.org/licenses/by/4.0/",
           "citazione": "Rantalainen M, Hartman J. ACROBAT – a multi-stain breast cancer histological whole-slide-image data set from routine diagnostics for computational pathology (2023), Karolinska Institutet, doi:10.48723/w728-p041; descritto in Weitz P. et al., Sci Data 10:562 (2023). Metadati di scansione tolti da radio-quiz.it (prepara_vetrino.py); tessere non modificate.",
           "url": "https://doi.org/10.48723/w728-p041"},
 "zona_vetrino": {"i": 0, "r": [12000, 7500, 19500, 17000], "domanda": True,
                  "nota": t("Carcinoma infiltrante: il centro fibroso della lesione stellata, con ghiandole e cordoni di cellule tumorali",
                            "Invasive carcinoma: the fibrous centre of the stellate lesion, with glands and cords of tumour cells")},
 "localizza": True,
 "nota_docente": "Da controllare dal docente: la stima del Ki-67 (bassa, indicativamente sotto il 10%) e la natura del tessuto di controllo positivo sul lato sinistro del vetrino 2 (sembra linfoide) sono una valutazione visiva di Claude, non un dato della fonte: serve un patologo.\n"
                 "Caso creato il 04/12/2026 dal dataset ACROBAT (Karolinska Institutet, CC BY 4.0), set di validazione, paziente 95: 95_HE_val.tif (28672×22400 px) e 95_KI67_val.tif (44032×21504 px), Hamamatsu a 10× (circa 0,91 µm/px), TIFF piramidale, scaricati dal file valid.zip con richieste parziali e preparati con strumenti/prepara_vetrino.py (nessuna etichetta né panoramica nei file). "
                 "La fonte non fornisce età, istotipo, grado né stato di ER, PR e HER2: non sono stati inventati. Sono sezioni successive dello stesso blocchetto. Zona del reperto sul vetrino 1: centro della lesione (x 12000-19500, y 7500-17000).",
 "id": "caso-tcia-186", "visibile": True, "aggiornato": "2026-12-04 19:00",
}
json.dump(caso, open(os.path.join(C, 'caso.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
L = os.path.join(R, 'cloud/web/lingua/casi')
json.dump(IT_EN, open(os.path.join(L, 'caso-tcia-186.json'), 'w', encoding='utf-8'), ensure_ascii=False)
ti = os.path.join(L, '_titoli.json'); tt = json.load(open(ti, encoding='utf-8')); tt[caso['titolo']] = IT_EN[caso['titolo']]
json.dump(tt, open(ti, 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', len(IT_EN), 'testi')
