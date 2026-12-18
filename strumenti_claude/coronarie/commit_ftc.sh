#!/bin/bash
# commit con un indice privato: solo i file della funzione del VS in TC
cd /Volumes/Caloggero || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
C=piattaforma-quiz/cloud
F=("$C/web/funzione-tc.js" "$C/test/funzione-tc.test.mjs" "$C/web/app.js" "$C/web/index.html" "$C/web/lingua/en.json" "$C/web/client/sw.js" "$C/web/riferimenti.html" "$C/web/riferimenti.en.html" "$C/test/browser.test.mjs"
   strumenti_claude/riferimenti/genera_riferimenti.py strumenti_claude/riferimenti/en.py
   strumenti_claude/coronarie/patch_ftc.py strumenti_claude/coronarie/commit_ftc.sh)
IDX=/tmp/idx_ftc; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git add "${F[@]}" || exit 1
GIT_INDEX_FILE=$IDX git commit -q -m "Funzione del ventricolo sinistro dalla TC cardiaca multifase (strumento FE nelle Altre misure)

Tre clic (centro della cavità, apice, centro della mitrale), poi in ogni fase della stessa acquisizione la cavità con la
crescita di regione a soglia (metà tra sangue e miocardio) sotto il piano mitralico, papillari inclusi; VTD, VTS,
gittata, frazione di eiezione, indici con la superficie corporea. Fantoccio nei test di modulo, prova nel browser." || exit 1
for f in "${F[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
