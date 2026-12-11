#!/bin/bash
# uso: commit_generico.sh <patch> <messaggio> <file...>  — commit con un indice privato (solo le mie modifiche), poi
# l'indice vero si aggiorna per i file che nessun'altra sessione ha preparato
set -e
cd /Volumes/Caloggero
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
PATCH=$1; MSG=$2; shift 2
IDX=/tmp/indice-$$; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git apply --cached "$PATCH"
for N in $NUOVI; do GIT_INDEX_FILE=$IDX git add "$N"; done
GIT_INDEX_FILE=$IDX git commit -q -F "$MSG"
for F in "$@"; do
  ORA=$(git ls-files -s "$F" | awk '{print $2}'); PREC=$(git rev-parse "HEAD~1:$F" 2>/dev/null || echo nuovo)
  if [ "$ORA" = "$PREC" ] || [ -z "$ORA" ]; then git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$F"),$F"; else echo "ATTENZIONE: $F preparato da un'altra sessione, indice non toccato"; fi
done
# 11/12: anche i file nuovi vanno nell'indice vero, altrimenti il commit successivo (che parte da una sua copia) li cancella
for N in $NUOVI; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$N"),$N"; done
rm -f $IDX; git log --oneline -1
