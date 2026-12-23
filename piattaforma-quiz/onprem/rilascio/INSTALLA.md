# Quiz Radiologia on premise — installazione con l'immagine pronta

La stessa piattaforma di radio-quiz.it, su un server dell'ospedale o dell'università. Nessun servizio esterno: casi,
account e risultati restano nella rete dell'ospedale. Parte **vuota** (nessun caso delle collezioni pubbliche): ogni
scuola carica i propri casi dal pannello, con anonimizzazione nel browser, OCR, checklist e controllo prima della
pubblicazione. Codice sorgente (EUPL-1.2): https://github.com/salvatorepaolo/radio-quiz-open

Uso didattico: **non è un dispositivo medico** e non va usata per la diagnosi.

## Requisiti
- Linux con Docker e il plugin `docker compose` (anche Docker Desktop su Windows o macOS per una prova);
- indicativamente 4 vCPU, 8 GB di RAM e disco per i casi (una TC compressa: da qualche decina a qualche centinaio di MB);
- immagine per **amd64** e **arm64**.

## Installazione
```bash
unzip radio-quiz-onpremise-<versione>.zip && cd radio-quiz-onpremise
cp .env.esempio .env
nano .env        # PG_PASSWORD, SEGRETO, CODICE_ADMIN, INDIRIZZO, NOME_ISTANZA, CONTATTO (e SMTP per gli inviti)
docker compose up -d
```
Per generare password e segreti: `openssl rand -base64 32`.

Il servizio ascolta sulla porta 8080 (`PORTA_ESTERNA` per cambiarla). **HTTPS**: davanti va il proxy dell'ospedale
(nginx, Apache, F5…) con il suo certificato e `INDIRIZZO=https://…`. Il proxy deve lasciar passare caricamenti fino a
4 GB (vetrini): per nginx `client_max_body_size 4g; proxy_request_buffering off;`.

Primo accesso: «Entra con un codice» con `CODICE_ADMIN`; poi Gestione → Iscritti e docenti → «Invia invito» (serve lo
SMTP) oppure account con codice d'accesso. Active Directory (LDAPS) e PACS (DICOMweb oppure DIMSE C-FIND/C-MOVE/C-GET; con C-MOVE aprire la porta 11112 verso il PACS) sono facoltativi: variabili `AD_*` e
`PACS_*` in `.env`, spiegate nel `LEGGIMI.md` del repository (cartella `piattaforma-quiz/onprem`).

## Parti facoltative
Tutto il resto funziona senza Internet. Due funzioni hanno bisogno di file che non sono nell'immagine; si aggiungono una
volta sola nel volume `/dati` e restano anche dopo gli aggiornamenti:

- **Correzione del referto con IA** (modello Qwen3-4B, Apache-2.0, circa 2,3 GB, gira nel browser di chi la usa).
  Senza il modello sul server la correzione con IA non compare.
  ```bash
  docker compose exec app node onprem/scarica-modello-referto.mjs
  ```
  Serve che il server raggiunga huggingface.co e github.com durante il download. Se non può: lanciarlo su un altro
  computer con Node.js (`DATI=./copia node onprem/scarica-modello-referto.mjs` dal codice sorgente) e copiare la
  cartella `copia/modello-referto` nel volume (`docker compose cp copia/modello-referto app:/dati/`).
- **Età ossea con IA** (licenza **non commerciale**: dataset RSNA Pediatric Bone Age e metodo Deeplasia, CC BY-NC 4.0).
  Solo se l'uso dell'ente è non commerciale (formazione, ricerca):
  ```bash
  docker compose exec app node onprem/scarica-eta-ossea.mjs --accetto-licenza-non-commerciale
  ```
  Senza, lo strumento «Età ossea» resta con il solo atlante di confronto.

## Verifica
Con Node.js 20 o più recente, da qualunque computer che raggiunge il server:
```bash
node prova-installazione.mjs https://quiz.ospedale.it <CODICE_ADMIN>
```
Crea un caso e uno specializzando di prova (immagine sintetica, nessun dato reale), prova caricamento, controllo
dell'anonimato, guardia delle immagini e risposta, poi cancella tutto.

## Aggiornamento
Il server controlla ogni giorno se sul repository pubblico c'è una versione più nuova
(https://github.com/salvatorepaolo/radio-quiz-open/releases, rilasci «On premise 1.NNN»). Se c'è:
- l'amministratore vede nel sito un avviso con la versione in uso, quella nuova e il comando per aggiornare;
- con la posta configurata (`SMTP_HOST`, `MITTENTE`) arriva un'email a `CONTATTO`, una volta per versione.

Serve l'accesso a Internet del server verso `api.github.com`. Senza, mettere `AGGIORNAMENTI=0` in `.env`; con un mirror
interno dei rilasci, `AGGIORNAMENTI_URL`.

### Sicurezza dei componenti
Ogni giorno il server controlla anche le **vulnerabilità note** dei suoi componenti (librerie del server e del browser,
pacchetti del sistema dell'immagine) nel database pubblico [OSV](https://osv.dev): a OSV vanno solo nomi e versioni dei
componenti, nessun dato. L'amministratore vede l'elenco nel sito, **Gestione → Sicurezza dei componenti**, con la gravità
e, pacchetto per pacchetto, la versione che corregge; se ce ne sono di critiche o gravi **con una correzione già
pubblicata** compare anche un avviso in alto e, con la posta configurata, arriva un'email a `CONTATTO` (una volta per
vulnerabilità). Quelle ancora senza correzione restano solo nell'elenco. Si correggono aggiornando la
piattaforma (`./aggiorna.sh`) quando esce la versione con le librerie aggiornate. Ogni rilascio porta l'elenco
`radio-quiz-onpremise-1.NNN.vulnerabilita.json` del giorno in cui è stato fatto.
Serve l'accesso a `api.osv.dev`; `VULNERABILITA=0` spegne il controllo (si spegne anche con `AGGIORNAMENTI=0`),
`VULNERABILITA_URL` per un mirror interno dell'API di OSV.

```bash
./aggiorna.sh               # ultima versione pubblicata
./aggiorna.sh 1.460         # una versione precisa
./aggiorna.sh --controlla   # dice solo se c'è una versione più nuova
./aggiorna.sh --se-nuova    # aggiorna solo se c'è una versione più nuova
```
Fa prima un backup del database in `backup/`. I dati stanno nei volumi Docker `pgdati` e `quizdati` e restano.
La versione scelta si scrive in `.env` (`VERSIONE=…`); per restare su una versione fissa basta non aggiornare.

Aggiornamento automatico (facoltativo), per esempio ogni domenica alle 3, con `crontab -e`:
```
0 3 * * 0  cd /percorso/radio-quiz-onpremise && ./aggiorna.sh --se-nuova >> aggiorna.log 2>&1
```

## Backup
Ogni giorno alle 06:00 la piattaforma salva il database in `/dati/backup` (ultimi 30). Va copiato fuori dal server con
il sistema di backup dell'ospedale, insieme ai casi:
```bash
docker compose cp app:/dati ./copia-dati
```

## Cosa contiene l'immagine
`ghcr.io/salvatorepaolo/radio-quiz-onpremise`: Node.js 22, il codice della piattaforma e i modelli di IA usati **nel
browser** (TotalSegmentator, MONAI noduli polmonari, SynthSeg: Apache 2.0; onnxruntime-web: MIT; licenze in
`/app/cloud/web/modelli-ia`). È costruita su GitHub Actions dai sorgenti pubblici e provata con `prova-installazione.mjs`
prima di essere pubblicata. Gira come utente non privilegiato e scrive solo in `/dati`.
