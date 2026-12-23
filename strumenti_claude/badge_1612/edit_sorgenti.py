# 16/12/2026: copia pubblica (radio-quiz-open) — numero di versione da quello online e aggiornamento anche dalla
# pubblicazione di GitHub Actions, se c'è il segreto SORGENTI_TOKEN (permesso di scrittura solo su radio-quiz-open)
import pathlib
def cambia(f, v, n, k):
    p = pathlib.Path(f); s = p.read_text()
    if k in s: return
    assert s.count(v) == 1, (f, v[:70]); p.write_text(s.replace(v, n))
# 1. versione: quella pubblicata se il commit online è l'HEAD (le pubblicazioni da GitHub non aggiornano .versione del Mac)
cambia('pubblica-sorgenti.sh',
 'VER="$(cat piattaforma-quiz/cloud/.versione 2>/dev/null || echo \'?\')"; COMMIT="$(git rev-parse --short HEAD)"',
 'VER="$(cat piattaforma-quiz/cloud/.versione 2>/dev/null || echo \'?\')"; COMMIT="$(git rev-parse --short HEAD)"\n'
 '# 16/12/2026: il numero della versione online, se è stata pubblicata da questo stesso commit (dopo una pubblicazione da\n'
 '# GitHub Actions il file .versione del Mac resta indietro e la copia pubblica portava un numero vecchio)\n'
 'VER_ONLINE="$(curl -fsS --max-time 15 https://radio-quiz.it/versione.json 2>/dev/null | python3 -c \'import json,sys; v=json.load(sys.stdin); h=sys.argv[1]; c=str(v.get("commit","")).rstrip("+"); print(v.get("numero","") if c and h.startswith(c) else "")\' "$(git rev-parse HEAD)" 2>/dev/null || true)"\n'
 '[ -n "$VER_ONLINE" ] && VER="$VER_ONLINE"',
 'VER_ONLINE=')
# 2. REUSE: anche installato nel sistema (GitHub Actions), oltre all'ambiente del Mac
cambia('pubblica-sorgenti.sh',
 'REUSE="${RADICE}/piattaforma-quiz/qualita/.venv-reuse/bin/reuse"',
 'REUSE="${RADICE}/piattaforma-quiz/qualita/.venv-reuse/bin/reuse"; [ -x "$REUSE" ] || REUSE="$(command -v reuse || true)"   # 16/12: GitHub Actions',
 'command -v reuse')
# 3. pubblica.command: da GitHub la copia pubblica parte solo con il token
cambia('piattaforma-quiz/cloud/pubblica.command',
 '  export SALTA_TEST=1 SALTA_SORGENTI=1 TZ=Europe/Rome\n',
 '  export SALTA_TEST=1 TZ=Europe/Rome\n'
 '  # 16/12/2026: la copia pubblica del codice si aggiorna anche da qui, se il lavoro ha il token per radio-quiz-open\n'
 '  [ -n "${SORGENTI_TOKEN:-}" ] || export SALTA_SORGENTI=1\n',
 'SORGENTI_TOKEN:-')
# 4. workflow: strumenti e credenziali solo per radio-quiz-open, passo «Pubblica» con il segreto
cambia('.github/workflows/test.yml',
 '''      - name: Pubblica
        if: steps.serve.outputs.si == '1' && (github.event_name == 'push' || inputs.modo == 'pubblica')
        working-directory: piattaforma-quiz/cloud
        run: PUBBLICA_CLOUD=1 bash pubblica.command < /dev/null
''',
 '''      # 16/12/2026: copia pubblica del codice (radio-quiz-open) anche dalla pubblicazione di GitHub. Serve il segreto
      # SORGENTI_TOKEN: token a grana fine con «Contents: read and write» solo su salvatorepaolo/radio-quiz-open.
      # Senza il segreto il passo non fa nulla e pubblica.command salta la copia pubblica, come prima.
      - name: Strumenti per la copia pubblica (gitleaks, REUSE) e credenziali solo per radio-quiz-open
        if: steps.serve.outputs.si == '1' && (github.event_name == 'push' || inputs.modo == 'pubblica')
        env:
          SORGENTI_TOKEN: ${{ secrets.SORGENTI_TOKEN }}
        run: |
          [ -n "$SORGENTI_TOKEN" ] || { echo "SORGENTI_TOKEN non impostato: la copia pubblica resta da aggiornare dal Mac"; exit 0; }
          curl -sSfL -o /tmp/gl.tgz https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
          tar -xzf /tmp/gl.tgz -C /tmp gitleaks && sudo mv /tmp/gitleaks /usr/local/bin/
          python3 -m pip install -q --user reuse && echo "$HOME/.local/bin" >> "$GITHUB_PATH"
          git config --global url."https://x-access-token:${SORGENTI_TOKEN}@github.com/salvatorepaolo/radio-quiz-open".insteadOf "https://github.com/salvatorepaolo/radio-quiz-open"

      - name: Pubblica
        if: steps.serve.outputs.si == '1' && (github.event_name == 'push' || inputs.modo == 'pubblica')
        working-directory: piattaforma-quiz/cloud
        env:
          SORGENTI_TOKEN: ${{ secrets.SORGENTI_TOKEN }}
        run: PUBBLICA_CLOUD=1 bash pubblica.command < /dev/null
''',
 'SORGENTI_TOKEN: ${{ secrets.SORGENTI_TOKEN }}')
print('ok')
