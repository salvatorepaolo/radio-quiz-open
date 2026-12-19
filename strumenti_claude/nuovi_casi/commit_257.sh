#!/bin/bash
# commit con un indice privato: bozza 257 (angio-TC coronarica ImageCAS 99)
set -e
cd /Volumes/Caloggero
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
P=piattaforma-quiz; C=$P/cloud
F=("$P/casi-free/caso-tcia-257/caso.json" "$P/casi-free/caso-tcia-257/serie.json" "$C/web/lingua/casi/caso-tcia-257.json" "$C/web/lingua/casi/_titoli.json"
   "$C/test/fixture/casi-fotografia.json" strumenti_claude/nuovi_casi/caso_nc_257.py strumenti_claude/nuovi_casi/commit_257.sh)
IDX=/tmp/idx_257; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git add "${F[@]}"
GIT_INDEX_FILE=$IDX git commit -q -m "Bozza 257: angio-TC coronarica vera (ImageCAS paziente 99, CC BY-NC) per provare albero con IA, CPR, placca e CAD-RADS

Non visibile; la collezione non ha dati clinici né diagnosi: categoria, note e spiegazione da scrivere dopo la lettura
di un radiologo. Paziente non usato per addestrare la rete delle coronarie. Esclusa dalla copia pubblica (licenza NC)."
for f in "${F[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
