# edit_classifiche.py (11/12/2026): classifiche per paese e per università. Uso: python edit_classifiche.py <tipo> <file>
# tipi: logica, lambda, app, esami, index, css, en
import sys, json
tipo, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (p, a[:90]); s = s.replace(a, b)
def fatto(segno):
    if segno in s: print('già', tipo); sys.exit(0)

if tipo == 'logica':
    fatto('classificheSedi')
    rep("function datiProfilo(d, prima = {}) {", r'''// 11/12/2026: classifiche per paese e per università (richiesta dell'utente: la competizione tra atenei e nazioni spinge a
// condividere il link nei gruppi del corso). Contano solo gli account che lo scelgono (classificaSedi) con paese europeo o
// università; per ogni persona la prima risposta a ogni caso (come i punti del gioco), nel periodo: 100% = 1 punto.
// Una sede compare con almeno MIN_SEDE persone attive nel periodo: solo numeri di gruppo, mai nomi né risposte.
export const PAESI_SEDI = ['AL', 'AT', 'BA', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'UA', 'XK'];
export const MIN_SEDE = 3;
const chiaveAteneo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function classificheSedi(account, righe, giorni = 30, ora = Date.now()) {
  const da = giorni ? new Date(ora - giorni * 864e5).toISOString().slice(0, 16).replace('T', ' ') : '';
  const chi = new Map(account.filter((a) => a.classificaSedi === true && a.attivo !== false && a.ruolo !== 'admin' && (a.paese || a.ateneo)).map((a) => [a.id, a]));
  const visti = new Set(), per = new Map();
  for (const r of [...righe].sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
    if (!chi.has(r.account)) continue;
    const k = r.account + '|' + r.caso; if (visti.has(k)) continue; visti.add(k);
    if (da && String(r.data) < da) continue;
    const q = per.get(r.account) || { casi: 0, somma: 0 }; q.casi++; q.somma += Number(r.punteggio) || 0; per.set(r.account, q);
  }
  const gruppi = (di) => {
    const g = new Map();
    for (const [id, q] of per) {
      const k = di(chi.get(id)); if (!k) continue;
      const x = g.get(k.id) || { ...k.info, partecipanti: 0, casi: 0, somma: 0 };
      x.partecipanti++; x.casi += q.casi; x.somma += q.somma; g.set(k.id, x);
    }
    return [...g.values()].filter((x) => x.partecipanti >= MIN_SEDE)
      .map(({ somma, ...x }) => ({ ...x, media: Math.round(somma / x.casi), punti: Math.round(somma / 10) / 10 }))
      .sort((a, b) => b.punti - a.punti || b.media - a.media || b.partecipanti - a.partecipanti).map((x, i) => ({ pos: i + 1, ...x }));
  };
  // nome dell'ateneo: la grafia più usata dal gruppo
  const grafie = new Map();
  for (const a of chi.values()) { const k = chiaveAteneo(a.ateneo); if (!k) continue; const m = grafie.get(k) || new Map(); m.set(a.ateneo, (m.get(a.ateneo) || 0) + 1); grafie.set(k, m); }
  const nome = (k) => [...grafie.get(k).entries()].sort((x, y) => y[1] - x[1])[0][0];
  return { giorni, minimo: MIN_SEDE,
    paesi: gruppi((a) => (PAESI_SEDI.includes(a.paese) ? { id: a.paese, info: { paese: a.paese } } : null)),
    atenei: gruppi((a) => { const k = chiaveAteneo(a.ateneo); return k ? { id: k + '|' + (PAESI_SEDI.includes(a.paese) ? a.paese : ''), info: { ateneo: nome(k), paese: PAESI_SEDI.includes(a.paese) ? a.paese : '' } } : null; }) };
}
function datiProfilo(d, prima = {}) {''')
    rep("  if (typeof d.richiamo === 'boolean') out.richiamo = d.richiamo;      // 2/12: promemoria dopo 3 giorni di assenza (spento di base)\n",
        "  if (typeof d.richiamo === 'boolean') out.richiamo = d.richiamo;      // 2/12: promemoria dopo 3 giorni di assenza (spento di base)\n"
        "  // 11/12: paese, università e consenso alle classifiche per sede\n"
        "  if (typeof d.paese === 'string') out.paese = PAESI_SEDI.includes(d.paese) ? d.paese : '';\n"
        "  if (typeof d.ateneo === 'string') out.ateneo = pulisciTesto(d.ateneo, 100);\n"
        "  if (typeof d.classificaSedi === 'boolean') out.classificaSedi = d.classificaSedi;\n")
    rep("    settimana: a.settimana === true, richiamo: a.richiamo === true,",
        "    settimana: a.settimana === true, richiamo: a.richiamo === true, paese: a.paese || '', ateneo: a.ateneo || '', classificaSedi: a.classificaSedi === true,")
    rep("  // ---------------- congressi (6/12): la platea e lo schermo del proiettore senza accesso (stato e risposte)",
        """  // ---------------- 11/12: classifiche per paese e per università, pubbliche (solo numeri di gruppo)
  if (parti[1] === 'classifiche' && parti.length === 2 && metodo === 'GET') {
    if (AZIENDA) return json(200, { giorni: 30, minimo: MIN_SEDE, paesi: [], atenei: [] });
    const [acc, righe] = await Promise.all([M.elencoAccount(), M.risultati()]);
    return json(200, classificheSedi(acc, righe, req.query?.periodo === 'tutto' ? 0 : 30));
  }
  // ---------------- congressi (6/12): la platea e lo schermo del proiettore senza accesso (stato e risposte)""")

if tipo == 'lambda':
    fatto("'classificaSedi'")
    rep("'avvisoRevisore', 'richiamo', 'richiamoInviato', 'revisoreEscludi'];", "'avvisoRevisore', 'richiamo', 'richiamoInviato', 'revisoreEscludi', 'paese', 'ateneo', 'classificaSedi'];   // 11/12: classifiche per sede;")

if tipo == 'app':
    fatto('caricaClassifiche')
    rep("'congresso', 'segnalazioni', 'entra-classe', 'screening']) $(`#vista-${v}`).hidden = v !== nome;",
        "'congresso', 'segnalazioni', 'entra-classe', 'screening', 'classifiche']) $(`#vista-${v}`).hidden = v !== nome;")
    rep("  // 6/12: congressi e lezioni in aula: la platea (#/congresso/<codice>) e lo schermo del proiettore non chiedono l'accesso\n  if (tipo === 'congresso') {",
        """  // 11/12: classifiche per paese e università: pubbliche, anche senza accesso (link condiviso nei gruppi del corso)
  if (tipo === 'classifiche' && !CLIENT) {
    await (pronto ||= chiSono(true)); if (!UTENTE) pronto = null;
    vista('classifiche'); $('#vista-accesso').hidden = true;
    await (await caricaClassifiche()).apri(); return;
  }
  // 6/12: congressi e lezioni in aula: la platea (#/congresso/<codice>) e lo schermo del proiettore non chiedono l'accesso
  if (tipo === 'congresso') {""")
    rep("const caricaSfide = () => (caricaSfide_P ||= import('./sfide.js')",
        """// 11/12: classifiche per paese e università (classifiche.js, scaricato quando serve)
let caricaClassifiche_P = null;
const PONTE_CLS = { get $() { return $; }, get esc() { return esc; }, get getJSON() { return getJSON; }, get postJSON() { return postJSON; }, get NonAutorizzato() { return NonAutorizzato; },
  get UTENTE() { return UTENTE; }, get ADMIN() { return ADMIN; } };
const caricaClassifiche = () => (caricaClassifiche_P ||= import('./classifiche.js').then((m) => { m.collega(PONTE_CLS); return m; }).catch((e) => { caricaClassifiche_P = null; throw e; }));
function invitoSede(el) { if (CLOUD && !AZIENDA() && !CLIENT) caricaClassifiche().then((m) => m.invito(el)).catch(() => {}); }
const caricaSfide = () => (caricaSfide_P ||= import('./sfide.js')""")
    rep("const PONTE_ES = { condividiAttestato, ", "const PONTE_ES = { condividiAttestato, invitoSede, ")
    # invito anche nel riquadro del percorso appena completato
    rep("  box.querySelector('[data-li]').onclick = () => condividiAttestato('percorso', p.id);",
        "  box.querySelector('[data-li]').onclick = () => condividiAttestato('percorso', p.id);\n  invitoSede(box);")

if tipo == 'esami':
    fatto('invitoSede')
    rep("  // 11/12: condivisione con il link di verifica: serve l'esame salvato sul server (l'ultimo dello stesso livello)",
        "  // 11/12: invito a scegliere paese e università per le classifiche (una volta, a chi non l'ha ancora fatto)\n  if (A.CLOUD && !A.ADMIN) A.invitoSede(A.$('#vista-esame .es-esito') || A.$('#es-nuovo')?.closest('p')?.parentElement);\n"
        "  // 11/12: condivisione con il link di verifica: serve l'esame salvato sul server (l'ultimo dello stesso livello)")

if tipo == 'index':
    fatto('vista-classifiche')
    rep('<main id="vista-congresso" class="account" hidden><div id="congresso-corpo"></div></main>',
        '<main id="vista-congresso" class="account" hidden><div id="congresso-corpo"></div></main>\n<main id="vista-classifiche" class="account sfida-pagina" hidden><div id="classifiche-corpo"></div></main>')
    rep('<span aria-hidden="true">🏁</span><span class="et">Sfide</span></a>',
        '<span aria-hidden="true">🏁</span><span class="et">Sfide</span></a>\n    <a href="#/classifiche" data-nav="classifiche" title="Classifiche tra università e paesi: i casi che risolvi fanno salire la tua sede"><span aria-hidden="true">🏆</span><span class="et">Classifiche</span></a>')

if tipo == 'css':
    fatto('.sede-form')
    s += """
/* 11/12/2026: classifiche per paese e università */
.sede-form .riga { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
.sede-form .campo { display: flex; flex-direction: column; gap: 4px; flex: 1 1 220px; }
.sede-form select, .sede-form input[data-sd="ateneo"] { width: 100%; }
.sede-invito { margin: 18px 0; padding: 14px 16px; border: 1px solid var(--bordo, #d9e0ea); border-left: 4px solid #f5b300; border-radius: 10px; background: var(--sfondo-2, #fffaf0); }
.sede-invito h3 { margin-top: 0; }
.tab-classifica { width: 100%; border-collapse: collapse; }
.tab-classifica th, .tab-classifica td { padding: 6px 8px; border-bottom: 1px solid var(--bordo, #e5e9f0); text-align: left; }
.tab-classifica .n { text-align: right; white-space: nowrap; }
.tab-classifica tr.io td { background: rgba(47, 125, 225, .10); font-weight: 600; }
button.link { background: none; border: 0; padding: 0; color: var(--link, #2f7de1); text-decoration: underline; cursor: pointer; font: inherit; }
"""

if tipo == 'en':
    d = json.loads(s)
    nuove = {
        "Classifiche": "Leaderboards", "🏆 Classifiche tra università e paesi": "🏆 Leaderboards of universities and countries",
        "Classifiche tra università e paesi: i casi che risolvi fanno salire la tua sede": "Leaderboards of universities and countries: the cases you solve move your institution up",
        "Ogni caso risolto per la prima volta vale il suo punteggio (100% = 1 punto). Contano solo le persone che l'hanno scelto, e una sede compare con almeno {x} persone: solo numeri di gruppo, mai nomi né risposte.":
            "Each case solved for the first time is worth its score (100% = 1 point). Only people who opted in count, and an institution appears with at least {x} people: group figures only, never names or answers.",
        "Ultimi 30 giorni": "Last 30 days", "Da sempre": "All time", "La tua sede": "Your institution",
        "Porta il tuo corso in classifica": "Bring your course into the leaderboard", ": manda il link nel gruppo dei colleghi.": ": send the link to your classmates' group.",
        "🔗 Copia testo e link": "🔗 Copy text and link", "Testo e link copiati: incollali nel gruppo.": "Text and link copied: paste them in the group.",
        "Scegli il tuo paese e la tua università per far contare i tuoi casi.": "Choose your country and university so your cases count.",
        "Cambia paese o università": "Change country or university",
        "Entra o iscriviti (gratis) e scegli la tua università: ogni caso che risolvi la fa salire.": "Sign in or sign up (free) and choose your university: every case you solve moves it up.",
        "Iscriviti gratis": "Sign up for free", "Prova un caso senza iscriverti": "Try a case without signing up",
        "🎓 Università": "🎓 Universities", "🌍 Paesi": "🌍 Countries", "Università": "University", "Paese": "Country", "Persone": "People", "Casi": "Cases", "Media": "Average", "Punti": "Points",
        "Nessuna università con almeno {x} persone per ora: porta i tuoi colleghi!": "No university with at least {x} people yet: bring your classmates!",
        "Nessun paese con almeno {x} persone per ora.": "No country with at least {x} people yet.",
        ": non ancora in classifica (servono {x} persone)": ": not in the leaderboard yet ({x} people needed)",
        "Scrivi o scegli la tua università": "Type or choose your university",
        "I miei casi contano per il paese e l'università nelle classifiche (solo numeri di gruppo, mai il mio nome)": "My cases count for my country and university in the leaderboards (group figures only, never my name)",
        "Salva": "Save", "Scegli almeno il paese o l'università.": "Choose at least the country or the university.",
        "Salvato ✓ Ogni caso che risolvi conta per la tua sede.": "Saved ✓ Every case you solve counts for your institution.",
        "Salvato ✓ Non conti per nessuna sede.": "Saved ✓ You do not count for any institution.",
        "🏆 Gareggia per la tua università": "🏆 Compete for your university",
        "Scegli paese e università: i casi che risolvi fanno salire la tua sede nella classifica tra atenei e nazioni. Poi condividi il link nel gruppo del tuo corso.":
            "Choose your country and university: the cases you solve move your institution up the leaderboard of universities and countries. Then share the link in your course group.",
        "Guarda le classifiche": "See the leaderboards", "Non ora": "Not now", "Carico le classifiche…": "Loading the leaderboards…",
        "Classifiche non disponibili: {x}": "Leaderboards not available: {x}",
    }
    for k, v in nuove.items(): d.setdefault(k, v)
    s = json.dumps(d, ensure_ascii=False) + ('\n' if s.endswith('\n') else '')
open(p, 'w', encoding='utf-8').write(s); print('ok', tipo)
