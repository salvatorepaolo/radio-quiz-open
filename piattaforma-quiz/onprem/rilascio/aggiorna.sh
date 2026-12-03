#!/usr/bin/env bash
# Aggiorna Quiz Radiologia on premise: backup del database, nuova immagine, riavvio. I dati (volumi) restano.
#   ./aggiorna.sh            → ultima versione pubblicata (tag «latest»)
#   ./aggiorna.sh 1.390      → una versione precisa
set -euo pipefail
cd "$(dirname "$0")"
V="${1:-latest}"
mkdir -p backup
F="backup/prima-di-aggiornare-$(date +%Y%m%d-%H%M%S).sql.gz"
echo "Backup del database in $F"
docker compose exec -T db pg_dump -U quiz quiz | gzip > "$F"
export VERSIONE="$V"
docker compose pull app
docker compose up -d
echo "✓ in funzione la versione $V"; docker compose ps
