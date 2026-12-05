# caso_187.py: caso 187, due vetrini della stessa paziente (ACROBAT, Karolinska): ematossilina-eosina e recettore degli estrogeni dello stesso carcinoma mammario
import json, os, sys
R = sys.argv[1]
C = os.path.join(R, 'casi-free', 'caso-tcia-187')
IT_EN = {}
def t(it, en): IT_EN[it] = en; return it

sez = [{"nome": t("Ematossilina-eosina", "Haematoxylin-eosin"), "domanda": t("Vetrino 1 (ematossilina-eosina): cosa osservi?", "Slide 1 (haematoxylin-eosin): what do you see?")},
       {"nome": t("Confronto con il recettore degli estrogeni", "Comparison with the oestrogen receptor"), "domanda": t("Affianca il vetrino 2 (ER) al vetrino 1: cosa osservi?", "Place slide 2 (ER) next to slide 1: what do you see?")},
       {"nome": t("Conclusioni", "Conclusions"), "domanda": t("Quale conclusione è corretta?", "Which conclusion is correct?"), "singola": True}]
op = [
 {"testo": t("Nidi di cellule epiteliali grandi e atipiche, con nuclei pleomorfi e nucleoli evidenti", "Nests of large atypical epithelial cells, with pleomorphic nuclei and prominent nucleoli"),
  "corretta": True, "tipo": "secondario", "sezione": 0},
 {"testo": t("Al centro di molti nidi c'è materiale eosinofilo granulare con detriti nucleari (necrosi «comedo»)", "In the centre of many nests there is granular eosinophilic material with nuclear debris (comedo necrosis)"),
  "corretta": True, "tipo": "secondario", "sezione": 0,
  "nota": t("La necrosi centrale nei nidi è tipica delle lesioni di alto grado.", "Central necrosis in the nests is typical of high-grade lesions.")},
 {"testo": t("Linfociti nello stroma attorno ai nidi", "Lymphocytes in the stroma around the nests"), "corretta": True, "tipo": "secondario", "sezione": 0},
 {"testo": t("Cellule piccole e uniformi, con nuclei regolari e senza necrosi", "Small uniform cells, with regular nuclei and no necrosis"), "corretta": False, "tipo": "distrattore", "sezione": 0,
  "nota": t("Qui i nuclei sono grandi e pleomorfi e c'è necrosi: è una lesione di alto grado.", "Here the nuclei are large and pleomorphic and there is necrosis: it is a high-grade lesion.")},
 {"testo": t("Nelle cellule tumorali i nuclei sono blu: non c'è colorazione marrone", "In the tumour cells the nuclei are blue: there is no brown staining"),
  "corretta": True, "tipo": "secondario", "sezione": 1,
  "nota": t("Il recettore degli estrogeni si vede come colorazione marrone del nucleo; il blu è solo la controcolorazione.", "The oestrogen receptor shows as brown nuclear staining; the blue is only the counterstain.")},
 {"testo": t("I dotti e i lobuli normali nello stesso vetrino hanno nuclei marrone intenso", "Normal ducts and lobules on the same slide have intensely brown nuclei"),
  "corretta": True, "tipo": "secondario", "sezione": 1,
  "nota": t("L'epitelio mammario normale esprime il recettore: è un controllo positivo interno, che dimostra che la reazione ha funzionato.",
            "Normal breast epithelium expresses the receptor: it is an internal positive control, showing that the reaction worked.")},
 {"testo": t("La maggior parte dei nuclei tumorali è marrone intenso", "Most tumour nuclei are intensely brown"), "corretta": False, "tipo": "distrattore", "sezione": 1},
 {"testo": t("La colorazione marrone è nel citoplasma e nella membrana delle cellule tumorali", "The brown staining is in the cytoplasm and membrane of the tumour cells"), "corretta": False, "tipo": "distrattore", "sezione": 1,
  "nota": t("La colorazione di membrana è quella di HER2; il recettore degli estrogeni è nucleare.", "Membrane staining is that of HER2; the oestrogen receptor is nuclear.")},
 {"testo": t("Carcinoma mammario di alto grado negativo per il recettore degli estrogeni, con controllo interno positivo", "High-grade breast carcinoma negative for the oestrogen receptor, with a positive internal control"),
  "corretta": True, "tipo": "principale", "sezione": 2},
 {"testo": t("Carcinoma mammario positivo per il recettore degli estrogeni", "Oestrogen receptor-positive breast carcinoma"), "corretta": False, "tipo": "distrattore", "sezione": 2,
  "nota": t("I nuclei marroni sono quelli dell'epitelio normale, non del tumore.", "The brown nuclei belong to the normal epithelium, not to the tumour.")},
 {"testo": t("Colorazione non valutabile, da ripetere", "Stain not assessable, to be repeated"), "corretta": False, "tipo": "distrattore", "sezione": 2,
  "nota": t("Il controllo interno (epitelio normale) è fortemente positivo: la reazione è valida.", "The internal control (normal epithelium) is strongly positive: the reaction is valid.")},
 {"testo": t("Tumore triplo negativo: lo si può affermare da questi due vetrini", "Triple-negative tumour: this can be stated from these two slides"), "corretta": False, "tipo": "distrattore", "sezione": 2,
  "nota": t("Per dire «triplo negativo» servono anche il recettore del progesterone e HER2, che qui non ci sono.", "To say «triple negative» the progesterone receptor and HER2 are also needed, and they are not available here.")},
]
spieg = t(
 "Il recettore degli estrogeni (ER) è il primo marcatore che si valuta in ogni carcinoma mammario, perché indica se il tumore risponderà alla terapia ormonale. "
 "Si legge sui nuclei delle cellule tumorali: si stima la percentuale di nuclei marroni e l'intensità (le linee guida ASCO/CAP considerano positivo un tumore con almeno l'1% di nuclei colorati, e «a bassa espressione» quello tra 1 e 10%). "
 "Un risultato negativo vale solo se il controllo funziona: l'epitelio di dotti e lobuli normali esprime il recettore in modo eterogeneo e fa da controllo interno, come in questo vetrino, dove i lobuli normali sono marrone intenso e i nidi tumorali restano blu. "
 "L'ematossilina-eosina mostra una lesione di alto grado, con nuclei pleomorfi e necrosi centrale nei nidi: un aspetto frequente nei tumori ER negativi. "
 "Per definire il sottotipo (per esempio triplo negativo o HER2 positivo) servono anche il recettore del progesterone e HER2, che in questo caso non sono disponibili.\n"
 "Usa il pulsante «Affianca» del visualizzatore per vedere i due vetrini uno accanto all'altro.",
 "The oestrogen receptor (ER) is the first marker assessed in every breast carcinoma, because it indicates whether the tumour will respond to hormone therapy. "
 "It is read on the tumour cell nuclei: the percentage of brown nuclei and the intensity are estimated (the ASCO/CAP guidelines consider a tumour positive with at least 1% stained nuclei, and «low expressing» between 1 and 10%). "
 "A negative result is valid only if the control works: the epithelium of normal ducts and lobules expresses the receptor heterogeneously and acts as an internal control, as on this slide, where the normal lobules are intensely brown and the tumour nests stay blue. "
 "Haematoxylin-eosin shows a high-grade lesion, with pleomorphic nuclei and central necrosis in the nests: a frequent appearance in ER-negative tumours. "
 "To define the subtype (for example triple negative or HER2 positive) the progesterone receptor and HER2 are also needed, and they are not available in this case.\n"
 "Use the viewer's «Side by side» button to see the two slides next to each other.")
caso = {
 "titolo": t("Vetrini: ematossilina-eosina e recettore degli estrogeni di un tumore della mammella", "Slides: haematoxylin-eosin and oestrogen receptor of a breast tumour"),
 "titolo_interno": t("Carcinoma mammario di alto grado con necrosi comedo, ER negativo con controllo interno positivo (lobuli normali): due vetrini della stessa paziente (ACROBAT, paziente 47 del set di validazione)",
                     "High-grade breast carcinoma with comedo necrosis, ER negative with positive internal control (normal lobules): two slides from the same patient (ACROBAT, patient 47 of the validation set)"),
 "distretto": "Mammella", "quesito": "massa mammaria", "modalita": "Vetrini", "difficolta": "Intermedio",
 "anamnesi": t("Pezzo operatorio di un carcinoma mammario primitivo. Due vetrini dello stesso tumore: ematossilina-eosina e immunoistochimica per il recettore degli estrogeni, scansione a 10×. Età e dati clinici non sono forniti dalla fonte.",
               "Surgical specimen of a primary breast carcinoma. Two slides of the same tumour: haematoxylin-eosin and immunohistochemistry for the oestrogen receptor, scanned at 10×. Age and clinical data are not provided by the source."),
 "domanda": t("Confronta i due vetrini: cosa osservi e quale conclusione è corretta?", "Compare the two slides: what do you see and which conclusion is correct?"),
 "sezioni": sez, "opzioni": op, "spiegazione": spieg,
 "regola": t("ER si legge sui nuclei del tumore; prima di dire «negativo» cerca il controllo interno positivo nell'epitelio normale.",
             "ER is read on the tumour nuclei; before calling it «negative», look for the positive internal control in the normal epithelium."),
 "fonte": {"archivio": "ACROBAT (AutomatiC Registration Of Breast cAncer Tissue), Karolinska Institutet, tramite Swedish National Data Service", "collezione": "ACROBAT (set di validazione)", "soggetto": "47",
           "licenza": "CC BY 4.0", "licenza_url": "https://creativecommons.org/licenses/by/4.0/",
           "citazione": "Rantalainen M, Hartman J. ACROBAT – a multi-stain breast cancer histological whole-slide-image data set from routine diagnostics for computational pathology (2023), Karolinska Institutet, doi:10.48723/w728-p041; descritto in Weitz P. et al., Sci Data 10:562 (2023). Metadati di scansione tolti da radio-quiz.it (prepara_vetrino.py); tessere non modificate.",
           "url": "https://doi.org/10.48723/w728-p041"},
 "rassegna": [{"caso": "caso-tcia-186", "testo": t("Stesso tipo di confronto con il Ki-67 (un'altra paziente)", "Same kind of comparison with Ki-67 (another patient)")}],
 "zona_vetrino": {"i": 0, "r": [12600, 10100, 21200, 18300], "domanda": True,
                  "nota": t("Nidi tumorali di alto grado con necrosi centrale, nello stroma fibroso con linfociti",
                            "High-grade tumour nests with central necrosis, in the fibrous stroma with lymphocytes")},
 "localizza": True,
 "nota_docente": "Da controllare dal docente: la lettura del recettore degli estrogeni (tumore negativo, epitelio normale fortemente positivo) e la natura dei nidi con necrosi comedo (componente infiltrante o in situ di alto grado) sono una valutazione visiva di Claude, non un dato della fonte: serve un patologo.\n"
                 "Caso creato il 04/12/2026 dal dataset ACROBAT (Karolinska Institutet, CC BY 4.0), set di validazione, paziente 47: 47_HE_val.tif (23552×21504 px) e 47_ER_val.tif (45056×19712 px), Hamamatsu a 10× (circa 0,91 µm/px), scaricati dal file valid.zip con richieste parziali e preparati con strumenti/prepara_vetrino.py. "
                 "La fonte non fornisce età, istotipo, grado, PR né HER2: non sono stati inventati. Nel vetrino 2 la sezione è orientata in modo diverso rispetto al vetrino 1; sulla sinistra ci sono frammenti di tessuto di controllo. Zona del reperto sul vetrino 1: x 12600-21200, y 10100-18300.",
 "id": "caso-tcia-187", "visibile": True, "aggiornato": "2026-12-04 19:30",
}
json.dump(caso, open(os.path.join(C, 'caso.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# il caso 186 rimanda al 187
p = os.path.join(R, 'casi-free', 'caso-tcia-186', 'caso.json'); d = json.load(open(p, encoding='utf-8'))
t186 = t("Stesso tipo di confronto con il recettore degli estrogeni (un'altra paziente)", "Same kind of comparison with the oestrogen receptor (another patient)")
if not any(x.get('caso') == 'caso-tcia-187' for x in (d.get('rassegna') or [])):
    d['rassegna'] = (d.get('rassegna') or []) + [{"caso": "caso-tcia-187", "testo": t186}]
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
L = os.path.join(R, 'cloud/web/lingua/casi')
json.dump({k: v for k, v in IT_EN.items() if k != t186}, open(os.path.join(L, 'caso-tcia-187.json'), 'w', encoding='utf-8'), ensure_ascii=False)
q = os.path.join(L, 'caso-tcia-186.json'); tr = json.load(open(q, encoding='utf-8')); tr[t186] = IT_EN[t186]
json.dump(tr, open(q, 'w', encoding='utf-8'), ensure_ascii=False)
ti = os.path.join(L, '_titoli.json'); tt = json.load(open(ti, encoding='utf-8')); tt[caso['titolo']] = IT_EN[caso['titolo']]
json.dump(tt, open(ti, 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', len(IT_EN), 'testi')
