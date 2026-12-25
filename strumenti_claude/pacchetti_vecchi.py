#!/usr/bin/env python3
"""pacchetti_vecchi.py (25/12/2026): pacchetti di immagini (.rqp) sul bucket del sito che nessun pacchetti.json richiama più.
La pubblicazione non li toglie mai. Senza opzioni elenca soltanto; --cancella li toglie (definitivo: il bucket non ha versioni).
Restano sempre: i richiamati online, quelli della copia sul Mac (.casi-pk), quelli caricati da meno di 24 ore e quelli
dei casi senza un pacchetti.json leggibile. Non parte durante una pubblicazione."""
import collections, datetime, glob, json, os, subprocess, sys, tempfile
B = 'quizradiologia-sito53b3218b-olifu6spwfl7'; PK = '/Volumes/Caloggero/piattaforma-quiz/cloud/.casi-pk/'
if os.path.exists('/tmp/radioquiz-pubblica.lock'): sys.exit('pubblicazione in corso: riprova dopo')
aws = lambda *a: subprocess.run(['aws', *a], capture_output=True, text=True, check=True).stdout
def leggi(p):
    b = open(p, 'rb').read()
    try: return json.loads(b)
    except ValueError: return json.loads(subprocess.run(['node', '-e', 'process.stdout.write(require("zlib").brotliDecompressSync(require("fs").readFileSync(process.argv[1])))', p], capture_output=True, check=True).stdout)
def richiami(radice):
    r, casi = set(), set()
    for f in glob.glob(radice + '/*/pacchetti.json'):
        i = f.split('/')[-2]; r |= {(i, os.path.basename(x[0])) for x in leggi(f)['p']}; casi.add(i)
    return r, casi
T = tempfile.mkdtemp(); aws('s3', 'cp', f's3://{B}/casi/', T, '--recursive', '--exclude', '*', '--include', '*/pacchetti.json', '--only-show-errors')
on, casi = richiami(T); mac, _ = richiami(PK.rstrip('/')); assert len(casi) > 300 and len(on) > 900, 'elenchi incompleti: mi fermo'
ogg = json.loads(aws('s3api', 'list-objects-v2', '--bucket', B, '--prefix', 'casi/', '--query', "Contents[?ends_with(Key, '.rqp')].[Key,Size,LastModified]", '--output', 'json'))
ieri = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=24); via, tiene = [], collections.Counter()
for k, z, d in ogg:
    p = k.split('/'); c = (p[1], p[-1]); m = 'richiamato online' if c in on else 'nella copia del Mac' if c in mac else 'caso senza elenco' if p[1] not in casi else 'recente' if datetime.datetime.fromisoformat(d.replace('Z', '+00:00')) > ieri else ''
    if m: tiene[m] += 1
    else: via.append((k, z))
print('pacchetti', len(ogg), '| restano', dict(tiene), '| vecchi', len(via), round(sum(z for _, z in via) / 1e9, 2), 'GB | richiamati ma mancanti', len(on - {(k.split('/')[1], k.split('/')[-1]) for k, *_ in ogg}))
if '--cancella' in sys.argv:
    assert all(k.startswith('casi/') and k.endswith('.rqp') and '/pacchetti/' in k for k, _ in via)
    json.dump(via, open('/Volumes/Caloggero/_viste/pacchetti_cancellati.json', 'w')); n = 0
    for i in range(0, len(via), 500):
        f = tempfile.mktemp(); json.dump({'Objects': [{'Key': k} for k, _ in via[i:i + 500]], 'Quiet': True}, open(f, 'w'))
        e = aws('s3api', 'delete-objects', '--bucket', B, '--delete', 'file://' + f)
        if 'Errors' in e: sys.exit('errore: ' + e[:500])
        n += len(via[i:i + 500])
    print('cancellati', n)
