#!/bin/bash
# commit con un indice privato: solo i file delle coronarie (placca e CAD-RADS 2.0)
cd /Volumes/Caloggero || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
C=piattaforma-quiz/cloud
F=("$C/web/coronarie.js" "$C/test/coronarie.test.mjs" "$C/mpr3d/mpr3d.src.js" "$C/mpr3d/out/mpr3d.js" "$C/web/lib/mpr3d.js" "$C/web/app.js" "$C/web/index.html" "$C/web/style.css"
   "$C/web/lingua/en.json" "$C/web/client/sw.js" "$C/web/riferimenti.html" "$C/web/riferimenti.en.html"
   strumenti_claude/riferimenti/genera_riferimenti.py strumenti_claude/riferimenti/en.py
   strumenti_claude/coronarie/patch_coro.py strumenti_claude/coronarie/prova_placca_118.mjs strumenti_claude/coronarie/commit.sh)
IDX=/tmp/idx_coro; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git add "${F[@]}" || exit 1
GIT_INDEX_FILE=$IDX git commit -q -m "Coronarie in angio-TC: placca nelle sezioni della CPR e CAD-RADS 2.0, solo metodi della letteratura

Analisi del vaso (vasi fino a 6 mm): calcio a contatto escluso dal lume, parete esterna all'interfaccia con il grasso
(-30 HU), componenti con le soglie fisse (-30..30, 31..130, 131..350, >350 HU), carico di placca, indice di
rimodellamento (>=1,1), bassa attenuazione, calcificazione puntiforme, HRP con due caratteristiche. CAD-RADS 2.0 dai
vasi analizzati (4B per tronco comune >=50% o tre vasi >=70%, P1-P4 dal calcio coronarico). Riferimenti: Cury 2022,
Shaw 2021, Motoyama 2009, Antonopoulos 2017. Prova sul caso 118 senza errori; test di modulo." || exit 1
for f in "${F[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
