# Sicurezza / Security

## Segnalare una vulnerabilità

Scrivi a **security@radio-quiz.it** (italiano o inglese). Non aprire una issue pubblica.

Indica, se puoi:
- che cosa hai trovato e dove (sito radio-quiz.it, visualizzatore scaricabile, versione on premise con il numero di versione);
- come riprodurlo, passo per passo;
- l'impatto che ti aspetti.

Che cosa facciamo:
- confermiamo la ricezione entro **3 giorni lavorativi**;
- correggiamo le vulnerabilità gravi il prima possibile, di norma entro **30 giorni**, e le altre nella versione successiva;
- pubblichiamo la correzione con una nota nel rilascio. Le installazioni on premise vengono avvisate nelle note di rilascio su GitHub;
- se lo desideri, ti ringraziamo per nome nella pagina «Qualità e sicurezza del software».

Ti chiediamo di non divulgare la vulnerabilità prima della correzione (al più tardi 90 giorni dalla segnalazione), di non accedere a dati di altri, di non usare dati reali di pazienti e di non provare attacchi che rallentano il servizio. Chi rispetta queste regole agisce in buona fede e non sarà oggetto di azioni da parte nostra.

## Versioni supportate

Ricevono correzioni di sicurezza la versione online di radio-quiz.it e l'**ultimo rilascio** on premise («On premise 1.NNN» nei Releases). Per aggiornare un'installazione: `./aggiorna.sh`.

## Verificare un rilascio on premise

Ogni rilascio contiene l'elenco dei componenti (SBOM) in formato SPDX e CycloneDX. L'immagine Docker è firmata con Sigstore (firma senza chiavi, dal workflow di GitHub Actions di questo repository) e porta le attestazioni di provenienza e SBOM:

```bash
cosign verify ghcr.io/salvatorepaolo/radio-quiz-onpremise:1.NNN \
  --certificate-identity-regexp '^https://github\.com/salvatorepaolo/radio-quiz-open/\.github/workflows/onpremise\.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

---

## Reporting a vulnerability

Email **security@radio-quiz.it** (Italian or English); please do not open a public issue. We acknowledge within 3 working days, fix serious issues as soon as possible (normally within 30 days) and publish the fix with a release note. Please do not disclose before the fix (at most 90 days after the report), do not access other people's data, do not use real patient data and do not run tests that degrade the service. Good-faith research that follows these rules will not be pursued.

Supported: the online version of radio-quiz.it and the latest on-premise release. Each on-premise release ships an SBOM (SPDX and CycloneDX); the Docker image is signed with Sigstore keyless signing and carries provenance and SBOM attestations (see the command above).
