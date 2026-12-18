# prepara nell'indice di git solo le modifiche delle classi (17/12) a file che un'altra sessione sta cambiando:
# versione di HEAD + le mie sostituzioni, scritta come oggetto e messa nell'indice (la cartella di lavoro non cambia)
import subprocess, json, os
R = '/Volumes/Caloggero'; os.chdir(R)
def head(p): return subprocess.run(['git', 'show', f'HEAD:{p}'], capture_output=True, text=True, check=True).stdout
def metti(p, testo):
    h = subprocess.run(['git', 'hash-object', '-w', '--stdin'], input=testo, capture_output=True, text=True, check=True).stdout.strip()
    subprocess.run(['git', 'update-index', '--cacheinfo', f'100644,{h},{p}'], check=True); print('nell\'indice:', p)
def sost(s, coppie, p):
    for a, b in coppie:
        assert s.count(a) == 1, (p, a[:70]); s = s.replace(a, b)
    return s
lav = lambda p: open(p, encoding='utf-8').read()
# app.js: i blocchi miei presi dalla cartella di lavoro e messi sulla versione di HEAD
p = 'piattaforma-quiz/cloud/web/app.js'; H, W = head(p), lav(p)
def blocco(t, inizio, fine): i = t.index(inizio); j = t.index(fine, i); return t[i:j]
coppie = []
for ini, fin in [("let DOCENTI = [], SCELTI = []", "\n"), ("// 6/12/2026: pagina del link della classe", "async function apriProfilo("),
                 ("UTENTE = io; DOCENTI = docenti.filter", "\n"), ("function disegnaDocenti() {", "$('#pr-docenti-cerca').addEventListener"),
                 ("const PONTE_DOC = {", "\n")]:
    coppie.append((blocco(H, ini, fin), blocco(W, ini, fin)))
metti(p, sost(H, coppie, p))
p = 'piattaforma-quiz/cloud/web/index.html'; H, W = head(p), lav(p)
a = "Scegli tu i docenti che seguono la tua formazione (anche più d'uno): vedranno i tuoi risultati e potranno assegnarti dei compiti. Puoi toglierli quando vuoi."
b = blocco(W, "Chiedi di seguire i docenti che vuoi", "</p>")
metti(p, sost(H, [(a, b), ('  <div id="cl-lista"></div>', '  <div id="cl-richieste-doc"></div>\n  <div id="cl-lista"></div>')], p))
p = 'piattaforma-quiz/cloud/web/style.css'; H, W = head(p), lav(p)
a = ".chips .chip button{padding:0 6px;font-size:.85em}\n"; b = blocco(W, ".chips .chip button{padding:0 6px;font-size:.85em}", ".cl-richieste .riga,") ; b2 = blocco(W, ".cl-richieste .riga,", "\n") + "\n"
metti(p, sost(H, [(a, b + b2)], p))
p = 'piattaforma-quiz/cloud/web/lingua/en.json'; H = head(p); h = json.loads(H); w = json.loads(lav(p))
CHIAVI = ["Chiedi di seguire i docenti che vuoi (anche più d'uno): la richiesta va al docente, che ti ammette o no (oppure l'amministratore). Una volta ammesso, il docente vede i tuoi risultati e può assegnarti dei compiti. Puoi toglierlo quando vuoi.",
  "Ammetto io chi entra con il link", "Email degli studenti, separate da virgola", "✉ Invita per email", "Ammetti", "Rifiuta", "Togli dalla classe", "Richiesta inviata", "Chiedi di entrare",
  "in attesa", "Ritira la richiesta", "Tutte le richieste degli iscritti ai docenti.", "Se ammetti una persona, vedi i suoi risultati e puoi assegnarle dei casi; lei può toglierti quando vuole.",
  "In questa classe è il docente ad ammettere chi entra: la tua richiesta resta in attesa finché non decide.", "Chiedono di seguirti", "Chiedono di entrare", "Studenti della classe"]
for k in CHIAVI: h[k] = w[k]
metti(p, json.dumps(h, ensure_ascii=False) + ('\n' if H.endswith('\n') else ''))
