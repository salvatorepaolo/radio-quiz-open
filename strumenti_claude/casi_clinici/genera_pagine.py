#!/usr/bin/env python3
# 29/11/2026: pagine statiche dei casi per i motori di ricerca (radio-quiz.it/casi-clinici/<id>.html) e sitemap.
# Ogni pagina mostra solo ciò che lo studente vede PRIMA di rispondere: titolo, metodica, distretto, difficoltà,
# quesito, anamnesi, domanda, archivio e licenza. Mai opzioni, soluzione, spiegazione, titolo interno, esito,
# collezione o soggetto dell'archivio (che possono rivelare la diagnosi). Un controllo finale blocca tutto se trova
# testo della soluzione in una pagina.
# Uso: python3 genera_pagine.py [cartella casi] [cartella web]   (di norma lo lancia pubblica.command)
import json, html, glob, os, re, sys, datetime, unicodedata

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.abspath(os.path.join(QUI, "..", ".."))
CASI = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RADICE, "piattaforma-quiz", "casi-free")
WEB = sys.argv[2] if len(sys.argv) > 2 else os.path.join(RADICE, "piattaforma-quiz", "cloud", "web")
SITO = "https://radio-quiz.it"
DIR = "casi-clinici"
OGGI = datetime.date.today().isoformat()
e = html.escape

# stesso aspetto delle pagine /argomenti/: il CSS si prende dal loro generatore
_arg = open(os.path.join(QUI, "..", "argomenti", "genera_pagine.py"), encoding="utf-8").read()
CSS = re.search(r'CSS = """(.*?)"""', _arg, re.S).group(1) + """
.schede{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:14px 0}
.schede div{background:var(--riga);border:1px solid var(--bord);border-radius:10px;padding:8px 12px}
.schede span{display:block;font-size:.78rem;color:var(--muto);text-transform:uppercase;letter-spacing:.06em}
.domanda{font-size:1.12rem;font-weight:600}.anteprima{max-width:320px;width:100%;border-radius:12px;border:1px solid var(--bord);display:block;margin:12px 0}
.elenco{list-style:none;padding:0}.elenco li{padding:7px 0;border-bottom:1px solid var(--bord)}.elenco small{color:var(--muto)}"""
# casi citati dalle schede /argomenti/ (per i collegamenti interni)
ARG_TIT = dict(re.findall(r'\("([a-z0-9-]+)","([^"]+)"\)', re.search(r"ORDINE = \[(.*?)\]\n", _arg, re.S).group(1)))
ARG_CASI = {}
for slug, blocco in re.findall(r'PAG\["([a-z0-9-]+)"\] = dict\((.*?)(?=\nPAG\[|\nORDINE = )', _arg, re.S):
    for c in set(re.findall(r"caso-tcia-\d{3}", blocco)): ARG_CASI.setdefault(c, []).append(slug)

MET = {"TC": "TC", "RM": "RM", "RX": "Radiografia", "Ecografia": "Ecografia", "Mammografia": "Mammografia",
       "Medicina nucleare": "Medicina nucleare", "Angiografia": "Angiografia", "Vetrini": "Vetrini digitali (anatomia patologica)"}
ORD_MET = list(MET)

def leggi():
    casi = []
    for f in sorted(glob.glob(os.path.join(CASI, "caso-*", "caso.json"))):
        d = json.load(open(f, encoding="utf-8"))
        if d.get("visibile") and not d.get("sirm") and re.fullmatch(r"caso-[a-z0-9-]{1,40}", d.get("id", "")): casi.append(d)
    return casi

def data_caso(d):
    a = str(d.get("aggiornato") or "")[:10]
    return a if re.fullmatch(r"\d{4}-\d{2}-\d{2}", a) else OGGI

def testa(titolo, descr, url, og_img, ld, briciole, card="summary_large_image"):
    lds = "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace("</", "<\\/") + "</script>" for x in ld)
    return f"""<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titolo)}</title>
<meta name="description" content="{e(descr)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="/logo.svg">
<meta property="og:type" content="article"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:url" content="{url}"><meta property="og:title" content="{e(titolo)}"><meta property="og:description" content="{e(descr)}">
<meta property="og:image" content="{og_img}"><meta name="twitter:card" content="{card}">
{lds}
<style>{CSS}</style>
</head>
<body>
<div class="eroe"><div class="eroe-in">
<nav class="briciole">{briciole}</nav>
"""

PIEDE = """<footer>
<p>Caso a scopo <b>esclusivamente didattico</b>: immagini anonime da archivi pubblici con licenza aperta, citati nel caso; non è un dispositivo medico. Segnala errori a <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>.</p>
<p>© 2026 Quiz Radiologia · contenuti didattici con licenza <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a> · <a href="/licenze.html">Licenze e crediti</a> · <a href="/argomenti/">Argomenti</a> · <a href="https://github.com/salvatorepaolo/radio-quiz-open">Codice sorgente</a></p>
</footer>
</main>
</body>
</html>
"""

def breve(t, n=155):
    t = re.sub(r"\s+", " ", t).strip()
    return t if len(t) <= n else t[:n - 1].rsplit(" ", 1)[0] + "…"

def pagina_caso(d, tutti):
    cid, url = d["id"], f"{SITO}/{DIR}/{d['id']}.html"
    tit, met = d["titolo"].strip(), MET.get(d["modalita"], d["modalita"])
    num = cid.rsplit("-", 1)[-1]
    fo = d.get("fonte") or {}
    prova = bool(d.get("prova"))
    img_rel = f"/img/condividi/{cid}.jpg"
    ha_img = prova and os.path.exists(os.path.join(WEB, img_rel.lstrip("/")))
    descr = breve(f"Caso clinico di radiologia ({met}, {d['distretto'].lower()}): {d['domanda']} Immagini DICOM reali e anonime nel visualizzatore, correzione e discussione. Gratuito.")
    titolo_pag = f"{tit} · caso {num} — Quiz Radiologia"
    ld = [{"@context": "https://schema.org", "@type": "LearningResource", "name": tit, "description": descr, "url": url,
           "inLanguage": "it", "learningResourceType": "Caso clinico", "educationalLevel": "Medici specializzandi, studenti di medicina, medici di altre specialità e tecnici di radiologia",
           "teaches": f"Lettura di {met} – {d['distretto']}", "audience": {"@type": "EducationalAudience", "educationalRole": "student"},
           "isAccessibleForFree": True, "dateModified": data_caso(d), "license": "https://creativecommons.org/licenses/by-sa/4.0/",
           "publisher": {"@type": "Organization", "name": "Quiz Radiologia", "url": SITO + "/", "logo": SITO + "/client/icona-512.png"},
           **({"image": SITO + img_rel} if ha_img else {})},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "Quiz Radiologia", "item": SITO + "/"},
              {"@type": "ListItem", "position": 2, "name": "Casi clinici", "item": f"{SITO}/{DIR}/"},
              {"@type": "ListItem", "position": 3, "name": tit, "item": url}]}]
    link = f"/?da=casi-clinici#/caso/{cid}"
    bott = (f'<b>Prova subito, senza iscriverti.</b> Apri le immagini nel visualizzatore, rispondi e leggi la correzione.<br><a class="btn" href="{link}">Prova il caso</a>'
            if prova else
            f'<b>Risolvi il caso su radio-quiz.it.</b> Le immagini si aprono nel visualizzatore DICOM del browser; dopo la risposta trovi correzione, discussione e fonte completa. Iscrizione gratuita.<br><a class="btn" href="{link}">Apri il caso</a>')
    simili = [c for c in tutti if c["id"] != cid and c["modalita"] == d["modalita"] and c["distretto"] == d["distretto"]][:6]
    if len(simili) < 3: simili += [c for c in tutti if c["id"] != cid and c not in simili and c["distretto"] == d["distretto"]][:6 - len(simili)]
    sim_html = "".join(f'<li><a href="{c["id"]}.html">{e(c["titolo"])}</a> <small>· {e(MET.get(c["modalita"], c["modalita"]))}</small></li>' for c in simili)
    arg = "".join(f'<li><a href="/argomenti/{s}.html">{e(ARG_TIT.get(s, s))}</a></li>' for s in ARG_CASI.get(cid, []))
    lic = fo.get("licenza", "")
    lic_html = f'<a href="{e(fo["licenza_url"])}" rel="license noopener">{e(lic)}</a>' if fo.get("licenza_url", "").startswith("https://") else e(lic)
    corpo = f"""<p class="eroe-kicker">Caso clinico · {e(met)} · {e(d['distretto'])}</p>
<header><img src="/logo.svg" alt=""><h1>{e(tit)}</h1></header>
</div></div>
<main>
<div class="schede"><div><span>Metodica</span>{e(met)}</div><div><span>Distretto</span>{e(d['distretto'])}</div><div><span>Difficoltà</span>{e(d['difficolta'])}</div><div><span>Quesito</span>{e(d.get('quesito') or '—')}</div></div>
{f'<img class="anteprima" src="{img_rel}" alt="Immagine del caso: {e(tit)}" width="480" height="480" loading="lazy">' if ha_img else ''}
<h2>Anamnesi</h2>
<p>{e(d['anamnesi'])}</p>
<h2>La domanda</h2>
<p class="domanda">{e(d['domanda'])}</p>
<div class="prova">{bott}</div>
<h2>Fonte delle immagini</h2>
<p>Archivio pubblico: {e(re.sub(r",? *non TCIA$", "", fo.get('archivio', '')))} · licenza {lic_html}. Collezione, paziente dell'archivio e citazione completa compaiono nel caso dopo la risposta, per non suggerire la diagnosi.</p>
{f'<h2>Schede di ripasso collegate</h2><ul>{arg}</ul>' if arg else ''}
{f'<h2>Altri casi simili</h2><ul class="elenco">{sim_html}</ul>' if sim_html else ''}
<p class="muto"><a href="/{DIR}/">Tutti i casi clinici</a> · <a href="/argomenti/">Schede di ripasso</a></p>
"""
    bric = f'<a href="/">Quiz Radiologia</a> › <a href="/{DIR}/">Casi clinici</a> › caso {e(num)}'
    og = SITO + (img_rel if ha_img else "/img/condivisione.jpg")
    return testa(titolo_pag, descr, url, og, ld, bric, "summary" if ha_img else "summary_large_image") + corpo + PIEDE

def pagina_indice(casi):
    url = f"{SITO}/{DIR}/"
    gruppi = {}
    for d in casi: gruppi.setdefault(d["modalita"], []).append(d)
    ordine = sorted(gruppi, key=lambda m: (ORD_MET.index(m) if m in ORD_MET else 99, m))
    indice_met = " · ".join(f'<a href="#{re.sub(r"[^a-z]", "", m.lower())}">{e(MET.get(m, m))} ({len(gruppi[m])})</a>' for m in ordine)
    sez = ""
    for m in ordine:
        righe = "".join(f'<li><a href="{d["id"]}.html">{e(d["titolo"])}</a> <small>· {e(d["distretto"])} · {e(d["difficolta"])}{" · prova senza iscrizione" if d.get("prova") else ""}</small></li>'
                        for d in sorted(gruppi[m], key=lambda d: (d["distretto"], d["titolo"])))
        sez += f'<h2 id="{re.sub(r"[^a-z]", "", m.lower())}">{e(MET.get(m, m))}</h2><ul class="elenco">{righe}</ul>\n'
    descr = f"{len(casi)} casi clinici di radiologia con immagini DICOM reali e anonime: TC, RM, radiografia, ecografia, mammografia, medicina nucleare e vetrini. Domande a scelta multipla, correzione e discussione. Gratuito e open source."
    ld = [{"@context": "https://schema.org", "@type": "CollectionPage", "name": "Casi clinici di radiologia", "description": descr, "url": url, "inLanguage": "it",
           "publisher": {"@type": "Organization", "name": "Quiz Radiologia", "url": SITO + "/"}}]
    corpo = f"""<p class="eroe-kicker">Banca di casi · radiologia</p>
<header><img src="/logo.svg" alt=""><h1>Casi clinici di radiologia</h1></header>
</div></div>
<main>
<p class="sommario">{len(casi)} casi reali e anonimi da archivi pubblici, da leggere nel visualizzatore DICOM di <a href="/">radio-quiz.it</a> come in refertazione: anamnesi, immagini, domanda a scelta multipla o referto libero, poi correzione e discussione. Per specializzandi in radiodiagnostica, studenti di medicina, medici di altre specialità e tecnici di radiologia (TSRM).</p>
<p>{indice_met}</p>
<div class="prova"><b>Non sai da dove partire?</b> Prova il caso del giorno senza iscriverti.<br><a class="btn" href="/?da=casi-clinici#/prova">Caso del giorno</a></div>
{sez}"""
    return testa("Casi clinici di radiologia con immagini DICOM — Quiz Radiologia", descr, url, SITO + "/img/condivisione.jpg", ld,
                 '<a href="/">Quiz Radiologia</a> › Casi clinici') + corpo + PIEDE

# testo che non deve mai comparire in una pagina pubblica
def segreti(d):
    s = [d.get("titolo_interno"), d.get("spiegazione"), d.get("esito_clinico"), d.get("regola"), d.get("nota_docente"), d.get("comunicazione")]
    s += [o.get("testo") for o in d.get("opzioni", [])] + [o.get("nota") for o in d.get("opzioni", [])]
    fo = d.get("fonte") or {}
    s += [fo.get("collezione"), fo.get("soggetto"), fo.get("citazione"), fo.get("doi")]
    pubblici = {d.get(k) for k in ("titolo", "anamnesi", "domanda", "quesito", "distretto", "modalita", "difficolta")}
    out = []
    for x in s:
        if isinstance(x, str) and len(x.strip()) >= 12 and x not in pubblici: out.append(x.strip())
        elif isinstance(x, (dict, list)): out += [v.strip() for v in re.findall(r'"([^"]{12,})"', json.dumps(x, ensure_ascii=False))]
    return out

def norm(t): return re.sub(r"\s+", " ", unicodedata.normalize("NFC", html.unescape(t))).lower()

def main():
    casi = leggi()
    if len(casi) < 10: sys.exit(f"troppo pochi casi in {CASI}: {len(casi)}")
    out = os.path.join(WEB, DIR); os.makedirs(out, exist_ok=True)
    pagine = {f"{d['id']}.html": pagina_caso(d, casi) for d in casi}
    pagine["index.html"] = pagina_indice(casi)
    # controllo: nessun testo della soluzione o della fonte riservata nelle pagine
    errori = []
    titoli = " ".join(c["titolo"] for c in casi)
    for d in casi:
        p = norm(pagine[f"{d['id']}.html"])
        for x in segreti(d):
            if norm(x) in p and norm(x) not in norm(" ".join([d["anamnesi"], d["domanda"], d.get("quesito") or "", d["distretto"], titoli])): errori.append((d["id"], x[:80]))
    if errori: sys.exit("BLOCCATO, testo riservato in pagina:\n" + "\n".join(f"  {i}: {x}" for i, x in errori))
    vecchie = {os.path.basename(f) for f in glob.glob(os.path.join(out, "*.html"))}
    for nome, t in pagine.items():
        f = os.path.join(out, nome)
        if not os.path.exists(f) or open(f, encoding="utf-8").read() != t: open(f, "w", encoding="utf-8").write(t)
    tolte = vecchie - set(pagine)
    for n in tolte: os.replace(os.path.join(out, n), os.path.join(out, n + ".tolta.bak"))   # caso non più visibile: fuori dal sito
    # sitemap: le voci esistenti fuori da /casi-clinici/ restano, quelle dei casi si riscrivono
    sm = os.path.join(WEB, "sitemap.xml")
    righe = [r for r in open(sm, encoding="utf-8").read().splitlines() if "<url>" in r and f"/{DIR}/" not in r]
    # schede /argomenti/ nuove: entrano in sitemap da sole (data del file)
    for f in sorted(glob.glob(os.path.join(WEB, "argomenti", "*.html"))):
        n = os.path.basename(f); u = f"{SITO}/argomenti/" + ("" if n == "index.html" else n)
        if not any(f"<loc>{u}</loc>" in r for r in righe):
            righe.append(f"  <url><loc>{u}</loc><lastmod>{datetime.date.fromtimestamp(os.path.getmtime(f)).isoformat()}</lastmod></url>")
    righe.append(f"  <url><loc>{SITO}/{DIR}/</loc><lastmod>{OGGI}</lastmod></url>")
    righe += [f"  <url><loc>{SITO}/{DIR}/{d['id']}.html</loc><lastmod>{data_caso(d)}</lastmod></url>" for d in casi]
    nuova = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(righe) + "\n</urlset>\n"
    if open(sm, encoding="utf-8").read() != nuova: open(sm, "w", encoding="utf-8").write(nuova)
    print(f"casi-clinici: {len(casi)} pagine + indice, {sum(1 for d in casi if d.get('prova'))} di prova, sitemap {len(righe)} indirizzi" + (f", tolte {len(tolte)}" if tolte else ""))

if __name__ == "__main__": main()
