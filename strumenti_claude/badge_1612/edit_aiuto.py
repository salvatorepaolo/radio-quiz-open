import json, pathlib
IT = "Badge (👤 → «I miei badge»): traguardi (casi letti, risposte esatte di fila, giorni di fila), distretti e metodiche (almeno 10 casi con media ≥ 80%), percorsi, curriculum ESR e screening, sfide vinte, università sul podio, autori e revisori. Si calcolano dai risultati registrati; ognuno si condivide con un link verificato (radio-quiz.it/b/…, con anteprima per LinkedIn, Facebook, WhatsApp e Telegram) o come immagine da scaricare per le storie di Instagram e TikTok. Il nome mostrato lo scegli tu; non sono titoli ECM né certificazioni."
EN = "Badges (👤 → “My badges”): milestones (cases read, correct answers in a row, days in a row), body areas and modalities (at least 10 cases with an average ≥ 80%), paths, ESR curriculum and screening, challenges won, university on the podium, authors and reviewers. They are calculated from your recorded results; each one can be shared with a verified link (radio-quiz.it/b/…, with a preview for LinkedIn, Facebook, WhatsApp and Telegram) or as an image to download for Instagram and TikTok stories. You choose the name shown; they are not CME credits or certifications."
for f, testo, prima in (('cloud/web/aiuto.json', IT, 'Attestati: per ogni percorso'), ('cloud/web/lingua/en/aiuto.json', EN, 'Certificates: for each completed path')):
    p = pathlib.Path(f); a = json.loads(p.read_text())
    sez = next(x for x in a['sezioni'] if x['id'] == 'formazione'); bl = sez['blocchi'][0]
    if any(str(v).startswith(testo[:12]) for v in bl): continue
    i = next(k for k, v in enumerate(bl) if isinstance(v, str) and v.startswith(prima)); bl.insert(i + 1, testo)
    p.write_text(json.dumps(a, ensure_ascii=False, indent=1) + '\n')
print('ok')
