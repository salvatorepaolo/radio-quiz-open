#!/bin/bash
# pubblica_da_git.sh (7/12/2026): pubblica radio-quiz.it dall'ULTIMO COMMIT, non dalla cartella di lavoro.
# Perché: più sessioni lavorano insieme sulla stessa cartella; pubblicandola così com'è andava online anche il lavoro a
# metà degli altri (casi senza traduzioni, test rossi, il 6/12 un app.js di 1 byte copiato mentre veniva riscritto).
# Come: una copia separata della cartella (git worktree) all'ultimo commit in /Volumes/Caloggero/.pubblica_wt. I file
# che git ignora (immagini dei casi, modelli dell'IA, node_modules, segreti) vengono dalla cartella di lavoro: le immagini
# e i modelli come copie APFS (cp -c: istantanee, senza spazio in più), cache e segreti come collegamenti, così quello
# che la pubblicazione aggiorna (impronte dei casi caricati, immagini compresse, segreti) resta nella cartella di lavoro.
# I file nuovi o modificati e non salvati in git restano fuori. Blocco: una sola pubblicazione alla volta.
# Uso: bash pubblica_da_git.sh  (SOLO_COPIA=1: prepara la copia e si ferma, per provarla)   (lo usa pubblica_vetrina.sh; pubblica.command da solo pubblica ancora la cartella)
export PATH=/opt/homebrew/bin:$PATH
R=/Volumes/Caloggero; WT="$R/.pubblica_wt"; Q=piattaforma-quiz; LOCK=/tmp/radioquiz-pubblica.lock
# --- blocco
if ! mkdir "$LOCK" 2>/dev/null; then
  P=$(cat "$LOCK/pid" 2>/dev/null)
  if [ -n "$P" ] && kill -0 "$P" 2>/dev/null; then echo "✗ un'altra pubblicazione è in corso (processo $P): non pubblico"; exit 3; fi
  rm -rf "$LOCK"; mkdir "$LOCK" || { echo "✗ blocco $LOCK non disponibile"; exit 3; }
fi
echo $$ > "$LOCK/pid"; trap 'rm -rf "$LOCK"' EXIT
export PUBBLICA_BLOCCO_PRESO=1
cd "$R" || exit 1
COMMIT=$(git rev-parse HEAD) || exit 1
echo "· pubblico l'ultimo commit: $(git log -1 --format='%h %s' | cut -c1-100)"
FUORI=$(git status --porcelain -- "$Q" | grep -vE '(cloud/\.versione|cloud/web/versione\.json|cloud/web/sitemap\.xml|cloud/web/casi-clinici/|/AGGIORNA)$' -c)
[ "$FUORI" -gt 0 ] && echo "· $FUORI file nuovi o modificati non sono salvati in git: restano fuori dalla pubblicazione"
# --- copia separata all'ultimo commit
git worktree remove --force "$WT" >/dev/null 2>&1; rm -rf "$WT"; git worktree prune
git worktree add -q --detach "$WT" "$COMMIT" || { echo "✗ copia separata non riuscita"; exit 1; }
N_COP=0; N_COL=0
while IFS= read -r p; do
  p=${p%/}
  case "$p" in
    "$Q"/cloud/.web-pub|"$Q"/cloud/.log-*|*/.DS_Store|*.bak*|"$Q"/casi|"$Q"/casi/*) continue ;;   # rifatti dalla pubblicazione; ../casi (Polime) non serve alla vetrina
    */node_modules|*/.venv*|*/venv|"$Q"/cloud/.casi-br|"$Q"/cloud/.casi-pk|"$Q"/cloud/.segreti|"$Q"/cloud/.uscite.json|"$Q"/cloud/cdk.out)
      mkdir -p "$WT/$(dirname "$p")"; [ -e "$WT/$p" ] || ln -s "$R/$p" "$WT/$p"; N_COL=$((N_COL + 1)) ;;
    "$Q"/casi-free/*/*)   # immagini di un caso: solo se il caso è nel commit
      ID=$(echo "$p" | cut -d/ -f1-3); [ -f "$WT/$ID/caso.json" ] || continue
      mkdir -p "$WT/$(dirname "$p")"; cp -cpR "$R/$p" "$WT/$p" && N_COP=$((N_COP + 1)) ;;
    *) mkdir -p "$WT/$(dirname "$p")"; cp -cpR "$R/$p" "$WT/$p" && N_COP=$((N_COP + 1)) ;;
  esac
done < <(git ls-files -o -i --exclude-standard --directory -- "$Q")
# file che la pubblicazione rigenera ma che git conserva vecchi (versione.json: numero dei casi della home, letto dai test
# prima di essere riscritto; .versione: numero della versione): quelli della cartella di lavoro
for f in "$Q/cloud/web/versione.json" "$Q/cloud/.versione"; do [ -f "$R/$f" ] && cp -p "$R/$f" "$WT/$f"; done
# date dei file: git le mette tutte a «adesso», ma la pubblicazione decide dalla data se un caso.json va caricato (se è
# più recente di quello online; altrimenti tiene le modifiche fatte con l'editor del sito) e aws s3 sync confronta le date.
# Quindi: file uguale a quello della cartella di lavoro → la sua data; diverso → la data del suo ultimo commit.
python3 - "$R" "$WT" "$Q" <<'PY'
import os, subprocess, sys, filecmp
R, WT, Q = sys.argv[1:4]; ug = di = 0
for p in subprocess.run(['git', '-C', WT, 'ls-files', '-z', '--', Q], capture_output=True).stdout.decode().split('\0'):
    w, r = os.path.join(WT, p), os.path.join(R, p)
    if not p or not os.path.isfile(w) or os.path.islink(w): continue
    if os.path.isfile(r) and filecmp.cmp(w, r, shallow=False): st = os.stat(r); os.utime(w, (st.st_atime, st.st_mtime)); ug += 1
    else:
        t = subprocess.run(['git', '-C', WT, 'log', '-1', '--format=%ct', '--', p], capture_output=True, text=True).stdout.strip()
        if t: os.utime(w, (int(t), int(t))); di += 1
print(f'· date dei file: {ug} come nella cartella di lavoro, {di} dalla data del commit')
PY
echo "· copia separata pronta: $N_COP file o cartelle ignorati da git copiati, $N_COL collegati"
[ -n "${SOLO_COPIA:-}" ] && { echo "· SOLO_COPIA: mi fermo qui, la copia resta in $WT"; exit 0; }
# --- pubblicazione dalla copia
export RADICE_Q="$WT/$Q"
( cd "$WT/$Q/cloud" && bash pubblica.command < /dev/null ); E=$?   # < /dev/null: in screen «Premi invio» aspetterebbe per sempre
# --- quello che la pubblicazione scrive e serve anche dopo: torna nella cartella di lavoro
C="$R/$Q/cloud"; W="$WT/$Q/cloud"
NV=$(cat "$W/.versione" 2>/dev/null || echo 0); NM=$(cat "$C/.versione" 2>/dev/null || echo 0)
[ "$NV" -gt "$NM" ] 2>/dev/null && cp -p "$W/.versione" "$C/.versione"
for f in "$W"/.log-*.txt; do [ -f "$f" ] && cp -p "$f" "$C/"; done
if [ "$E" -eq 0 ]; then
  cp -p "$W/web/versione.json" "$C/web/versione.json"
  # file AGGIORNA usati da questa pubblicazione: tolti anche nella cartella di lavoro (come faceva pubblica.command)
  for a in $(git -C "$WT" ls-files -- "$Q/casi-free/*/AGGIORNA"); do [ -f "$WT/$a" ] || rm -f "$R/$a"; done
fi
git worktree remove --force "$WT" >/dev/null 2>&1 || rm -rf "$WT"; git worktree prune
exit "$E"
