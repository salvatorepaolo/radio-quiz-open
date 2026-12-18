# caso_sirm_007.py (17/12/2026 sera): «inserisci una domanda sui rischi dell'AI con un caso pratico» (utente). Caso della
# sezione SIRM: mammografia con un carcinoma evidente (CMMD D2-0365 no: paziente nuova D2-0373, TCIA CC BY 4.0, Luminal B)
# e un risultato dell'IA SBAGLIATO (scenario didattico dichiarato: nessun software reale è stato usato) per far ragionare
# su automation bias, responsabilità del radiologo, segnalazione dell'errore e uso dei dati. Riferimenti SIRM sull'IA.
# Immagini: PZ=D2-0373 CID=caso-sirm-007 ETA=59 sirm_immagini_mammo.py
import json, datetime
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-sirm-007'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': True, 'sirm': True, 'aggiornato': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
 'titolo': "Mammografia: l'IA dice «negativo». E tu?", 'distretto': 'Mammella', 'modalita': 'Mammografia', 'difficolta': 'Intermedio',
 'titolo_interno': "SIRM · rischi dell'intelligenza artificiale: massa irregolare della mammella sinistra non segnalata dall'IA (scenario didattico), automation bias e responsabilità del radiologo (CMMD D2-0365→D2-0373)",
 'quesito': "rischi dell'intelligenza artificiale in radiologia: caso pratico",
 'anamnesi': "Donna di 59 anni, mammografia bilaterale. Nel reparto è in uso un software di intelligenza artificiale con marcatura CE come supporto alla lettura. "
   "Per questo esame il software riporta: «punteggio di sospetto 2 su 10, nessuna lesione da segnalare, BI-RADS 1-2 suggerito». È lunedì mattina, la lista è lunga e il collega propone: «l'IA dice negativo, firmiamo e andiamo avanti». "
   "Scenario didattico: il risultato dell'IA è inventato per l'esercizio; nessun software reale è stato usato su queste immagini.",
 'domanda': "Leggi le immagini da solo, poi decidi cosa fare del risultato dell'IA e quali rischi corre chi si fida senza controllare.",
 'sezioni': [{'nome': 'Immagini', 'domanda': 'Che cosa vedi nelle immagini?'},
             {'nome': 'Conclusione', 'domanda': "Che cosa fai del risultato dell'IA?", 'singola': True},
             {'nome': 'Rischi', 'domanda': "Quali affermazioni sui rischi dell'IA sono corrette?"}],
 'opzioni': [
  o("Mammella sinistra: massa irregolare ad alta densità di circa 2 cm, visibile in CC e in MLO, sospetta (BI-RADS 4C-5)", True, 'principale', 0, "LCC nella parte bassa della mammella, LMLO poco sopra il livello del capezzolo: la massa si ritrova nelle due proiezioni e non ha un corrispondente nella mammella destra. È un reperto che l'IA non ha segnalato."),
  o("Esame negativo, come dice l'IA: tessuto ghiandolare normale", False, 'distrattore', 0, "La massa è evidente nelle due proiezioni: accettare il «negativo» dell'IA senza guardare sarebbe un falso negativo."),
  o("Microcalcificazioni a distribuzione segmentaria nella mammella destra", False, 'distrattore', 0, "La mammella destra non ha reperti sospetti."),
  o("Prevale la mia lettura: referto con la massa e BI-RADS 4C-5, ecografia mirata e biopsia; scrivo che l'IA non l'ha segnalata e segnalo l'errore al responsabile del software e al produttore (vigilanza sui dispositivi medici)", True, 'principale', 1, "Il radiologo resta responsabile della diagnosi anche quando usa l'IA (documento SIRM 2020). Un errore del software va documentato e segnalato: serve a correggere il prodotto e a proteggere le prossime pazienti. Per i dispositivi medici la segnalazione degli incidenti al fabbricante e alle autorità è prevista dal regolamento europeo."),
  o("Firmo come BI-RADS 2: il software è certificato CE, quindi se sbaglia la responsabilità è del produttore", False, 'distrattore', 1, "La marcatura CE dice che il prodotto rispetta i requisiti, non che non sbagli. La firma sul referto è del radiologo, e con essa la responsabilità della diagnosi."),
  o("Metto BI-RADS 3 e un controllo a 6 mesi, una via di mezzo tra me e l'IA", False, 'distrattore', 1, "Il compromesso non è una categoria: una massa irregolare sospetta non è «probabilmente benigna». Il controllo a 6 mesi ritarderebbe la diagnosi di un carcinoma."),
  o("Chiedo all'IA di rianalizzare l'esame finché non segnala la lesione", False, 'distrattore', 1, "Ripetere l'analisi non cambia la decisione clinica, che spetta al radiologo; il caso va refertato sulle immagini e l'errore va segnalato."),
  o("Automation bias: un suggerimento sbagliato dell'IA peggiora anche i radiologi esperti; in uno studio sulla mammografia l'accuratezza dei più esperti è scesa dall'82% al 45,5% quando l'IA proponeva una categoria BI-RADS errata", True, 'secondario', 2, "Dratsch et al., Radiology 2023. Il rimedio è leggere prima da soli e guardare l'IA dopo, sapere che l'IA può sbagliare e sentirsi responsabili della propria decisione."),
  o("Il radiologo resta responsabile della diagnosi e deve conoscere come funziona lo strumento, i suoi limiti e su che popolazione è stato addestrato", True, 'secondario', 2, "Documento SIRM sull'IA (Neri et al., Radiol Med 2020): l'IA è uno strumento sotto il controllo del medico, che deve essere formato a usarlo. Un algoritmo addestrato su apparecchi o popolazioni diverse può funzionare peggio nel proprio reparto."),
  o("Caricare le immagini o il referto in un chatbot pubblico per avere un secondo parere è un rischio per la riservatezza dei dati della paziente", True, 'secondario', 2, "Le immagini e i dati sanitari non si inviano a servizi esterni non autorizzati dall'azienda: è un trattamento di dati sanitari che deve rispettare il GDPR e le regole della struttura."),
  o("Se l'IA ha un'accuratezza dichiarata del 95%, nei casi in cui dice «negativo» si può non guardare le immagini", False, 'distrattore', 2, "Anche un'accuratezza alta lascia falsi negativi, e su migliaia di esami sono molti. Un supporto alla lettura non sostituisce la lettura."),
  o("L'IA non può sbagliare su una massa evidente: se dice negativo, la massa è un artefatto", False, 'distrattore', 2, "Gli algoritmi sbagliano anche su reperti evidenti (immagini diverse da quelle di addestramento, apparecchi diversi, errori di elaborazione). Qui la massa è reale: carcinoma confermato con la biopsia."),
 ],
 'spiegazione': "Questo caso non riguarda la mammografia in sé, ma il modo di lavorare con l'intelligenza artificiale. La massa nella mammella sinistra è evidente; il risultato «negativo» dell'IA (inventato per l'esercizio) è sbagliato.\n"
   "Tre rischi pratici: 1) automation bias, cioè la tendenza a dare ragione alla macchina: colpisce anche i radiologi esperti, soprattutto quando c'è fretta; 2) responsabilità: la firma sul referto è del radiologo, la marcatura CE non trasferisce la responsabilità al produttore; 3) dati: le immagini delle pazienti non vanno in servizi esterni non autorizzati.\n"
   "Come comportarsi: leggere prima da soli, poi guardare l'IA; quando radiologo e IA non sono d'accordo, decidere sulle immagini e scriverlo; segnalare gli errori del software, perché la sorveglianza dopo l'immissione in commercio serve a migliorarlo. Il regolamento europeo sull'IA (AI Act) classifica questi sistemi come ad alto rischio e chiede sorveglianza umana.",
 'regola': "Con l'IA: leggi prima da solo, poi confronta; se non siete d'accordo decide il radiologo sulle immagini, lo scrive nel referto e segnala l'errore.",
 'esito_clinico': {'tipo': 'istologia', 'testo': "Carcinoma della mammella sinistra confermato con la biopsia, sottotipo Luminal B (dati clinici CMMD). Il risultato dell'IA del caso è uno scenario didattico."},
 'riquadri': 4, 'disposizione': [0, 1, 2, 3], 'localizza': True,
 'vista': {'serie': 1, 'idx': 0, 'zoom': 1, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 200, 'y': 1470}, 'b': {'x': 410, 'y': 1680}}, 'nota': "Massa della mammella sinistra non segnalata dall'IA"},
 'riferimenti': [
   R('n', "SIRM – Neri E, Coppola F, Miele V, Bibbolino C, Grassi R. Artificial intelligence: who is responsible for the diagnosis? Radiol Med 2020;125:517-521.", '10.1007/s11547-020-01135-9'),
   R('n', "SIRM – Documento SIRM 2020: Intelligenza artificiale in radiologia.", url='https://sirm.org/wp-content/uploads/2021/04/317-Documento-SIRM-2020-Intelligenza-artificale-in-radiologia.pdf'),
   R('n', "SIRM – Neri E, et al. Explainable AI in radiology: a white paper of the Italian Society of Medical and Interventional Radiology. Radiol Med 2023;128:755-764.", '10.1007/s11547-023-01634-5'),
   R('i', "Dratsch T, et al. Automation bias in mammography: the impact of artificial intelligence BI-RADS suggestions on reader performance. Radiology 2023;307:e222176.", '10.1148/radiol.222176'),
   R('i', "Regolamento (UE) 2024/1689 sull'intelligenza artificiale (AI Act).", url='https://eur-lex.europa.eu/eli/reg/2024/1689/oj'),
   R('l', "Coppola F, et al. Artificial intelligence: radiologists' expectations and opinions gleaned from a nationwide online survey. Radiol Med 2021;126:63-71.", '10.1007/s11547-020-01205-y')],
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'CMMD (Chinese Mammography Database)', 'soggetto': 'D2-0373', 'doi': '10.7937/tcia.eqde-4b16',
   'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://www.cancerimagingarchive.net/collection/cmmd/',
   'citazione': "Cui C., Li L., Cai H., Fan Z., Zhang L., Dan T., Li J., Wang J. (2021). The Chinese Mammography Database (CMMD): An online mammography database with biopsy confirmed types for machine diagnosis of breast. The Cancer Imaging Archive. doi:10.7937/tcia.eqde-4b16"},
 'nota_docente': "Caso creato da Claude il 17/12/2026 sera su richiesta dell'utente («una domanda sui rischi dell'AI con un caso pratico»), per la sezione SIRM. Immagini CMMD D2-0373 (sinistra, massa, Luminal B, 59 anni), paziente mai usata altrove. Il risultato dell'IA è inventato e dichiarato come scenario didattico. Dato numerico di Dratsch 2023 (82% → 45,5% nei più esperti) verificato sul comunicato RSNA. Lettura di Claude: massa irregolare di circa 2 cm, versante interno in CC, poco sopra il capezzolo in MLO. Da rivedere da un radiologo SIRM e dal gruppo di lavoro SIRM sull'IA.",
}
c['titolo_interno'] = c['titolo_interno'].replace('D2-0365→', '')
P = [x for x in c['opzioni'] if x['tipo'] == 'principale']
for x in P[1:]: x['tipo'] = 'secondario'   # un solo reperto principale (verifica_casi.mjs)
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Mammography: the AI says “negative”. What about you?",
 c['titolo_interno']: "SIRM · risks of artificial intelligence: irregular left breast mass not flagged by AI (teaching scenario), automation bias and radiologist responsibility (CMMD D2-0373)",
 c['quesito']: "risks of artificial intelligence in radiology: practical case",
 c['anamnesi']: "59-year-old woman, bilateral mammography. The department uses a CE-marked artificial intelligence software as reading support. For this exam the software reports: “suspicion score 2 out of 10, no lesion to report, BI-RADS 1-2 suggested”. It is Monday morning, the list is long and a colleague suggests: “the AI says negative, let's sign and move on”. Teaching scenario: the AI result is invented for the exercise; no real software was used on these images.",
 c['domanda']: "Read the images yourself, then decide what to do with the AI result and what risks you run by trusting it without checking.",
 'Immagini': 'Images', 'Che cosa vedi nelle immagini?': 'What do you see in the images?', 'Conclusione': 'Conclusion', "Che cosa fai del risultato dell'IA?": 'What do you do with the AI result?',
 'Rischi': 'Risks', "Quali affermazioni sui rischi dell'IA sono corrette?": 'Which statements about AI risks are correct?',
 c['spiegazione']: "This case is not about mammography itself, but about how to work with artificial intelligence. The mass in the left breast is evident; the AI's “negative” result (invented for the exercise) is wrong.\n"
   "Three practical risks: 1) automation bias, the tendency to agree with the machine: it affects experienced radiologists too, especially when in a hurry; 2) responsibility: the report is signed by the radiologist, CE marking does not transfer responsibility to the manufacturer; 3) data: patient images must not go to unauthorised external services.\n"
   "How to behave: read first on your own, then look at the AI; when radiologist and AI disagree, decide on the images and write it down; report software errors, because post-market surveillance serves to improve it. The European AI Act classifies these systems as high-risk and requires human oversight.",
 c['regola']: "With AI: read on your own first, then compare; if you disagree the radiologist decides on the images, writes it in the report and reports the error.",
 c['esito_clinico']['testo']: "Carcinoma of the left breast confirmed by biopsy, Luminal B subtype (CMMD clinical data). The AI result in this case is a teaching scenario.",
 c['vista']['nota']: "Left breast mass not flagged by the AI",
 c['nota_docente']: "Case created by Claude on the evening of 17/12/2026 at the user's request (“a question on the risks of AI with a practical case”), for the SIRM section. CMMD D2-0373 images (left, mass, Luminal B, 59), patient never used elsewhere. The AI result is invented and declared as a teaching scenario. Dratsch 2023 figure (82% → 45.5% in the most experienced) checked against the RSNA press release. Claude's reading: irregular mass of about 2 cm, inner side on CC, slightly above the nipple on MLO. To be reviewed by a SIRM radiologist and the SIRM AI working group.",
}
OP = [
 ("Left breast: high-density irregular mass of about 2 cm, visible on CC and MLO, suspicious (BI-RADS 4C-5)", "LCC lower part of the breast, LMLO slightly above nipple level: the mass appears in both views and has no counterpart in the right breast. It is a finding the AI did not flag."),
 ("Negative exam, as the AI says: normal glandular tissue", "The mass is evident in both views: accepting the AI's “negative” without looking would be a false negative."),
 ("Segmental microcalcifications in the right breast", "The right breast has no suspicious findings."),
 ("My reading prevails: report with the mass and BI-RADS 4C-5, targeted ultrasound and biopsy; I state that the AI did not flag it and report the error to the software manager and the manufacturer (medical device vigilance)", "The radiologist remains responsible for the diagnosis even when using AI (SIRM document 2020). A software error must be documented and reported: it helps correct the product and protect future patients. For medical devices, incident reporting to the manufacturer and the authorities is required by European regulation."),
 ("I sign as BI-RADS 2: the software is CE-certified, so if it errs the manufacturer is responsible", "CE marking says the product meets requirements, not that it never errs. The report is signed by the radiologist, and with it comes responsibility for the diagnosis."),
 ("I give BI-RADS 3 and 6-month follow-up, a compromise between me and the AI", "A compromise is not a category: a suspicious irregular mass is not “probably benign”. Six-month follow-up would delay the diagnosis of a carcinoma."),
 ("I ask the AI to reanalyse the exam until it flags the lesion", "Repeating the analysis does not change the clinical decision, which is the radiologist's; the case is reported on the images and the error is reported."),
 ("Automation bias: an incorrect AI suggestion worsens even experienced radiologists; in a mammography study the accuracy of the most experienced fell from 82% to 45.5% when the AI proposed a wrong BI-RADS category", "Dratsch et al., Radiology 2023. The remedy is to read on your own first and look at the AI afterwards, know that the AI can err and feel responsible for your own decision."),
 ("The radiologist remains responsible for the diagnosis and must know how the tool works, its limits and on which population it was trained", "SIRM document on AI (Neri et al., Radiol Med 2020): AI is a tool under the physician's control, who must be trained to use it. An algorithm trained on different scanners or populations may perform worse in one's own department."),
 ("Uploading images or the report to a public chatbot for a second opinion is a risk to the confidentiality of the patient's data", "Images and health data are not sent to external services not authorised by the hospital: it is processing of health data that must comply with GDPR and the institution's rules."),
 ("If the AI has a stated accuracy of 95%, when it says “negative” the images need not be read", "Even high accuracy leaves false negatives, and over thousands of exams they are many. A reading support does not replace reading."),
 ("AI cannot be wrong on an evident mass: if it says negative, the mass is an artefact", "Algorithms also err on evident findings (images different from training ones, different scanners, processing errors). Here the mass is real: biopsy-confirmed carcinoma."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
print(CID, 'ok')
