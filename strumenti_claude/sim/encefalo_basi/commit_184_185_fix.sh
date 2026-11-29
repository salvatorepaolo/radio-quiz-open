#!/bin/bash
# commit_184_185_fix.sh: correzioni di coerenza dei casi 184-185 (28/11 sera) e push su GitHub e CodeCommit
cd /Volumes/Caloggero || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
P=piattaforma-quiz
git add -- $P/casi-free/caso-tcia-18{4,5}/caso.json $P/cloud/web/lingua/casi/caso-tcia-18{4,5}.json $P/cloud/test/fixture/casi-fotografia.json \
  strumenti_claude/rx/scrivi_184_185.py strumenti_claude/sim/encefalo_basi/commit_184_185_fix.sh
git commit -F - <<'MSG'
Casi 184-185: correzioni di coerenza dopo il controllo sulle immagini

- 184: la lesione oltrepassa la linea mediana nel frontale sinistro (probabile ginocchio
  del corpo calloso): nuova risposta giusta; tolto lo spostamento della linea mediana
  (falce non calcificata, non misurabile con certezza); intervallo immagini 36-52
- 185: componente iperdensa a ridosso della falce (non solo parasagittale destra);
  segno sulla figura accorciato; intervallo immagini 26-46

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01H6NdsXn4fSWe2zhskbmaaz
MSG
echo "COMMIT $?"; git log --oneline -1
git push origin main; echo "PUSH_GITHUB $?"
git push aws main; echo "PUSH_AWS $?"
echo FINE
