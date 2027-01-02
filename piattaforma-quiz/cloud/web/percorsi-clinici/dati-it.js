// Percorsi clinici (2/1/2027): testi in italiano, riletti con l'intelligenza artificiale e non ancora da un medico. Regola: una risposta è giusta o
// sbagliata solo se la sostiene l'esito della collezione o una linea guida, mai una lettura nostra delle immagini. dati-en.js ha la stessa struttura
export default {
 "mammella": {
  "tit": "Mammella",
  "che": "Una zona dura sentita dalla paziente, fino al vetrino",
  "chi": {
   "fam": "Medico di famiglia",
   "rad": "Radiologa esperta, la tua guida",
   "tec": "TSRM",
   "chi": "Chirurgo senologo",
   "pat": "Patologa"
  },
  "serie": [
   0,
   [
    "CC destra e sinistra",
    "MLO destra e sinistra",
    "CC sinistra",
    "MLO sinistra"
   ],
   [
    "CC destra e sinistra",
    "MLO destra e sinistra",
    "CC sinistra",
    "MLO sinistra"
   ],
   [
    "Mammella sinistra, di lato",
    "Vista dall'alto",
    "Destra e sinistra, di lato"
   ],
   [
    "Mammella sinistra, di lato",
    "Vista dall'alto",
    "Destra e sinistra, di lato"
   ],
   [
    "Vetrino intero",
    "Più vicino",
    "Cellule"
   ],
   [
    "Vetrino intero",
    "Più vicino",
    "Cellule"
   ]
  ],
  "tappe": [
   {
    "n": "Richiesta",
    "chi": "fam",
    "d": "Ho una paziente di 50 anni. Da qualche settimana sente una zona più dura nella mammella sinistra. Che cosa le prescrivo?",
    "q": "Che cosa consigli?",
    "o": [
     [
      "Mammografia di entrambe le mammelle, poi ecografia mirata",
      1,
      "Dai 40 anni in su, davanti a un nodulo che si sente, si comincia dalla mammografia. L'ecografia guarda poi proprio la zona indicata dalla paziente."
     ],
     [
      "Aspettare il prossimo invito dello screening",
      0,
      "Lo screening è per chi non ha disturbi. Qui c'è un segno da chiarire adesso."
     ],
     [
      "TC del torace",
      0,
      "Non è l'esame per studiare un nodulo della mammella."
     ],
     [
      "Subito la biopsia, senza immagini",
      0,
      "Prima le immagini: dicono dove pungere, e il prelievo può cambiare l'aspetto della zona."
     ]
    ]
   },
   {
    "n": "Mammografia",
    "chi": "tec",
    "d": "Mammografia fatta, due proiezioni per lato. La paziente ha indicato la parte esterna a sinistra. C'è molto tessuto denso: basta così?",
    "q": "Come leggi l'esame?",
    "o": [
     [
      "Non vedo una massa netta: è negativo, può andare",
      0,
      "Con un nodulo che si sente, una mammografia senza massa netta non chiude il discorso: il tessuto denso può nascondere un tumore."
     ],
     [
      "A sinistra c'è tessuto denso senza confini chiari nella zona indicata: serve altro",
      1,
      "Confronta i due lati nella stessa proiezione. Da sola la mammografia non dice dove finisce il tessuto normale e dove comincia la malattia."
     ],
     [
      "Va bene così: si ripete fra un anno",
      0,
      "Un nodulo che si sente e non è spiegato non si rimanda."
     ]
    ]
   },
   {
    "n": "Consiglio",
    "chi": "rad",
    "d": "Il medico aspetta il nostro consiglio. L'ecografia mirata si fa comunque; di questa paziente, però, le immagini ecografiche non sono pubbliche.",
    "q": "Che cosa aggiungi all'ecografia?",
    "o": [
     [
      "Subito la biopsia ecoguidata, la RM dopo se serve",
      1,
      "È la strada abituale: un reperto sospetto si conferma con un prelievo guidato dalle immagini. In questo percorso guardiamo prima la RM."
     ],
     [
      "RM con mezzo di contrasto, poi biopsia",
      1,
      "È una scelta possibile quando il sospetto è alto e il tessuto è denso: la RM mostra quanto è estesa la malattia. Non è un passo obbligato e non deve ritardare la biopsia."
     ],
     [
      "TC del torace con contrasto",
      0,
      "Può servire più avanti, a cercare malattia a distanza. Non dice quanto è esteso il tumore nella mammella."
     ],
     [
      "Niente: controllo fra 6 mesi",
      0,
      "Un nodulo che si sente e non è spiegato non si rimanda."
     ]
    ]
   },
   {
    "n": "Risonanza",
    "chi": "rad",
    "d": "Scorri tutta la mammella sinistra, poi guarda le altre due viste.",
    "q": "Che cosa mostra la RM a sinistra?",
    "nota": "Sottrazione: resta chiaro ciò che ha preso il mezzo di contrasto, anche i vasi. Nella vista dall'alto la mammella sinistra è a destra dello schermo. Il cerchio, dopo la risposta, indica la zona e non il contorno esatto.",
    "o": [
     [
      "Niente di sospetto",
      0,
      "Scorri ancora: c'è una zona irregolare che prende molto contrasto e continua per molti strati."
     ],
     [
      "Una malattia estesa, oltre i 5 cm",
      1,
      "I dati clinici confermano: stadio T3, cioè oltre 5 cm, in più quadranti della mammella sinistra."
     ],
     [
      "Un nodulo solo, sotto i 2 cm",
      0,
      "Scorri ancora: la zona chiara continua per molti strati."
     ]
    ]
   },
   {
    "n": "Biopsia",
    "chi": "chi",
    "d": "È molto estesa. A questo punto programmo direttamente l'intervento?",
    "q": "Che cosa rispondi?",
    "o": [
     [
      "Sì, con immagini così la biopsia è inutile",
      0,
      "Serve sempre la conferma. Tipo di tumore e recettori possono far cominciare dai farmaci invece che dal chirurgo."
     ],
     [
      "Prima la biopsia con ago, con i recettori, e lo studio dell'ascella",
      1,
      "La biopsia con ago dà la diagnosi senza operare. L'ecografia dell'ascella cerca linfonodi sospetti. Anche questa paziente ha avuto la diagnosi con una biopsia con ago."
     ],
     [
      "Meglio un controllo fra 6 mesi",
      0,
      "Con immagini così sospette aspettare ritarda la cura."
     ]
    ]
   },
   {
    "n": "Vetrino",
    "chi": "pat",
    "d": "Questo è il tessuto. Guardalo prima tutto intero, poi da vicino: dove sono le cellule viola, e che cosa fanno intorno?",
    "q": "Che cosa vedi?",
    "nota": "Vetrino del tumore della stessa paziente, colorato con ematossilina-eosina. Viene dal tumore asportato, non dalla biopsia con ago, che non è pubblica.",
    "o": [
     [
      "Carcinoma invasivo: nidi e cordoni di cellule che entrano nel tessuto fibroso e nel grasso",
      1,
      "Le cellule non restano dentro i dotti: si infilano fra le fibre rosa e fra le cellule del grasso, che qui sono i cerchi bianchi."
     ],
     [
      "Fibroadenoma: nodulo benigno dai bordi netti",
      0,
      "Un fibroadenoma ha un confine regolare e spinge il tessuto vicino. Qui le cellule lo invadono."
     ],
     [
      "Tessuto mammario normale",
      0,
      "Nel tessuto normale ci sono pochi dotti e lobuli ordinati. Qui quasi tutto il vetrino è occupato da cellule del tumore."
     ]
    ]
   },
   {
    "n": "Conferma",
    "chi": "pat",
    "d": "Il referto è pronto. Confrontiamolo con le vostre immagini.",
    "q": "Il risultato spiega quello che hai visto?",
    "o": [
     [
      "Sì, è concordante: si decide la cura nel gruppo multidisciplinare",
      1,
      "Una zona irregolare che prende molto contrasto e un tumore che invade il tessuto intorno vanno d'accordo. Questo confronto va fatto dopo ogni biopsia."
     ],
     [
      "No, è discordante: biopsia da ripetere",
      0,
      "Sarebbe discordante un risultato benigno con immagini così sospette."
     ],
     [
      "Sì, e il vetrino basta anche a misurare tutto il tumore",
      0,
      "Questo vetrino è largo circa 3 cm: mostra solo una parte. L'estensione si ricava da tutto il pezzo operatorio e dalle immagini."
     ]
    ]
   }
  ],
  "ref": "<p>Mammella sinistra: carcinoma duttale infiltrante. Recettori per estrogeni e progesterone positivi, HER2 negativo. pT3, un linfonodo positivo su 14 (pN1a).</p><p class=\"mut\">Tipo, recettori e stadio vengono dai dati clinici pubblici. La descrizione del vetrino è stata scritta con l'intelligenza artificiale: deve confermarla un patologo.</p>",
  "esito": "Era un carcinoma duttale infiltrante della mammella sinistra, oltre i 5 cm, con un linfonodo positivo.",
  "sez": [
   [
    "Che cosa è vero",
    "Mammografia, RM, vetrino ed esito sono della stessa paziente, di 50 anni. Mammografia e RM sono dello stesso giorno."
   ],
   [
    "Che cosa è simulato",
    "I dialoghi, il nodulo sentito dalla paziente e la posizione della biopsia nel percorso. Nella realtà, quando ha fatto questi esami, la diagnosi era già nota da una biopsia: nei dati sono classificati BI-RADS 6."
   ],
   [
    "Che cosa non si sa",
    "Come è stato scoperto il tumore. Quel giorno è stata fatta anche una biopsia ecoguidata nella mammella destra: non sappiamo perché né con quale risultato. Per questo sulla mammella destra non facciamo domande."
   ],
   [
    "Per approfondire",
    "American College of Radiology, criteri per i noduli palpabili della mammella, <a href=\"https://doi.org/10.1016/j.jacr.2023.02.013\">2022</a>.<br>Bick e coll., raccomandazioni EUSOBI su biopsia e concordanza, <a href=\"https://doi.org/10.1186/s13244-019-0803-x\">2020</a>.<br>Cozzi e coll., RM prima dell'intervento, studio MIPA, <a href=\"https://doi.org/10.1007/s00330-023-09600-5\">2023</a>."
   ]
  ],
  "foot": "Immagini e vetrino: collezione TCGA-BRCA, paziente TCGA-AO-A0JB, dall'Imaging Data Commons, <a href=\"https://doi.org/10.7937/k9/tcia.2016.ab2nazrp\">doi:10.7937/k9/tcia.2016.ab2nazrp</a>, vetrino <a href=\"https://doi.org/10.5281/zenodo.12689962\">doi:10.5281/zenodo.12689962</a>, licenza <a href=\"https://creativecommons.org/licenses/by/3.0/deed.it\">CC BY 3.0</a>; convertite e ritagliate."
 },
 "rene": {
  "tit": "Rene",
  "che": "Un dolore addominale e una TC che mostra altro",
  "chi": {
   "fam": "Medico del pronto soccorso",
   "rad": "Radiologa esperta, la tua guida",
   "tec": "TSRM",
   "chi": "Urologo",
   "pat": "Patologa"
  },
  "serie": [
   0,
   [
    "TC senza contrasto"
   ],
   [
    "Arteriosa",
    "Portale",
    "Tardiva"
   ],
   [
    "Arteriosa",
    "Portale",
    "Tardiva"
   ],
   [
    "Epatobiliare, 20 minuti",
    "Arteriosa",
    "T2"
   ],
   [
    "Arteriosa",
    "Portale",
    "Tardiva"
   ],
   [
    "Vetrino intero",
    "Più vicino",
    "Cellule"
   ],
   [
    "Vetrino intero",
    "Più vicino",
    "Cellule"
   ]
  ],
  "tappe": [
   {
    "n": "Richiesta",
    "chi": "fam",
    "d": "Ho una donna con dolore addominale. Sospetto un calcolo renale. Che esame le faccio fare?",
    "q": "Che cosa consigli come primo esame?",
    "o": [
     [
      "Ecografia",
      1,
      "È una buona prima scelta: non usa radiazioni e in molti casi basta. Qui la paziente ha fatto la TC, e da lì continuiamo."
     ],
     [
      "TC senza contrasto a basso dosaggio",
      1,
      "È l'esame più accurato per i calcoli. Se serve la TC, si usa una dose ridotta. In molti pazienti si può partire dall'ecografia. Prima della TC, a una donna in età fertile si chiede di una possibile gravidanza."
     ],
     [
      "RM dell'addome",
      0,
      "Vede male i calcoli e richiede più tempo. Non è il primo esame per una sospetta colica."
     ],
     [
      "Radiografia dell'addome",
      0,
      "Non vede molti calcoli e non mostra altre cause del dolore."
     ]
    ]
   },
   {
    "n": "TC",
    "chi": "tec",
    "d": "La TC senza contrasto è pronta e la paziente è ancora qui. La faccio andare o serve altro?",
    "q": "Che cosa rispondi?",
    "nota": "TC senza contrasto, strati di 5 mm. Scorri con il cursore, la rotella o le frecce.",
    "o": [
     [
      "Può andare: non c'è altro da fare",
      0,
      "Confronta i due reni: il profilo del rene destro non è normale."
     ],
     [
      "Può andare: è una cisti semplice del rene destro",
      0,
      "Una cisti semplice ha densità vicina all'acqua, fino a 20 HU. Qui ne abbiamo misurate circa 26: senza contrasto la lesione resta indeterminata."
     ],
     [
      "Serve una TC con contrasto in più fasi: c'è una massa nel rene destro",
      1,
      "La massa sporge verso la colonna. Senza contrasto non si capisce se è solida: servono le fasi prima e dopo. Nella realtà la seconda TC è stata fatta lo stesso giorno."
     ]
    ]
   },
   {
    "n": "Contrasto",
    "chi": "rad",
    "d": "Ecco la TC con contrasto. Segui la massa del rene destro nelle tre fasi.",
    "q": "Come descrivi la massa?",
    "nota": "Parti dalla cupola del fegato e arriva sotto i reni. Nella parte che prende più contrasto, la densità della massa passa da circa 26 HU a circa 118 HU in fase arteriosa.",
    "o": [
     [
      "Cisti semplice",
      0,
      "Una cisti semplice non prende contrasto. Questa massa sì."
     ],
     [
      "Massa solida che prende contrasto: sospetta per tumore",
      1,
      "Un aumento di almeno 15 HU dimostra che la massa prende contrasto: qui è molto di più. L'istologia confermerà il tumore."
     ],
     [
      "Calcolo del rene",
      0,
      "Un calcolo è molto denso già senza contrasto. Qui c'è un tessuto che prende contrasto."
     ]
    ]
   },
   {
    "n": "Consiglio",
    "chi": "chi",
    "d": "La massa del rene è chiara. Nel fegato, però, ci sono zone che non so interpretare. Con quale esame le studiamo?",
    "q": "Che cosa consigli?",
    "o": [
     [
      "RM con contrasto epatospecifico",
      1,
      "Le cellule del fegato catturano questo contrasto. Dopo 20 minuti si vede se in quelle zone ci sono cellule epatiche che funzionano. Nella realtà la RM è stata fatta il giorno dopo."
     ],
     [
      "Biopsia subito delle zone del fegato",
      0,
      "È invasiva. Prima conviene un esame non invasivo, che spesso orienta la diagnosi."
     ],
     [
      "Nessun altro esame: sono metastasi, si passa ai farmaci",
      0,
      "Nel fegato le lesioni benigne che prendono contrasto sono frequenti. Dare per certe le metastasi, senza prove, cambierebbe la cura."
     ],
     [
      "Non studiarle e operare il rene",
      0,
      "Se fossero metastasi, la cura sarebbe diversa. Vanno studiate prima."
     ]
    ]
   },
   {
    "n": "Risonanza",
    "chi": "rad",
    "d": "Ecco la RM. Nella fase a 20 minuti il fegato è diventato chiaro. Sai perché?",
    "q": "Che cosa mostra questa fase?",
    "nota": "Nel fegato di questa paziente ci sono zone che si comportano in modo diverso fra loro. Che cosa fossero non è scritto nei dati, quindi qui non chiediamo una diagnosi.",
    "o": [
     [
      "Dove ci sono cellule del fegato che funzionano",
      1,
      "Queste cellule catturano il contrasto epatospecifico. È un'informazione in più, da leggere insieme alle altre sequenze: da sola non dà una diagnosi certa."
     ],
     [
      "Dove ci sono di sicuro metastasi",
      0,
      "Una zona scura può avere molte cause. Per la certezza serve altro: il controllo nel tempo o un prelievo."
     ],
     [
      "Il tipo di tumore del rene",
      0,
      "Questo contrasto è fatto per le cellule del fegato. Il tipo di tumore lo dice l'istologia."
     ]
    ]
   },
   {
    "n": "Biopsia",
    "chi": "chi",
    "d": "Le zone del fegato le discutiamo nel gruppo multidisciplinare. Se decidiamo di operare il rene, devo prima fare una biopsia della massa?",
    "q": "Che cosa rispondi?",
    "o": [
     [
      "Non è necessaria, se l'intervento è già deciso e il risultato non lo cambierebbe",
      1,
      "È l'indicazione europea. La biopsia serve prima di trattare la massa con il calore o il freddo, prima dei farmaci, e in alcuni pazienti da sorvegliare. Con una massa così serve anche la TC del torace. In questo caso i dati non riportano una biopsia."
     ],
     [
      "Sì, sempre, prima di ogni intervento al rene",
      0,
      "Nel rene non funziona come nella mammella: con immagini chiare e intervento deciso si può operare senza."
     ],
     [
      "No, la biopsia del rene non si fa mai",
      0,
      "È sicura e affidabile nei centri esperti, e a volte è indispensabile, per esempio prima dei farmaci."
     ]
    ]
   },
   {
    "n": "Vetrino",
    "chi": "pat",
    "d": "Il tumore è stato asportato e questo è il suo vetrino. Guardalo prima da lontano, poi da vicino.",
    "q": "Che cosa aggiunge il vetrino alle immagini?",
    "nota": "Vetrino del tumore della stessa paziente, colorato con ematossilina-eosina. Non si sa da quale punto della massa è stato preso.",
    "o": [
     [
      "La conferma che la massa è un carcinoma renale",
      1,
      "È la diagnosi registrata nei dati. Il sottotipo non è specificato, perciò qui non lo chiediamo."
     ],
     [
      "La misura di tutto il tumore",
      0,
      "Il vetrino è una fetta sottile di una parte. Il diametro, 6,5 cm, si misura sul pezzo operatorio."
     ],
     [
      "La natura delle zone del fegato",
      0,
      "Questo vetrino viene dal rene. Sul fegato non dice niente."
     ]
    ]
   },
   {
    "n": "Conferma",
    "chi": "pat",
    "d": "Ora il referto è completo. Prima di chiudere, confrontiamolo con le tue immagini.",
    "q": "Il risultato è coerente con le immagini?",
    "o": [
     [
      "Sì: massa solida che prende contrasto, e carcinoma renale",
      1,
      "Immagini e istologia vanno d'accordo. Il confronto va fatto sempre, prima di chiudere il caso."
     ],
     [
      "Sì, e dimostra anche che il fegato è sano",
      0,
      "L'istologia riguarda solo il rene. Le zone del fegato restano da seguire."
     ],
     [
      "No: ci si aspettava una cisti semplice",
      0,
      "Una cisti semplice non prende contrasto. Questa massa lo prendeva."
     ]
    ]
   }
  ],
  "ref": "<p>Tumore del rene asportato: carcinoma renale, grado 3, diametro 6,5 cm, pT1b, margini liberi.</p><p class=\"mut\">Tutto viene dai dati clinici pubblici. Il sottotipo è registrato come «non specificato», in una raccolta dedicata ai carcinomi a cellule chiare.</p>",
  "esito": "Era un carcinoma renale di 6,5 cm, tolto con margini liberi. All'ultimo controllo, dopo circa quattro anni, la paziente risultava libera da malattia.",
  "sez": [
   [
    "Che cosa è vero",
    "TC, RM, vetrino ed esito sono della stessa paziente. È vero anche l'ordine: nelle immagini la prima TC riporta «dolore», la seconda, dello stesso giorno, «fegato»; la RM è del giorno dopo. Le due TC sono di 12 giorni prima della diagnosi."
   ],
   [
    "Che cosa è simulato",
    "I dialoghi, il sospetto di calcolo e le decisioni dei medici."
   ],
   [
    "Che cosa non si sa",
    "Che cosa fossero le zone del fegato, il sottotipo del tumore e se sia stata fatta una biopsia. L'età non torna fra le fonti (47 anni nelle immagini, 57 nei dati clinici), perciò nella storia non compare."
   ],
   [
    "Per approfondire",
    "<a href=\"https://uroweb.org/guidelines/renal-cell-carcinoma/chapter/diagnostic-evaluation\">Linee guida EAU sul carcinoma renale</a>, edizione 2026: TC, RM e biopsia.<br>Moore e coll., immagini nella sospetta colica renale, <a href=\"https://doi.org/10.1016/j.annemergmed.2019.04.021\">2019</a>.<br>Marconi e coll., accuratezza della biopsia renale, <a href=\"https://doi.org/10.1016/j.eururo.2015.07.072\">2016</a>."
   ]
  ],
  "foot": "Immagini e vetrino: collezione CPTAC-CCRCC, paziente C3L-00610, The Cancer Imaging Archive, <a href=\"https://doi.org/10.7937/k9/tcia.2018.oblamn27\">doi:10.7937/k9/tcia.2018.oblamn27</a>, licenza <a href=\"https://creativecommons.org/licenses/by/4.0/deed.it\">CC BY 4.0</a>; convertite e ritagliate."
 }
};
