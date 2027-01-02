// Pagina di benvenuto (18/12/2026, #/benvenuto). Dopo l'accesso, dopo l'iscrizione e da «Prova senza iscriverti»:
// un saluto, «Continua da dove eri» per chi torna, i primi casi (gratis anche senza account: scelta multipla e voto
// subito), poi tutto quello che la piattaforma offre per il proprio profilo: percorsi, curricula (specializzazione ed
// europeo ESR), esami simulati, sfide, congressi, classifiche e progressi. Pensata prima per il telefono: una colonna,
// schede grandi da toccare. Gli ospiti scelgono il profilo qui (resta in questo browser) e vedono che cosa si apre
// con l'iscrizione gratuita.
import { tema } from './percorsi-disegni.js';
import { SCOPRI } from './scopri.js';
let A = null;
// 25/12/2026: miniature dei primi casi (img/primi, archivi con licenza aperta); senza miniatura, l'immagine della metodica
const FOTO = new Set(['002', '048', '062', '063', '065', '076', '129', '090', '091', '103', '166', '167', '168', '169', '170', '171', '172', '175', '176', '094', '128', '088'].map((n) => 'caso-tcia-' + n));
const METODICA = { RX: 'rx', TC: 'tc', RM: 'rm', Mammografia: 'mammo', Ecografia: 'eco', 'Medicina nucleare': 'pet' };
const INVERNO = `<svg viewBox="0 0 900 200" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="760" cy="46" r="24" fill="#fdf6d8"/><path d="M380 200 L520 82 L590 140 L680 58 L800 160 L850 118 L900 150 V200 Z" fill="#6f9ccb"/><path d="M520 82 L548 105 L528 112 L510 104 L494 104 Z M680 58 L716 88 L694 98 L674 88 L652 88 Z" fill="#fff"/><path d="M0 200 C160 172 330 196 480 178 C640 158 760 184 900 166 V200 Z" fill="#f4f9ff"/><g fill="#1d4a4c"><path d="M610 176 l16 -40 l16 40 Z M614 156 l12 -32 l12 32 Z"/><path d="M836 170 l20 -50 l20 50 Z M841 145 l15 -40 l15 40 Z"/><path d="M666 176 l11 -28 l11 28 Z"/></g><g fill="#fff"><circle cx="420" cy="40" r="3"/><circle cx="500" cy="26" r="2.4"/><circle cx="570" cy="60" r="3"/><circle cx="640" cy="30" r="2.4"/><circle cx="710" cy="110" r="3"/><circle cx="830" cy="80" r="3"/><circle cx="870" cy="30" r="2.4"/><circle cx="460" cy="96" r="2.4"/><circle cx="600" cy="100" r="2.4"/><circle cx="790" cy="116" r="2.4"/></g></svg>`;
export function collega(ponte) { A = ponte; }
const PROFILI = [['specializzando', '🩺', 'Specializzando'], ['studente', '🎓', 'Studente di medicina'], ['radiologo', '🩻', 'Radiologo'],
  ['medico', '⚕️', 'Medico di altra specialità'], ['tsrm', '⚙️', 'Tecnico di radiologia']];
const DIDATTICO = { tsrm: 'tsrm', infermiere: 'infermiere', studente: 'studente', medico: 'clinico' };
const PRIMI_N = 5;
// 2/1/2027: i primi casi di chi non ha un account fanno scoprire la piattaforma e hanno l'esito certo (SCOPRI_OSPITE in logica.mjs).
// 30/12/2026: in vetrina, senza iscrizione, RX, TC e RM insieme (prima solo RX del torace). Fuori i casi della sfida in corso:
// aperti qui darebbero la soluzione a chi deve ancora rispondere.
const VETRINA = { studente: ['062', '094', '048', '167', '128', '088'], tsrm: ['094', '048', '062', '128', '167', '088'], altri: ['048', '062', '094', '128', '088', '167'] };
const scheda = ({ ic, tit, testo, href = '', dati = '', chiuso = false, extra = '', foto = '', h = null, fatto = false }) =>
  `<${href ? `a href="${A.esc(href)}"` : 'button type="button"'} class="bv-scheda${chiuso ? ' chiusa' : ''}"${dati}>${foto ? `<span class="bv-foto" aria-hidden="true"><img src="${foto}" alt="" loading="lazy" decoding="async"><i${fatto ? ' class="fatto"' : ''}>${ic}</i></span>` : `<span class="bv-ic" aria-hidden="true"${h == null ? '' : ` style="--h:${h}"`}>${ic}</span>`}`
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
  const aperti = new Set([...(prova.scopri || []), ...(prova.casi || [])].map((c) => c.id));
  const titoli = new Map([...(prova.casi || []), ...(prova.scopri || []), ...(prova.difficili || []), ...(A.ELENCO || [])].map((c) => [c.id, c]));
  const vetrina = ospite ? (VETRINA[prof] || VETRINA.altri).map((n) => 'caso-tcia-' + n) : [];
  const primi = [...new Set([...vetrina, ...(pp?.casi || [])])].filter((id) => (ospite ? aperti.has(id) : titoli.has(id))).slice(0, ospite ? vetrina.length : PRIMI_N);
  const nFatti = fatti.size, nome = (U?.nome || '').split(' ')[0];
  // 18/12: prima i percorsi scritti per il proprio profilo (per lo studente quelli «st-»), poi quelli da radiologo che vede anche lui
  const proprio = (p) => (A.profiliDi(p) || []).includes(prof) || (prof === 'studente' && (p.profili || []).includes('studente'));
  const mieiPercorsi = percorsi.filter((p) => (p.casi || []).length && A.percorsoPerProfilo(p, prof))
    .map((p, i) => [p, i]).sort((a, b) => (proprio(b[0]) - proprio(a[0])) || a[1] - b[1]).map((x) => x[0]);

  // saluto
  let h = '<section class="hero-scura"><div>';
  if (ospite) h += `<h1>Benvenuto su Quiz Radiologia</h1><p>Casi veri e anonimi da leggere come in reparto. I primi sono gratis, <b>senza iscrizione</b>: rispondi a scelta multipla e hai subito il voto, con la spiegazione e la letteratura.</p>`;
  else h += `<h1>${nFatti ? 'Bentornato' : 'Benvenuto'}${nome ? `, ${A.esc(nome)}` : ''}!</h1><p>${nFatti ? `Hai risolto ${nFatti} ${nFatti === 1 ? 'caso' : 'casi'}. Riprendi da dove eri o scegli qualcosa di nuovo.` : 'Da dove vuoi cominciare? Qui sotto trovi tutto quello che puoi fare, scelto per il tuo profilo.'}</p>`;
  // 2/1/2027: il visualizzatore gratuito sempre in evidenza, per tutti
  if (!A.azienda?.()) h += '<a class="bv-client" href="/client/index.html" target="_blank" rel="noopener"><span aria-hidden="true">🖥</span><span><b>Visualizzatore DICOM gratuito</b><small>Apri i tuoi esami con MPR, 3D e misure: senza iscrizione, le immagini restano sul tuo computer.</small></span><span aria-hidden="true">↗</span></a>';
  h += '%%CONT%%</div><img class="hs-fig" src="img/avatar.svg" alt="" width="250" height="250"></section>';
  let continua = '';
  // 29/12/2026: piattaforma di una scuola appena installata, senza casi: da dove si comincia
  if (!ospite && A.azienda?.() && !A.numeroCasi()) h += A.DOCENTE || A.amministratore() ? sezione('vuota', '🧰 La piattaforma è vuota: comincia da qui', 'I casi li caricate voi, dopo averli resi anonimi. Restano in bozza finché non li pubblicate.', [
    scheda({ ic: '＋', h: 260, tit: 'Nuovo caso', testo: 'carica le immagini DICOM e scrivi domande o spiegazione', href: '#/nuovo' }),
    A.pacs() ? scheda({ ic: '📡', h: 200, tit: 'Importa dal PACS', testo: 'cerca un esame e crea un caso anonimizzato', href: '#/pacs' }) : '',
    A.amministratore() ? scheda({ ic: '📥', h: 215, tit: 'Importa casi da disco', testo: 'cartelle esportate, anche da chiavetta USB', href: '#/importa' }) : '',
    A.amministratore() ? scheda({ ic: '👥', h: 150, tit: 'Invita docenti e studenti', testo: 'ognuno entra con il suo account', href: '#/account' }) : ''].join(''))
    : '<section class="bv-sez" id="bv-vuota"><h2>🗂 Ancora nessun caso</h2><p class="muted">I docenti non hanno ancora pubblicato casi: torna tra qualche giorno.</p></section>';
  // 29/12/2026: il gioco «Il turno» in evidenza, lo stesso riquadro della pagina iniziale (non c'è nelle installazioni on premise)
  if (primi.length) h += '<div class="bv-turno solo-vetrina"></div>';
  // 20/12/2026: sfida a stagioni in corso (casi della settimana, classifica pubblica con il nickname)
  { const st = await A.stagione?.().catch(() => null), s = st?.stagione, inglese = document.documentElement.lang === 'en';
    if (s?.inCorso) h += `<section class="bv-sez bv-stagione">${INVERNO}<h2>❄️ ${A.esc(inglese && s.titolo_en ? s.titolo_en : s.titolo)}</h2><p>Due casi nuovi ogni settimana fino al ${A.esc(new Date(s.al + 'T12:00:00Z').toLocaleDateString(inglese ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' }))}, a scelta multipla, con classifica pubblica. ${st.usciti.length === 1 ? 'Il primo caso è già uscito' : `${st.usciti.length} casi già usciti`}: se arrivi adesso li recuperi tutti.</p><p><a class="btn" href="#/stagione">Partecipa alla sfida</a></p></section>`; }
  // profilo (ospite: lo sceglie qui; iscritto: quello della registrazione)
  if (ospite) h += `<div class="bv-profili" role="group" aria-label="Chi sei?"><span class="muted small">Chi sei?</span>${PROFILI.map(([k, ic, t]) => `<button type="button" class="bv-chip${k === cat ? ' on' : ''}" data-cat="${k}" aria-pressed="${k === cat}">${ic} ${A.esc(t)}</button>`).join('')}</div>`;
  else h += `<p class="bv-profilo muted small">Profilo: <b>${A.esc(A.CATEGORIE[cat] || 'non indicato')}</b> · <a href="#/profilo">cambia</a></p>`;

  // continua da dove eri (chi torna)
  if (!ospite && nFatti) {
    const st = mieiPercorsi.map((p) => ({ p, s: A.statoPercorso(p) })).filter((x) => x.s.casi.length && x.s.fatti.length && x.s.fatti.length < x.s.casi.length)
      .sort((a, b) => b.s.fatti.length / b.s.casi.length - a.s.fatti.length / a.s.casi.length)[0];
    const cont = st ? scheda({ ic: '▶', tit: `Continua: ${st.p.titolo}`, testo: `${st.s.fatti.length} di ${st.s.casi.length} casi fatti`, dati: ` data-percorso="${A.esc(st.p.id)}"` })
      : scheda({ ic: '▶', tit: 'Un caso nuovo per te', testo: 'il prossimo caso che non hai ancora fatto', dati: ' data-nuovo' });
    continua = `<div class="hs-azioni">${cont}${scheda({ ic: '🔁', tit: 'Ripassa gli errori', testo: 'i casi andati male, da rifare', href: '#/allenamento' })}</div>`;
  }
  const schedaCaso = (id, i) => { const c = titoli.get(id) || {}; const f = fatti.has(id);
        return scheda({ ic: f ? '✓' : String(i + 1), fatto: f, foto: FOTO.has(id) ? `img/primi/${id}.webp` : `img/galleria/${METODICA[c.modalita] || 'tc'}.webp`, tit: A.titoloBreve(c) || `Caso ${i + 1}`, testo: [c.modalita, c.distretto].filter(Boolean).join(' · ') || 'caso di prova', href: `#/caso/${id}`, extra: ospite && SCOPRI[id] ? `<span class="bv-scopri">${A.esc(SCOPRI[id].cosa)}</span>` : '' }); };
  // primi casi
  if (primi.length) {
    const nP = primi.filter((id) => fatti.has(id)).length;
    h += sezione('primi', `🚀 Primi casi${ospite ? ' <span class="bv-gratis">gratis, senza iscrizione</span>' : ''}`, `Scelta multipla e voto subito, con spiegazione e riferimenti in letteratura. ${nP ? `Fatti ${nP} di ${primi.length}.` : `${primi.length} casi, pochi minuti l'uno.`}`,
      primi.map(schedaCaso).join('')
      + '<p class="muted small bv-fonti">Immagini da archivi pubblici con licenza aperta: la fonte è nella correzione di ogni caso.</p>');
  }
  // 30/12/2026: qualche caso difficile aperto anche senza account; gli altri con l'iscrizione
  const difficili = ospite ? (prova.difficili || []).map((c) => c.id) : [];
  if (difficili.length) h += sezione('sfidanti', '🧗 Casi difficili <span class="bv-gratis">gratis, senza iscrizione</span>', 'TC e RM per chi vuole mettersi alla prova. Meglio da un computer: gli esami sono più grandi.', difficili.map(schedaCaso).join(''));
  // 26/12: casi commentati, a disposizione di tutti: gli ultimi condivisi e la sezione
  const comm = await fetch('/api/commentati').then((r) => (r.ok ? r.json() : [])).catch(() => []);
  h += sezione('commentati', '📖 Casi commentati', A.azienda?.() ? 'Esami condivisi dai colleghi con la spiegazione, senza domande.' : 'Esami condivisi dai colleghi con la spiegazione, senza domande: aperti a tutti, anche senza account.',
    comm.slice(0, 3).map((c) => scheda({ ic: '📖', h: 195, tit: c.titolo, testo: [c.modalita, c.distretto, c.da].filter(Boolean).join(' · '), href: `#/caso/${encodeURIComponent(c.id)}` })).join('')
    + scheda({ ic: '🤝', h: 160, tit: comm.length ? 'Tutti i casi commentati' : 'Casi commentati', testo: 'leggi quelli dei colleghi o condividi il tuo', href: '#/community' }));
  // percorsi del profilo
  const lp = mieiPercorsi.slice(0, 8);
  if (lp.length) h += sezione('percorsi', '🧭 Percorsi', 'Casi in ordine, dal più semplice, su un tema: alla fine un attestato.',
    lp.map((p) => { const s = ospite ? null : A.statoPercorso(p); const n = s ? s.casi.length : (p.casi || []).length;
      const [ic, , tinta] = tema(p.id);
      return scheda({ ic, h: tinta, tit: p.titolo, extra: s && n ? `<span class="bv-barra"><span style="width:${Math.round(100 * s.fatti.length / n)}%"></span></span>` : '', testo: s ? `${s.fatti.length}/${n} casi` : `${n} casi`, dati: ` data-percorso="${A.esc(p.id)}"`, chiuso: ospite }); }).join('')
    + (mieiPercorsi.length > lp.length ? scheda({ ic: '➕', tit: `Tutti i percorsi (${mieiPercorsi.length})`, testo: 'anche quelli dei docenti', href: '#/allenamento', chiuso: ospite }) : ''));
  // curricula
  const cur = [];
  if (prof === 'medico') {
    cur.push(scheda({ ic: '📚', h: 230, tit: 'Programma della specializzazione', testo: 'gli argomenti dal 1° al 4° anno, con i casi per ognuno', href: '#/programma', chiuso: ospite }));
    cur.push(scheda({ ic: '🇪🇺', h: 220, tit: 'Curriculum europeo ESR', testo: 'i capitoli del curriculum europeo, livelli I e II, e il certificato', href: '#/programma', chiuso: ospite }));
  } else if (prof === 'studente') {
    for (const id of ['st-esame', 'st-ssm']) { const p = percorsi.find((x) => x.id === id); if (p) cur.push(scheda({ ic: id === 'st-ssm' ? '🏛️' : '📝', tit: p.titolo, testo: `${(p.casi || []).length} casi`, dati: ` data-percorso="${id}"`, chiuso: ospite })); }
    cur.push(scheda({ ic: '🇪🇺', h: 220, tit: 'Curriculum europeo ESR (livello I)', testo: 'gli argomenti di base del curriculum europeo', href: '#/programma', chiuso: ospite }));
  }
  if (cur.length) h += sezione('curricula', '🎓 Curricula', 'Il programma da seguire, argomento per argomento: vedi che cosa hai coperto e che cosa manca.', cur.join(''));
  // simulazioni, sfide, congressi
  h += sezione('mettiti', '⏱ Mettiti alla prova', '', [
    prof === 'tsrm' && !A.azienda?.() ? scheda({ ic: '🎮', h: 200, tit: 'Il turno del TSRM', testo: 'esami veri da controllare in 45 minuti, con gli imprevisti di una giornata in sala', href: '#/giochi/turno-tsrm' }) : '',
    prof === 'tsrm' ? scheda({ ic: '⚡', h: 185, tit: 'Imprevisti! TSRM', testo: 'il gioco dei tecnici di radiologia: 8 imprevisti in sala, decidi tu', href: '#/giochi/tsrm' }) : '',
    scheda({ ic: '⏱', h: 15, tit: 'Esame simulato', testo: prof === 'medico' ? 'per anno di specializzazione, esame finale, turno di guardia' : 'una serie di casi a tempo, con il voto alla fine', href: '#/esame', chiuso: ospite }),
    A.azienda?.() && !A.haDifficili() ? '' : scheda({ ic: '🧗', h: 30, tit: 'Casi difficili', testo: 'i casi più impegnativi, divisi per parte del corpo', href: '#/difficili', chiuso: ospite }),
    scheda({ ic: '🏁', h: 175, tit: 'Sfida un collega', testo: 'gli stessi casi, un link da mandare: vince chi sbaglia meno', href: '#/sfide', chiuso: ospite }),
    scheda({ ic: '🏆', h: 45, tit: 'Classifiche', testo: 'università e paesi: i tuoi casi fanno salire la tua sede', href: '#/classifiche' }),
  ].join(''));
  // 18/12: le altre sezioni del menu in alto (screening, vetrini, «Cerca l'errore», casi riservati)
  const aree = [];
  if (!ospite && (A.ELENCO || []).filter((c) => c.distretto === 'Cuore' && c.modalita === 'TC' && c.visibile !== false).length > 1) aree.push(scheda({ ic: '🫀', h: 350, tit: 'TC delle coronarie', testo: 'segui i vasi un passo alla volta, con disegni e casi veri', href: '#/tc-coronarie' }));
  if (ospite || A.haScreening()) aree.push(scheda({ ic: '🎗️', h: 325, tit: 'Screening mammografico', testo: 'primo livello: positivo, negativo o incerto, poi sensibilità, specificità e richiami; anche in doppia lettura con un collega', href: '#/screening', chiuso: ospite }));
  if (ospite || A.haVetrini()) aree.push(scheda({ ic: '🔬', h: 265, tit: 'Vetrini digitali', testo: 'casi di anatomia patologica da esplorare allo zoom', href: '#/vetrini', chiuso: ospite }));
  aree.push(scheda({ ic: '🔍', h: 210, tit: "Cerca l'errore", testo: 'un referto con un reperto sbagliato o mancante: trovalo e correggilo', href: '#/errore', chiuso: ospite }));
  h += sezione('aree', '🗂 Altre sezioni', '', aree.join(''));
  h += `<section class="bv-sez" id="bv-congressi"><h2>🎤 Congressi e lezioni</h2><p class="muted small">Il relatore proietta un caso e ti dà un codice: rispondi dal telefono, senza account.</p>
    <form class="bv-codice" data-congresso><input name="c" inputmode="text" autocomplete="off" maxlength="12" placeholder="Codice del congresso" aria-label="Codice del congresso"><button type="submit" class="primary">Entra</button></form>
    ${A.DOCENTE ? '<p class="small"><a href="#/congressi">Sei il relatore? Prepara un congresso →</a></p>' : ''}</section>`;
  if (!ospite) h += sezione('miei', '📈 I tuoi risultati', '', [
    scheda({ ic: '📈', h: 155, tit: 'I miei progressi', testo: 'punti, livello, statistiche e confronto con i colleghi', href: '#/progressi' }),
    scheda({ ic: '🏅', h: 40, tit: 'I miei badge', testo: 'da condividere su LinkedIn e Instagram', href: '#/badge' }),
    scheda({ ic: '🗂', h: 200, tit: 'Tutti i casi', testo: 'cerca per metodica, distretto e difficoltà', href: '#/' }),
  ].join(''));
  // email con un caso nuovo (chi è iscritto e non l'ha ancora scelta)
  if (!ospite && !(U.settimana && U.richiamo)) h += `<section class="bv-sez bv-email"><label class="spunta"><input type="checkbox" data-email> <span><b>Un caso nuovo ogni settimana per email</b> — e un promemoria se non passi da qualche giorno. Lo togli quando vuoi.</span></label><p class="small muted" data-email-msg></p></section>`;
  if (ospite) h += `<section class="bv-sez bv-iscriviti"><h2>Tutto il resto è gratis con l'iscrizione</h2><p>Più di ${Math.max(100, Math.floor((A.numeroCasi() || 400) / 10) * 10)} casi, i percorsi con attestato, i curricula, gli esami simulati, le sfide e i tuoi progressi salvati.</p>
    <p class="bv-azioni"><a class="btn primario bv-grande" href="#/iscriviti">Iscriviti gratis</a><a class="btn bv-grande" href="#" data-vai="entra">🔑 Ho già un account</a></p></section>`;
  // 19/12/2026: invito discreto alle donazioni volontarie (solo sulla vetrina radio-quiz.it)
  if (A.sostieni?.()) h += '<section class="bv-sez bv-sostieni"><p class="small"><a href="/grazie.html">❤ Sostieni il progetto</a> — Quiz Radiologia è gratis per tutti: se ti è utile puoi aiutarci a pagare i server con una donazione volontaria. Nessun vantaggio in cambio, la piattaforma resta uguale per tutti.</p></section>';
  box.innerHTML = `<div class="bv">${h.replace('%%CONT%%', () => continua)}</div>`;

  box.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { try { localStorage.setItem('rq-profilo-ospite', b.dataset.cat); } catch {} apri(); }; });
  box.querySelectorAll('[data-percorso]').forEach((b) => { b.onclick = (e) => { if (ospite) { e.preventDefault(); A.iscrivitiPer('percorso'); return; } A.avviaPercorso(b.dataset.percorso); }; });
  { const q = box.querySelector('.bv-turno'), r = [...document.querySelectorAll?.('#hv-eroe .hv-turno') || []].map((x) => x.cloneNode(true)); if (q) for (const x of r) { if (!ospite) x.querySelector('b').textContent = x.matches('.hv-tsrm') ? '🩻 Gioca il turno del TSRM' : '🎮 Gioca un turno particolare'; q.append(x); } }
  box.querySelectorAll('.bv-scheda.chiusa[href]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); A.iscrivitiPer('sezione'); }; });
  box.querySelector('[data-nuovo]')?.addEventListener('click', async () => { const id = await A.casoFacileId(); location.hash = id ? '#/caso/' + id : '#/'; });
  box.querySelector('[data-congresso]')?.addEventListener('submit', (e) => { e.preventDefault(); const c = e.target.c.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) location.hash = '#/congresso/' + c; });
  box.querySelector('[data-email]')?.addEventListener('change', (e) => A.sceltaEmailCasi(e.currentTarget, box.querySelector('[data-email-msg]')));
  box.querySelectorAll('[data-vai="entra"]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); A.mostraAccesso(); }; });
}
