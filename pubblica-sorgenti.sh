#!/bin/bash
# pubblica-sorgenti.sh: aggiorna la copia PUBBLICA del codice (github.com/salvatorepaolo/radio-quiz-open) con lo stato
# attuale del repository privato, in un solo commit per versione e SENZA la storia (che contiene dati non pubblicabili).
# Prima di inviare controlla: nessun segreto (gitleaks), nessuna email personale (quella di INOLTRO_POSTA in .segreti),
# nessun file DICOM. Esclusi i registri dei controlli quotidiani. Uso: bash pubblica-sorgenti.sh
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
set -euo pipefail
RADICE="$(cd "$(dirname "$0")" && pwd)"; cd "$RADICE"
PUB="${RADICE}/_sorgenti-pubbliche"; REMOTO="https://github.com/salvatorepaolo/radio-quiz-open.git"
[ -z "$(git status --porcelain --untracked-files=no)" ] || echo "· modifiche non salvate: non vanno nella copia pubblica (si pubblica l'ultimo commit)"
VER="$(cat piattaforma-quiz/cloud/.versione 2>/dev/null || echo '?')"; COMMIT="$(git rev-parse --short HEAD)"
# 16/12/2026: il numero della versione online, se è stata pubblicata da questo stesso commit (dopo una pubblicazione da
# GitHub Actions il file .versione del Mac resta indietro e la copia pubblica portava un numero vecchio)
VER_ONLINE="$(curl -fsS --max-time 15 https://radio-quiz.it/versione.json 2>/dev/null | python3 -c 'import json,sys; v=json.load(sys.stdin); h=sys.argv[1]; c=str(v.get("commit","")).rstrip("+"); print(v.get("numero","") if c and h.startswith(c) else "")' "$(git rev-parse HEAD)" 2>/dev/null || true)"
[ -n "$VER_ONLINE" ] && VER="$VER_ONLINE"
[ -d "$PUB/.git" ] || git clone -q "$REMOTO" "$PUB" 2>/dev/null || { mkdir -p "$PUB"; git -C "$PUB" init -q -b main; git -C "$PUB" remote add origin "$REMOTO"; }
# 7/12/2026: la copia pubblica si aggiorna anche da altre cartelle (pubblicazione dall'ultimo commit): ci si allinea a
# GitHub prima di salvare, altrimenti l'invio è rifiutato. Si pubblica uno stato intero, quindi basta spostare il ramo.
if git -C "$PUB" fetch -q origin main 2>/dev/null; then git -C "$PUB" reset -q --soft FETCH_HEAD; fi
# stato attuale, senza storia: tutto quello che git conosce tranne i registri dei controlli
find "$PUB" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
git archive HEAD | tar -x -C "$PUB"
rm -rf "$PUB/strumenti_claude/controlli"
rm -f "$PUB/piattaforma-quiz/cloud/cdk.context.json"   # cache del CDK: numero dell'account AWS e zone DNS di altri siti; si rigenera da sola
# casi a licenza NON commerciale (CC BY-NC): solo sul sito gratuito, mai nella copia pubblica né nelle installazioni (decisione dell'utente, 5/12/2026)
python3 strumenti_claude/togli_casi_nc.py "$PUB"
# parti riservate: casi, sezione e script non pubblici (decisione dell'utente, 23/12/2026)
python3 strumenti_claude/togli_riservati.py "$PUB"
# tutti i casi con le risposte: nella copia pubblica resta solo il codice (decisione dell'utente, 23/12/2026)
python3 strumenti_claude/togli_casi.py "$PUB"
rm -f "$PUB/strumenti_claude/togli_riservati.py" "$PUB/strumenti_claude/togli_casi.py"
# controlli prima di pubblicare
MIA="$(bash -c 'source piattaforma-quiz/cloud/.segreti >/dev/null 2>&1; echo "${INOLTRO_POSTA:-}"')"
if [ -n "$MIA" ] && grep -rIl --exclude-dir=.git -F "$MIA" "$PUB" >/dev/null; then echo "✖ l'email personale compare in:"; grep -rIl --exclude-dir=.git -F "$MIA" "$PUB"; exit 1; fi
DICOM=$(find "$PUB" -type f ! -path '*/.git/*' -size +132c -exec sh -c 'for f; do if [ "$(dd if="$f" bs=1 skip=128 count=4 2>/dev/null)" = DICM ]; then echo "$f"; fi; done' _ {} +) || true
[ -z "$DICOM" ] || { echo "✖ file DICOM: $DICOM"; exit 1; }
gitleaks dir --no-banner --redact -c .gitleaks.toml "$PUB" >/dev/null 2>&1 || { echo "✖ gitleaks: possibile segreto (gitleaks dir -c .gitleaks.toml $PUB -v)"; exit 1; }
REUSE="${RADICE}/piattaforma-quiz/qualita/.venv-reuse/bin/reuse"; [ -x "$REUSE" ] || REUSE="$(command -v reuse || true)"   # 16/12: GitHub Actions
if [ -x "$REUSE" ]; then "$REUSE" --root "$PUB" lint >/dev/null 2>&1 || { echo "✖ REUSE: un file senza licenza dichiarata ($REUSE --root $PUB lint)"; exit 1; }; fi
echo "✓ nessun segreto, nessuna email personale, nessun DICOM; licenze di ogni file dichiarate (REUSE)"
cd "$PUB"; git add -A
if git diff --cached --quiet; then echo "· niente di nuovo da salvare"
else git -c user.name="Salvatore Paolo Buemi" -c user.email="info@radio-quiz.it" commit -q -m "radio-quiz 1.${VER} (dal commit ${COMMIT})"; fi
git push -q -u origin main && echo "✓ copia pubblica aggiornata: versione 1.${VER}"
