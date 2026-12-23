# Quiz Radiologia on premise

La stessa piattaforma di radio-quiz.it, installata su un server dell'ospedale o dell'università. Nessun servizio esterno:
i dati restano nella rete dell'ospedale. Si parte **vuota**: nessun caso delle collezioni pubbliche, ogni scuola prepara i
propri casi (caricamento dal pannello con anonimizzazione nel browser, checklist di anonimato, OCR, controllo prima della
pubblicazione e registro dei caricamenti).

## Com'è fatta
- **Un solo server Node** (`server.mjs`) fa la parte che nel cloud fanno CloudFront, Lambda e S3:
  - pagina del sito (`cloud/web`);
  - API (`cloud/api/logica.mjs`, **lo stesso codice del cloud**);
  - guardia delle immagini (la funzione di `cloud/lib/stack.mjs`: cookie del caso, serie nascoste);
  - caricamento dei casi con URL firmati verso il server stesso (`/carica/…`, un'ora di validità, scrittura atomica).
- **PostgreSQL** (`magazzino-pg.mjs`): una tabella `voci` (pk, sk, dati JSONB), con le stesse chiavi della tabella
  DynamoDB (account, casi, risultati, classi, percorsi…).
- **Immagini su disco**: `/dati/casi/<caso>/serie/…` e `serie.json`. Le domande dei casi stanno nel database, mai su disco.
- **Lavoro giornaliero** (alle 06:00): promemoria e backup del database in `/dati/backup/quiz-AAAA-MM-GG.json.gz` (ultimi 30).
- Accesso solo su invito (modalità «azienda»), niente accesso con Google o LinkedIn, niente sponsor.

## Installazione (Docker)
Requisiti indicativi: 4 vCPU, 8 GB di RAM, disco per i casi (una TC compressa pesa da qualche decina a qualche centinaio di MB).

**Con l'immagine pronta (consigliato).** Nei [Releases](https://github.com/salvatorepaolo/radio-quiz-open/releases) c'è
`radio-quiz-onpremise-<versione>.zip`: compose, `.env.esempio`, `INSTALLA.md`, `aggiorna.sh` e `prova-installazione.mjs`.
L'immagine `ghcr.io/salvatorepaolo/radio-quiz-onpremise` (amd64 e arm64) è costruita su GitHub Actions dai sorgenti
pubblici (workflow `onpremise`), contiene i modelli di IA del visualizzatore ed è provata prima di essere pubblicata.
```bash
unzip radio-quiz-onpremise-<versione>.zip && cd radio-quiz-onpremise
cp .env.esempio .env      # compilare: PG_PASSWORD, SEGRETO, CODICE_ADMIN, INDIRIZZO, nome e contatto
docker compose up -d      # aggiornamenti: ./aggiorna.sh
```

**Dai sorgenti.** I modelli di IA (TotalSegmentator, MONAI noduli, SynthSeg, onnxruntime-web) non stanno in git per le
dimensioni: `onprem/scarica-modelli.sh` li scarica dal rilascio `modelli-ia-1` e controlla lo SHA-256 (senza, la
piattaforma funziona ma senza le funzioni di IA).
```bash
cd piattaforma-quiz
bash onprem/scarica-modelli.sh
cp onprem/.env.esempio onprem/.env      # compilare: PG_PASSWORD, SEGRETO, CODICE_ADMIN, INDIRIZZO, nome e contatto
docker compose -f onprem/docker-compose.yml up -d --build
```
Il servizio ascolta sulla porta 8080. **HTTPS**: mettere davanti il proxy dell'ospedale (nginx, Apache, F5…) con il
certificato dell'ospedale e `INDIRIZZO=https://…`; i cookie diventano `Secure` e si attiva HSTS.
Il proxy deve lasciar passare caricamenti fino a 4 GB (vetrini): per nginx `client_max_body_size 4g; proxy_request_buffering off;`.

Primo accesso: «Accedi con il codice» e `CODICE_ADMIN`; poi Gestione → Iscritti e docenti → «Invia invito» (serve lo SMTP)
oppure account con codice d'accesso.

## Active Directory (facoltativo)
Con `AD_URL` impostato la pagina di accesso propone per primo **«Entra con l'account aziendale»**: le stesse credenziali
del computer dell'ospedale (`nome.cognome`, `nome.cognome@dominio` o `DOMINIO\nome.cognome`).
- Il server fa il bind su AD con le credenziali dell'utente (solo **LDAPS**; la password non viene salvata) e legge nome,
  email e UPN. L'account nella piattaforma si crea al primo accesso.
- **Ruolo dai gruppi AD, anche annidati**, a ogni accesso (AD è la fonte): `AD_GRUPPO_AUTORI` → docente autore dei casi,
  `AD_GRUPPO_DOCENTI` → docente, `AD_GRUPPO_SPECIALIZZANDI` → specializzando. In nessun gruppo → non entra.
- L'amministratore può comunque **disattivare** un account nella piattaforma. L'amministratore della piattaforma entra
  sempre con `CODICE_ADMIN`, anche se AD non risponde.
- Più controller: `AD_URL="ldaps://dc1.ospedale.local ldaps://dc2.ospedale.local"`. CA interna: file PEM in
  `/dati` (vedi sotto) e `AD_CA=/dati/ad-ca.pem`. Per server LDAP non AD (OpenLDAP, FreeIPA) il bind con DN: `AD_BIND="uid={utente},ou=people,dc=…"`.
- Esempio: `AD_BASE_DN=DC=ospedale,DC=local`, `AD_SUFFISSO_UPN=ospedale.local`,
  `AD_GRUPPO_SPECIALIZZANDI=CN=Quiz-Specializzandi,OU=Gruppi,DC=ospedale,DC=local`.

## PACS dell'ospedale (facoltativo)
Con `PACS_URL` (base DICOMweb del PACS: Orthanc, dcm4chee, Synapse, Carestream e gli altri che parlano DICOMweb) nella
pagina «Nuovo caso» compare **«Importa dal PACS»**, solo per i docenti autori dei casi:
1. ricerca per **codice paziente** o **numero di accettazione** (con date e metodica facoltative): niente ricerche per nome;
2. scelta dello studio e delle serie (referti strutturati, presentazioni e documenti esclusi in partenza);
3. le immagini arrivano **originali solo nel browser del docente** e passano dallo stesso percorso dei file dal disco:
   anonimizzazione con lista bianca, OCR, checklist, bozza «da controllare», controllo prima della pubblicazione;
   nel registro dei caricamenti la voce porta «origine: pacs».
Il server fa solo da tramite (le credenziali del PACS restano sul server, il browser non le vede): accetta solo richieste
GET di ricerca (QIDO-RS) e di recupero delle immagini, con filtri ammessi; non salva e non registra le immagini
originali né i dati letti. Variabili: `PACS_URL`, `PACS_UTENTE`/`PACS_PASSWORD` (Basic) o `PACS_TOKEN` (Bearer),
`PACS_CA` (CA interna, in `/dati`), `PACS_ETICHETTA`, `PACS_TIMEOUT_MS` (60000), `PACS_WADO_URI` (facoltativa). Sul PACS
basta un utente in sola lettura.

Recupero delle immagini (5/12/2026), dal modo più veloce; il browser passa da solo al successivo se il PACS risponde
che un modo non c'è (404, 406, 501) e per il resto della pagina resta su quello che funziona:
1. **WADO-RS della serie intera** (`/studies/{studio}/series/{serie}`): una sola richiesta per serie, letta a flusso
   (ogni immagine è pronta appena arriva, la memoria del browser tiene solo quella in corso);
2. **WADO-RS immagine per immagine** (`…/instances/{immagine}`), 6 in parallelo;
3. **WADO-URI** (`?requestType=WADO&studyUID=…&seriesUID=…&objectUID=…&contentType=application/dicom`), solo se è
   impostata `PACS_WADO_URI` con l'indirizzo WADO-URI del PACS (es. `http://pacs.ospedale.local/wado`; stesse credenziali
   di `PACS_URL`). Il server accetta solo i tre UID e chiede sempre l'oggetto DICOM originale (mai JPEG). La ricerca resta
   QIDO-RS: serve comunque `PACS_URL`.

**Query/Retrieve DIMSE** (5/12/2026), per i PACS senza DICOMweb o quando l'ospedale preferisce il protocollo classico:
- `PACS_DIMSE=host:porta` e `PACS_AET` (AE title del PACS); la piattaforma si presenta come `QUIZ_AET` (`RADIOQUIZ`);
- ricerca con **C-FIND** (Study Root: studi, serie, immagini), solo per codice paziente, numero di accettazione, data,
  metodica e UID; le chiavi chieste sono scritte nel codice (mai nome, sesso o data di nascita) e nella risposta passano
  solo i campi della lista bianca;
- recupero con **C-MOVE** (predefinito): il PACS manda le immagini con C-STORE al nodo DICOM della piattaforma, porta
  11112 nel contenitore (`PORTA_DICOM_ESTERNA` fuori). Sul PACS va registrato il nodo: AE `QUIZ_AET`, indirizzo del server,
  porta `PORTA_DICOM_ESTERNA`. Il nodo accetta solo associazioni dal PACS (`PACS_AET_INVIO`, predefinito `PACS_AET`; in
  più, facoltativo, gli indirizzi `PACS_IP_INVIO`) e solo le immagini di un recupero in corso; le tiene in memoria e le
  passa subito al browser, mai sul disco. Se il PACS non conosce la destinazione l'errore lo dice;
- oppure **C-GET** (`PACS_RECUPERO=get`): le immagini arrivano sulla stessa associazione, nessuna porta in ingresso;
- `PACS_RICERCA` (`dicomweb` | `dimse`) e `PACS_RECUPERO` (`dicomweb` | `move` | `get`) permettono di mescolare, per
  esempio ricerca QIDO-RS e recupero C-MOVE. Senza `PACS_URL` si usano C-FIND e C-MOVE;
- verifica del collegamento: `/pacs/eco` (C-ECHO, da amministratore o docente autore).
Libreria: dcmjs-dimse (MIT) con dcmjs (MIT). Il browser non cambia: risponde agli stessi indirizzi `/pacs/…`.

## Albero coronarico con IA (facoltativo, dati non commerciali)

Nel visualizzatore il pulsante «IA ♥» (Altre misure) segmenta le coronarie di un'angio-TC con una rete 3D U-Net che
gira nel browser. I pesi hanno licenza MIT, ma la rete è addestrata su ImageCAS, dati con licenza **CC BY-NC 4.0**: per
questo il file della rete non è nell'immagine. Se l'uso del vostro ente è senza scopo di lucro (o avete verificato che è
ammesso), l'amministratore lo aggiunge accettando l'avviso e poi accende la funzione in Gestione casi → Funzioni con IA:

    docker compose exec app node onprem/scarica-coronarie.mjs --accetto-dati-non-commerciali

I file vanno in `/dati/coronarie` (rilascio `coronarie-nc-1` del repository pubblico, con controllo SHA-256). Senza, la
piattaforma funziona lo stesso e il pulsante resta nascosto.

## Backup e ripristino
I dati stanno in due volumi di Docker: `pgdati` (PostgreSQL) e `quizdati` (`/dati`: casi, backup, certificati).
- Database: backup giornaliero JSON in `/dati/backup/`; in più si consiglia `pg_dump` dal servizio `db`:
  `docker compose -f onprem/docker-compose.yml exec db pg_dump -U quiz quiz > quiz.sql`
- Immagini e backup su un disco esterno o NAS:
  `docker compose -f onprem/docker-compose.yml cp app:/dati ./copia-dati`
- Certificato della CA interna per Active Directory: `docker compose -f onprem/docker-compose.yml cp ad-ca.pem app:/dati/ad-ca.pem`.

## Verifica dopo l'installazione
`node onprem/prova-installazione.mjs https://quiz.ospedale.it <CODICE_ADMIN>` (anche dentro il contenitore:
`docker compose -f onprem/docker-compose.yml exec app node onprem/prova-installazione.mjs http://localhost:8080 <CODICE_ADMIN>`):
crea un caso e un account di prova (immagine sintetica), prova caricamento, controllo dell'anonimato, guardia delle immagini
e risposta, poi li cancella.

## Variabili principali
`SEGRETO` (≥ 32 caratteri casuali), `CODICE_ADMIN` (o `HASH_ADMIN`), `DATABASE_URL` (la imposta docker compose),
`INDIRIZZO`, `NOME_ISTANZA`, `CONTATTO`, `SMTP_*` e `MITTENTE` (facoltativi), `CONNECT_EXTRA` (indirizzi in più per il browser,
per esempio il PACS DICOMweb), `CARTELLA_CASI`, `CARTELLA_BACKUP`, `MAX_FILE_MB` (4096), `ORA_LAVORO` (6), `BACKUP_DA_TENERE` (30).
Il server non parte senza `SEGRETO` lungo e senza codice dell'amministratore.

## Aggiornamenti (8/12/2026)
Il server controlla un minuto dopo l'avvio e poi ogni 24 ore i rilasci `onpremise-1.NNN` del repository pubblico
(`AGGIORNAMENTI_URL`, predefinito l'API di GitHub di radio-quiz-open) e li confronta con `VERSIONE_ONPREM`, la versione
scritta nell'immagine dal workflow (`sviluppo` se costruita dai sorgenti: in quel caso non segnala mai «disponibile»).
`GET /aggiornamenti` (solo l'amministratore, `?ora=1` ricontrolla subito, al massimo una volta al minuto) dà
`{ versione, ultima: { versione, data, url, note }, disponibile, controllato, errore }`; il sito mostra l'avviso
all'amministratore. Con la posta configurata, un'email a `CONTATTO` una volta per versione (`/dati/aggiornamento-avvisato.txt`).
`AGGIORNAMENTI=0` spegne il controllo. L'aggiornamento resta un comando dell'amministratore: `rilascio/aggiorna.sh`
(anche `--controlla` e `--se-nuova` per cron).

## Vulnerabilità note dei componenti (9/12/2026)
`vulnerabilita.mjs` interroga il database pubblico OSV (`api.osv.dev`, `querybatch` e `vulns/ID`) con l'inventario dei
componenti: librerie di produzione del server (`package-lock.json`), librerie del browser (`cloud/web/lib/componenti.json`,
da rigenerare con `node vulnerabilita.mjs --componenti-web` quando cambia il motore 3D o una libreria in `web/lib`) e
pacchetti Debian dell'immagine (`dpkg-query`, ecosistema `Debian:12`). L'inventario si scrive nell'immagine quando si
costruisce (`/app/inventario.json`, Dockerfile). Gravità dal punteggio CVSS v3 (calcolato dal vettore) o dal bollettino;
per pacchetto la versione che corregge tutte le vulnerabilità trovate.
- Server: 90 s dopo l'avvio e poi ogni 24 ore; `GET /vulnerabilita` (solo l'amministratore, `?ora=1`); email a `CONTATTO`
  per le nuove critiche o gravi con una correzione già pubblicata (`/dati/vulnerabilita-avvisate.txt`). `VULNERABILITA=0` lo spegne, `VULNERABILITA_URL`
  per un mirror, `INVENTARIO` per un altro file.
- Sito: Gestione → «Sicurezza dei componenti» e avviso in alto per le gravi con correzione (`cloud/web/aggiornamenti-onprem.js`).
- Immagine: base `node:22-trixie-slim` (Debian 13) con gli aggiornamenti di sicurezza al momento della costruzione.
- Rilascio: il workflow onpremise controlla l'immagine appena costruita, mette il rapporto nel riepilogo del giro e nelle
  note, e lo allega al rilascio; non ferma il rilascio.
- Riga di comando: `node vulnerabilita.mjs --controlla [inventario.json] [--md] [--json file]` (uscita 2 con vulnerabilità
  critiche). Il controllo quotidiano del sito (`strumenti_claude/controllo_quotidiano.mjs`) lo usa per il browser e il server.

## Prove
`npm install && npm test` (in `onprem/`): avvia un PostgreSQL vero in una cartella temporanea (embedded-postgres, nessuna
installazione di sistema) e prova pagina e intestazioni, accesso, caricamento firmato (firme alterate o scadute e percorsi
fuori cartella rifiutati), guardia delle immagini con Range, Fase 2, risposte degli studenti, riavvio senza perdita di dati,
eliminazione dei casi e backup; Active Directory contro un AD finto (gruppi annidati, ruoli, utenti senza gruppo, password
sbagliate o vuote, account disattivati, controller irraggiungibile); PACS contro un PACS DICOMweb finto (solo autori, solo richieste ammesse, credenziali mai al
browser, importazione completa nel browser senza dati del paziente sul disco, PACS spento). Gira anche dentro `cloud/test/esegui.sh`, quindi prima di ogni pubblicazione.

## Da fare
- Prova con un Active Directory e un PACS veri dell'ospedale (qui: AD e PACS finti nei test, Docker provato su Colima).
