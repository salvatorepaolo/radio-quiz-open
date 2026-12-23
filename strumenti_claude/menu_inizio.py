# menu_inizio.py (18/12/2026): «Casi» non resta più evidenziato sempre (si evidenzia solo la pagina aperta); il logo e il
# pulsante «←» tornano alla pagina di benvenuto (Inizio). Richiesta dell'utente: «tutti i menù devono ritornare alla
# pagina di benvenuto».
Q = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def sost(f, a, b, n=1):
    s = open(Q + f).read(); assert s.count(a) == n, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
sost('style.css', 'header.top .nav-principale a[data-nav="elenco"]{border-color:color-mix(in srgb,var(--acc) 40%,transparent);color:var(--acc)}\n', '')
sost('style.css', 'header.top .nav-principale a[data-nav="elenco"]:not(.on){background:color-mix(in srgb,var(--acc) 7%,transparent)}\n', '')
sost('style.css', 'header.top .nav-principale a:not([data-nav="elenco"]) .et{', 'header.top .nav-principale a:not([data-nav="benvenuto"]) .et{')
sost('style.css', 'header.top .nav-principale a:not([data-nav="elenco"]){padding:6px 7px}', 'header.top .nav-principale a:not([data-nav="benvenuto"]){padding:6px 7px}')
sost('style.css', 'content:"← Casi"!important;', 'content:"← Inizio"!important;')
sost('index.html', '<a id="btn-indietro" class="btn-indietro" href="#/" hidden title="Torna all\'elenco dei casi">← Elenco dei casi</a>',
     '<a id="btn-indietro" class="btn-indietro" href="#/benvenuto" hidden title="Torna alla pagina di inizio">← Inizio</a>')
sost('app.js', "$('#home-link').addEventListener('click', (e) => { e.preventDefault(); location.hash = '#/'; });",
     "$('#home-link').addEventListener('click', (e) => { e.preventDefault(); location.hash = CLOUD && !AZIENDA() ? '#/benvenuto' : '#/'; });   // 18/12: il logo torna alla pagina di benvenuto")
import json
e = open(Q + 'lingua/en.json').read(); anc = '"RX polso AP":"Wrist X-ray AP",'
for k, v in {"← Inizio": "← Home", "Torna alla pagina di inizio": "Back to the home page"}.items():
    if json.dumps(k, ensure_ascii=False) + ':' not in e: e = e.replace(anc, anc + json.dumps(k, ensure_ascii=False) + ':' + json.dumps(v, ensure_ascii=False) + ',', 1)
json.loads(e); open(Q + 'lingua/en.json', 'w').write(e)
print('ok')
