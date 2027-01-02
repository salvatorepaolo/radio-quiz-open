/* Sfida a stagioni (20/12/2026, richiesta dell'utente): una sfida aperta a tutti, con i casi che escono sui social
   (caso della settimana in homepage, «Il caso del lunedì», «Rispondi tu»). Scelte dell'utente:
   - la classifica conta SOLO i casi della sfida («classifica per questo tipo di sfida, solo sui casi delle sfide»);
   - tutti rispondono a SCELTA MULTIPLA («abilitiamo la scelta multipla»): i casi della sfida si aprono sempre così,
     qualunque sia la modalità preferita; contano solo le risposte a scelta multipla;
   - classifica pubblica solo per chi lo sceglie, con il nickname (scelto all'iscrizione o dopo, mai nome ed email);
   - parte subito (20/12) «per dare più tempo»: la prima stagione dura fino al 31/1/2027.
   Regole del punteggio:
   - un caso entra nella sfida dal giorno «da» (ora italiana); i casi futuri non si mostrano (né codice né titolo);
   - per ogni persona e caso conta la PRIMA risposta a scelta multipla data dal giorno di uscita alla fine della stagione;
   - punti = somma dei punteggi / 100 (un caso perfetto = 1 punto): chi arriva tardi recupera i casi già usciti;
   - ordine: punti, poi casi fatti, poi chi ha finito prima l'ultimo caso.
   Per una nuova stagione: aggiungere una voce a STAGIONI (casi con «prova: true» o comunque visibili a tutti) e pubblicare. */
export const STAGIONI = [
  { id: 'inverno-2027', titolo: "La sfida d'inverno", titolo_en: 'The winter challenge', dal: '2026-12-20', al: '2027-01-31',
    casi: [
      { id: 'caso-tcia-118', da: '2026-12-20' },   // caso della settimana in homepage (14-20/12)
      { id: 'caso-tcia-064', da: '2026-12-21' },   // «Il caso del lunedì» n. 3
      { id: 'caso-tcia-002', da: '2026-12-21' },   // caso della settimana 21/12
      { id: 'caso-tcia-098', da: '2026-12-28' },   // «Il caso del lunedì» n. 4
      { id: 'caso-tcia-028', da: '2026-12-28' },   // caso della settimana 28/12
      { id: 'caso-tcia-060', da: '2027-01-04' },   // caso della settimana 4/1
      { id: 'caso-tcia-193', da: '2027-01-07' },   // «Rispondi tu» n. 3
      { id: 'caso-tcia-157', da: '2027-01-11' },   // caso della settimana 11/1 (2/1/2027: al posto del 105, istologia non pubblica; non il 158, già «Rispondi tu» n. 2 con la soluzione)
      { id: 'caso-tcia-134', da: '2027-01-14' },   // «Rispondi tu» n. 4 (2/1/2027: al posto del 267, diagnosi senza conferma)
      { id: 'caso-tcia-096', da: '2027-01-18' },   // caso della settimana 18/1
      { id: 'caso-tcia-005', da: '2027-01-21' },   // «Rispondi tu» n. 5
      { id: 'caso-tcia-022', da: '2027-01-25' },   // caso della settimana 25/1
      { id: 'caso-tcia-133', da: '2027-01-28' },   // «Rispondi tu» n. 6 (ultimo caso della sfida)
    ] },
];
export const MAX_CLASSIFICA = 100;
const FMT = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
export const giornoRoma = (t = Date.now()) => FMT.format(new Date(t));
// le righe dei risultati hanno la data in UTC «YYYY-MM-DD HH:MM»
export const giornoRiga = (data) => { const t = Date.parse(String(data || '').replace(' ', 'T') + ':00Z'); return Number.isFinite(t) ? giornoRoma(t) : ''; };
const modo = (r) => (['reperto', 'referto'].includes(r?.dettagli?.modo) ? r.dettagli.modo : 'scelte');

// la stagione in corso (o l'ultima finita, per mostrarne il risultato finché non ne parte un'altra)
export function stagioneDi(oggi = giornoRoma(), elenco = STAGIONI) {
  const l = [...elenco].sort((a, b) => a.dal.localeCompare(b.dal));
  return l.filter((s) => s.dal <= oggi).pop() || null;
}
export const inCorso = (s, oggi = giornoRoma()) => !!s && s.dal <= oggi && oggi <= s.al;
// casi usciti (con la data) e quanti ne usciranno ancora (solo le date)
export function casiUsciti(s, oggi = giornoRoma()) { return s ? s.casi.filter((c) => c.da <= oggi) : []; }
export function prossimi(s, oggi = giornoRoma()) { return s ? s.casi.filter((c) => c.da > oggi).map((c) => c.da) : []; }
// 30/12/2026: il caso deve ancora uscire in una sfida? Fino a quel giorno chi non ha un account non lo apre, anche se è un caso
// di prova: vedrebbe la soluzione prima degli altri. Dal giorno di uscita si riapre da solo.
export const attendeSfida = (id, oggi = giornoRoma(), elenco = STAGIONI) => elenco.some((s) => oggi <= s.al && s.casi.some((c) => c.id === id && c.da > oggi));
// Attestati e badge dei percorsi: un caso che è uscito nella sfida DOPO che la persona aveva finito tutti gli altri non era
// apribile, quindi non le si chiede. La regola guarda le date e non cambia nel tempo: l'attestato resta valido anche dopo l'uscita.
// sup(id) = caso superato; quando(id) = data (UTC) in cui è stato superato la prima volta.
export function casiRichiesti(casi, sup, quando, elenco = STAGIONI) {
  const da = new Map(elenco.flatMap((s) => s.casi.map((c) => [c.id, c.da]))), mancano = casi.filter((c) => !sup(c));
  if (!mancano.length || !mancano.every((c) => da.has(c))) return casi;
  const fatti = casi.filter(sup); if (!fatti.length) return casi;
  const fine = fatti.map((c) => giornoRiga(quando(c))).sort().pop();
  return fine && mancano.every((c) => da.get(c) > fine) ? fatti : casi;
}
// il caso fa parte della sfida in corso ed è già uscito? (allora si risponde a scelta multipla)
export function casoInSfida(id, oggi = giornoRoma(), elenco = STAGIONI) {
  const s = stagioneDi(oggi, elenco);
  return inCorso(s, oggi) && casiUsciti(s, oggi).some((c) => c.id === id) ? s.id : '';
}

// righe che contano: per account e caso la prima a scelta multipla dal giorno di uscita alla fine della stagione
export function righeStagione(s, righe) {
  if (!s) return [];
  const da = new Map(s.casi.map((c) => [c.id, c.da])), visti = new Set(), out = [];
  for (const r of [...righe].sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
    const c = String(r.caso), d0 = da.get(c);
    if (!d0 || !r.account || modo(r) !== 'scelte') continue;
    const g = giornoRiga(r.data); if (!g || g < d0 || g > s.al) continue;
    const k = r.account + '|' + c; if (visti.has(k)) continue; visti.add(k);
    out.push(r);
  }
  return out;
}
// punteggi di tutte le persone (anche di chi non compare in classifica: serve per «la tua posizione»)
export function punteggiStagione(s, righe) {
  const per = new Map();
  for (const r of righeStagione(s, righe)) {
    const q = per.get(r.account) || { account: r.account, casi: 0, somma: 0, ultimo: '', fatti: {} };
    const p = Math.max(0, Math.min(100, Number(r.punteggio) || 0));
    q.casi++; q.somma += p; q.fatti[String(r.caso)] = p; if (String(r.data) > q.ultimo) q.ultimo = String(r.data);
    per.set(r.account, q);
  }
  return [...per.values()].map((q) => ({ ...q, punti: Math.round(q.somma / 10) / 10, media: Math.round(q.somma / q.casi) }))
    .sort((a, b) => b.punti - a.punti || b.casi - a.casi || a.ultimo.localeCompare(b.ultimo));
}
// nickname: 3-20 caratteri tra lettere (anche accentate), cifre, punto, trattino e trattino basso; unico senza badare
// alle maiuscole. Niente spazi né @ (non si confonde con un indirizzo email o un profilo social).
export const NICK_OK = /^[\p{L}\p{N}._-]{3,20}$/u;
export const chiaveNick = (s) => String(s || '').normalize('NFC').toLowerCase();
export function nickValido(s) { const n = String(s ?? '').normalize('NFC').trim(); return NICK_OK.test(n) ? n : null; }
// parole che non si accettano nel nickname (controllo grossolano: l'amministratore può sempre toglierlo)
const VIETATE = ['admin', 'amministratore', 'radioquiz', 'radio-quiz', 'quizradiologia', 'sirm', 'esr', 'cazz', 'stronz', 'merd', 'puttan', 'troia', 'vaffan', 'coglion', 'fuck', 'shit', 'nazi', 'hitler', 'negro'];
export const nickVietato = (s) => { const k = chiaveNick(s).replace(/[._-]/g, ''); return VIETATE.some((v) => k.includes(v.replace(/[._-]/g, ''))); };

// classifica pubblica: solo chi ha scelto di comparire e ha un nickname; mai nome, email o risposte
export function classificaPubblica(s, account, righe, max = MAX_CLASSIFICA) {
  const ok = new Map(account.filter((a) => a.classificaSfida === true && a.nickname && a.attivo !== false && a.ruolo !== 'admin').map((a) => [a.id, a]));
  const tutti = punteggiStagione(s, righe).filter((q) => ok.has(q.account));
  return { partecipanti: tutti.length,
    classifica: tutti.slice(0, max).map((q, i) => ({ pos: i + 1, nickname: ok.get(q.account).nickname, casi: q.casi, punti: q.punti, media: q.media })),
    posizioni: new Map(tutti.map((q, i) => [q.account, i + 1])) };
}
