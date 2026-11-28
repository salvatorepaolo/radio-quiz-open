#!/bin/bash
# commit_182_185.sh: commit dei soli file dei casi 182-185 (le altre modifiche aperte appartengono a un'altra sessione) e push su GitHub e CodeCommit
cd /Volumes/Caloggero || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
P=piattaforma-quiz
git add -- $P/casi-free/caso-tcia-18{2,3,4,5}/caso.json $P/casi-free/caso-tcia-18{2,3,4,5}/serie.json $P/casi-free/caso-tcia-18{2,3,4,5}/serie-meta.json \
  $P/cloud/web/lingua/casi/caso-tcia-18{2,3,4,5}.json $P/cloud/web/lingua/casi/_titoli.json $P/cloud/web/percorsi.json $P/cloud/web/lingua/en/percorsi.json \
  $P/cloud/test/fixture/casi-fotografia.json strumenti_claude/rx/scrivi_182.py strumenti_claude/rx/scrivi_183.py strumenti_claude/rx/scrivi_184_185.py \
  strumenti_claude/sim/encefalo_basi/*.py strumenti_claude/sim/encefalo_basi/*.sh
git diff --cached --stat
git commit -F - <<'MSG'
Casi 182-185: TC encefalo da TotalSegmentator v2 (CC BY 4.0)

- 182 SIMULATO: ematoma subdurale acuto destro su s1417 (donna 70 anni)
- 183 SIMULATO: emorragia subaracnoidea delle cisterne della base su s1194 (uomo 18 anni)
- 184 reale: lesione frontale destra con edema vasogenico, s1150 (diagnosi non nota)
- 185 reale: esiti di craniotomia frontale destra, s1409 (diagnosi non nota)
- strumenti_claude/sim/encefalo_basi: scarico parziale da Zenodo, valutazione delle basi,
  conversione in DICOM con orientamento obliquo, simulazioni SDH ed ESA
Tutti con checklist obbligatoria, NON ancora rivisti dal medico.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01H6NdsXn4fSWe2zhskbmaaz
MSG
echo "COMMIT $?"
git log --oneline -1
git push origin main; echo "PUSH_GITHUB $?"
git push aws main; echo "PUSH_AWS $?"
echo FINE
