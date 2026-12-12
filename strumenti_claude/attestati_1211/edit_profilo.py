# edit_profilo.py (11/12/2026, «Sistema la pagina il mio profilo»): paese, università e consenso alle classifiche nel profilo;
# raggruppamento dei campi; menu principale che sul telefono non esce più dallo schermo. Uso: python edit_profilo.py <tipo> <file>
import sys, json
tipo, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (p, a[:90]); s = s.replace(a, b)
def fatto(segno):
    if segno in s: print('già', tipo); sys.exit(0)

if tipo == 'index':
    fatto('pr-paese')
    rep('''    <label class="campo">Nome e cognome <input id="pr-nome" required maxlength="80"></label>
    <label class="campo">Email <input id="pr-email" type="email" maxlength="254"></label>''',
        '''    <fieldset class="pr-gruppo"><legend>Chi sei</legend>
    <label class="campo">Nome e cognome <input id="pr-nome" required maxlength="80" autocomplete="name"></label>
    <label class="campo">Email <input id="pr-email" type="email" maxlength="254" autocomplete="email"></label>''')
    rep('''    <label class="campo">Chi sei
      <select id="pr-categoria">''', '''    <label class="campo">Profilo
      <select id="pr-categoria">''')
    rep('''    <label class="campo">Sede <input id="pr-sede" maxlength="120" placeholder="Scuola di specializzazione, ospedale o università"></label>
    <label class="campo" id="pr-anno-campo">Anno di corso <select id="pr-anno"><option value="">—</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
''', '''    <label class="campo">Sede di lavoro o di studio <input id="pr-sede" maxlength="120" placeholder="Scuola di specializzazione, ospedale o università"></label>
    <label class="campo" id="pr-anno-campo">Anno di corso <select id="pr-anno"><option value="">—</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
    </fieldset>
    <fieldset class="pr-gruppo" id="pr-sez-classifiche"><legend>🏆 Classifiche tra università e paesi</legend>
    <p class="muted small">Facoltativo: i casi che risolvi fanno salire la tua università e il tuo paese nelle <a href="#/classifiche">classifiche</a>. Si vedono solo i numeri del gruppo, mai il tuo nome.</p>
    <div class="pr-riga2"><label class="campo">Paese <select id="pr-paese"><option value="">—</option></select></label>
    <label class="campo">Università <input id="pr-ateneo" list="pr-atenei" maxlength="100" placeholder="Scrivi o scegli la tua università"></label></div>
    <datalist id="pr-atenei"></datalist>
    <label class="check"><input type="checkbox" id="pr-classifiche"> I miei casi contano per il mio paese e la mia università nelle classifiche</label>
    </fieldset>
    <fieldset class="pr-gruppo"><legend>Email dalla piattaforma</legend>
''')
    rep('''    <label class="check"><input type="checkbox" id="pr-richiamo"> Promemoria per email se non passi da 3 giorni, con un caso nuovo da fare (uno per ogni assenza)</label>
    <button class="primary" type="submit">Salva</button>''', '''    <label class="check"><input type="checkbox" id="pr-richiamo"> Promemoria per email se non passi da 3 giorni, con un caso nuovo da fare (uno per ogni assenza)</label>
    </fieldset>
    <button class="primary" type="submit">Salva</button>''')

if tipo == 'app':
    fatto('pr-paese')
    rep("  $('#pr-categoria').value = io.categoria || 'altro'; $('#pr-sede').value = io.sede; $('#pr-anno').value = io.anno || '';",
        """  $('#pr-categoria').value = io.categoria || 'altro'; $('#pr-sede').value = io.sede; $('#pr-anno').value = io.anno || '';
  // 11/12: paese, università e consenso alle classifiche per sede (elenchi in classifiche.js)
  $('#pr-sez-classifiche').hidden = !CLOUD || AZIENDA();
  if (CLOUD && !AZIENDA()) caricaClassifiche().then((m) => {
    const sel = $('#pr-paese');
    if (sel.options.length < 2) {
      m.PAESI.map((c) => [c, m.nomePaese(c)]).sort((a, b) => a[1].localeCompare(b[1], document.documentElement.lang || 'it'))
        .forEach(([c, n]) => sel.add(new Option(n, c)));
      $('#pr-atenei').innerHTML = m.ATENEI_IT.map((x) => `<option value="${esc(x)}">`).join('');
    }
    sel.value = io.paese || ''; $('#pr-ateneo').value = io.ateneo || ''; $('#pr-classifiche').checked = !!io.classificaSedi;
  }).catch(() => { $('#pr-sez-classifiche').hidden = true; });""")
    rep("      anno: $('#pr-categoria').value === 'specializzando' ? $('#pr-anno').value : '', avvisi: $('#pr-avvisi').checked,",
        "      anno: $('#pr-categoria').value === 'specializzando' ? $('#pr-anno').value : '', avvisi: $('#pr-avvisi').checked,\n"
        "      ...($('#pr-sez-classifiche').hidden ? {} : { paese: $('#pr-paese').value, ateneo: $('#pr-ateneo').value.trim(), classificaSedi: $('#pr-classifiche').checked }),")
    rep("    impostaUtente({ ...UTENTE, ...io }); $('#pr-msg').textContent = 'Salvato ✓';",
        "    impostaUtente({ ...UTENTE, ...io });\n    $('#pr-msg').textContent = $('#pr-classifiche')?.checked && !$('#pr-paese').value && !$('#pr-ateneo').value.trim() ? 'Salvato ✓ Per le classifiche scegli anche il paese o l\\'università.' : 'Salvato ✓';")

if tipo == 'css':
    fatto('.pr-gruppo')
    s += """
/* 11/12/2026: pagina «Il mio profilo» a gruppi; menu principale scorrevole sul telefono (non esce più dallo schermo) */
.profilo-form { max-width: 720px; gap: 14px; }
.profilo-form .pr-gruppo { display: flex; flex-direction: column; gap: 10px; margin: 0; }
.profilo-form .pr-gruppo legend { font-weight: 700; padding: 0 6px; }
.profilo-form .pr-gruppo > p { margin: 0; }
.profilo-form .pr-riga2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 10px; }
@media (max-width: 600px) { .profilo-form .pr-riga2 { grid-template-columns: minmax(0, 1fr); } }
.profilo-form .pr-gruppo[hidden] { display: none; }
#vista-profilo .profilo-sez { max-width: 720px; border: 1px solid var(--bord); border-radius: 14px; background: var(--pan); padding: 12px 16px; margin-top: 16px; }
#vista-profilo .profilo-sez h2 { margin-top: 2px; }
#vista-profilo .profilo-sez #pr-docenti-cerca { width: 100%; max-width: none; }
@media (max-width: 700px) { header.top .nav-principale { overflow-x: auto; min-width: 0; max-width: 100%; scrollbar-width: none; } header.top .nav-principale::-webkit-scrollbar { display: none; } }
"""

if tipo == 'en':
    d = json.loads(s)
    nuove = {"Chi sei": "About you", "Profilo": "Profile", "Sede di lavoro o di studio": "Workplace or place of study",
             "🏆 Classifiche tra università e paesi": "🏆 Leaderboards of universities and countries",
             "Facoltativo: i casi che risolvi fanno salire la tua università e il tuo paese nelle": "Optional: the cases you solve move your university and your country up the",
             ". Si vedono solo i numeri del gruppo, mai il tuo nome.": ". Only group figures are shown, never your name.",
             "classifiche": "leaderboards",
             "I miei casi contano per il mio paese e la mia università nelle classifiche": "My cases count for my country and my university in the leaderboards",
             "Email dalla piattaforma": "Emails from the platform",
             "Salvato ✓ Per le classifiche scegli anche il paese o l'università.": "Saved ✓ For the leaderboards, also choose the country or the university."}
    for k, v in nuove.items(): d.setdefault(k, v)
    s = json.dumps(d, ensure_ascii=False) + ('\n' if s.endswith('\n') else '')
open(p, 'w', encoding='utf-8').write(s); print('ok', tipo)
