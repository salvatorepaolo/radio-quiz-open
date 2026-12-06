#!/usr/bin/env python3
"""togli_casi_nc.py (5/12/2026): toglie dalla copia PUBBLICA del codice (cartella data come argomento) i casi con immagini e dati
a licenza NON commerciale (fonte.licenza che comincia con «CC BY-NC»). Decisione dell'utente: questi casi stanno solo sul sito
gratuito radio-quiz.it; non vanno su GitHub pubblico né nelle installazioni on premise (che si costruiscono dalla copia pubblica).
Toglie: cartelle casi-free/<id>, traduzioni, pagine casi-clinici (e le loro voci nell'indice e nella sitemap), script caso_nc_*.py,
voci in programma.json, _titoli.json e nella fotografia dei test. Alla fine controlla che nessun file citi più quei casi; se ne trova, esce con errore."""
import json, os, re, sys, glob, shutil
PUB = sys.argv[1]; Q = os.path.join(PUB, 'piattaforma-quiz')
nc, titoli = [], []
for f in sorted(glob.glob(os.path.join(Q, 'casi-free', '*', 'caso.json'))):
    c = json.load(open(f))
    if str((c.get('fonte') or {}).get('licenza', '')).upper().startswith('CC BY-NC'):
        nc.append(os.path.basename(os.path.dirname(f))); titoli.append(c.get('titolo', ''))
if not nc: print('· nessun caso a licenza non commerciale'); sys.exit(0)
for cid in nc:
    shutil.rmtree(os.path.join(Q, 'casi-free', cid), ignore_errors=True)
    for p in (f'cloud/web/lingua/casi/{cid}.json', f'cloud/web/casi-clinici/{cid}.html'):
        if os.path.exists(os.path.join(Q, p)): os.remove(os.path.join(Q, p))
for p in glob.glob(os.path.join(PUB, 'strumenti_claude', 'nuovi_casi', 'caso_nc_*.py')) + glob.glob(os.path.join(PUB, 'strumenti_claude', 'nuovi_casi', 'traduci_nc_*.py')):
    os.remove(p)
def riscrivi(p, cambia):
    if not os.path.exists(p): return
    s = open(p).read(); d = json.loads(s); cambia(d)
    ind = 1 if s.startswith('{\n ') else (2 if s.startswith('{\n  ') else None)
    open(p, 'w').write(json.dumps(d, ensure_ascii=False, indent=ind) + ('\n' if s.endswith('\n') else ''))
def prog(d):
    for a in d.get('aree', []):
        for t in a.get('temi', []): t['casi'] = [x for x in t.get('casi', []) if x not in nc]
riscrivi(os.path.join(Q, 'cloud/web/programma.json'), prog)
riscrivi(os.path.join(Q, 'cloud/web/lingua/casi/_titoli.json'), lambda d: [d.pop(t, None) for t in titoli])
riscrivi(os.path.join(Q, 'cloud/test/fixture/casi-fotografia.json'), lambda d: [d.pop(c, None) for c in nc])
# 5/12 sera: righe di .dockerignore che citano i casi tolti (servivano solo nel repository privato) e script di lavoro
# (strumenti_claude/nuovi_casi) che li citano, anche se trattano pure altri casi: nella copia pubblica non servono
di = os.path.join(Q, '.dockerignore')
if os.path.exists(di):
    righe = open(di).readlines(); open(di, 'w').write(''.join(r for r in righe if not any(c in r for c in nc)))
for p in glob.glob(os.path.join(PUB, 'strumenti_claude', 'nuovi_casi', '*.py')):
    if any(c in open(p, encoding='utf-8', errors='ignore').read() for c in nc): os.remove(p)
# pagine pubbliche dei casi (SEO): voci dell'indice e della sitemap che puntano ai casi tolti
for p in [os.path.join(Q, 'cloud/web/sitemap.xml')] + glob.glob(os.path.join(Q, 'cloud/web/casi-clinici', '*.html')):
    if not os.path.exists(p): continue
    s0 = s = open(p, encoding='utf-8').read()
    for cid in nc:
        s = re.sub(r'[ \t]*<url><loc>[^<]*' + re.escape(cid) + r'\.html</loc>.*?</url>\n?', '', s, flags=re.S)
        s = re.sub(r'<li><a href="' + re.escape(cid) + r'\.html">.*?</li>', '', s, flags=re.S)
    if s != s0: open(p, 'w', encoding='utf-8').write(s)
# controllo finale: nessun file della copia pubblica deve citare i casi tolti
pat = re.compile('|'.join(re.escape(c) for c in nc))
resti = []
for rad, dirs, files in os.walk(PUB):
    dirs[:] = [x for x in dirs if x != '.git']
    for n in files:
        p = os.path.join(rad, n)
        try: s = open(p, encoding='utf-8').read()
        except Exception: continue
        if pat.search(s): resti.append(os.path.relpath(p, PUB))
if resti: print('✖ casi a licenza non commerciale ancora citati in:', *resti, sep='\n  '); sys.exit(1)
print(f'✓ tolti {len(nc)} casi a licenza non commerciale: {" ".join(nc)}')
