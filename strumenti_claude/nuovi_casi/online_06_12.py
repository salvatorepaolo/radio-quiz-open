# online_06_12.py (6/12/2026): l'utente ha chiesto di ricontrollare i casi «come un radiologo esperto» e di mettere online quelli
# in cui Claude è sicuro del risultato. Messi online: 188, 193, 194, 195, 196, 197, 198, 200. Restano nascosti: 189 (focolaio
# ureterale senza fase escretoria: calcolo o calcificazione vascolare?), 199 (sede dell'occlusione, ASPECTS, mismatch),
# 210 e 211 (bozze di un'altra sessione con domande aperte per il docente). La revisione del docente resta da fare.
import json
B = '/Volumes/Caloggero/piattaforma-quiz/casi-free'
NOTA = " — 6/12/2026: messo online su richiesta dell'utente dopo la rilettura delle immagini da parte di Claude; non è la revisione del docente, che resta da fare."
for n in (188, 193, 194, 195, 196, 197, 198, 200):
    p = f'{B}/caso-tcia-{n}/caso.json'; c = json.load(open(p))
    c['visibile'] = True
    if 'messo online su richiesta' not in c.get('nota_docente', ''): c['nota_docente'] = c.get('nota_docente', '') + NOTA
    json.dump(c, open(p, 'w'), ensure_ascii=False, indent=1); print('online', n)
