#!/usr/bin/env bash
# Aggiorna Quiz Radiologia on premise: backup del database, nuova immagine, riavvio. I dati (volumi) restano.
# Le versioni si cercano sul repository pubblico (github.com/salvatorepaolo/radio-quiz-open/releases, «onpremise-1.NNN»).
#   ./aggiorna.sh               → ultima versione pubblicata
#   ./aggiorna.sh 1.460         → una versione precisa
#   ./aggiorna.sh --controlla   → dice solo se c'è una versione più nuova (uscita 0: aggiornato, 10: da aggiornare)
#   ./aggiorna.sh --se-nuova    → aggiorna solo se c'è una versione più nuova; adatto a cron, per esempio ogni domenica:
#       0 3 * * 0  cd /percorso/radio-quiz-onpremise && ./aggiorna.sh --se-nuova >> aggiorna.log 2>&1
# La versione scelta si scrive in .env (VERSIONE=…): un «docker compose up -d» successivo non torna indietro.
set -euo pipefail
cd "$(dirname "$0")"
URL="$(grep -E '^AGGIORNAMENTI_URL=.+' .env 2>/dev/null | cut -d= -f2- || true)"
URL="${URL:-https://api.github.com/repos/salvatorepaolo/radio-quiz-open/releases?per_page=50}"
num() { echo "$1" | awk -F. '($1 ~ /^[0-9]+$/ && $2 ~ /^[0-9]+$/) { printf "%d%06d\n", $1, $2; exit } { print 0 }'; }
ultima() {
  curl -fsSL --max-time 30 -H 'accept: application/vnd.github+json' "$URL" \
    | grep -oE '"tag_name": *"onpremise-[0-9]+\.[0-9]+"' | grep -oE '[0-9]+\.[0-9]+' | sort -t. -k1,1n -k2,2n | tail -1
}
attuale() {   # dall'immagine del contenitore in funzione (ghcr.io/…:1.NNN), altrimenti da .env
  local id img; id="$(docker compose ps -q app 2>/dev/null || true)"
  img="$( [ -n "$id" ] && docker inspect --format '{{.Config.Image}}' "$id" 2>/dev/null || true)"
  if [ -n "$img" ]; then echo "${img##*:}"; else grep -E '^VERSIONE=' .env 2>/dev/null | cut -d= -f2 || true; fi
}
MODO="${1:-}"
case "$MODO" in
  --controlla|--se-nuova)
    U="$(ultima)"; A="$(attuale)"
    [ -n "$U" ] || { echo "✖ non riesco a leggere le versioni da $URL"; exit 1; }
    if [ "$(num "$U")" -gt "$(num "$A")" ]; then echo "Disponibile la versione $U (in uso: ${A:-sconosciuta})"
      [ "$MODO" = "--controlla" ] && exit 10
      V="$U"
    else echo "✓ già aggiornato: in uso la $A, ultima pubblicata $U"; exit 0; fi ;;
  "") V="$(ultima)"; [ -n "$V" ] || { echo "✖ non riesco a leggere le versioni da $URL: indica la versione, es. ./aggiorna.sh 1.460"; exit 1; } ;;
  -*) echo "Uso: ./aggiorna.sh [versione | --controlla | --se-nuova]"; exit 2 ;;
  *) V="$MODO" ;;
esac
echo "$(date '+%F %T') aggiorno alla versione $V"
mkdir -p backup
F="backup/prima-di-aggiornare-$(date +%Y%m%d-%H%M%S).sql.gz"
echo "Backup del database in $F"
docker compose exec -T db pg_dump -U quiz quiz | gzip > "$F"
if grep -qE '^VERSIONE=' .env 2>/dev/null; then sed -i.bak "s/^VERSIONE=.*/VERSIONE=$V/" .env && rm -f .env.bak; else echo "VERSIONE=$V" >> .env; fi
export VERSIONE="$V"
docker compose pull app
docker compose up -d
P="$(grep -E '^PORTA_ESTERNA=.+' .env 2>/dev/null | cut -d= -f2 || true)"
for _ in $(seq 1 60); do curl -fsS "http://localhost:${P:-8080}/salute" >/dev/null 2>&1 && break; sleep 2; done
echo "✓ in funzione la versione $V"; docker compose ps
