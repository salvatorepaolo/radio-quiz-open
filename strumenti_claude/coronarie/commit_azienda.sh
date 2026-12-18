#!/bin/bash
# commit con un indice privato: albero coronarico facoltativo nella versione per le aziende
set -e
cd /Volumes/Caloggero
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
P=piattaforma-quiz; C=$P/cloud
F=("$C/api/logica.mjs" "$C/pubblica.command" "$C/web/app.js" "$C/web/coronarie-ia.js" "$C/web/docenti.js" "$C/web/index.html" "$C/web/licenze.html" "$C/web/lingua/en.json"
   "$C/web/modelli-ia/coronarie-v1/LEGGIMI.txt" "$C/web/modelli-ia/coronarie-v1/LICENSE-dati-addestramento.txt" "$C/web/style.css"
   "$P/onprem/Dockerfile" "$P/onprem/LEGGIMI.md" "$P/onprem/server.mjs" "$P/onprem/scarica-coronarie.mjs"
   strumenti_claude/coronarie/patch_azienda.py strumenti_claude/coronarie/commit_azienda.sh)
IDX=/tmp/idx_az; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git add "${F[@]}"
GIT_INDEX_FILE=$IDX git commit -q -m "Albero coronarico con IA anche nella versione per le aziende, facoltativo

La rete (pesi MIT, dati di addestramento ImageCAS CC BY-NC) non è nell'immagine: l'amministratore la scarica con
onprem/scarica-coronarie.mjs --accetto-dati-non-commerciali (rilascio coronarie-nc-1, SHA-256) e la accende in
Gestione casi → Funzioni con IA (impostazione coronarieNC, spenta all'installazione). Senza, il pulsante resta nascosto."
for f in "${F[@]}"; do m=$(git ls-tree HEAD "$f" | awk '{print $1}'); git update-index --add --cacheinfo "$m,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
