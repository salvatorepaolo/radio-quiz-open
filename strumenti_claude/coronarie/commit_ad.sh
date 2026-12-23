#!/bin/bash
set -e
cd /Volumes/Caloggero; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
F=(piattaforma-quiz/cloud/web/app.js strumenti_claude/coronarie/commit_ad.sh)
IDX=/tmp/idx_ad; cp .git/index $IDX; GIT_INDEX_FILE=$IDX git add "${F[@]}"
GIT_INDEX_FILE=$IDX git commit -q -m "On premise con Active Directory: pannello di dominio proposto anche se il 401 arriva dopo /api/istanza

La pagina d'accesso apriva «entra» quando la risposta 401 arrivava dopo quella dell'istanza (ordine cambiato con i
nuovi moduli caricati all'avvio): test accesso-ad nel browser di nuovo verde."
for f in "${F[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
