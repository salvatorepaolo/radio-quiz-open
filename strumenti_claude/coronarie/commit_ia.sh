#!/bin/bash
# commit dell'albero coronarico con IA da una copia pulita (worktree): app.js, index.html, style.css ed en.json hanno
# modifiche di altre sessioni non ancora salvate, che restano dove sono
set -e
cd /Volumes/Caloggero
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
WT=/Volumes/Caloggero/.coro_wt; C=piattaforma-quiz/cloud
VECCHIO=$(git rev-parse HEAD)
git worktree add -q --detach "$WT" HEAD
for d in "$C" "$C/test" "$C/mpr3d" piattaforma-quiz/onprem piattaforma-quiz/qualita; do [ -d "$d/node_modules" ] && ln -s "/Volumes/Caloggero/$d/node_modules" "$WT/$d/node_modules"; done
NUOVI=("$C/web/coronarie-ia.js" "$C/web/coronarie-worker.js" "$C/web/modelli-ia/coronarie-v1/LEGGIMI.txt" "$C/web/modelli-ia/coronarie-v1/LICENSE-dati-addestramento.txt"
  "$C/web/modelli-ia/coronarie-v1/LICENSE-modello-MIT.txt" "$C/web/modelli-ia/coronarie-v1/LICENSE-onnxruntime-web.txt"
  strumenti_claude/coronarie/patch_ia.py strumenti_claude/coronarie/commit_ia.sh strumenti_claude/coronarie/esporta_onnx.py strumenti_claude/coronarie/quantizza.py
  strumenti_claude/coronarie/prova_onnx_imagecas.py strumenti_claude/coronarie/prova_js.mjs strumenti_claude/coronarie/nifti_a_raw.py
  strumenti_claude/coronarie/estrai_segmento_zip.py strumenti_claude/coronarie/prova_browser_ia.mjs)
for f in "${NUOVI[@]}"; do mkdir -p "$WT/$(dirname "$f")"; cp "$f" "$WT/$f"; done
python3 "$WT/strumenti_claude/coronarie/patch_ia.py" "$WT/$C/web"
MOD=("$C/web/app.js" "$C/web/index.html" "$C/web/style.css" "$C/web/lingua/en.json" "$C/web/client/sw.js" "$C/web/licenze.html" "$C/pubblica.command")
cd "$WT"
git add "${NUOVI[@]}" "${MOD[@]}"
git commit -q -m "Albero coronarico con IA nel visualizzatore: rete 3D U-Net (MIT) addestrata su ImageCAS, nel browser

Pulsante in Altre misure: la rete (ONNX int8, 19 MB, onnxruntime-web in più processi) segmenta le coronarie nel
computer dell'utente; preparazione come nell'addestramento (RAS 1 mm, finestra -260..760, riduzione del rumore TV di
Chambolle), finestre 96 al 50%. Il risultato è una segmentazione correggibile con pennello e gomma (STL, DICOM SEG).
Dice sui casi ImageCAS non usati in addestramento 0,71-0,84. Dati CC BY-NC: solo sito gratuito e visualizzatore
scaricabile, esclusa dalla pubblicazione per le aziende."
NUOVO=$(git rev-parse HEAD)
cd /Volumes/Caloggero
git update-ref refs/heads/main "$NUOVO" "$VECCHIO"
for f in "${NUOVI[@]}" "${MOD[@]}"; do git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$f"),$f"; done
git update-index --cacheinfo "100755,$(git rev-parse "HEAD:$C/pubblica.command"),$C/pubblica.command" 2>/dev/null || true
git worktree remove --force "$WT"
git log --oneline -1
