# rifinitura.py (16/12/2026): dopo patch.py, toglie le traduzioni gemelle che non riguardano l'accesso e completa l'aiuto
import json, os
C = os.environ.get('CLOUD') or os.path.expanduser('~/mnt/Caloggero/piattaforma-quiz/cloud/')
b = json.load(open(C + 'web/lingua/en.json'))
for k in [k for k in b if 'Microsoft' in k and (k.startswith('Quiz Radiologia su') or 'Condividi' in k or k.startswith('Si ottengono'))]: del b[k]
json.dump(b, open(C + 'web/lingua/en.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for f, cop in [('web/lingua/en/aiuto.json', [('(also with Google or LinkedIn)', '(also with Google, LinkedIn or Microsoft)'), ('no Google or LinkedIn code', 'no Google, LinkedIn or Microsoft code')]),
               ('web/aiuto.json', [('(anche con Google o LinkedIn)', '(anche con Google, LinkedIn o Microsoft)')])]:
    s = open(C + f).read()
    for x, y in cop: assert s.count(x) == 1, (f, x); s = s.replace(x, y)
    open(C + f, 'w').write(s)
print('ok')
