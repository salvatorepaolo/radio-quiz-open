# traduci_secondo.py (7/12/2026): traduzioni inglesi dei casi collegati primo/secondo livello
# (caso-scr-063…069 e caso-scr2-001…007, creati da secondo_livello.py). Traduce riga per riga con frasi fisse e modelli.
import os,json,glob,re
H='/Volumes/Caloggero'; CF=H+'/piattaforma-quiz/casi-free/'; L=H+'/piattaforma-quiz/cloud/web/lingua/casi/'
LATO={'destra':'right','sinistra':'left'}
ESITI={"Biopsia stereotassica: iperplasia duttale atipica (ADH), lesione ad alto rischio. È stata raccomandata l'asportazione chirurgica, ma la paziente non si è presentata. Nessun tumore nei 12 mesi successivi (controllo con tomosintesi e RM a un anno). Un secondo piccolo reperto di 0,4 cm nella stessa mammella si è risolto.":"Stereotactic biopsy: atypical ductal hyperplasia (ADH), a high-risk lesion. Surgical excision was recommended, but the patient did not return. No cancer in the following 12 months (follow-up with tomosynthesis and MRI at one year). A second small 0.4 cm finding in the same breast resolved.",
 "Carcinoma invasivo (biopsia percutanea e intervento chirurgico; diametro all'esame istologico 4,8 cm).":"Invasive carcinoma (percutaneous biopsy and surgery; diameter at histology 4.8 cm).",
 "Carcinoma invasivo (biopsia percutanea e intervento chirurgico; diametro all'esame istologico 2,5 cm).":"Invasive carcinoma (percutaneous biopsy and surgery; diameter at histology 2.5 cm).",
 "Lesione benigna alla biopsia percutanea; nessun tumore nei 12 mesi successivi.":"Benign lesion at percutaneous biopsy; no cancer in the following 12 months.",
 "Lesione benigna alla biopsia percutanea, poi asportata chirurgicamente (benigna); nessun tumore nei 12 mesi successivi.":"Benign lesion at percutaneous biopsy, then surgically excised (benign); no cancer in the following 12 months.",
 "Reperto classificato BI-RADS 3 (probabilmente benigno); nello studio è stata comunque eseguita una biopsia percutanea: lesione benigna. Nessun tumore nei 12 mesi successivi.":"Finding classified BI-RADS 3 (probably benign); in the study a percutaneous biopsy was performed anyway: benign lesion. No cancer in the following 12 months.",
 "Reperto BI-RADS 3 (probabilmente benigno): controllo a 6 mesi, risultato BI-RADS 2 (benigno). Nessun tumore nei 12 mesi successivi.":"BI-RADS 3 finding (probably benign): 6-month follow-up, result BI-RADS 2 (benign). No cancer in the following 12 months."}
F={**ESITI,
 "Lettura di primo livello: positivo, negativo o incerto? Se non è negativo, indica la mammella e il tipo di reperto.":"First-level reading: positive, negative or uncertain? If it is not negative, state the breast and the type of finding.",
 "Al primo livello si decide solo negativo o positivo (richiamo): confronta le due mammelle e richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.":"At the first level you only decide negative or positive (recall): compare the two breasts and recall what is seen in both views and is not clearly benign.",
 "Esito":"Outcome","Esito della lettura di primo livello":"Outcome of the first-level reading","Mammella":"Breast","Reperto":"Finding",
 "Se positivo o incerto: in quale mammella? Se l'esame è negativo scegli «Nessuna».":"If positive or uncertain: which breast? If the examination is negative choose “No breast”.",
 "Se positivo o incerto: che reperto hai visto? Se l'esame è negativo scegli «Nessun reperto».":"If positive or uncertain: what finding did you see? If the examination is negative choose “No finding”.",
 "Positivo: richiamo per approfondimento di secondo livello":"Positive: recall for second-level assessment",
 "Negativo: nessun reperto da approfondire, nuovo invito al prossimo round (2 anni)":"Negative: no finding needing work-up, new invitation at the next round (2 years)",
 "Incerto: reperto dubbio da discutere (terzo lettore o consenso)":"Uncertain: doubtful finding to be discussed (third reader or consensus)",
 "Mammella destra":"Right breast","Mammella sinistra":"Left breast","Entrambe le mammelle":"Both breasts","Nessuna mammella (esame negativo)":"No breast (negative examination)",
 "Nessun reperto da segnalare (esame negativo)":"No finding to report (negative examination)","Massa o asimmetria":"Mass or asymmetry","Microcalcificazioni":"Microcalcifications","Massa con microcalcificazioni":"Mass with microcalcifications","Distorsione architetturale":"Architectural distortion",
 "Reperto da approfondire al secondo livello: nello studio la donna è stata richiamata.":"Finding to be assessed at the second level: in the study the woman was recalled.",
 "Nello studio il reperto è stato richiamato e approfondito: un esito negativo l'avrebbe perso. Era un tumore: è un falso negativo, l'errore più grave del primo livello.":"In the study the finding was recalled and assessed: a negative outcome would have missed it. It was a cancer: this is a false negative, the most serious error at the first level.",
 "Nello studio il reperto è stato richiamato e approfondito: un esito negativo l'avrebbe perso.":"In the study the finding was recalled and assessed: a negative outcome would have missed it.",
 "«Incerto» rimanda la decisione: in un programma l'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche conta come richiamo; la risposta attesa era «positivo».":"“Uncertain” postpones the decision: in a programme the examination goes to discussion (third reader or consensus) and often becomes a recall. In the statistics it counts as a recall; the expected answer was “positive”.",
 "In una mammella densa un reperto si riconosce soprattutto confrontando le due mammelle nella stessa proiezione e cercando nelle due proiezioni la stessa alterazione, alla stessa distanza dal capezzolo.":"In a dense breast a finding is recognised mainly by comparing the two breasts in the same view and by looking for the same change in both views, at the same distance from the nipple.",
 "Questa donna ha anche il secondo livello: tomosintesi, RM con mezzo di contrasto, ecografia e biopsia.":"This woman also has the second level: tomosynthesis, contrast-enhanced MRI, ultrasound and biopsy.",
 "Il reperto è poi risultato benigno: molti richiami finiscono così, ed è il prezzo per non perdere i tumori. Per questo nelle statistiche della sessione le lesioni benigne contano nel tasso di richiamo ma non nella specificità.":"The finding then proved benign: many recalls end this way, and it is the price of not missing cancers. This is why in the session statistics benign lesions count in the recall rate but not in specificity.",
 "Approfondimento di secondo livello: che cosa mostrano tomosintesi e RM, serve l'ecografia mirata, quale categoria BI-RADS e quale condotta?":"Second-level assessment: what do tomosynthesis and MRI show, is targeted ultrasound needed, which BI-RADS category and what management?",
 "Al secondo livello si risponde alla domanda del richiamo: il reperto c'è? Che cos'è? Tomosintesi ed ecografia confermano e caratterizzano, la RM serve nei casi dubbi o per l'estensione, la biopsia decide i BI-RADS 4-5.":"The second level answers the question of the recall: is the finding real? What is it? Tomosynthesis and ultrasound confirm and characterise it, MRI is for doubtful cases or for extent, biopsy decides BI-RADS 4-5.",
 "Tomosintesi":"Tomosynthesis","Che cosa mostra la tomosintesi?":"What does tomosynthesis show?","Ecografia mirata":"Targeted ultrasound","Faresti l'ecografia mirata?":"Would you do targeted ultrasound?",
 "RM con mdc":"Contrast-enhanced MRI","Che cosa mostra la RM con mezzo di contrasto? (più risposte possibili)":"What does contrast-enhanced MRI show? (more than one answer possible)",
 "BI-RADS":"BI-RADS","Categoria BI-RADS v2025 dopo gli approfondimenti":"BI-RADS v2025 category after the assessment","Condotta":"Management","Che cosa fai?":"What do you do?",
 "Il reperto non si conferma: era sovrapposizione di tessuto, ritorno allo screening":"The finding is not confirmed: it was tissue overlap, return to screening",
 "Il reperto è nella mammella destra":"The finding is in the right breast","Il reperto è nella mammella sinistra":"The finding is in the left breast",
 "Sì: ecografia mirata sulla sede del reperto, per caratterizzarlo e, se serve, guidare la biopsia":"Yes: targeted ultrasound of the finding site, to characterise it and, if needed, guide the biopsy",
 "No: per microcalcificazioni l'ecografia di solito non aggiunge informazioni; si decide su mammografia e tomosintesi (controllo o biopsia stereotassica)":"No: for microcalcifications ultrasound usually adds no information; the decision rests on mammography and tomosynthesis (follow-up or stereotactic biopsy)",
 "Massa con enhancement nella sede del reperto":"Enhancing mass at the finding site","Enhancement non massa esteso nella stessa mammella":"Extensive non-mass enhancement in the same breast",
 "Seconda lesione sospetta nella stessa mammella":"Second suspicious lesion in the same breast","Nessun enhancement sospetto":"No suspicious enhancement",
 "BI-RADS 2: benigno":"BI-RADS 2: benign","BI-RADS 3: probabilmente benigno (≤ 2% di malignità)":"BI-RADS 3: probably benign (≤ 2% malignancy)",
 "BI-RADS 4: sospetto (> 2% e < 95%)":"BI-RADS 4: suspicious (> 2% and < 95%)","BI-RADS 5: altamente suggestivo di malignità (≥ 95%)":"BI-RADS 5: highly suggestive of malignancy (≥ 95%)",
 "Agobiopsia percutanea, sotto la guida (ecografica, stereotassica o RM) che mostra meglio il reperto":"Percutaneous needle biopsy, under the guidance (ultrasound, stereotactic or MRI) that best shows the finding",
 "Controllo ravvicinato a 6 mesi (BI-RADS 3)":"Short-interval follow-up at 6 months (BI-RADS 3)","Ritorno al programma di screening: nuovo invito tra 2 anni":"Return to the screening programme: new invitation in 2 years",
 "Negli strati della tomosintesi il reperto resta: non si scompone come farebbe una sovrapposizione.":"In the tomosynthesis slices the finding persists: it does not break up as an overlap would.",
 "Il reperto richiamato è nella mammella sinistra.":"The recalled finding is in the left breast.","Il reperto richiamato è nella mammella destra.":"The recalled finding is in the right breast.",
 "Qui il reperto non è (solo) di calcificazioni: l'ecografia mirata serve.":"Here the finding is not (only) calcifications: targeted ultrasound is needed.",
 "Nessuna area di enhancement non massa da segnalare.":"No area of non-mass enhancement to report.","Seconda massa di circa 1 cm a ore 12, BI-RADS 5.":"Second mass of about 1 cm at 12 o'clock, BI-RADS 5.",
 "La RM mostra enhancement sospetti: non è negativa.":"MRI shows suspicious enhancement: it is not negative.","Nessuna seconda lesione sospetta.":"No second suspicious lesion.",
 "Area di enhancement non massa di circa 3,8 cm, poi risultata maligna alla biopsia sotto guida RM.":"Area of non-mass enhancement of about 3.8 cm, later malignant at MRI-guided biopsy.",
 "Nello studio è stata eseguita la biopsia.":"In the study a biopsy was performed.","Per un BI-RADS 4-5 serve la diagnosi istologica.":"A BI-RADS 4-5 needs a histological diagnosis.",
 "Per un BI-RADS 3 la condotta è il controllo ravvicinato, non la biopsia.":"For a BI-RADS 3 the management is short-interval follow-up, not biopsy.",
 "Per un BI-RADS 3 la condotta indicata è il controllo a 6 mesi. Nello studio è stata comunque eseguita una biopsia (benigna): succede quando la paziente la preferisce o il reperto non si può seguire bene.":"For a BI-RADS 3 the indicated management is 6-month follow-up. In the study a biopsy was performed anyway (benign): this happens when the patient prefers it or the finding cannot be followed well.",
 "Nello studio non è stata eseguita la biopsia: controllo a 6 mesi.":"In the study no biopsy was performed: 6-month follow-up.",
 "Per le microcalcificazioni contano morfologia e distribuzione su mammografia e tomosintesi; la biopsia, se serve, è stereotassica.":"For microcalcifications what matters is morphology and distribution on mammography and tomosynthesis; biopsy, if needed, is stereotactic.",
 "Secondo livello di una donna richiamata dallo screening per un reperto della mammella sinistra. Il percorso: mammografia con proiezioni aggiuntive e tomosintesi per confermare e localizzare il reperto, ecografia mirata per caratterizzarlo, RM con mezzo di contrasto nei casi dubbi o per valutare l'estensione, biopsia percutanea se resta sospetto (BI-RADS 4-5).":"Second level of a woman recalled from screening for a finding in the left breast. The pathway: mammography with additional views and tomosynthesis to confirm and locate the finding, targeted ultrasound to characterise it, contrast-enhanced MRI in doubtful cases or to assess extent, percutaneous biopsy if it remains suspicious (BI-RADS 4-5).",
 "Un carcinoma va poi discusso nel gruppo multidisciplinare della Breast Unit (chirurgo, oncologo, radioterapista, patologo): la RM aiuta a pianificare l'intervento.":"A carcinoma is then discussed by the Breast Unit multidisciplinary team (surgeon, oncologist, radiation oncologist, pathologist): MRI helps plan surgery.",
 "Un esito benigno concordante con l'imaging chiude l'approfondimento: la donna torna al programma di screening; un risultato discordante (imaging sospetto, istologia benigna) si ripete o si asporta.":"A benign result concordant with imaging closes the assessment: the woman returns to the screening programme; a discordant result (suspicious imaging, benign histology) is repeated or excised.",
 "La RM mostra anche una seconda massa di circa 1 cm a ore 12 della stessa mammella, BI-RADS 5: la RM serve a stadiare l'estensione (multifocalità) prima dell'intervento.":"MRI also shows a second mass of about 1 cm at 12 o'clock in the same breast, BI-RADS 5: MRI is used to stage extent (multifocality) before surgery.",
 "La RM mostra, oltre alla massa, un'area di enhancement non massa di circa 3,8 cm (ore 10), biopsiata sotto guida RM: anche questa maligna. La malattia è più estesa di quanto appariva in mammografia e in tomosintesi.":"Besides the mass, MRI shows an area of non-mass enhancement of about 3.8 cm (10 o'clock), biopsied under MRI guidance: this too was malignant. The disease is more extensive than it appeared on mammography and tomosynthesis.",
 "La RM non mostra enhancement sospetti (BI-RADS 1): una RM negativa non annulla un reperto BI-RADS 4 in mammografia o tomosintesi, che va comunque biopsiato.":"MRI shows no suspicious enhancement (BI-RADS 1): a negative MRI does not cancel a BI-RADS 4 finding on mammography or tomosynthesis, which must still be biopsied.",
 "La RM non mostra enhancement sospetti nella sede (BI-RADS 2, con enhancement di fondo marcato).":"MRI shows no suspicious enhancement at the site (BI-RADS 2, with marked background enhancement).",
 "La RM non mostra enhancement sospetti (BI-RADS 2).":"MRI shows no suspicious enhancement (BI-RADS 2).","La RM non mostra enhancement sospetti (BI-RADS 1).":"MRI shows no suspicious enhancement (BI-RADS 1).",
# 7/12: guida della biopsia, caso 008 (distorsione, ADH)
 "Agobiopsia percutanea (biopsia con ago): la guida è nella domanda successiva":"Percutaneous needle biopsy: the guidance is in the next question",
 "Guida della biopsia":"Biopsy guidance","Se fai la biopsia: con quale guida? (più risposte possibili; se non la fai, «Nessuna»)":"If you do the biopsy: with which guidance? (more than one answer possible; if you do not do it, “None”)",
 "Ecografica: il reperto si ritrova all'ecografia mirata (biopsia con ago tranciante)":"Ultrasound: the finding is seen at targeted ultrasound (core needle biopsy)",
 "Stereotassica o guidata dalla tomosintesi, di solito vacuum-assistita: il reperto si vede solo in mammografia o tomosintesi":"Stereotactic or tomosynthesis-guided, usually vacuum-assisted: the finding is seen only on mammography or tomosynthesis",
 "Guidata dalla RM: il reperto si vede solo in RM":"MRI-guided: the finding is seen only on MRI","Nessuna: ora la biopsia non è indicata":"None: biopsy is not indicated now",
 "Nello studio la biopsia è stata fatta con questa guida.":"In the study the biopsy was done with this guidance.",
 "Per una massa che si ritrova all'ecografia la guida ecografica è la più semplice: senza radiazioni, in tempo reale, senza compressione.":"For a mass that is seen at ultrasound, ultrasound guidance is the simplest: no radiation, real time, no compression.",
 "È la guida delle microcalcificazioni e delle distorsioni che l'ecografia non ritrova; con le calcificazioni si fa la radiografia dei frustoli per vedere che le calcificazioni siano state prese.":"It is the guidance for microcalcifications and for distortions that ultrasound does not find; with calcifications the cores are X-rayed to check that the calcifications have been sampled.",
 "Per un reperto visto solo in RM si cerca prima con l'ecografia mirata («second look»); se non si ritrova, la biopsia si fa sotto guida RM.":"For a finding seen only on MRI one first looks with targeted ultrasound (“second look”); if it is not found, the biopsy is done under MRI guidance.",
 "Qui la biopsia non è indicata ora.":"Here biopsy is not indicated now.","Nello studio è stata comunque fatta sotto guida ecografica.":"In the study it was nevertheless done under ultrasound guidance.",
 "Il reperto non si è ritrovato o non è stato cercato all'ecografia: la guida ecografica non era la via.":"The finding was not found or not looked for at ultrasound: ultrasound guidance was not the way.",
 "Il reperto si ritrova con l'ecografia o con la RM: la stereotassi non serve.":"The finding is seen with ultrasound or MRI: stereotaxis is not needed.",
 "Il reperto si vede in mammografia, in tomosintesi o in ecografia: la guida RM, più lunga e costosa, non serve.":"The finding is seen on mammography, tomosynthesis or ultrasound: MRI guidance, longer and more costly, is not needed.",
 "Nello studio la biopsia di questo reperto è stata fatta sotto guida RM: l'ecografia mirata non l'aveva ritrovato con certezza.":"In the study the biopsy of this finding was done under MRI guidance: targeted ultrasound had not found it with certainty.",
 "Un'alternativa, se il reperto si vede bene in tomosintesi, è la biopsia guidata dalla tomosintesi.":"An alternative, if the finding is well seen on tomosynthesis, is tomosynthesis-guided biopsy.",
 "BI-RADS 3: controllo ravvicinato, non biopsia.":"BI-RADS 3: short-interval follow-up, not biopsy.","Nello studio la biopsia è stata comunque fatta (guida ecografica, esito benigno).":"In the study the biopsy was nevertheless done (ultrasound guidance, benign result).",
 "Per un BI-RADS 4-5 serve la biopsia.":"A BI-RADS 4-5 needs a biopsy.",
 "Approfondimento di secondo livello: che cosa mostrano tomosintesi e RM, serve l'ecografia mirata, quale categoria BI-RADS, quale condotta e con quale guida si fa la biopsia?":"Second-level assessment: what do tomosynthesis and MRI show, is targeted ultrasound needed, which BI-RADS category, which management and with which guidance is the biopsy done?",
 "Al secondo livello si risponde alla domanda del richiamo: il reperto c'è? Che cos'è? Tomosintesi ed ecografia confermano e caratterizzano, la RM serve nei casi dubbi o per l'estensione, la biopsia decide i BI-RADS 4-5, con la guida che mostra meglio il reperto (ecografia per le masse, stereotassi o tomosintesi per calcificazioni e distorsioni, RM per i reperti visti solo in RM).":"The second level answers the question of the recall: is the finding real? What is it? Tomosynthesis and ultrasound confirm and characterise, MRI is for doubtful cases or for extent, biopsy decides BI-RADS 4-5, with the guidance that best shows the finding (ultrasound for masses, stereotaxis or tomosynthesis for calcifications and distortions, MRI for findings seen only on MRI).",
 "Dopo la biopsia":"After the biopsy","La biopsia stereotassica dà iperplasia duttale atipica (ADH). Che cosa fai?":"The stereotactic biopsy shows atypical ductal hyperplasia (ADH). What do you do?",
 "Asportazione chirurgica della sede, dopo localizzazione: l'ADH alla biopsia con ago può accompagnarsi a un carcinoma non campionato":"Surgical excision of the site, after localisation: ADH at needle biopsy may accompany a carcinoma that was not sampled",
 "Nello studio è stata raccomandata la biopsia chirurgica (la paziente non si è presentata).":"In the study surgical biopsy was recommended (the patient did not return).",
 "L'ADH è una lesione ad alto rischio (B3): all'intervento si trova un carcinoma in situ o invasivo in una parte non piccola dei casi (circa 1 su 5 nelle casistiche, meno dopo biopsia vacuum-assistita ampia).":"ADH is a high-risk lesion (B3): at surgery an in situ or invasive carcinoma is found in a not small share of cases (about 1 in 5 in published series, fewer after extensive vacuum-assisted biopsy).",
 "In casi selezionati, con il reperto asportato del tutto, alcune linee guida accettano la sorveglianza: si decide nel gruppo multidisciplinare.":"In selected cases, with the finding completely removed, some guidelines accept surveillance: the decision is made by the multidisciplinary team.",
 "Ritorno al programma di screening: la biopsia non ha trovato un tumore":"Return to the screening programme: the biopsy did not find a cancer",
 "L'ADH non chiude l'approfondimento: è una lesione ad alto rischio che può accompagnarsi a un carcinoma.":"ADH does not close the assessment: it is a high-risk lesion that may accompany a carcinoma.",
 "Controllo con mammografia a 6 mesi":"Mammography follow-up at 6 months","Il controllo ravvicinato è per i BI-RADS 3; per un'ADH alla biopsia la condotta abituale è l'asportazione.":"Short-interval follow-up is for BI-RADS 3; for ADH at biopsy the usual management is excision.",
 "Mastectomia":"Mastectomy","Eccessiva: l'ADH non è un carcinoma; si asporta solo la sede del reperto.":"Excessive: ADH is not a carcinoma; only the site of the finding is removed.",
 "La RM non mostra enhancement (BI-RADS 1): una RM negativa non annulla una distorsione BI-RADS 4 in tomosintesi, che va comunque biopsiata.":"MRI shows no enhancement (BI-RADS 1): a negative MRI does not cancel a BI-RADS 4 distortion on tomosynthesis, which must be biopsied anyway.",
}
for it,en in list(F.items()):
    if 'mammella sinistra. Il percorso' in it: F[it.replace('sinistra','destra')]=en.replace('left breast','right breast')
# 7/12: righe della revisione radiologica (revisione_l2_note.json, scritte da sistema_l2.py)
REV=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'revisione_l2_note.json')))
for _v in REV['anamnesi'].values(): F[_v[0]]=_v[1]
TIPO={'massa':'mass','microcalcificazioni raggruppate':'grouped microcalcifications','distorsione architetturale':'architectural distortion'}
ART={'massa':'a ','distorsione architetturale':'an '}
def n(x): return x.replace(',','.')
def ore(x): return f" at {x} o'clock" if x else ''
R=[(r"Screening: donna di (\d+) anni",lambda m:f"Screening: {m[1]}-year-old woman"),
 (r"Screening: carcinoma della mammella (\w+) \((EA1141 [^)]+)\), con secondo livello",lambda m:f"Screening: carcinoma of the {LATO[m[1]]} breast ({m[2]}), with second level"),
 (r"Screening: reperto della mammella (\w+) richiamato, poi benigno \((EA1141 [^)]+)\), con secondo livello",lambda m:f"Screening: recalled finding of the {LATO[m[1]]} breast, then benign ({m[2]}), with second level"),
 (r"Donna di (\d+) anni invitata al programma di screening mammografico\. Mammografia bilaterale in 4 proiezioni \(RCC, LCC, RMLO, LMLO\)\. Nessun esame precedente per il confronto\.",lambda m:f"{m[1]}-year-old woman invited to the breast screening programme. Bilateral mammography in 4 views (RCC, LCC, RMLO, LMLO). No previous examination for comparison."),
 (r"Nella mammella (\w+) c'è un carcinoma invasivo, confermato con la biopsia e con l'intervento \(studio EA1141\)\. Al primo livello la risposta giusta è «positivo»: la natura del reperto si chiarisce al secondo livello\.",lambda m:f"In the {LATO[m[1]]} breast there is an invasive carcinoma, confirmed by biopsy and surgery (EA1141 study). At the first level the right answer is “positive”: the nature of the finding is clarified at the second level."),
 (r"Nello studio EA1141 questa donna è stata richiamata per un reperto della mammella (\w+) \((massa o asimmetria|microcalcificazioni|distorsione architetturale), circa ([\d,]+) cm\), classificato BI-RADS (\d) agli approfondimenti\. Il richiamo era appropriato: al primo livello la risposta attesa è «positivo»\.",
  lambda m:f"In the EA1141 study this woman was recalled for a finding in the {LATO[m[1]]} breast ({'mass or asymmetry' if m[2].startswith('massa') else 'architectural distortion' if m[2].startswith('distorsione') else 'microcalcifications'}, about {n(m[3])} cm), classified BI-RADS {m[4]} at assessment. The recall was appropriate: at the first level the expected answer is “positive”."),
 (r"Mammella (\w+), ore (\d+)",lambda m:f"{LATO[m[1]].capitalize()} breast, {m[2]} o'clock"),
 (r"Secondo livello: donna di (\d+) anni richiamata dallo screening",lambda m:f"Second level: {m[1]}-year-old woman recalled from screening"),
 (r"Secondo livello screening: (carcinoma invasivo|reperto benigno) della mammella (\w+) \((EA1141 [^)]+)\)",lambda m:f"Screening second level: {'invasive carcinoma' if m[1].startswith('carc') else 'benign finding'} of the {LATO[m[2]]} breast ({m[3]})"),
 (r"Donna di (\d+) anni richiamata dal programma di screening per un reperto della mammella (\w+) \(primo livello positivo\)\. Mammelle (eterogeneamente dense \(ACR C\)|estremamente dense \(ACR D\))\. Esami del secondo livello: la mammografia del primo livello(?:, le proiezioni aggiuntive \((.+?)\))?, la tomosintesi della mammella \w+ \(CC e MLO(, più la CC con compressione mirata)?, strati di 2 mm\) e la RM con mezzo di contrasto\. L'ecografia mirata non ha immagini nei dati pubblici: si decide se farla\.",
  lambda m:f"{m[1]}-year-old woman recalled from the screening programme for a finding in the {LATO[m[2]]} breast (positive first level). {'Heterogeneously dense breasts (ACR C)' if 'ACR C' in m[3] else 'Extremely dense breasts (ACR D)'}. Second-level examinations: the first-level mammography{', the additional views ('+m[4].replace('ingrandimento (fattore 1,8)','magnification (factor 1.8)')+')' if m[4] else ''}, tomosynthesis of the {LATO[m[2]]} breast (CC and MLO{', plus the spot-compression CC' if m[5] else ''}, 2 mm slices) and contrast-enhanced MRI. Targeted ultrasound has no images in the public data: you decide whether to do it."),
 (r"Qui la tomosintesi conferma (?:le |una )(massa|microcalcificazioni raggruppate|distorsione architetturale) di circa ([\d,]+) cm(?:, a ore (\d+))?, BI-RADS (\d)\.(?: (.+))?",lambda m:f"Here tomosynthesis confirms {ART.get(m[1],'')}{TIPO[m[1]]} of about {n(m[2])} cm{ore(m[3])}, BI-RADS {m[4]}."+(' '+F[m[5].strip()] if m[5] and m[5].strip() else '')),
 (r"La tomosintesi conferma un reperto reale nella mammella (\w+)(?:, a ore (\d+))?: (massa|microcalcificazioni raggruppate|distorsione architetturale) di circa ([\d,]+) cm",lambda m:f"Tomosynthesis confirms a real finding in the {LATO[m[1]]} breast{ore(m[2])}: {TIPO[m[3]]} of about {n(m[4])} cm"),
 (r"Il reperto si ritrova negli strati della tomosintesi \(CC e MLO\): non è sovrapposizione di tessuto\. Nello studio: (massa|microcalcificazioni raggruppate|distorsione architetturale), ([\d,]+) cm, BI-RADS (\d)\.",lambda m:f"The finding is seen in the tomosynthesis slices (CC and MLO): it is not tissue overlap. In the study: {TIPO[m[1]]}, {n(m[2])} cm, BI-RADS {m[3]}."),
 (r"(Per una distorsione l'ecografia mirata cerca un corrispettivo \(una massa o un'area ipoecogena\): se c'è, la biopsia si fa sotto guida ecografica; se non c'è, con la stereotassi o la tomosintesi\. |Per una massa o un'asimmetria l'ecografia mirata è il passo successivo: distingue una cisti da una lesione solida e permette la biopsia sotto guida ecografica\. |Per le sole microcalcificazioni l'ecografia di solito non aiuta\. )Nello studio l'ecografia mirata (è stata eseguita|non è registrata)\. Le immagini ecografiche di questa donna non sono nei dati pubblici\.",
  lambda m:("For a distortion targeted ultrasound looks for a correlate (a mass or a hypoechoic area): if there is one, the biopsy is done under ultrasound guidance; if not, with stereotaxis or tomosynthesis. " if m[1].startswith('Per una distorsione') else "For a mass or an asymmetry targeted ultrasound is the next step: it distinguishes a cyst from a solid lesion and allows ultrasound-guided biopsy. " if m[1].startswith('Per una') else "For microcalcifications alone ultrasound usually does not help. ")+("In the study targeted ultrasound was performed." if m[2].startswith('è') else "In the study targeted ultrasound is not recorded.")+" The ultrasound images of this woman are not in the public data."),
 (r"La RM con mezzo di contrasto mostra una massa che si impregna nella sede del reperto(?:, circa ([\d,]+) cm)?; RM BI-RADS (\d)\.",lambda m:f"Contrast-enhanced MRI shows an enhancing mass at the finding site{', about '+n(m[1])+' cm' if m[1] else ''}; MRI BI-RADS {m[2]}."),
 (r"Nella sede del reperto la RM non mostra una massa che si impregna \(RM BI-RADS (\d)\)\.",lambda m:f"At the finding site MRI shows no enhancing mass (MRI BI-RADS {m[1]})."),
 (r"RM BI-RADS (\d): nessun enhancement sospetto\.",lambda m:f"MRI BI-RADS {m[1]}: no suspicious enhancement."),
 (r"Nello studio il reperto è stato classificato BI-RADS (\d) dopo gli approfondimenti\.",lambda m:f"In the study the finding was classified BI-RADS {m[1]} after assessment."),
 (r"Esito: (.+)",lambda m:"Outcome: "+F[m[1]]),
]
def riga(s):
    s=s.strip()
    if s in F: return F[s]
    for p,f in R:
        m=re.fullmatch(p,s)
        if m: return f(m)
    # frasi composte (riga con più frasi note)
    parti=re.split(r'(?<=\.) (?=[A-ZÈ«])',s)
    if len(parti)>1:
        try: return ' '.join(riga(p) for p in parti)
        except KeyError: pass
    raise KeyError(s)
def tr(s): return '\n'.join(riga(x) for x in s.split('\n'))
def nota(s):
    e=s
    e=re.sub(r"Caso creato da Claude il 7/12/2026 \(primo livello collegato al secondo livello (\S+)\)\.",r"Case created by Claude on 7/12/2026 (first level linked to the second level \1).",e)
    e=re.sub(r"Caso creato da Claude il 7/12/2026: secondo livello della donna del caso (\S+)\.",r"Case created by Claude on 7/12/2026: second level of the woman in case \1.",e)
    e=e.replace("NON ancora rivisto da un medico.","NOT yet reviewed by a doctor.")
    e=re.sub(r"densità ([CD]), richiamo per reperto della mammella (\w+)",lambda m:f"density {m[1]}, recall for a finding in the {LATO[m[2]]} breast",e)
    e=e.replace("Dati EA1141","EA1141 data").replace("(tabelle dello studio)","(study tables)")
    e=re.sub(r"reperto mammella (\w+)",lambda m:f"finding {LATO[m[1]]} breast",e)
    e=re.sub(r", ore (\d+)",r", \1 o'clock",e)
    e=e.replace("alla tomosintesi","on tomosynthesis").replace("RM BI-RADS","MRI BI-RADS").replace("ecografia mirata non registrata","targeted ultrasound not recorded").replace("ecografia mirata eseguita","targeted ultrasound performed")
    for it,en in ESITI.items(): e=e.replace(it,en)
    e=e.replace("esito:","outcome:").replace("Serie:","Series:").replace("mammografia 2D (primo livello)","2D mammography (first level)").replace("tomosintesi (strati 2 mm)","tomosynthesis (2 mm slices)").replace("proiezione aggiuntiva (esame diagnostico)","additional view (diagnostic examination)")
    for _v in REV['nota'].values(): e=e.replace(_v[0],_v[1])
    e=e.replace("sottrazione (post − pre)","subtraction (post − pre)")
    e=e.replace("RM · ","MRI · ").replace("pre-contrasto","pre-contrast").replace("post-contrasto","post-contrast").replace("fase ","phase ")
    e=e.replace("DA CONTROLLARE: sede del reperto negli strati della tomosintesi e nella RM (non segnata), tipo di reperto RM.","TO BE CHECKED: finding location in the tomosynthesis slices and on MRI (not marked), MRI finding type.")
    e=e.replace("Codici senza dizionario non usati (guida della biopsia, istotipo, recettori).","Codes without a dictionary not used (biopsy guidance, histotype, receptors).")
    e=e.replace("Guida della biopsia dai codici dello studio senza dizionario (1 ecografica, 2 stereotassica, 5 RM: ricostruiti dai dati, da confermare); istotipo e recettori non usati.","Biopsy guidance from the study codes without a dictionary (1 ultrasound, 2 stereotactic, 5 MRI: reconstructed from the data, to be confirmed); histotype and receptors not used.")
    e=e.replace("ingrandimento (fattore 1,8) (esame diagnostico)","magnification (factor 1.8) (diagnostic examination)").replace("tomosintesi con compressione mirata (strati 2 mm)","spot-compression tomosynthesis (2 mm slices)")
    e=e.replace("Tipo di reperto in 2D dedotto dalle tabelle dello studio e dalle immagini: DA CONTROLLARE.","2D finding type deduced from the study tables and the images: TO BE CHECKED.")
    e=e.replace("Stessa fonte e stesso apparecchio dei normali EA1141 (non dipende più dall'apparecchio).","Same source and same equipment as the EA1141 normals (no longer depends on the equipment).")
    return e
TIT=json.load(open(L+'_titoli.json'))
for f in sorted(glob.glob(CF+'caso-scr-06[3-9]/caso.json')+glob.glob(CF+'caso-scr-070/caso.json')+glob.glob(CF+'caso-scr2-*/caso.json')):
    c=json.load(open(f))
    sedi=[l['sede'] for l in c.get('screening',{}).get('lesioni',[]) if l.get('sede')]
    testi=[c['titolo'],c['titolo_interno'],c['anamnesi'],c['domanda'],c['spiegazione'],c.get('regola',''),c.get('esito_clinico',{}).get('testo','')]+([c['vista']['nota']] if c.get('vista',{}).get('nota') else [])+sedi+[z[k] for z in c['sezioni'] for k in ('nome','domanda')]+[o['testo'] for o in c['opzioni']]+[o.get('nota','') for o in c['opzioni']]
    d={t:tr(t) for t in dict.fromkeys(testi) if t}
    if c.get('nota_docente'):
        en=nota(c['nota_docente']); d[c['nota_docente']]=en
        if re.search(r"\b(della|nella|alla|dello|reperto|mammella)\b",en): print('ATTENZIONE nota',c['id'],en)
    TIT[c['titolo']]=d[c['titolo']]
    json.dump(d,open(L+c['id']+'.json','w'),ensure_ascii=False)
open(L+'_titoli.json','w').write(json.dumps(TIT,ensure_ascii=False))
print('ok')
