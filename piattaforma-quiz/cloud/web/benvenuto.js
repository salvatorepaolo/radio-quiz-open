// Pagina di benvenuto (18/12/2026, #/benvenuto). Dopo l'accesso, dopo l'iscrizione e da «Prova senza iscriverti»:
// un saluto, «Continua da dove eri» per chi torna, i primi casi (gratis anche senza account: scelta multipla e voto
// subito), poi tutto quello che la piattaforma offre per il proprio profilo: percorsi, curricula (specializzazione ed
// europeo ESR), esami simulati, sfide, congressi, classifiche e progressi. Pensata prima per il telefono: una colonna,
// schede grandi da toccare. Gli ospiti scelgono il profilo qui (resta in questo browser) e vedono che cosa si apre
// con l'iscrizione gratuita.
let A = null;
export function collega(ponte) { A = ponte; }
const PROFILI = [['specializzando', '🩺', 'Specializzando'], ['studente', '🎓', 'Studente di medicina'], ['radiologo', '🩻', 'Radiologo'],
  ['medico', '⚕️', 'Medico di altra specialità'], ['tsrm', '⚙️', 'Tecnico di radiologia']];
const DIDATTICO = { tsrm: 'tsrm', infermiere: 'infermiere', studente: 'studente', medico: 'clinico' };
const PRIMI_N = 5;
const scheda = ({ ic, tit, testo, href = '', dati = '', chiuso = false, extra = '' }) =>
  `<${href ? `a href="${A.esc(href)}"` : 'button type="button"'} class="bv-scheda${chiuso ? ' chiusa' : ''}"${dati}><span class="bv-ic" aria-hidden="true">${ic}</span>`
  + `<span class="bv-t"><b>${A.esc(tit)}</b><small>${A.esc(testo)}</small>${extra}</span>${chiuso ? '<span class="bv-lucchetto" title="Gratis con l\'iscrizione">🔒</span>' : '<span class="bv-va" aria-hidden="true">›</span>'}</${href ? 'a' : 'button'}>`;
const sezione = (id, tit, sotto, corpo) => `<section class="bv-sez" id="bv-${id}"><h2>${tit}</h2>${sotto ? `<p class="muted small">${sotto}</p>` : ''}<div class="bv-griglia">${corpo}</div></section>`;
function categoriaOspite() { try { return localStorage.getItem('rq-profilo-ospite') || ''; } catch { return ''; } }

export async function apri() {
  const box = A.$('#benvenuto-corpo'); if (!box) return;
  const U = A.UTENTE, ospite = !U;
  box.innerHTML = '<p class="muted">Un momento…</p>';
  let percorsi = [], prova = { casi: [] };
  try {
    if (ospite) { [percorsi, prova] = await Promise.all([fetch('percorsi.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => []), A.elencoProva().catch(() => ({ casi: [] }))]); }
    else { await A.prepara(); percorsi = A.PERCORSI; }
  } catch (e) { if (e instanceof A.NonAutorizzato) return; box.innerHTML = `<p class="ko">${A.esc(e.message)}</p>`; return; }
  const cat = ospite ? categoriaOspite() : (U.categoria || '');
  const prof = ospite ? (DIDATTICO[cat] || 'medico') : A.mioProfilo();
  const partenza = A.percorsoDiPartenza(prof);
  const pp = percorsi.find((p) => p.id === partenza[0]) || percorsi[0];
  const fatti = ospite ? new Set(A.provaFatti()) : new Set(Object.keys(A.GIOCO?.casi || {}));
  const aperti = new Set((prova.casi || []).map((c) => c.id));
  const titoli = new Map([...(prova.casi || []), ...(A.ELENCO || [])].map((c) => [c.id, c]));
  const primi = (pp?.casi || []).filter((id) => (ospite ? aperti.has(id) : titoli.has(id))).slice(0, PRIMI_N);
  const nFatti = fatti.size, nome = (U?.nome || '').split(' ')[0];
  // 18/12: prima i percorsi scritti per il proprio profilo (per lo studente quelli «st-»), poi quelli da radiologo che vede anche lui
  const proprio = (p) => (A.profiliDi(p) || []).includes(prof) || (prof === 'studente' && (p.profili || []).includes('studente'));
  const mieiPercorsi = percorsi.filter((p) => (p.casi || []).length && A.percorsoPerProfilo(p, prof))
    .map((p, i) => [p, i]).sort((a, b) => (proprio(b[0]) - proprio(a[0])) || a[1] - b[1]).map((x) => x[0]);

  // saluto
  let h = `<div class="bv-testa"><img src="img/avatar-testa.svg" alt="" width="56" height="56"><div>`;
  if (ospite) h += `<h1>Benvenuto su Quiz Radiologia</h1><p>Casi veri e anonimi da leggere come in reparto. I primi sono gratis, <b>senza iscrizione</b>: rispondi a scelta multipla e hai subito il voto, con la spiegazione e la letteratura.</p>`;
  else h += `<h1>${nFatti ? 'Bentornato' : 'Benvenuto'}${nome ? `, ${A.esc(nome)}` : ''}!</h1><p>${nFatti ? `Hai risolto ${nFatti} ${nFatti === 1 ? 'caso' : 'casi'}. Riprendi da dove eri o scegli qualcosa di nuovo.` : 'Da dove vuoi cominciare? Qui sotto trovi tutto quello che puoi fare, scelto per il tuo profilo.'}</p>`;
  h += '</div></div>';
  // 20/12/2026: sfida a stagioni in corso (casi della settimana, classifica pubblica con il nickname)
  { const st = await A.stagione?.().catch(() => null), s = st?.stagione, inglese = document.documentElement.lang === 'en';
    if (s?.inCorso) h += `<section class="bv-sez bv-stagione"><h2>❄️ ${A.esc(inglese && s.titolo_en ? s.titolo_en : s.titolo)}</h2><p>Un caso nuovo ogni settimana fino al ${A.esc(new Date(s.al + 'T12:00:00Z').toLocaleDateString(inglese ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' }))}, a scelta multipla, con classifica pubblica. ${st.usciti.length === 1 ? 'Il primo caso è già uscito' : `${st.usciti.length} casi già usciti`}: se arrivi adesso li recuperi tutti.</p><p><a class="btn primary" href="#/stagione">Partecipa alla sfida</a></p></section>`; }
  // profilo (ospite: lo sceglie qui; iscritto: quello della registrazione)
  if (ospite) h += `<div class="bv-profili" role="group" aria-label="Chi sei?"><span class="muted small">Chi sei?</span>${PROFILI.map(([k, ic, t]) => `<button type="button" class="bv-chip${k === cat ? ' on' : ''}" data-cat="${k}" aria-pressed="${k === cat}">${ic} ${A.esc(t)}</button>`).join('')}</div>`;
  else h += `<p class="bv-profilo muted small">Profilo: <b>${A.esc(A.CATEGORIE[cat] || 'non indicato')}</b> · <a href="#/profilo">cambia</a></p>`;

  // continua da dove eri (chi torna)
  if (!ospite && nFatti) {
    const st = mieiPercorsi.map((p) => ({ p, s: A.statoPercorso(p) })).filter((x) => x.s.casi.length && x.s.fatti.length && x.s.fatti.length < x.s.casi.length)
      .sort((a, b) => b.s.fatti.length / b.s.casi.length - a.s.fatti.length / a.s.casi.length)[0];
    const cont = st ? scheda({ ic: '▶', tit: `Continua: ${st.p.titolo}`, testo: `${st.s.fatti.length} di ${st.s.casi.length} casi fatti`, dati: ` data-percorso="${A.esc(st.p.id)}"` })
      : scheda({ ic: '▶', tit: 'Un caso nuovo per te', testo: 'il prossimo caso che non hai ancora fatto', dati: ' data-nuovo' });
    h += `<section class="bv-sez bv-continua"><div class="bv-griglia">${cont}${scheda({ ic: '🔁', tit: 'Ripassa gli errori', testo: 'i casi andati male, da rifare', href: '#/allenamento' })}</div></section>`;
  }
  // primi casi
  if (primi.length) {
    const nP = primi.filter((id) => fatti.has(id)).length;
    h += sezione('primi', `🚀 Primi casi${ospite ? ' <span class="bv-gratis">gratis, senza iscrizione</span>' : ''}`, `Scelta multipla e voto subito, con spiegazione e riferimenti in letteratura. ${nP ? `Fatti ${nP} di ${primi.length}.` : `${primi.length} casi, pochi minuti l'uno.`}`,
      primi.map((id, i) => { const c = titoli.get(id) || {}; const f = fatti.has(id);
        return scheda({ ic: f ? '✅' : String(i + 1), tit: A.titoloBreve(c) || `Caso ${i + 1}`, testo: [c.modalita, c.distretto].filter(Boolean).join(' · ') || 'caso di prova', href: `#/caso/${id}` }); }).join(''));
  }
  // percorsi del profilo
  const lp = mieiPercorsi.slice(0, 8);
  if (lp.length) h += sezione('percorsi', '🧭 Percorsi', 'Casi in ordine, dal più semplice, su un tema: alla fine un attestato.',
    lp.map((p) => { const s = ospite ? null : A.statoPercorso(p); const n = s ? s.casi.length : (p.casi || []).length;
      return scheda({ ic: '🧭', tit: p.titolo, testo: s ? `${s.fatti.length}/${n} casi` : `${n} casi`, dati: ` data-percorso="${A.esc(p.id)}"`, chiuso: ospite }); }).join('')
    + (mieiPercorsi.length > lp.length ? scheda({ ic: '➕', tit: `Tutti i percorsi (${mieiPercorsi.length})`, testo: 'anche quelli dei docenti', href: '#/allenamento', chiuso: ospite }) : ''));
  // curricula
  const cur = [];
  if (prof === 'medico') {
    cur.push(scheda({ ic: '📚', tit: 'Programma della specializzazione', testo: 'gli argomenti dal 1° al 4° anno, con i casi per ognuno', href: '#/programma', chiuso: ospite }));
    cur.push(scheda({ ic: '🇪🇺', tit: 'Curriculum europeo ESR', testo: 'i capitoli del curriculum europeo, livelli I e II, e il certificato', href: '#/programma', chiuso: ospite }));
  } else if (prof === 'studente') {
    for (const id of ['st-esame', 'st-ssm']) { const p = percorsi.find((x) => x.id === id); if (p) cur.push(scheda({ ic: id === 'st-ssm' ? '🏛️' : '📝', tit: p.titolo, testo: `${(p.casi || []).length} casi`, dati: ` data-percorso="${id}"`, chiuso: ospite })); }
    cur.push(scheda({ ic: '🇪🇺', tit: 'Curriculum europeo ESR (livello I)', testo: 'gli argomenti di base del curriculum europeo', href: '#/programma', chiuso: ospite }));
  }
  if (cur.length) h += sezione('curricula', '🎓 Curricula', 'Il programma da seguire, argomento per argomento: vedi che cosa hai coperto e che cosa manca.', cur.join(''));
  // simulazioni, sfide, congressi
  h += sezione('mettiti', '⏱ Mettiti alla prova', '', [
    scheda({ ic: '⏱', tit: 'Esame simulato', testo: prof === 'medico' ? 'per anno di specializzazione, esame finale, turno di guardia' : 'una serie di casi a tempo, con il voto alla fine', href: '#/esame', chiuso: ospite }),
    scheda({ ic: '🏁', tit: 'Sfida un collega', testo: 'gli stessi casi, un link da mandare: vince chi sbaglia meno', href: '#/sfide', chiuso: ospite }),
    scheda({ ic: '🏆', tit: 'Classifiche', testo: 'università e paesi: i tuoi casi fanno salire la tua sede', href: '#/classifiche' }),
  ].join(''));
  // 18/12: le altre sezioni del menu in alto (screening, vetrini, «Cerca l'errore», casi riservati)
  const aree = [];
  if (ospite || A.haScreening()) aree.push(scheda({ ic: '🩷', tit: 'Screening mammografico', testo: 'primo livello: positivo, negativo o incerto, poi sensibilità, specificità e richiami; anche in doppia lettura con un collega', href: '#/screening', chiuso: ospite }));
  if (ospite || A.haVetrini()) aree.push(scheda({ ic: '🔬', tit: 'Vetrini digitali', testo: 'casi di anatomia patologica da esplorare allo zoom', href: '#/vetrini', chiuso: ospite }));
  aree.push(scheda({ ic: '🔍', tit: "Cerca l'errore", testo: 'un referto con un reperto sbagliato o mancante: trovalo e correggilo', href: '#/errore', chiuso: ospite }));
  h += sezione('aree', '🗂 Altre sezioni', '', aree.join(''));
  h += `<section class="bv-sez" id="bv-congressi"><h2>🎤 Congressi e lezioni</h2><p class="muted small">Il relatore proietta un caso e ti dà un codice: rispondi dal telefono, senza account.</p>
    <form class="bv-codice" data-congresso><input name="c" inputmode="text" autocomplete="off" maxlength="12" placeholder="Codice del congresso" aria-label="Codice del congresso"><button type="submit" class="primary">Entra</button></form>
    ${A.DOCENTE ? '<p class="small"><a href="#/congressi">Sei il relatore? Prepara un congresso →</a></p>' : ''}</section>`;
  if (!ospite) h += sezione('miei', '📈 I tuoi risultati', '', [
    scheda({ ic: '📈', tit: 'I miei progressi', testo: 'punti, livello, statistiche e confronto con i colleghi', href: '#/progressi' }),
    scheda({ ic: '🏅', tit: 'I miei badge', testo: 'da condividere su LinkedIn e Instagram', href: '#/badge' }),
    scheda({ ic: '🗂', tit: 'Tutti i casi', testo: 'cerca per metodica, distretto e difficoltà', href: '#/' }),
  ].join(''));
  // email con un caso nuovo (chi è iscritto e non l'ha ancora scelta)
  if (!ospite && !(U.settimana && U.richiamo)) h += `<section class="bv-sez bv-email"><label class="spunta"><input type="checkbox" data-email> <span><b>Un caso nuovo ogni settimana per email</b> — e un promemoria se non passi da qualche giorno. Lo togli quando vuoi.</span></label><p class="small muted" data-email-msg></p></section>`;
  if (ospite) h += `<section class="bv-sez bv-iscriviti"><h2>Tutto il resto è gratis con l'iscrizione</h2><p>Più di ${Math.max(100, Math.floor((A.numeroCasi() || 200) / 10) * 10)} casi, i percorsi con attestato, i curricula, gli esami simulati, le sfide e i tuoi progressi salvati.</p>
    <p class="bv-azioni"><a class="btn primario bv-grande" href="#/iscriviti">Iscriviti gratis</a><a class="btn bv-grande" href="#" data-vai="entra">🔑 Ho già un account</a></p></section>`;
  // 19/12/2026: invito discreto alle donazioni volontarie (solo sulla vetrina radio-quiz.it)
  if (A.sostieni?.()) h += '<section class="bv-sez bv-sostieni"><p class="small"><a href="/grazie.html">❤ Sostieni il progetto</a> — Quiz Radiologia è gratis per tutti: se ti è utile puoi aiutarci a pagare i server con una donazione volontaria. Nessun vantaggio in cambio, la piattaforma resta uguale per tutti.</p></section>';
  box.innerHTML = `<div class="bv">${h}</div>`;

  box.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { try { localStorage.setItem('rq-profilo-ospite', b.dataset.cat); } catch {} apri(); }; });
  box.querySelectorAll('[data-percorso]').forEach((b) => { b.onclick = (e) => { if (ospite) { e.preventDefault(); location.hash = '#/iscriviti'; return; } A.avviaPercorso(b.dataset.percorso); }; });
  box.querySelectorAll('.bv-scheda.chiusa[href]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); location.hash = '#/iscriviti'; }; });
  box.querySelector('[data-nuovo]')?.addEventListener('click', async () => { const id = await A.casoFacileId(); location.hash = id ? '#/caso/' + id : '#/'; });
  box.querySelector('[data-congresso]')?.addEventListener('submit', (e) => { e.preventDefault(); const c = e.target.c.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) location.hash = '#/congresso/' + c; });
  box.querySelector('[data-email]')?.addEventListener('change', (e) => A.sceltaEmailCasi(e.currentTarget, box.querySelector('[data-email-msg]')));
  box.querySelectorAll('[data-vai="entra"]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); A.mostraAccesso(); }; });
}
