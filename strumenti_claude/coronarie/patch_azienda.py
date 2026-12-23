# 17/12/2026: albero coronarico con IA anche nella versione per le aziende (on-premise), spento finché l'amministratore
# non lo attiva in Gestione casi → Funzioni con IA, dopo l'avviso sui dati di addestramento non commerciali (ImageCAS).
import json, os, sys
C = os.path.normpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'piattaforma-quiz', 'cloud'))
W = os.path.join(C, 'web')
def sost(t, a, b, n=1):
    assert t.count(a) == n, (a[:90], t.count(a)); return t.replace(a, b)
def modifica(rel, fn):
    f = os.path.join(C, rel); s = open(f, encoding='utf8').read(); t = fn(s)
    if t != s: open(f, 'w', encoding='utf8').write(t)

def api(s):
    if 'coronarieNC' in s: return s
    s = sost(s, "const pubbliche = (x) => ({ ia: x.ia !== false, refertoLocale: x.refertoLocale === true });",
             "const pubbliche = (x) => ({ ia: x.ia !== false, refertoLocale: x.refertoLocale === true, coronarieNC: x.coronarieNC === true });   // 17/12: albero coronarico (dati NC), versione per le aziende")
    s = sost(s, "      if (typeof dati?.refertoLocale === 'boolean') nuovo.refertoLocale = dati.refertoLocale;\n",
             "      if (typeof dati?.refertoLocale === 'boolean') nuovo.refertoLocale = dati.refertoLocale;\n      if (typeof dati?.coronarieNC === 'boolean') nuovo.coronarieNC = dati.coronarieNC;\n")
    return s
modifica('api/logica.mjs', api)

def html(s):
    if 'id="gc-coronarie-nc"' in s: return s
    i = s.index('<label class="spunta gc-ia"><input type="checkbox" id="gc-referto-locale">'); j = s.index('</label>', i) + len('</label>')
    s = s[:j] + ('\n  <label class="spunta gc-ia solo-azienda"><input type="checkbox" id="gc-coronarie-nc"> <span><b>Albero coronarico con IA</b> nel visualizzatore (angio-TC coronarica): '
                 'la rete gira nel browser di chi la usa. I pesi hanno licenza MIT, ma la rete è addestrata su ImageCAS, dati con licenza <b>non commerciale</b> (CC BY-NC 4.0): '
                 'attivala solo se l\'uso nella tua organizzazione è senza scopo di lucro o se avete verificato che è ammesso. Spenta all\'installazione.</span></label>') + s[j:]
    s = sost(s, '<button id="btn-coronarie-ia" class="ico solo-gratuito"', '<button id="btn-coronarie-ia" class="ico"')
    return s
modifica('web/index.html', html)

def css(s):
    if 'body:not(.azienda) .solo-azienda' in s: return s
    s = s.replace('\nbody.azienda .solo-gratuito{display:none!important}\n', '\n')
    return s.rstrip('\n') + '\nbody:not(.azienda) .solo-azienda{display:none!important}\n'
modifica('web/style.css', css)

def app(s):
    if 'coronarieNC' in s: return s
    s = sost(s, "async function alberoCoronaricoIA() {\n  if (AZIENDA()) return;\n",
             "async function alberoCoronaricoIA() {\n  if (AZIENDA() && !(await getJSON('/api/impostazioni', { cache: 'no-store' }).catch(() => ({}))).coronarieNC) { avvisoBreve('Albero coronarico con IA spento: l\\'amministratore lo può attivare in Gestione casi → Funzioni con IA'); return; }\n")
    s = sost(s, "$('#btn-coronarie-ia')?.addEventListener('click', () => alberoCoronaricoIA());\n",
             "$('#btn-coronarie-ia')?.addEventListener('click', () => alberoCoronaricoIA());\n"
             "// versione per le aziende: il pulsante c'è solo se l'amministratore ha attivato la rete (dati di addestramento non commerciali)\n"
             "istanzaPronta.then(() => { if (AZIENDA() && $('#btn-coronarie-ia')) getJSON('/api/impostazioni', { cache: 'no-store' }).then((x) => { $('#btn-coronarie-ia').hidden = !x.coronarieNC; }).catch(() => { $('#btn-coronarie-ia').hidden = true; }); }).catch(() => {});\n"
             "$('#gc-coronarie-nc')?.addEventListener('change', async (e) => {\n"
             "  const on = e.target.checked;\n"
             "  try {\n"
             "    const r = await fetch('/api/impostazioni', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ coronarieNC: on }) });\n"
             "    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore || r.status);\n"
             "    const x = await r.json(); $('#gc-msg').textContent = x.coronarieNC ? 'Albero coronarico con IA attivo.' : 'Albero coronarico con IA spento.'; if ($('#btn-coronarie-ia')) $('#btn-coronarie-ia').hidden = !x.coronarieNC;\n"
             "  } catch (err) { e.target.checked = !on; $('#gc-msg').textContent = 'Impostazione non salvata: ' + err.message; }\n"
             "});\n")
    s = sost(s, "// Rete 3D U-Net (MIT) addestrata su ImageCAS (dati CC BY-NC): solo nel sito gratuito e nel visualizzatore scaricabile,\n// mai nella versione per le aziende.",
             "// Rete 3D U-Net (MIT) addestrata su ImageCAS (dati CC BY-NC): nel sito gratuito e nel visualizzatore scaricabile; nella\n// versione per le aziende è spenta finché l'amministratore non la attiva (Gestione casi → Funzioni con IA).")
    return s
modifica('web/app.js', app)

def doc(s):
    if 'gc-coronarie-nc' in s: return s
    s = sost(s, "A.getJSON('/api/impostazioni', { cache: 'no-store' }).then((x) => { A.$('#gc-referto-locale').checked = !!x.refertoLocale; statoIAgc(); }).catch(() => {});",
             "A.getJSON('/api/impostazioni', { cache: 'no-store' }).then((x) => { A.$('#gc-referto-locale').checked = !!x.refertoLocale; if (A.$('#gc-coronarie-nc')) A.$('#gc-coronarie-nc').checked = !!x.coronarieNC; statoIAgc(); }).catch(() => {});")
    return s
modifica('web/docenti.js', doc)

def pub(s):
    i = s.find('[ "${MODO}" = "azienda" ] && NOPUB+=(--exclude "modelli-ia/coronarie-*"')
    if i < 0: return s
    j = s.index('\n', i); return s[:i] + s[j + 1:]
modifica('pubblica.command', pub)

def lic(s):
    return s.replace('<td>solo sito gratuito e visualizzatore scaricabile, non nella versione per le aziende; codice in <code>strumenti_claude/coronarie</code>; strumento didattico</td>',
                     '<td>nella versione per le aziende spenta finché l\'amministratore non la attiva; codice in <code>strumenti_claude/coronarie</code>; strumento didattico</td>')
modifica('web/licenze.html', lic)
def txt(s):
    s = s.replace("Per la licenza non commerciale dei dati, il modello è usato solo nel sito gratuito radio-quiz.it e nel suo\nvisualizzatore scaricabile, non nella versione on-premise per le aziende.",
                  "Per la licenza non commerciale dei dati, nella versione on-premise per le aziende il modello è spento finché\nl'amministratore non lo attiva (Gestione casi → Funzioni con IA), dopo aver verificato che l'uso è ammesso.")
    return s.replace("Solo sito gratuito e visualizzatore scaricabile (dati non commerciali).", "Dati non commerciali: nella versione per le aziende è spenta finché l'amministratore non la attiva.")
modifica('web/modelli-ia/coronarie-v1/LICENSE-dati-addestramento.txt', txt)
modifica('web/modelli-ia/coronarie-v1/LEGGIMI.txt', txt)
def ia(s):
    return s.replace("// le immagini non escono dal computer. Per la licenza non commerciale dei dati di addestramento è solo nel sito gratuito,\n// non nell'installazione on-premise.",
                     "// le immagini non escono dal computer. Per la licenza non commerciale dei dati di addestramento, nell'installazione\n// on-premise è spenta finché l'amministratore non la attiva.")
modifica('web/coronarie-ia.js', ia)

f = os.path.join(W, 'lingua', 'en.json'); en = json.load(open(f, encoding='utf8'))
for k, v in {
 "Albero coronarico con IA spento: l'amministratore lo può attivare in Gestione casi → Funzioni con IA": 'Coronary tree with AI is off: the administrator can turn it on in Case management → AI functions',
 'non commerciale': 'non-commercial',
 "(CC BY-NC 4.0): attivala solo se l'uso nella tua organizzazione è senza scopo di lucro o se avete verificato che è ammesso. Spenta all'installazione.": '(CC BY-NC 4.0): turn it on only if the use in your organisation is not-for-profit or you have checked that it is allowed. Off at installation.',
 'Albero coronarico con IA attivo.': 'Coronary tree with AI on.', 'Albero coronarico con IA spento.': 'Coronary tree with AI off.',
 "nel visualizzatore (angio-TC coronarica): la rete gira nel browser di chi la usa. I pesi hanno licenza MIT, ma la rete è addestrata su ImageCAS, dati con licenza": 'in the viewer (coronary CT angiography): the network runs in the user\'s browser. The weights are MIT-licensed, but the network was trained on ImageCAS, data with a',
}.items(): en.setdefault(k, v)
open(f, 'w', encoding='utf8').write(json.dumps(en, ensure_ascii=False))
print('ok')
