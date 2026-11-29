# Quiz Radiologia

Piattaforma di addestramento in radiologia: casi clinici con immagini DICOM anonime, visualizzatore nel browser e
domande a scelta multipla con discussione. È online su **https://radio-quiz.it** (AWS, regione di Milano).
La guida per chi usa il sito è nella pagina «Aiuto» (`cloud/web/aiuto.json`, in inglese `cloud/web/lingua/en/aiuto.json`).

## Cartelle
```
piattaforma-quiz/
  casi-free/         i casi del sito radio-quiz.it, solo da archivi pubblici: caso-tcia-NNN (caso.json + serie/)
  cloud/             tutto ciò che va su AWS
    pubblica.command          doppio clic per pubblicare o aggiornare radio-quiz.it
    pubblica-azienda.command  piattaforma di un'azienda (istanze/<nome>/istanza.conf, si parte senza casi)
    web/               la pagina (visualizzatore + quiz), le schede /argomenti/ e le pagine /casi-clinici/
    api/ lib/ bin/     server (Lambda) e infrastruttura (CDK)
    test/              test di unità, del server e nel browser
    LEGGIMI.md         pubblicazione, infrastruttura, dettagli tecnici
  onprem/            la stessa piattaforma su un server dell'ospedale (Docker, PostgreSQL, Active Directory, PACS)
  strumenti/         anonimizzazione, segmentazione con IA, manuale, controlli
  qualita/           controlli di qualità e sicurezza
  anonimizza.py      crea un caso da una cartella DICOM, anonimizzandola (scrive in casi/<id>)
```

## Siti
| Sito | Casi | Pubblicazione |
|---|---|---|
| https://radio-quiz.it (vetrina gratuita, iscrizione libera) | solo archivi pubblici con licenza aperta, `casi-free/` | `cloud/pubblica.command` |
| piattaforma di un'azienda (sottodominio o dominio proprio, solo su invito) | nessuno all'inizio: li carica l'azienda dal sito | `cloud/pubblica-azienda.command` |
| on premise (server dell'ospedale) | nessuno all'inizio: li prepara la scuola | `onprem/` (vedi `onprem/LEGGIMI.md`) |

L'istanza del Policlinico G. Martino (polime.radio-quiz.it) è stata smontata il 25/10/2026: i casi del Polime non sono
più in uso e non vanno mai in `casi-free/`.

## Aggiungere un caso
- **Dal sito** (docenti autori e amministratore): Gestione → Nuovo caso. Le immagini vengono anonimizzate nel browser,
  con il controllo del testo impresso nei pixel, e solo dopo caricate; il caso resta in bozza fino alla revisione.
- **Dal Mac**: `python3 anonimizza.py "/percorso/cartella_esame" caso-002` (serve pydicom). L'originale non viene
  modificato. Per il sito gratuito i casi vengono da archivi pubblici e si preparano con gli strumenti in
  `strumenti_claude/`; poi doppio clic su `cloud/pubblica.command`.

## Anonimizzazione
- **Lista bianca:** restano solo i campi tecnici. Vengono eliminati nome, ID, nascita, sesso,
  età, ospedale, reparto, medici, operatori, apparecchio, tutte le date e tutti i tag privati.
  Gli UID vengono rigenerati.
- **Immagini escluse:** secondary capture, immagini a colori e immagini con testo nei pixel.
- Con un apparecchio nuovo, controlla comunque a vista le prime immagini.

## Visualizzatore
Scorrimento, finestre, misure, ROI, MPR, volume 3D, confronto tra esami, vetrini digitali: è costruito su
Cornerstone3D e vtk.js (licenze in `cloud/web/licenze.html`). La descrizione completa dei comandi è nella pagina
«Aiuto» del sito, sezione «Il visualizzatore».
