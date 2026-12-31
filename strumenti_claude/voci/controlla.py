# controlla.py: riascolta le registrazioni con Whisper e le confronta con il copione; scrive le chiavi da rifare
import json, sys, re, os, difflib
import mlx_whisper, soundfile as sf
from registra import detto
l = json.load(open(sys.argv[1])); D = sys.argv[2]; R = sys.argv[3]; solo = set(open(sys.argv[4]).read().strip().split(',')) if len(sys.argv) > 4 else None
from num2words import num2words
LIN = {'l': 'it'}
def lettere(t, g): return re.sub(r'\d+', lambda m: num2words(int(m[0]), lang=g), re.sub(r'(?<=\d)[.,](?=\d{3}\b)', '', t))
n = lambda t: re.sub(r'\s+', ' ', re.sub(r'[^\w ]', ' ', t.lower().replace("'", ' '))).strip()
es = json.load(open(R)) if os.path.exists(R) else {}
for i, x in enumerate(l):
    f = f"{D}/{x['chiave']}.mp3"
    if not os.path.exists(f) or (solo and x['chiave'] not in solo) or (not solo and x['chiave'] in es): continue
    r = mlx_whisper.transcribe(f, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language=x['lingua'], condition_on_previous_text=False)['text']; a, b = n(detto(x)), n(lettere(r, x['lingua']))
    s = difflib.SequenceMatcher(None, a.replace(' ', ''), b.replace(' ', ''), autojunk=False).ratio(); d = sf.info(f).duration; es[x['chiave']] = {'s': round(s, 3), 'cps': round(len(a) / d, 1), 'd': round(d, 1), 'a': a, 'b': b}
    if i % 20 == 0: json.dump(es, open(R, 'w'), ensure_ascii=False, indent=0); print(i, flush=True)
json.dump(es, open(R, 'w'), ensure_ascii=False, indent=0); male = [k for k, v in es.items() if v['s'] < 0.9 or v['cps'] < 7 or v['cps'] > 24]; open(R + '.rifare', 'w').write(','.join(male)); print('FINE', len(es), 'da rifare', len(male))
