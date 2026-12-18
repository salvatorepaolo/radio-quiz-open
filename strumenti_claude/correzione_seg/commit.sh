#!/bin/bash
# commit con un indice privato: solo i file della correzione delle segmentazioni
cd /Volumes/Caloggero || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
F=(piattaforma-quiz/cloud/web/app.js piattaforma-quiz/cloud/web/index.html piattaforma-quiz/cloud/web/lingua/en.json piattaforma-quiz/cloud/web/client/sw.js
   piattaforma-quiz/cloud/web/maschere-modifica.js piattaforma-quiz/cloud/test/maschere-modifica.test.mjs piattaforma-quiz/cloud/test/browser.test.mjs
   piattaforma-quiz/cloud/web/aiuto.json piattaforma-quiz/cloud/web/lingua/en/aiuto.json strumenti_claude/correzione_seg/patch_seg.py strumenti_claude/correzione_seg/commit.sh)
IDX=/tmp/idx_seg; cp .git/index $IDX
GIT_INDEX_FILE=$IDX git add "${F[@]}" || exit 1
GIT_INDEX_FILE=$IDX git commit -q -m "Visualizzatore: pennello e gomma 3D sulle segmentazioni, interpolazione tra le immagini, rimozione delle isole, STL per la stampa 3D

Strumento «Pennello e gomma» (menu Altre misure): corregge il Volume semiautomatico o disegna una segmentazione nuova;
raggio in mm, disco o sfera 3D, Alt = gomma, annulla. Interpolazione di forma con distanza con segno (Raya e Udupa 1990),
componenti connesse 3D, superficie STL (marching tetrahedra) in coordinate del paziente. Volume, media e RECIST
ricalcolati. STL e DICOM SEG solo nel visualizzatore scaricabile. Test di modulo e nel browser." || exit 1
for f in "${F[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git log --oneline -1
