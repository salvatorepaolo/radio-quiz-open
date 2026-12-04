// Esame simulato, liste di lavoro e protocolli: prove a tempo senza correzione durante la prova
// Estratto da app.js il 4/12/2026, 1.392 (strumenti_claude/divisione/dividi2.mjs) senza modifiche al contenuto, salvo i nomi di
// app.js letti come A.nome (ponte PONTE_ES) e le istruzioni che app.js eseguiva al caricamento, ora in avvio().
// Si carica solo quando serve (app.js, caricaEsami): chi non lo usa non lo scarica. Niente import './app.js'.
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["$","ADMIN","CLOUD","ELENCO","ESAME_MIN","ESAME_N","ESAMI_MIEI","GIOCO","LIVELLI_ESAME","PERCORSI","PERCORSI_FISSI","SOGLIA_SUPERATO","V","apriAttestatoEsame","areaDi","avvisoBreve","caricaPercorsi","caricaSfide","cercaTesto","corrisponde","corrispondeCorpo","corrispondeDiff","cronoEsame","eVetrini","elencoProfilo","esameDelCaso","esc","filtroArea","filtroCorpo","filtroDiff","filtroDistretto","filtroMetodica","filtroOrigine","getJSON","leggiProtocollo","leggiSessione","metodicaDi","mmss","nomeParte","origineBase","origineDi","postJSON","qs1","qsAll","scriviSessione","statProtocollo","storicoEsami"];

function casiFiltrati() {
  return A.ELENCO.filter((c) => c.visibile !== false && !A.eVetrini(c) && A.origineDi(c) === A.filtroOrigine && A.corrisponde(c) && A.corrispondeDiff(c)
    && (A.filtroArea === 'Tutte' || A.areaDi(c) === A.filtroArea) && (A.filtroMetodica === 'Tutte' || A.metodicaDi(c) === A.filtroMetodica) && A.corrispondeCorpo(c));
}
// turno di guardia simulato: casi urgenti misti dai percorsi delle urgenze, tempo complessivo, solo referto
let GUARDIA_PERCORSI;   // valore in avvio()
// metodiche di un turno: in pronto soccorso ecografia, TC e RX; se si refertano anche i reparti si aggiunge la RM.
// La medicina nucleare non si mescola mai con le altre metodiche (ha una lista sua).
let MET_PS, MET_PS_REPARTI;   // valore in avvio()
function casiGuardia(n, reparti = false) {
  const ids = new Set([...A.PERCORSI_FISSI, ...A.PERCORSI].filter((p) => GUARDIA_PERCORSI.includes(p.id)).flatMap((p) => p.casi || []));
  const met = reparti ? MET_PS_REPARTI : MET_PS;
  const pool = A.ELENCO.filter((c) => ids.has(c.id) && c.visibile !== false && !A.eVetrini(c) && !/fantoccio/i.test(c.distretto || '') && met.includes(A.metodicaDi(c)));
  const per = {}; for (const c of pool.sort(() => Math.random() - 0.5)) (per[A.metodicaDi(c)] ||= []).push(c.id);
  const code = Object.values(per), scelti = [];
  while (scelti.length < n && code.some((q) => q.length)) for (const q of code) if (q.length && scelti.length < n) scelti.push(q.shift());
  return scelti.sort(() => Math.random() - 0.5);
}
// ---- lista di lavoro simulata: i casi arrivano come richieste (provenienza, priorità, quesito), con un tempo di
// lettura atteso per metodica; si sceglie l'ordine dalla lista (prima le urgenze), solo referto scritto, il docente
// rilegge i referti e segna le discrepanze come nel turno di guardia
let PRIORITA;   // valore in avvio()
// tre scenari, come al lavoro: pronto soccorso, reparto, medicina nucleare (mai mescolata con le altre metodiche)
let TIPI_LISTA;   // valore in avvio()
let MIN_LETTURA;   // valore in avvio()
let RE_URGENTE;   // valore in avvio()
let RE_PRIORITARIA;   // valore in avvio()
function prioritaDi(c, urgenti) {
  const t = `${c.titolo || ''} ${c.quesito || ''} ${c.distretto || ''}`;
  if (urgenti.has(c.id) || RE_URGENTE.test(t)) return 'urgente';
  if (/screening|controllo|follow|normale/i.test(t) && !RE_PRIORITARIA.test(c.quesito || '')) return 'ordinaria';
  return RE_PRIORITARIA.test(t) ? 'prioritaria' : 'ordinaria';
}
function casiLista(n, tipo = 'reparto') {
  const T = TIPI_LISTA[tipo] || TIPI_LISTA.reparto;
  const urgenti = new Set([...A.PERCORSI_FISSI, ...A.PERCORSI].filter((p) => GUARDIA_PERCORSI.includes(p.id)).flatMap((p) => p.casi || []));
  const pool = A.elencoProfilo().filter((c) => T.met.includes(A.metodicaDi(c)) && (c.visibile !== false && !/fantoccio/i.test(c.distretto || '') && !/SIMULATO/.test(c.titolo || '') || (c.visibile !== false && /SIMULATO/.test(c.titolo || '') && Math.random() < 0.3)));
  const per = {}; for (const c of pool.sort(() => Math.random() - 0.5)) (per[prioritaDi(c, urgenti)] ||= []).push(c);
  // circa un terzo urgenti, poi prioritarie e ordinarie, a rotazione tra le metodiche
  const quote = { urgente: Math.max(1, Math.round(n * 0.3)), prioritaria: Math.round(n * 0.4) }; quote.ordinaria = n - quote.urgente - quote.prioritaria;
  const scelti = [], usati = new Set(), metodiche = {};
  for (const [pr, q] of Object.entries(quote)) {
    const l = (per[pr] || []).sort((a, b) => (metodiche[A.metodicaDi(a)] || 0) - (metodiche[A.metodicaDi(b)] || 0));
    for (const c of l) { if (scelti.filter((x) => x.prio === pr).length >= q) break; if (usati.has(c.id)) continue; usati.add(c.id); metodiche[A.metodicaDi(c)] = (metodiche[A.metodicaDi(c)] || 0) + 1; scelti.push({ c, prio: pr }); }
  }
  for (const c of pool) { if (scelti.length >= n) break; if (!usati.has(c.id)) { usati.add(c.id); scelti.push({ c, prio: prioritaDi(c, urgenti) }); } }
  const anno = new Date().getFullYear();
  // una o due urgenze arrivano durante la sessione (interruzione, come al lavoro)
  const urg = scelti.filter((x) => x.prio === 'urgente'), ritardate = new Set((urg.length > 1 ? urg.slice(1, 3) : scelti.filter((x) => x.prio === 'prioritaria').slice(-1)).map((x) => x.c.id));
  let ritardo = 0;
  return scelti.map(({ c, prio }, i) => {
    const met = A.metodicaDi(c), base = MIN_LETTURA[met] || 8, diff = c.difficolta === 'Avanzato' ? 1.3 : c.difficolta === 'Base' ? 0.8 : 1;
    const P = PRIORITA[prio];
    const lp = T.prov?.[prio] || P.prov;
    const prov = met === 'Mammografia' && prio === 'ordinaria' ? (Math.random() < 0.6 ? 'Screening mammografico' : 'Ambulatorio senologico') : lp[Math.floor(Math.random() * lp.length)];
    return { id: c.id, prio, prov, atteso: Math.max(3, Math.round(base * diff)),
      arrivo: ritardate.has(c.id) ? (ritardo += 6 + Math.floor(Math.random() * 6)) : 0, acc: `RQ${anno}-${String(10000 + Math.floor(Math.random() * 89999))}`,
      ora: new Date(Date.now() - (30 + i * 7 + Math.floor(Math.random() * 20)) * 60e3).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) };
  });
}
// tempo passato sul caso aperto: si somma quando si torna alla lista o si apre un altro caso
function accumulaTempoLista(g, nuovo) {
  if (g.corrente && g.corrente.id !== nuovo) { g.tempi[g.corrente.id] = (g.tempi[g.corrente.id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; }
  if (nuovo && !g.corrente) g.corrente = { id: nuovo, da: Date.now() };
  A.scriviSessione('quiz-giro', g);
}
function arrivatiLista(g) { const min = (Date.now() - g.inizio) / 60e3; return g.info.filter((x) => x.arrivo <= min); }
let cronoLista;   // valore in avvio()
function apriListaLavoro() {
  const g = A.leggiSessione('quiz-giro', null);
  if (!g || g.livello !== 'lista') { location.hash = '#/esame'; return; }
  accumulaTempoLista(g, null);
  const titoli = Object.fromEntries(A.ELENCO.map((c) => [c.id, c]));
  const disegnaLista = () => {
    const g2 = A.leggiSessione('quiz-giro', null); if (!g2 || g2.livello !== 'lista' || !A.$('#lista-lavoro')) { clearInterval(cronoLista); cronoLista = null; return; }
    const resta = g2.scadenza - Date.now();
    if (resta <= 0) { clearInterval(cronoLista); cronoLista = null; chiudiEsame(); return; }
    // tutte le richieste arrivate sono refertate: le urgenze ancora in arrivo arrivano subito (niente attese a vuoto)
    { const giunti = arrivatiLista(g2); if (giunti.every((x) => g2.risultati[x.id]) && giunti.length < g2.info.length) { const m = (Date.now() - g2.inizio) / 60e3; for (const x of g2.info) if (x.arrivo > m) x.arrivo = m; A.scriviSessione('quiz-giro', g2); } }
    const arr = arrivatiLista(g2).sort((a, b) => !!g2.risultati[a.id] - !!g2.risultati[b.id] || PRIORITA[a.prio].ord - PRIORITA[b.prio].ord || a.arrivo - b.arrivo);
    const fatti = Object.keys(g2.risultati).length, nuovi = arr.filter((x) => x.arrivo > 0 && !(g2.notificati || []).includes(x.id));
    if (nuovi.length) { g2.notificati = [...(g2.notificati || []), ...nuovi.map((x) => x.id)]; A.scriviSessione('quiz-giro', g2); A.avvisoBreve(`🔴 Nuova richiesta urgente: ${nuovi.map((x) => `${A.metodicaDi(titoli[x.id] || {})} da ${x.prov}`).join(', ')}`); }
    const tempoTot = Object.values(g2.tempi).reduce((a, b) => a + b, 0), attesoFatti = arr.filter((x) => g2.risultati[x.id]).reduce((t, x) => t + x.atteso, 0);
    A.$('#lista-lavoro').innerHTML = `<div class="esame-sintesi">
        <div><div class="grande">${fatti}/${g2.info.length}</div><small>refertati${g2.info.length > arr.length ? ` · ${g2.info.length - arr.length} richieste in arrivo` : ''}</small></div>
        <div><div class="grande ${resta < 5 * 60e3 ? 'ko' : ''}">${A.mmss(resta)}</div><small>alla fine della sessione</small></div>
        <div><div class="grande">${fatti ? A.mmss(tempoTot / Math.max(1, fatti)) : '—'}</div><small>tempo medio per referto${fatti ? ` (atteso ${Math.round(attesoFatti / fatti)} min)` : ''}</small></div></div>
      <table class="tab-esame lista-lavoro"><thead><tr><th>Priorità</th><th>Ora</th><th>Accettazione</th><th>Esame</th><th>Richiesta</th><th>Tempo atteso</th><th>Stato</th><th></th></tr></thead><tbody>
      ${arr.map((x) => { const c = titoli[x.id] || {}, r = g2.risultati[x.id], t = g2.tempi[x.id] || 0, P = PRIORITA[x.prio];
        return `<tr class="${r ? 'fatto' : ''} prio-${x.prio}"><td>${P.ico} ${P.nome}</td><td>${x.arrivo ? new Date(g2.inizio + x.arrivo * 60e3).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : A.esc(x.ora)}</td><td class="small">${A.esc(x.acc)}</td>
          <td><b>${A.esc(A.metodicaDi(c))}</b> ${A.esc(c.distretto || '')}</td><td>${A.esc(x.prov)}${c.quesito ? `: <i>${A.esc(c.quesito)}</i>` : ''}</td><td class="num">${x.atteso} min</td>
          <td>${r ? `✓ refertato in ${A.mmss(t)}${t > x.atteso * 60e3 * 1.5 ? ' <span class="ko">(lento)</span>' : ''}` : t ? `in lettura · ${A.mmss(t)}` : 'da refertare'}</td>
          <td>${r ? '' : `<button class="${x.prio === 'urgente' ? 'primary' : 'ghost'}" data-apri="${A.esc(x.id)}">${t ? 'Riprendi' : 'Apri'}</button>`}</td></tr>`; }).join('')}
      </tbody></table>
      <p class="muted small">Ordine consigliato: prima le urgenze, poi le prioritarie. Si risponde solo con il referto scritto; per ogni caso il tempo atteso è quello di una lettura reale. Il docente rilegge i referti e segna le discrepanze.</p>
      <p><button id="lista-chiudi" class="ghost">Chiudi la sessione e vedi l'esito</button></p>`;
    A.$('#lista-lavoro').querySelectorAll('[data-apri]').forEach((b) => b.onclick = () => { location.hash = `#/caso/${b.dataset.apri}`; });
    A.$('#lista-chiudi').onclick = () => { if (fatti === g2.info.length || confirm('Chiudere la sessione? I casi non refertati valgono 0.')) chiudiEsame(); };
  };
  A.$('#esame-corpo').innerHTML = `<h1>📋 Lista di lavoro</h1><p class="muted">${A.esc(g.ambito || '')}</p><div id="lista-lavoro"></div>`;
  disegnaLista(); clearInterval(cronoLista); cronoLista = setInterval(disegnaLista, 1000);
  // se nel frattempo tutti i casi arrivati sono refertati, la sessione si chiude da sola alla fine dell'ultimo
  if (Object.keys(g.risultati).length === g.info.length) chiudiEsame();
}
// ---- giustificazione e protocollo: scenari senza immagini (web/protocolli.json), correzione immediata
let PROTOCOLLI;   // valore in avvio()
// punteggio di una domanda: una risposta = 1 se giusta, 0,5 se accettabile; più risposte = giuste trovate meno le sbagliate
function puntiDomanda(d, scelte) {
  const g = new Set(d.giuste), a = new Set(d.accettabili || []);
  if (d.id === 'fasi' || d.id === 'prec') {
    let p = 0; for (const x of scelte) p += g.has(x) ? 1 : a.has(x) ? 0 : -0.5;
    return Math.max(0, Math.min(1, p / g.size));
  }
  return g.has(scelte[0]) ? 1 : a.has(scelte[0]) ? 0.5 : 0;
}
async function apriProtocollo() {
  try { PROTOCOLLI ||= await fetch('protocolli.json', { cache: 'no-cache' }).then((r) => r.json()); } catch { A.$('#esame-corpo').innerHTML = '<p class="stato ko">Scenari non disponibili.</p>'; return; }
  const fatti = A.leggiProtocollo(), ordine = [...PROTOCOLLI.scenari].sort((a, b) => (a.id in fatti) - (b.id in fatti) || Math.random() - 0.5);
  let i = 0;
  const mostra = () => {
    const sc = ordine[i], r = sc.richiesta, O = PROTOCOLLI.opzioni;
    const classe = { PS: 'urgenza dal Pronto soccorso', R: 'paziente ricoverato, urgente', U: 'ricetta classe U · entro 72 ore', B: 'ricetta classe B · entro 10 giorni', D: 'ricetta classe D · entro 60 giorni (esami strumentali)', P: 'ricetta classe P · programmata' }[r.priorita] || r.priorita;
    A.$('#esame-corpo').innerHTML = `<h1>🧾 Giustificazione e protocollo</h1>
      <p class="muted">Scenario ${i + 1} di ${ordine.length} · ${A.esc(PROTOCOLLI.nota)}</p>
      <div class="impegnativa"><div class="imp-testa"><b>Richiesta di esame</b><span>${A.esc(r.reparto)} · ${A.esc(classe)}</span></div>
        <div class="imp-righe"><div><span>Paziente</span>${r.sesso === 'F' ? 'Donna' : 'Uomo'}, ${r.eta} anni</div>
        <div><span>Esame richiesto</span><b>${A.esc(r.richiesto)}</b></div>
        <div><span>Quesito</span>${A.esc(r.quesito)}</div><div><span>Notizie cliniche</span>${A.esc(r.storia)}</div>
        ${r.lab?.length ? `<div><span>Esami di laboratorio</span>${r.lab.map(([n, v]) => `${A.esc(n)} <b>${A.esc(v)}</b>`).join(' · ')}</div>` : ''}
        <div><span>Allergie</span>${A.esc(r.allergie)}</div><div><span>Dispositivi impiantati</span>${A.esc(r.dispositivi)}</div><div><span>Gravidanza</span>${A.esc(r.gravidanza)}</div></div></div>
      <form id="pr-form">${sc.domande.map((d) => { const multi = d.id === 'fasi' || d.id === 'prec';
        return `<fieldset class="pr-domanda" data-d="${d.id}"><legend>${A.esc(d.testo)}</legend>${O[d.id].map(([v, t]) => `<label class="check"><input type="${multi ? 'checkbox' : 'radio'}" name="pr-${d.id}" value="${v}"> ${A.esc(t)}</label>`).join('')}<div class="pr-esito"></div></fieldset>`; }).join('')}</form>
      <div id="pr-fine" hidden></div>
      <p><button id="pr-conferma" class="primary">Conferma</button> <a href="#/">Torna all'elenco</a></p>`;
    A.$('#pr-conferma').onclick = () => {
      const scelte = (d) => [...A.qsAll(`[name="pr-${d.id}"]:checked`)].map((x) => x.value);
      const manca = sc.domande.find((d) => !scelte(d).length);
      if (manca) { A.avvisoBreve(`Rispondi anche a: «${manca.testo}»`); return; }
      let tot = 0;
      for (const d of sc.domande) {
        const p = puntiDomanda(d, scelte(d)); tot += p;
        const fs = A.qs1(`.pr-domanda[data-d="${d.id}"]`), nome = (v) => O[d.id].find((x) => x[0] === v)?.[1] || v;
        fs.classList.add(p >= 1 ? 'ok' : p > 0 ? 'parz' : 'ko');
        fs.querySelectorAll('input').forEach((x) => { x.disabled = true; const l = x.closest('label'); if (d.giuste.includes(x.value)) l.classList.add('giusta'); else if ((d.accettabili || []).includes(x.value)) l.classList.add('accettabile'); else if (x.checked) l.classList.add('sbagliata'); });
        fs.querySelector('.pr-esito').innerHTML = p >= 1 ? '✓ Corretto' : `${p > 0 ? '≈ In parte' : '✗ No'}: ${d.giuste.map(nome).map(A.esc).join('; ')}${d.accettabili?.length ? ` <span class="muted">(accettabile anche: ${d.accettabili.map(nome).map(A.esc).join('; ')})</span>` : ''}`;
      }
      const pc = Math.round(100 * tot / sc.domande.length), f = A.leggiProtocollo(); f[sc.id] = pc;
      try { localStorage.setItem('quiz-protocollo', JSON.stringify(f)); } catch {}
      A.$('#pr-fine').hidden = false;
      A.$('#pr-fine').innerHTML = `<div class="esame-sintesi"><div><div class="grande" style="color:${pc >= 75 ? 'var(--ok)' : pc >= 50 ? 'var(--warn)' : 'var(--ko)'}">${pc}%</div><small>questo scenario</small></div></div>
        <div class="spiegazione">${A.esc(sc.spiegazione)}</div><p class="muted small">Fonte: ${A.esc(sc.fonte)}</p>`;
      A.$('#pr-conferma').textContent = i + 1 < ordine.length ? 'Prossimo scenario →' : 'Fine: riepilogo';
      A.$('#pr-conferma').onclick = () => { if (++i < ordine.length) mostra(); else riepilogo(); };
      A.$('#pr-fine').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  };
  const riepilogo = () => {
    const f = A.leggiProtocollo(), st = A.statProtocollo();
    A.$('#esame-corpo').innerHTML = `<h1>🧾 Giustificazione e protocollo: riepilogo</h1><p>Media ${st.media}% su ${st.n} scenari.</p>
      <table class="tab-esame"><thead><tr><th>Scenario</th><th>Ultimo punteggio</th></tr></thead><tbody>${PROTOCOLLI.scenari.map((s) => `<tr><td>${A.esc(s.titolo)}</td><td>${s.id in f ? f[s.id] + '%' : '—'}</td></tr>`).join('')}</tbody></table>
      <p><button id="pr-ancora" class="primary">Ricomincia</button> <a href="#/">Torna all'elenco</a></p>`;
    A.$('#pr-ancora').onclick = () => apriProtocollo();
  };
  mostra();
}
function htmlStoricoGuardia(lista) {
  const t = (lista || []).filter((e) => ['guardia', 'lista'].includes(e.livello));
  if (!t.length) return '<p class="muted small">Nessun turno svolto.</p>';
  return `<table class="tab-esame"><thead><tr><th>Data</th><th>Sessione</th><th>Casi</th><th>Punteggio automatico</th><th>Discrepanze maggiori</th><th>Minori</th><th>Da rivedere dal docente</th></tr></thead><tbody>${t.map((e) => {
    const d = e.discrepanze || {};
    return `<tr><td>${A.esc(String(e.data).slice(0, 10).split('-').reverse().join('/'))}</td><td>${e.livello === 'lista' ? '📋 Lista di lavoro' : '🚑 Guardia'}</td><td>${e.svolti}/${e.n}</td><td>${e.punteggio}%</td>
      <td class="${d.maggiori ? 'ko' : ''}"><b>${d.maggiori ?? '—'}</b></td><td>${d.minori ?? '—'}</td><td>${d.daRivedere ? d.daRivedere : '—'}</td></tr>`; }).join('')}</tbody></table>`;
}
function casiLivello(liv) {
  // esami di livello: solo casi dell'origine di base (regole fisse, risultati confrontabili nel tempo)
  const pool = (d) => A.elencoProfilo().filter((c) => c.visibile !== false && A.origineDi(c) === A.origineBase() && (c.difficolta || 'Intermedio') === d);
  const scelti = [];
  for (const [d, n] of Object.entries(A.LIVELLI_ESAME[liv])) {
    // a rotazione tra le metodiche, per non avere 10 mammografie
    const per = {}; for (const c of pool(d).sort(() => Math.random() - 0.5)) (per[A.metodicaDi(c)] ||= []).push(c.id);
    const code = Object.values(per).sort(() => Math.random() - 0.5); let k = 0;
    while (k < n && code.some((q) => q.length)) for (const q of code) if (q.length && k < n) { scelti.push(q.shift()); k++; }
  }
  if (liv === 'Misto' && scelti.length < A.ESAME_N) for (const c of pool('Intermedio').sort(() => Math.random() - 0.5)) { if (scelti.length >= A.ESAME_N) break; if (!scelti.includes(c.id)) scelti.push(c.id); }
  return scelti.sort(() => Math.random() - 0.5);
}
function htmlStoricoEsami(lista) {
  const liv = lista.filter((e) => !['libero', 'pre', 'post', 'guardia', 'lista'].includes(e.livello));
  if (!liv.length) return '<p class="muted small">Nessun esame di livello ancora: il primo diventa il tuo punto di partenza.</p>';
  const col = (p) => (p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const per = {}; for (const e of liv) (per[e.livello] ||= []).push(e);
  return `<table class="tab-esame es-storico"><thead><tr><th>Livello</th><th>Esami</th><th>Primo</th><th>Ultimo</th><th>Migliore</th><th>Andamento</th></tr></thead><tbody>${Object.entries(per).map(([l, v]) => {
    const pts = v.map((e) => e.punteggio), w = 120, h = 26, x = (i) => (v.length === 1 ? w / 2 : 4 + i * (w - 8) / (v.length - 1)), y = (p) => h - 3 - p / 100 * (h - 6);
    const d = Math.round(pts[pts.length - 1] - pts[0]);
    return `<tr><td><b>${A.esc(l)}</b></td><td>${v.length}</td><td>${pts[0]}% <small class="muted">${A.esc(v[0].data.slice(0, 10).split('-').reverse().join('/'))}</small></td>
      <td style="color:${col(pts[pts.length - 1])};font-weight:600">${pts[pts.length - 1]}%</td><td>${Math.max(...pts)}%</td>
      <td><svg width="${w}" height="${h}" class="spark" aria-label="andamento"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="${pts.map((p, i) => `${x(i)},${y(p)}`).join(' ')}"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="2"/>`).join('')}</svg>
      ${v.length > 1 ? `<small>${d > 0 ? '+' : ''}${d} punti</small>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
}
async function apriImpostaEsame() {
  if (!A.PERCORSI_FISSI.length) await A.caricaPercorsi();
  if (!A.ELENCO.length) A.ELENCO = await A.getJSON('/api/casi');
  const casi = casiFiltrati();
  const nLiv = (l) => Object.entries(A.LIVELLI_ESAME[l]).reduce((t, [d]) => t + A.elencoProfilo().filter((c) => c.visibile !== false && A.origineDi(c) === A.origineBase() && (c.difficolta || 'Intermedio') === d).length, 0);
  const ambito = [A.filtroArea !== 'Tutte' ? A.filtroArea : '', A.filtroMetodica !== 'Tutte' ? A.filtroMetodica : '', A.filtroDistretto || A.nomeParte(A.filtroCorpo), A.filtroDiff, A.cercaTesto.trim() ? `«${A.cercaTesto.trim()}»` : ''].filter(Boolean).join(' · ') || 'tutti i casi';
  const ultimo = A.leggiSessione('quiz-esame-ultimo', null);
  const livelli = Object.keys(A.LIVELLI_ESAME).map((l) => ({ l, n: nLiv(l) }));
  A.$('#esame-corpo').innerHTML = `<header class="es-hero"><span class="es-hero-ico">⏱</span><div><h1>Esame simulato</h1>
    <p>Mettiti alla prova come al lavoro: a tempo, senza correzione fino alla fine. Scegli il formato.</p></div></header>
    <nav class="es-indice"><button type="button" data-sez="es-sez-livello">🎯 Esame di livello</button><button type="button" data-sez="es-sez-guardia">🚑 Turno di guardia</button><button type="button" data-sez="es-sez-lista">📋 Lista di lavoro</button><button type="button" data-sez="es-sez-libero">🎲 Esame libero</button></nav>
    <section class="esame-livello es-card es-c1" id="es-sez-livello"><div class="es-testa"><span class="es-ico">🎯</span><div><h2>Esame di livello</h2>
    <div class="es-chip"><i>${A.ESAME_N} casi</i><i>${A.ESAME_MIN} min a caso</i><i>correzione alla fine</i><i>storico dei risultati</i></div></div></div>
    <p>Regole sempre uguali, così puoi confrontare i risultati nel tempo: <b>${A.ESAME_N} casi</b> di tutte le metodiche, <b>${A.ESAME_MIN} minuti</b> a caso, correzione alla fine. Il risultato resta nel tuo storico${A.CLOUD && !A.ADMIN ? ' e lo vede il tuo docente di riferimento' : ''}.</p>
    <div class="esame-form es-livelli">${livelli.map(({ l, n }) => `<button class="${l === 'Misto' ? 'primary' : 'ghost'} es-liv es-liv-${l.toLowerCase()}" data-l="${l}" ${n >= 5 ? '' : 'disabled title="Servono almeno 5 casi di questo livello"'}><span class="es-liv-nome">${l === 'Misto' ? 'Misto' : l}</span><span class="es-liv-sotto">${l === 'Misto' ? 'come all\'esame · ' : ''}${n} casi</span></button>`).join('')}</div>
    <div id="es-storico"><p class="muted small">Carico lo storico…</p></div></section>
    <section class="esame-livello es-card es-c2" id="es-sez-guardia"><div class="es-testa"><span class="es-ico">🚑</span><div><h2>Turno di guardia simulato</h2>
    <div class="es-chip"><i>casi urgenti</i><i>tempo unico</i><i>solo referto</i><i>discrepanze riviste dal docente</i></div></div></div>
    <p>Come una notte di guardia: <b>casi urgenti misti</b> (urgenze, pronto soccorso, trauma) in ordine casuale, <b>un tempo unico</b> per tutto il turno e
    <b>solo referto scritto</b>. Il docente rilegge i referti e segna per ogni caso la <b>discrepanza</b>: nessuna, minore o maggiore (cambia la gestione del paziente).</p>
    <div class="esame-form"><label>Ambito <select id="gu-amb"><option value="ps" selected>Solo pronto soccorso (TC, RX, ecografia)</option><option value="reparto">Pronto soccorso e reparto (anche RM)</option></select></label>
      <label>Casi <select id="gu-n"><option>8</option><option selected>10</option></select></label>
      <label>Tempo del turno <select id="gu-min"><option value="45">45 minuti</option><option value="60" selected>60 minuti</option><option value="90">90 minuti</option></select></label>
      <button id="gu-via" class="primary">Inizia il turno</button> <span class="muted small" id="gu-disp"></span></div>
    <div id="gu-storico"></div></section>
    <section class="esame-livello es-card es-c3" id="es-sez-lista"><div class="es-testa"><span class="es-ico">📋</span><div><h2>Lista di lavoro simulata</h2>
    <div class="es-chip"><i>richieste con priorità</i><i>urgenze in arrivo</i><i>tempi di lettura</i><i>modelli e dettatura</i></div></div></div>
    <p>Scegli lo scenario: <b>pronto soccorso</b> (RX, TC, ecografia), <b>reparto</b> (anche RM) o <b>medicina nucleare</b>, che ha una lista sua. Come una sessione di refertazione vera: i casi arrivano con <b>richiesta, provenienza e priorità</b> (urgente, prioritaria, ordinaria) e un <b>tempo di lettura atteso</b> per metodica.
    Scegli tu l'ordine dalla lista; qualche urgenza arriva mentre lavori. Solo referto scritto, con le misure, i modelli e la dettatura; il docente rilegge i referti e segna le discrepanze.</p>
    <div class="esame-form"><label>Sessione <select id="li-tipo">${Object.entries(TIPI_LISTA).map(([k, t]) => `<option value="${k}" ${k === 'ps' ? 'selected' : ''}>${t.nome}</option>`).join('')}</select></label>
      <label>Richieste <select id="li-n"><option>6</option><option selected>8</option><option>10</option><option>12</option></select></label>
      <button id="li-via" class="primary">Apri la lista di lavoro</button> <span class="muted small" id="li-disp"></span></div></section>
    <section class="esame-livello es-card es-c4" id="es-sez-libero"><div class="es-testa"><span class="es-ico">🎲</span><div><h2>Esame libero</h2>
    <div class="es-chip"><i>${casi.length} ${casi.length === 1 ? 'caso' : 'casi'} nel filtro</i><i>numero e tempo a scelta</i><i>confronto con la media</i></div></div></div>
    <p>I casi vengono scelti a caso tra quelli del filtro attuale (<b>${A.esc(ambito)}</b>: ${casi.length} ${casi.length === 1 ? 'caso' : 'casi'}).
    Durante la prova non vedi la correzione: la trovi alla fine, con il tuo punteggio e il confronto con la media degli iscritti.
    Quando il tempo finisce, le risposte già scelte nel caso aperto vengono consegnate e i casi non svolti valgono 0.</p>
    <div class="esame-form">
      <label>Numero di casi <select id="es-n">${[5, 10, 15, 20].filter((n, i) => i === 0 || n <= casi.length).map((n) => `<option ${n === Math.min(10, casi.length) || (casi.length < 10 && n === 5) ? 'selected' : ''}>${Math.min(n, casi.length)}</option>`).join('')}</select></label>
      <label>Minuti per caso <select id="es-min"><option>2</option><option selected>3</option><option>5</option><option>8</option></select></label>
      <button id="es-via" class="primary" ${casi.length ? '' : 'disabled'}>Inizia l'esame</button> <a href="#/">Annulla</a>
    </div>
    <p class="muted small">Per cambiare l'ambito torna all'elenco e scegli area, metodica, difficoltà o una ricerca.</p>
    ${ultimo ? `<p><a href="#/esame/esito">Rivedi l'ultimo esame (${A.esc(ultimo.data || '')})</a></p>` : ''}</section>`;
  A.qsAll('.es-indice [data-sez]').forEach((b) => { b.onclick = () => document.getElementById(b.dataset.sez)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  A.$('#es-via')?.addEventListener('click', () => {
    const n = Math.min(+A.$('#es-n').value || 5, casi.length), min = +A.$('#es-min').value || 3;
    const scelti = [...casi].sort(() => Math.random() - 0.5).slice(0, n).map((c) => c.id);
    const ora = Date.now();
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'esame-' + ora, titolo: 'Esame simulato', casi: scelti, visti: [], inizio: ora, scadenza: ora + n * min * 60e3, minuti: min, ambito, risultati: {}, livello: 'libero' });
    location.hash = `#/caso/${scelti[0]}`;
  });
  const dispGuardia = () => { const disp = casiGuardia(99, A.$('#gu-amb').value === 'reparto').length; A.$('#gu-disp').textContent = `${disp} casi urgenti disponibili`; A.$('#gu-via').disabled = disp < 5; if (disp < 5) A.$('#gu-disp').textContent += ' (ne servono almeno 5)'; };
  dispGuardia(); A.$('#gu-amb').onchange = dispGuardia;
  const dispLista = () => { const t = A.$('#li-tipo').value, d = casiLista(99, t).length; A.$('#li-disp').textContent = `${d} casi disponibili`; A.$('#li-via').disabled = d < 4; if (d < 4) A.$('#li-disp').textContent += ' (ne servono almeno 4)'; };
  dispLista(); A.$('#li-tipo').onchange = dispLista;
  A.$('#li-via').onclick = () => {
    const tipo = A.$('#li-tipo').value, info = casiLista(+A.$('#li-n').value || 8, tipo), ora = Date.now();
    if (info.length < 4) { A.$('#li-disp').textContent = 'Servono almeno 4 casi disponibili.'; return; }
    const min = Math.min(240, Math.ceil(info.reduce((t, x) => t + x.atteso, 0) * 1.25 / 5) * 5);
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'lista-' + ora, titolo: 'Lista di lavoro', casi: info.map((x) => x.id), info, tempi: {}, visti: [], inizio: ora, scadenza: ora + min * 60e3, minuti: min,
      ambito: `lista di lavoro (${TIPI_LISTA[tipo].nome}) · ${info.length} richieste · ${min} minuti`, tipoLista: tipo, risultati: {}, livello: 'lista' });
    location.hash = '#/esame/lista';
  };
  A.$('#gu-via').onclick = () => {
    const reparti = A.$('#gu-amb').value === 'reparto', scelti = casiGuardia(+A.$('#gu-n').value || 10, reparti), min = +A.$('#gu-min').value || 60, ora = Date.now();
    if (scelti.length < 5) return;
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'guardia-' + ora, titolo: 'Turno di guardia', casi: scelti, visti: [], inizio: ora, scadenza: ora + min * 60e3, minuti: min, ambito: `turno di guardia (${reparti ? 'pronto soccorso e reparto' : 'pronto soccorso'}) · ${min} minuti`, risultati: {}, livello: 'guardia' });
    location.hash = `#/caso/${scelti[0]}`;
  };
  A.qsAll('.es-liv').forEach((b) => b.onclick = () => {
    const liv = b.dataset.l, scelti = casiLivello(liv), ora = Date.now();
    if (scelti.length < 5) return;
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'esame-' + ora, titolo: `Esame di livello ${liv}`, casi: scelti, visti: [], inizio: ora, scadenza: ora + scelti.length * A.ESAME_MIN * 60e3, minuti: A.ESAME_MIN, ambito: `livello ${liv}`, risultati: {}, livello: liv });
    location.hash = `#/caso/${scelti[0]}`;
  });
  const st = await A.storicoEsami(); const box = A.$('#es-storico'); if (box) box.innerHTML = A.CLOUD && !A.ADMIN ? htmlStoricoEsami(st) : '<p class="muted small">Lo storico si salva per gli iscritti (non per l\'amministratore).</p>';
  if (A.$('#gu-storico') && A.CLOUD && !A.ADMIN) A.$('#gu-storico').innerHTML = `<h3>I tuoi turni</h3>${htmlStoricoGuardia(st)}`;
}
function mostraEsame(g, pos) {
  if (g.risultati[A.V.caso.id]) { prossimoEsame(g); return; }        // caso già consegnato: si va avanti
  A.$('#btn-reperto').hidden = true;
  if (g.livello === 'lista') { mostraCasoLista(g); return; }
  if (g.livello === 'sfida') {                                     // sfida tra amici: correzioni alla fine, tempo che passa
    const tot = g.totale || g.casi.length, n = (g.giaFatti || 0) + pos;
    const aggiorna = () => {
      const el = A.$('#q-casuale'); if (!el || !A.esameDelCaso()) { clearInterval(A.cronoEsame); A.cronoEsame = null; return; }
      el.innerHTML = `<b>🏁 Sfida «${A.esc(g.titolo)}»</b>: caso ${n} di ${tot} · <span class="crono">⏱ ${A.mmss(Date.now() - g.inizio)}</span> · correzioni alla fine · <a href="#/sfida/${A.esc(g.sfida)}" id="esci-giro">interrompi</a>`;
      A.$('#esci-giro').onclick = (e) => { e.preventDefault(); if (!confirm('Interrompere la sfida? Le risposte date restano: puoi continuare dalla pagina della sfida.')) return; chiudiEsame(); };
    };
    clearInterval(A.cronoEsame); A.cronoEsame = setInterval(aggiorna, 1000); aggiorna();
    A.$('#btn-prossimo').textContent = 'Consegna e vai al prossimo →';
    return;
  }
  const aggiorna = () => {
    const resta = g.scadenza - Date.now(), el = A.$('#q-casuale');
    if (!el || !A.esameDelCaso()) { clearInterval(A.cronoEsame); A.cronoEsame = null; return; }
    el.innerHTML = `<b>${g.livello === 'guardia' ? '🚑 Turno di guardia' : 'Esame simulato'}</b>: caso ${pos} di ${g.casi.length} · <span class="crono${resta < 60e3 ? ' poco' : ''}">⏱ ${A.mmss(resta)}</span> · <span class="senza-aiuti" title="Durante la prova scale, calcolatori, analisi IA e schede sono spenti">🔒 senza aiuti</span> · <a href="#/esame/esito" id="esci-giro">termina e correggi</a>`;
    A.$('#esci-giro').onclick = (e) => { e.preventDefault(); if (confirm('Terminare l\'esame? I casi non svolti valgono 0.')) chiudiEsame(); };
    if (resta <= 0) { clearInterval(A.cronoEsame); A.cronoEsame = null; tempoScaduto(); }
  };
  clearInterval(A.cronoEsame); A.cronoEsame = setInterval(aggiorna, 1000); aggiorna();
  A.$('#btn-prossimo').textContent = 'Consegna e vai al prossimo →';
}
function mostraCasoLista(g) {
  accumulaTempoLista(g, A.V.caso.id);
  const x = g.info.find((y) => y.id === A.V.caso.id) || {}, P = PRIORITA[x.prio] || PRIORITA.ordinaria;
  const aggiorna = () => {
    const g2 = A.leggiSessione('quiz-giro', null), el = A.$('#q-casuale');
    if (!el || !g2 || !A.esameDelCaso()) { clearInterval(A.cronoEsame); A.cronoEsame = null; return; }
    const resta = g2.scadenza - Date.now(), suCaso = (g2.tempi[x.id] || 0) + (g2.corrente?.id === x.id ? Date.now() - g2.corrente.da : 0);
    const nuovi = arrivatiLista(g2).filter((y) => y.arrivo > 0 && !(g2.notificati || []).includes(y.id));
    if (nuovi.length) { g2.notificati = [...(g2.notificati || []), ...nuovi.map((y) => y.id)]; A.scriviSessione('quiz-giro', g2); A.avvisoBreve(`🔴 Nuova richiesta urgente in lista (${nuovi.map((y) => y.prov).join(', ')}): torna alla lista quando hai finito questo referto, o subito se è più grave.`); }
    el.innerHTML = `<b>📋 Lista di lavoro</b> · ${P.ico} ${P.nome} · ${A.esc(x.prov || '')} · ${A.esc(x.acc || '')}<br>
      ⏱ caso <span class="crono${suCaso > (x.atteso || 10) * 60e3 ? ' poco' : ''}">${A.mmss(suCaso)}</span> (atteso ${x.atteso} min) · sessione <span class="crono${resta < 5 * 60e3 ? ' poco' : ''}">${A.mmss(resta)}</span> · <a href="#/esame/lista">← lista</a>`;
    if (resta <= 0) { clearInterval(A.cronoEsame); A.cronoEsame = null; tempoScaduto(); }
  };
  clearInterval(A.cronoEsame); A.cronoEsame = setInterval(aggiorna, 1000); aggiorna();
  A.$('#btn-prossimo').textContent = 'Torna alla lista di lavoro →';
}
function tempoScaduto() {
  const scelte = [...A.qsAll('#q-form input:checked')];
  if (!scelte.length || A.$('#btn-conferma').dataset.stato === 'fatto') { chiudiEsame(); return; }
  // risposte già scelte: si consegnano (sicurezza mancante = «probabile»)
  for (const x of scelte) { const o = A.qs1(`.opz[data-i="${x.value}"]`); if (o && !o.dataset.conf) o.dataset.conf = 'probabile'; }
  const g = A.leggiSessione('quiz-giro', null); if (g) { g.scaduto = true; A.scriviSessione('quiz-giro', g); }
  A.$('#btn-conferma').click();
}
function registraEsame(r, scelte) {
  const g = A.leggiSessione('quiz-giro', null); if (!g) return;
  const opz = A.V.caso.opzioni || [];
  g.risultati[A.V.caso.id] = { punteggio: r.punteggio, perfetta: r.perfetta, sezioni: r.sezioni || null,
    spiegazione: String(r.spiegazione || '').slice(0, 4000), ...(r.localizzazione ? { loc: r.localizzazione.esito } : {}),
    opzioni: r.esito.filter((e) => e.stato !== 'neutra').map((e) => ({ t: opz[e.indice]?.testo || '', s: e.stato })) };
  if (g.livello === 'lista') { g.tempi ||= {}; if (g.corrente?.id === A.V.caso.id) { g.tempi[A.V.caso.id] = (g.tempi[A.V.caso.id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; } }
  A.scriviSessione('quiz-giro', g);
  if (A.GIOCO) { if (A.GIOCO.casi[A.V.caso.id] == null) A.GIOCO.casiRisolti = (A.GIOCO.casiRisolti || 0) + 1; A.GIOCO.casi = { ...A.GIOCO.casi, [A.V.caso.id]: Math.max(A.GIOCO.casi[A.V.caso.id] ?? 0, r.punteggio) }; }
  if (g.scaduto || Date.now() >= g.scadenza) chiudiEsame(); else prossimoEsame(g);
}
function prossimoEsame(g) {
  if (g.livello === 'lista') { if (Date.now() >= g.scadenza) chiudiEsame(); else location.hash = '#/esame/lista'; return; }
  const dopo = g.casi.find((id) => !g.risultati[id] && id !== A.V.caso?.id) ?? g.casi.find((id) => !g.risultati[id]);
  if (!dopo || Date.now() >= g.scadenza) { chiudiEsame(); return; }
  location.hash = `#/caso/${dopo}`;
}
function chiudiEsame() {
  const g = A.leggiSessione('quiz-giro', null);
  clearInterval(A.cronoEsame); A.cronoEsame = null;
  if (g?.tipo === 'esame' && g.livello === 'sfida') {          // sfida: correzioni salvate qui, poi la pagina della sfida
    A.scriviSessione('quiz-giro', null);
    A.caricaSfide().then((m) => m.fineGiro(g, Object.fromEntries(A.ELENCO.map((c) => [c.id, c])))).catch(() => { location.hash = '#/sfida/' + g.sfida; });
    return;
  }
  if (g?.tipo === 'esame') {
    const titoli = Object.fromEntries(A.ELENCO.map((c) => [c.id, c]));
    if (g.livello === 'lista') { g.tempi ||= {}; if (g.corrente) { g.tempi[g.corrente.id] = (g.tempi[g.corrente.id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; } }
    const inf = Object.fromEntries((g.info || []).map((x) => [x.id, x]));
    const casi = g.casi.map((id) => ({ id, titolo: titoli[id]?.titolo || id, difficolta: titoli[id]?.difficolta || '', media: titoli[id]?.media ?? null, risposte: titoli[id]?.risposte ?? 0, ...(g.risultati[id] || { punteggio: 0, nonSvolto: true }),
      ...(inf[id] ? { prio: inf[id].prio, atteso: inf[id].atteso, tempo: g.tempi?.[id] || 0 } : {}) }));
    const d = new Date(g.inizio);
    const durata = Math.min(Date.now(), g.scadenza) - g.inizio;
    A.scriviSessione('quiz-esame-ultimo', { data: `${d.toLocaleDateString('it-IT')} ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`, durata, tempo: g.scadenza - g.inizio, ambito: g.ambito, casi, livello: g.livello || 'libero' });
    // storico sul server (il punteggio lo ricalcola il server dalle risposte salvate)
    if (A.CLOUD && !A.ADMIN) A.postJSON('/api/esami', { livello: g.livello || 'libero', ...(g.livello === 'lista' ? { tempi: Object.fromEntries(Object.entries(g.tempi || {}).map(([k, v]) => [k, Math.round(v / 1000)])), priorita: Object.fromEntries((g.info || []).map((x) => [x.id, x.prio])) } : {}), ...(g.percorso ? { percorso: g.percorso } : {}), ambito: g.ambito, minuti: g.minuti, durata_s: Math.round(durata / 1000), casi: g.casi,
      inizio: new Date(g.inizio - 60e3).toISOString().slice(0, 16).replace('T', ' ') }).then((e) => { if (e) A.ESAMI_MIEI = [...(A.ESAMI_MIEI || []), e]; }).catch((e) => console.error('esame', e));
    A.scriviSessione('quiz-giro', null);
  }
  location.hash = '#/esame/esito';
}
function apriEsitoEsame() {
  const e = A.leggiSessione('quiz-esame-ultimo', null);
  if (!e) { location.hash = '#/esame'; return; }
  const n = e.casi.length, tuo = Math.round(e.casi.reduce((t, c) => t + c.punteggio, 0) / n);
  const conf = e.casi.filter((c) => c.media != null), mediaAltri = conf.length ? Math.round(conf.reduce((t, c) => t + c.media, 0) / conf.length) : null;
  const tuoConf = conf.length ? Math.round(conf.reduce((t, c) => t + c.punteggio, 0) / conf.length) : null;
  const col = (p) => (p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const nomi = { corretta: '✓', errata: '✗', mancata: '!' };
  const lista = e.livello === 'lista';
  A.$('#esame-corpo').innerHTML = `<h1>${e.livello === 'guardia' ? 'Fine del turno di guardia' : lista ? 'Fine della lista di lavoro' : 'Esito dell\'esame simulato'}</h1>
    <p class="muted">${A.esc(e.data)} · ${A.esc(e.ambito || '')}${A.LIVELLI_ESAME[e.livello] ? ' · esame di livello' : ''} · ${n} casi · tempo usato ${A.mmss(e.durata)} su ${A.mmss(e.tempo)}</p>
    <div class="esame-sintesi">
      <div><div class="grande" style="color:${col(tuo)}">${tuo}%</div><small>il tuo punteggio medio</small></div>
      <div><div class="grande">${e.casi.filter((c) => c.perfetta).length}/${n}</div><small>casi perfetti</small></div>
      <div><div class="grande">${mediaAltri != null ? mediaAltri + '%' : '—'}</div><small>${mediaAltri != null ? `media degli iscritti sugli stessi ${conf.length} ${conf.length === 1 ? 'caso' : 'casi'} (tu: ${tuoConf}%)` : 'media degli iscritti: non ancora disponibile (servono almeno 5 risposte per caso)'}</small></div>
    </div>
    ${mediaAltri != null ? `<p>${tuoConf > mediaAltri + 5 ? '👍 Sei sopra la media degli iscritti.' : tuoConf < mediaAltri - 5 ? 'Sei sotto la media degli iscritti: rivedi le correzioni qui sotto e i casi nel ripasso degli errori.' : 'Sei in linea con la media degli iscritti.'}</p>` : ''}
    ${lista ? (() => { const f = e.casi.filter((c) => !c.nonSvolto), t = f.reduce((a, c) => a + (c.tempo || 0), 0), at = f.reduce((a, c) => a + (c.atteso || 0), 0);
      const urg = e.casi.filter((c) => c.prio === 'urgente'), urgF = urg.filter((c) => !c.nonSvolto);
      return `<p>Tempo di lettura: <b>${A.mmss(t)}</b> per ${f.length} referti (atteso ${at} min${t > at * 60e3 * 1.3 ? ', <span class="ko">più lento del previsto</span>' : t < at * 60e3 * 0.5 ? ', molto veloce: controlla di non aver perso reperti' : ''}). ${urg.length ? `Urgenze refertate: <b>${urgF.length}/${urg.length}</b>.` : ''}</p>`; })() : ''}
    <table class="tab-esame"><thead><tr><th>Caso</th>${lista ? '<th>Priorità</th><th>Tempo / atteso</th>' : '<th>Difficoltà</th>'}<th>Tu</th><th>Media iscritti</th><th></th></tr></thead><tbody>
    ${e.casi.map((c, i) => `<tr><td>${A.esc(c.titolo)}</td>${lista ? `<td>${PRIORITA[c.prio] ? PRIORITA[c.prio].ico + ' ' + PRIORITA[c.prio].nome : ''}</td><td>${c.nonSvolto ? '—' : `${A.mmss(c.tempo || 0)} / ${c.atteso} min`}</td>` : `<td>${A.esc(c.difficolta)}</td>`}
      <td style="color:${col(c.punteggio)};font-weight:600">${c.nonSvolto ? 'non svolto' : c.punteggio + '%'}${c.loc ? ` <span title="Localizzazione del reperto">${c.loc === 'centrato' ? '📍✓' : '📍✗'}</span>` : ''}</td>
      <td>${c.media != null ? c.media + '%' : '—'}</td>
      <td>${c.nonSvolto ? `<a href="#/caso/${A.esc(c.id)}">apri</a>` : `<button class="ghost" data-i="${i}">Correzione</button>`}</td></tr>
      <tr class="corr" data-i="${i}" hidden><td colspan="${lista ? 6 : 5}">${c.opzioni ? `<ul class="corr-opz">${c.opzioni.map((o) => `<li class="${o.s}">${nomi[o.s] || ''} ${A.esc(o.t)}${o.s === 'mancata' ? ' <small>(era corretta, non scelta)</small>' : o.s === 'errata' ? ' <small>(non corretta)</small>' : ''}</li>`).join('')}</ul>` : ''}
        ${c.spiegazione ? `<div class="spiegazione">${A.esc(c.spiegazione)}</div>` : ''}<p><a href="#/caso/${A.esc(c.id)}">Riapri il caso con le immagini</a></p></td></tr>`).join('')}
    </tbody></table>
    ${A.LIVELLI_ESAME[e.livello] && A.CLOUD && !A.ADMIN ? '<h2>I tuoi esami di livello</h2><div id="es-storico"><p class="muted small">Carico lo storico…</p></div>' : ''}
    ${lista ? '<p class="avviso">Sessione salvata. Il docente di riferimento rilegge i referti e segna le discrepanze (nessuna, minore, maggiore): le trovi in «Esame simulato» → «I tuoi turni».</p>' : ''}
    ${e.livello === 'guardia' ? '<p class="avviso">Turno salvato. Il tuo docente di riferimento rilegge i referti e segna le discrepanze: le trovi in «Esame simulato» → «I tuoi turni» e, con il commento, in ogni caso.</p>' : ''}
    ${e.livello === 'pre' ? '<p class="avviso">Test d\'ingresso salvato: ora svolgi il percorso; quando lo completi si apre il test finale con gli stessi casi.</p>' : ''}
    <p><button id="es-nuovo" class="primary">Nuovo esame</button>${A.LIVELLI_ESAME[e.livello] && tuo >= A.SOGLIA_SUPERATO && !A.ADMIN ? ' <button id="es-attestato" class="ghost">Attestato</button>' : ''} <a href="#/">Torna all'elenco</a></p>`;
  A.$('#es-attestato')?.addEventListener('click', () => A.apriAttestatoEsame({ livello: e.livello, punteggio: tuo, data: e.data, n }));
  if (A.$('#es-storico')) setTimeout(async () => { const st = await A.storicoEsami(); if (A.$('#es-storico')) A.$('#es-storico').innerHTML = htmlStoricoEsami(st); }, 1500);
  A.qsAll('.tab-esame button[data-i]').forEach((b) => b.onclick = () => { const r = A.qs1(`tr.corr[data-i="${b.dataset.i}"]`); r.hidden = !r.hidden; });
  A.$('#es-nuovo').onclick = () => { location.hash = '#/esame'; };
}
// istruzioni che app.js eseguiva al caricamento (pulsanti e moduli di queste pagine): ora una volta, al primo uso
export function avvio() {
  GUARDIA_PERCORSI = ['urgenze', 'ps-urgenze', 'trauma'];
  MET_PS = ['TC', 'RX', 'Ecografia'];
  MET_PS_REPARTI = ['TC', 'RX', 'Ecografia', 'RM'];
  PRIORITA = {
    urgente: { nome: 'Urgente', ico: '🔴', ord: 0, prov: ['Pronto soccorso', 'Pronto soccorso', 'Rianimazione', 'Medicina d\'urgenza'] },
    prioritaria: { nome: 'Prioritaria', ico: '🟠', ord: 1, prov: ['Oncologia', 'Medicina interna', 'Chirurgia generale', 'Ematologia', 'Pneumologia'] },
    ordinaria: { nome: 'Ordinaria', ico: '⚪', ord: 2, prov: ['Ambulatorio', 'Medico di medicina generale', 'Ambulatorio specialistico'] },
  };
  TIPI_LISTA = {
    ps: { nome: 'Pronto soccorso (RX, TC, ecografia)', met: MET_PS,
      prov: { urgente: ['Pronto soccorso', 'Pronto soccorso', 'Medicina d\'urgenza', 'Rianimazione'], prioritaria: ['Pronto soccorso', 'Osservazione breve (OBI)'], ordinaria: ['Pronto soccorso'] } },
    reparto: { nome: 'Reparto (RX, TC, ecografia, RM)', met: MET_PS_REPARTI,
      prov: { urgente: ['Rianimazione', 'Medicina d\'urgenza', 'Chirurgia d\'urgenza', 'Stroke unit'], prioritaria: ['Medicina interna', 'Chirurgia generale', 'Oncologia', 'Ematologia', 'Pneumologia', 'Neurologia'], ordinaria: ['Medicina interna', 'Chirurgia generale', 'Ortopedia', 'Geriatria', 'Nefrologia'] } },
    nm: { nome: 'Medicina nucleare', met: ['Medicina nucleare'],
      prov: { urgente: ['Ematologia'], prioritaria: ['Oncologia', 'Ematologia', 'Pneumologia', 'Urologia'], ordinaria: ['Ambulatorio di medicina nucleare', 'Oncologia'] } },
  };
  MIN_LETTURA = { RX: 4, Angiografia: 8, Mammografia: 6, Ecografia: 6, Ecocardio: 8, TC: 12, RM: 15, 'Medicina nucleare': 15 };
  RE_URGENTE = /trauma|frattur|emorrag|ematoma|ictus|stroke|embolia|occlusion|perforaz|pneumotorace|appendic|urgen|acut[oa]|dissezion|ischemi|pronto soccorso|occlusiv|torsion|colica|ostruzion/i;
  RE_PRIORITARIA = /stadiazion|oncolog|metasta|neoplas|linfom|tumor|carcinom|massa|sospett|lesion|nodul|recidiv|ristadiaz|biopsi/i;
  cronoLista = null;
  PROTOCOLLI = null;
}
export { apriListaLavoro, apriProtocollo, apriImpostaEsame, mostraEsame, registraEsame, prossimoEsame, apriEsitoEsame };
