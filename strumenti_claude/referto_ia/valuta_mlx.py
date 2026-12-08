# venv/bin/python valuta_mlx.py <modello> [adattatore] <uscita.json> : risposte grezze ai 31 referti di prova con MLX
# (stesso prompt della piattaforma, risposta deterministica, senza «thinking»); poi node rivaluta.mjs ... <uscita.json>
import json, sys, time, re
from mlx_lm import load, generate
from mlx_lm.sample_utils import make_sampler
args = sys.argv[1:]
modello, uscita = args[0], args[-1]
adattatore = args[1] if len(args) == 3 else None
model, tok = load(modello, adapter_path=adattatore)
righe = [json.loads(l) for l in open('/Volumes/Disco_dati/_referto_ia/prompt.jsonl')]
out = []
for r in righe:
    p = tok.apply_chat_template(r['messages'], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    t0 = time.time()
    testo = generate(model, tok, prompt=p, max_tokens=1600, sampler=make_sampler(temp=0.0))
    m = re.search(r'\{[\s\S]*\}', testo)
    try: j = json.loads(m.group(0)) if m else None
    except Exception: j = None
    out.append({'i': r['i'], 'sec': time.time() - t0, 'grezzo': j, 'testo': testo[:4000]})
    print(r['i'], round(time.time() - t0), 'ok' if j else 'NON LEGGIBILE', flush=True)
    json.dump(out, open(uscita, 'w'), ensure_ascii=False, indent=1)
