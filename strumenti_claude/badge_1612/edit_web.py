# 16/12/2026 badge: modifiche idempotenti ad app.js, index.html, style.css, lingua/en.json (da lanciare in cloud/web)
import pathlib, json
def cambia(f, vecchio, nuovo, chiave):
    p = pathlib.Path(f); s = p.read_text()
    if chiave in s: return
    assert s.count(vecchio) == 1, (f, vecchio[:70]); p.write_text(s.replace(vecchio, nuovo, 1))
# app.js
cambia('app.js', "'screening', 'classifiche', 'concorsi']) $(`#vista-${v}`).hidden = v !== nome;",
       "'screening', 'classifiche', 'concorsi', 'badge']) $(`#vista-${v}`).hidden = v !== nome;", "'concorsi', 'badge']")
cambia('app.js', "    else if ((tipo === 'allenamento' || tipo === 'progressi') && CLOUD) await apriSezioneStudente(tipo);",
       "    else if (tipo === 'badge' && CLOUD && !CLIENT) { vista('badge'); await (await caricaBadge()).apri(); }   // 16/12: badge da condividere\n"
       "    else if ((tipo === 'allenamento' || tipo === 'progressi') && CLOUD) await apriSezioneStudente(tipo);", "tipo === 'badge'")
cambia('app.js', "function invitoSede(el) {",
       "// 16/12: badge da condividere (badge.js, scaricato quando serve): bacheca, link verificato, immagine, avviso dei nuovi\n"
       "let caricaBadge_P = null;\n"
       "const PONTE_BD = { get $() { return $; }, get esc() { return esc; }, get getJSON() { return getJSON; }, get postJSON() { return postJSON; }, get NonAutorizzato() { return NonAutorizzato; },\n"
       "  get UTENTE() { return UTENTE; }, get ADMIN() { return ADMIN; }, get GIOCO() { return GIOCO; } };\n"
       "const caricaBadge = () => (caricaBadge_P ||= import('./badge.js').then((m) => { m.collega(PONTE_BD); return m; }).catch((e) => { caricaBadge_P = null; throw e; }));\n"
       "function invitoSede(el) {", "caricaBadge_P")
cambia('app.js', "    if (esameDelCaso()) { registraEsame(r, scelte); b.disabled = false; return; }",
       "    if (CLOUD && !CLIENT && !ADMIN && UTENTE?.id && UTENTE.id !== 'ospite') setTimeout(() => caricaBadge().then((m) => m.controllaNuovi()).catch(() => {}), 1500);   // 16/12: badge nuovi\n"
       "    if (esameDelCaso()) { registraEsame(r, scelte); b.disabled = false; return; }", "m.controllaNuovi()")
cambia('app.js', "  $('#btn-profilo').hidden = ADMIN;", "  $('#btn-profilo').hidden = ADMIN;\n  { const bb = $('#btn-badge'); if (bb) bb.hidden = ADMIN || !CLOUD || CLIENT; }   // 16/12: badge", "#btn-badge'); if (bb) bb.hidden = ADMIN")
p = pathlib.Path('app.js'); s = p.read_text()
v = "  $('#btn-profilo').hidden = $('#btn-esci').hidden = $('#btn-editor').hidden = $('#menu-gestione').hidden = true;\n"
if "if (bb) bb.hidden = true;" not in s:
    assert s.count(v) == 2; p.write_text(s.replace(v, v + "  { const bb = $('#btn-badge'); if (bb) bb.hidden = true; }\n"))
# index.html
cambia('index.html', '  <a id="btn-profilo" class="ghost btn" href="#/profilo" hidden title="Il mio profilo, docenti di riferimento e password">👤 Profilo</a>\n',
       '  <a id="btn-profilo" class="ghost btn" href="#/profilo" hidden title="Il mio profilo, docenti di riferimento e password">👤 Profilo</a>\n'
       '  <a id="btn-badge" class="ghost btn" href="#/badge" hidden title="Badge ottenuti e da sbloccare, da condividere sui social">🏅 I miei badge</a>\n', 'id="btn-badge"')
cambia('index.html', '<main id="vista-classifiche" class="account sfida-pagina" hidden><div id="classifiche-corpo"></div></main>',
       '<main id="vista-classifiche" class="account sfida-pagina" hidden><div id="classifiche-corpo"></div></main>\n<main id="vista-badge" class="account sfida-pagina" hidden><div id="badge-corpo"></div></main>', 'id="vista-badge"')
cambia('index.html', '    <p>Punti e livello, obiettivo del giorno e traguardi, statistiche personali, confronto anonimo con i colleghi e logbook da stampare.</p></div></section>',
       '    <p>Punti e livello, obiettivo del giorno e traguardi, statistiche personali, confronto anonimo con i colleghi e logbook da stampare. <a href="#/badge">🏅 I miei badge</a></p></div></section>', 'logbook da stampare. <a href="#/badge">')
# style.css
p = pathlib.Path('style.css'); s = p.read_text()
if '.bd-griglia' not in s:
    s += '''
/* 16/12/2026: badge da condividere (badge.js) */
.bd-conto{font-size:15px}.bd-famiglia{margin:18px 0}.bd-famiglia h3{margin:0 0 10px}
.bd-griglia{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.bd-card{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border:1px solid var(--bord);border-radius:14px;padding:12px;background:var(--pan)}
.bd-card .bd-testo{flex:1;min-width:150px;display:flex;flex-direction:column;gap:3px}.bd-card small{color:var(--mut)}
.bd-medaglia{flex:none;width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;background:var(--pan2);filter:grayscale(1);opacity:.55}
.bd-card.ok .bd-medaglia{filter:none;opacity:1;background:radial-gradient(circle at 35% 30%,#fff6d5,#f5c542 55%,#c8901a);box-shadow:0 0 0 3px #fde68a}
.bd-card.ok{border-color:#e9c46a}.bd-card .bd-data{color:var(--ok)}.bd-card .gioco-barra{margin:2px 0}
.dlg-bd .bd-sez{border-top:1px solid var(--bord);padding-top:10px;margin-top:10px}.dlg-bd .bd-social{flex-wrap:wrap;gap:6px}
.bd-avviso{position:fixed;right:16px;bottom:16px;z-index:60;max-width:340px;background:var(--pan);border:1px solid #e9c46a;border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px #0005}
.bd-avviso p{margin:4px 0}
@media (max-width:600px){.bd-avviso{left:10px;right:10px;bottom:10px;max-width:none}}
'''
    p.write_text(s)
# lingua/en.json
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
nuove = {
 '🏅 I miei badge': '🏅 My badges', 'Badge ottenuti e da sbloccare, da condividere sui social': 'Badges earned and to unlock, to share on social media',
 'Carico i badge…': 'Loading badges…', 'I badge si ottengono con un account personale.': 'Badges are earned with a personal account.',
 'Si ottengono leggendo i casi e si calcolano dai risultati registrati. Ogni badge ottenuto si condivide con un link verificato (LinkedIn, Facebook, WhatsApp, Telegram) o come immagine per le storie di Instagram e TikTok.':
   'You earn them by reading cases; they are calculated from your recorded results. Each badge can be shared with a verified link (LinkedIn, Facebook, WhatsApp, Telegram) or as an image for Instagram and TikTok stories.',
 '{x} ottenuti su {x}': '{x} earned out of {x}', '📤 Condividi': '📤 Share', 'Ottenuto: {x}': 'Earned: {x}', 'Ottenuto': 'Earned',
 "Il nome sulla pagina del badge e sull'immagine lo scegli tu al momento di condividere. Scopo formativo: i badge non sono titoli ECM né certificazioni professionali.":
   'You choose the name shown on the badge page and image when you share. For training purposes only: badges are not CME credits or professional certifications.',
 "I badge ESR sono mappati sull'European Training Curriculum, non approvati né riconosciuti dall'ESR.": 'ESR badges are mapped to the European Training Curriculum, not approved or endorsed by the ESR.',
 'Condividi il badge «{x}»': 'Share the badge “{x}”', 'Nome da mostrare': 'Name to display', '🖼 Immagine': '🖼 Image',
 'per le storie e i post di Instagram e TikTok: si crea qui, nel browser': 'for Instagram and TikTok stories and posts: created here, in your browser',
 '⬇ Storia 1080×1920': '⬇ Story 1080×1920', '⬇ Quadrata 1080×1080': '⬇ Square 1080×1080', '🔗 Link verificato': '🔗 Verified link',
 'pagina con il nome qui sopra, il badge e il mese; nessuna email né altri dati': 'page with the name above, the badge and the month; no email or other data',
 'Ho capito: la pagina del badge la vede chiunque abbia il link': 'I understand: anyone with the link can see the badge page', 'Crea il link': 'Create the link',
 'Su LinkedIn e Facebook il testo suggerito è già copiato: incollalo nel post e aggiungi due righe tue.': 'For LinkedIn and Facebook the suggested text is already copied: paste it into the post and add a couple of lines of your own.',
 'Scrivi il nome da mostrare.': 'Write the name to display.', "Preparo l'immagine…": 'Preparing the image…', 'Immagine scaricata ✓': 'Image downloaded ✓',
 'Spunta la casella per creare il link.': 'Tick the box to create the link.', 'Controllo i risultati…': 'Checking results…',
 '🏅 Nuovo badge: «{x}»': '🏅 New badge: “{x}”', '🏅 {x} nuovi badge': '🏅 {x} new badges', '🏅 {x} nuovi badge: {x}': '🏅 {x} new badges: {x}', '🏅 Hai già {x} badge da condividere.': '🏅 You already have {x} badges to share.',
 'I miei badge': 'My badges', 'Traguardi': 'Milestones', 'Distretti e metodiche': 'Body areas and modalities', 'Percorsi, ESR e screening': 'Paths, ESR and screening', 'Sfide e community': 'Challenges and community',
 'questo badge non risulta ancora ottenuto': 'this badge has not been earned yet', 'badge sconosciuto': 'unknown badge',
}
cambiato = False
for k, v in nuove.items():
    if k not in d: d[k] = v; cambiato = True
if cambiato: p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('ok')
