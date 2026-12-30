#!/bin/bash
# Test di non regressione di radio-quiz.it: li lancia pubblica.command prima di pubblicare (si possono lanciare
# anche a mano: bash cloud/test/esegui.sh). Simulatore locale con i casi veri e un database vuoto in memoria:
# niente viene scritto online né nella cartella dei casi.
#   anonimizza.test.mjs anonimizzazione DICOM nel browser: dati inventati tolti, pixel e UID, esclusioni, controlli
#   studi-caso.test.mjs studi del caso (testo, precedente, tappe) e «I miei casi» (7/12)
#   dati-personali.test.mjs dati del paziente nei TESTI dei casi: regole, niente falsi positivi sui casi veri, API (7/12)
#   anonimizza-fuzz.test.mjs 1000 DICOM a caso con dati inventati e file rovinati: niente esce (FUZZ_GIRI=n, FUZZ_SEME=n)
#   anonimizza-py.test.mjs anonimizza.py (Mac): unittest e stessi UID del browser (si salta senza pydicom)
#   strumenti-py.test.mjs controlla.py e anteprime.py (preparazione dei casi) su casi inventati
#   logica.test.mjs   server: punteggi, comunicazione, referto, punto, controlli, password, gettoni, URL S3 (vettore AWS)
#   analisi.test.mjs  analisi didattica per i docenti: discriminazione, secondari mancati, calibrazione, mappa degli errori
#   referto.test.mjs  referto PDF, Word e stampa: file ben formati, accenti, pagine, figure, testo dell'utente
#   logica-avvisi.test.mjs conservazione dei dati (cancellazioni con avviso), promemoria, riepiloghi ai docenti, email
#   api-iscrizione.test.mjs iscrizione, conferma email, nuova password, blocco, diritti (profilo, i miei dati, cancellazione)
#   api-freno.test.mjs: freno ai robot sulle iscrizioni (soglie, verifica anti-robot, blocco per IP)
#   passkey.test.mjs, api-passkey.test.mjs: passkey (WebAuthn) con un autenticatore finto (firma, rifiuti, accesso dal simulatore)
#   api-google.test.mjs accesso con Google (Google finto nel simulatore): prima volta, account esistenti, attesa, errori
#   api-sfide.test.mjs  sfide tra amici: anteprima pubblica, classifica facoltativa, punteggi dopo l'adesione, limiti, uscita
#   api-attestati.test.mjs  attestati condivisibili /a/<codice>: firma, verifica sui risultati, codice manomesso
#   api-classifiche.test.mjs  classifiche per paese e università: consenso, minimo 3 persone, nessun nome
#   api-stagione.test.mjs     sfida a stagioni: solo i casi della sfida, scelta multipla, nickname unico, classifica con consenso
#   api-badge.test.mjs  badge da condividere /b/<codice>: calcolo dai risultati, solo badge ottenuti, codice manomesso
#   api-congressi.test.mjs  congressi e lezioni in aula: platea senza accesso, una risposta per persona, regia del solo creatore
#   api-concorsi.test.mjs  concorsi con correzione anonima ed esportazione/importazione dei casi: buste cifrate, id del compito, voti, graduatoria
#   modelli-referto.test.mjs  modelli di referto: titoli esclusi dalla correzione, classe di dose, conclusioni, riferimenti delle linee guida
#   turno-tsrm.test.mjs «Il turno del TSRM»: contenuti, partita ripetibile, casi aperti a tutti (30/12)
#   api-livelli.test.mjs  domande per profilo (studenti, medici non radiologi, TSRM): varianti senza soluzioni, punteggio sulla variante
#   api-proposte.test.mjs casi proposti dagli iscritti: senza controllo dell'anonimato positivo non si pubblicano
#   api-anonimato.test.mjs Fase 2 (scuole/aziende): checklist, caso da controllare, registro dei caricamenti
#   fase2-browser.test.mjs scuola: caricamento con checklist, controllo dell'anonimato, registro, pubblicazione (browser)
#   ocr.test.mjs      OCR nel browser (Tesseract.js): nome e data inventati impressi trovati, solo forme mascherate
#   vetrino-tiff.test.mjs vetrini dal pannello: pulizia nel browser, secondo controllo del server, solo autori
#   proprieta.test.mjs regole della correzione su migliaia di casi e risposte a caso (fast-check; FC_GIRI, FC_SEME)
#   api-fuzz.test.mjs     400 richieste a caso a tutte le rotte: mai errori del server, dettagli interni o dati altrui (API_GIRI)
#   date.test.mjs         scadenze in ora italiana, cambio dell'ora, fine mese e fine anno, fuso del server indifferente
#   formati.test.mjs      sintassi DICOM rare: deflate decompresso e letto come l'originale
#   casi.test.mjs     correzione di ogni caso con risposte tipo: proprietà e fotografia (fixture/casi-fotografia.json)
#   traduzioni.test.mjs struttura dei testi inglesi, nessun testo nuovo senza traduzione, segnaposto
#   moduli.test.mjs   correzione IA (parti senza modello), ecocardio, analisi, referto HTML, oggetti DICOM prodotti
#   interpola / registra / vaso / levelset .test.mjs   algoritmi del visualizzatore (7/12): B-spline cubica, coregistrazione deformabile, Frangi + fast marching + FWHM, contorno attivo
#   pagina.test.mjs   moduli precaricati, cache del client, niente script nella pagina
#   scale.test.mjs    scale e classificazioni: calcoli (unità) e fotografia di non regressione
#   api.test.mjs      regole di sicurezza, correzione, percorsi, esami, funzioni del caso
#   limiti.test.mjs   piattaforme dei clienti: utenti massimi, scadenza, sospensione
#   ../../onprem/test  on premise: server con PostgreSQL, caricamenti firmati, guardia, riavvio, backup
#   clinici.test.mjs  strumenti clinici su dati sintetici: costole srotolate, perfusione TC, curve, anca, dismetria, endoscopia
#   browser.test.mjs  pagine principali senza errori JavaScript, un caso risposto, MPR/3D, telefono (Playwright)
cd "$(dirname "$0")" || exit 1
if [ ! -d node_modules/playwright ] || [ ! -f .chromium-pronto ]; then
  echo "  preparo Playwright e Chromium per i test nel browser (solo la prima volta, circa 150 MB)…"
  if npm install --no-audit --no-fund --silent >/dev/null 2>&1 && npx --yes playwright install chromium >/dev/null 2>&1; then touch .chromium-pronto
  else echo "  Playwright non installato: eseguo solo i test dell'API"; fi
fi
# 29/11: un test che non passa si riprova una volta sola (solo i test falliti, con i loro hook), con --test-rerun-failures
# di Node: le prove nel browser possono scadere se il Mac è occupato da altri lavori. Un difetto vero fallisce due volte e
# ferma la pubblicazione; quelli passati al secondo tentativo restano scritti nel log («⚠ passati al secondo tentativo»).
due_tentativi() {   # uso: due_tentativi <file di stato> <argomenti di node --test>
  local stato=$1; shift; rm -f "$stato"
  local giro; giro=$(mktemp)
  node --test --test-reporter=spec --test-rerun-failures="$stato" "$@" > "$giro" 2>&1 && { cat "$giro"; rm -f "$giro" "$stato"; return 0; }
  cat "$giro"; echo; echo "  ↻ alcuni test non sono passati: li riprovo una volta"
  node --test --test-reporter=spec --test-rerun-failures="$stato" "$@" > "$giro" 2>&1; local es=$?
  cat "$giro"
  [ $es -eq 0 ] && grep -E '^ *✔' "$giro" | grep -v 'passed on attempt' | sed 's/^ */  ⚠ passati al secondo tentativo: /'
  rm -f "$giro" "$stato"; return $es
}
# 25/12: in coda anche i file di test che qui non sono elencati per nome: un test nuovo gira da solo
ALTRI=(); for f in *.test.mjs; do grep -qE "(^| )${f//./\\.}( |$)" <(grep '^due_tentativi "' esegui.sh) || ALTRI+=("$f"); done
due_tentativi "${TMPDIR:-/tmp}/rq-test-cloud.json" pagina.test.mjs worklist.test.mjs turno-tsrm.test.mjs programma.test.mjs scale.test.mjs anonimizza.test.mjs anonimizza-fuzz.test.mjs anonimizza-py.test.mjs strumenti-py.test.mjs moduli.test.mjs interpola.test.mjs registra.test.mjs vaso.test.mjs levelset.test.mjs analisi.test.mjs referto.test.mjs logica.test.mjs logica-avvisi.test.mjs proprieta.test.mjs casi.test.mjs traduzioni.test.mjs api.test.mjs api-iscrizione.test.mjs api-google.test.mjs passkey.test.mjs api-passkey.test.mjs api-freno.test.mjs api-sfide.test.mjs api-attestati.test.mjs api-classifiche.test.mjs api-stagione.test.mjs api-badge.test.mjs api-congressi.test.mjs api-concorsi.test.mjs modelli-referto.test.mjs api-livelli.test.mjs api-proposte.test.mjs api-notifiche.test.mjs api-classe-link.test.mjs api-anonimato.test.mjs ocr.test.mjs fase2-browser.test.mjs vetrino-tiff.test.mjs dati-personali.test.mjs studi-caso.test.mjs api-fuzz.test.mjs date.test.mjs formati.test.mjs azienda.test.mjs limiti.test.mjs automazione.test.mjs account_admin.test.mjs cmr.test.mjs t2star.test.mjs clinici.test.mjs browser.test.mjs "${ALTRI[@]}"
ESITO=$?
# on premise (piattaforma-quiz/onprem): server unico con un PostgreSQL vero (embedded-postgres, nessuna installazione di sistema).
# 2/12: un file alla volta: in parallelo i PostgreSQL embedded si disturbano (scadenze e 404 casuali che fermavano la pubblicazione)
if [ -d ../../onprem/node_modules/embedded-postgres ]; then
  # senza i segreti del sito (pubblica.command esporta HASH_ADMIN e SEGRETO): i test on premise usano i loro codici di prova
  (cd ../../onprem && export -f due_tentativi && env -u HASH_ADMIN -u CODICE_ADMIN -u SEGRETO -u SEGRETO_ORIGINE -u DATABASE_URL -u PORTA bash -c 'due_tentativi "${TMPDIR:-/tmp}/rq-test-onprem.json" --test-concurrency=1 test/') || ESITO=1
else echo "  on premise: dipendenze non installate (cd piattaforma-quiz/onprem && npm install): test saltati"; fi
exit $ESITO
