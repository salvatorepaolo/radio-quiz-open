// Esame simulato, liste di lavoro e protocolli: prove a tempo senza correzione durante la prova
// Estratto da app.js il 4/12/2026, 1.392 (strumenti_claude/divisione/dividi2.mjs) senza modifiche al contenuto, salvo i nomi di
// app.js letti come A.nome (ponte PONTE_ES) e le istruzioni che app.js eseguiva al caricamento, ora in avvio().
// Si carica solo quando serve (app.js, caricaEsami): chi non lo usa non lo scarica. Niente import './app.js'.
let A = null;
import { creaWorklist, pazientiFittizi, colleghiFittizi, pazienteBreve, etaAl, testoEta } from './worklist.js';
import { suona, tastoAudio, zitto } from './suoni.js';
import { conUrgenze, codiceSfida, testoSfida, giocoDi, rottaTurno, temiDi, compagno, dopoDoppio, prossimoGuasto, TEMI, T, battito, condividiSfida, dopoConfronto, dopoImprevisto, dopoReferto, dopoTelefonata, facciaStress, faiPausa, htmlPagella, leggiSfidaTurno, partitaFresca, pausaPossibile, PAUSE, preparaPartita, puntiTurno, riassunto } from './turno.js';
import { TELEFONATE_NO } from './turno-dati.js';
import { VERSIONE_LISTA, inVersione, voceTurno } from './turno-lista.js';
import { tastoCondividi } from './condividi-gioco.js';
import { avviaGuasto, fermaGuasto, guastoAttivo, guastoVisibile } from './guasti.js';
import { richiamoPronto, chiudiRichiamo, SEGUITI_TELEFONO, annotaTelefonata } from './turno-telefono.js';
import { avatarDi, tieniTelefono, trova, impVisti, segnaVisto, mostraImprevisto, passaGatto, programmaImprevisti, stampaModulo, titoloImprevisto } from './imprevisti.js';
export const collega = (p) => { A = p; };
export const NOMI_APP = ["$","ADMIN","AUTORE","DOCENTE","CLOUD","ELENCO","ESAME_MIN","ESAME_N","ESAMI_MIEI","GIOCO","LIVELLI_ESAME","PERCORSI","PERCORSI_FISSI","SOGLIA_SUPERATO","UTENTE","V","apriAttestatoEsame","areaDi","avvisoBreve","caricaPercorsi","caricaSfide","cercaTesto","corrisponde","corrispondeCorpo","corrispondeDiff","cronoEsame","eScreening","eVetrini","elencoProfilo","esameDelCaso","esc","filtroArea","filtroCorpo","filtroDiff","filtroDistretto","filtroMetodica","filtroOrigine","getJSON","leggiProtocollo","leggiSessione","metodicaDi","mioProfilo","mmss","nomeParte","origineBase","origineDi","postJSON","qs1","qsAll","scriviSessione","statProtocollo","storicoEsami"];

function casiFiltrati() {
  // aprendo l'esame senza passare dalla pagina Casi, l'origine salvata può non esistere: si usa quella dei casi presenti
  const origine = A.ELENCO.some((c) => A.origineDi(c) === A.filtroOrigine) ? A.filtroOrigine : A.origineBase();
  return A.ELENCO.filter((c) => c.visibile !== false && !A.eVetrini(c) && !A.eScreening(c) && A.origineDi(c) === origine && A.corrisponde(c) && A.corrispondeDiff(c)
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
  const pool = A.ELENCO.filter((c) => ids.has(c.id) && c.visibile !== false && !A.eVetrini(c) && !A.eScreening(c) && !/fantoccio/i.test(c.distretto || '') && met.includes(A.metodicaDi(c)));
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
// voce: solo nei giochi del turno (turno-lista.js), reparto, priorità e quesito propri del caso; altrUrg = urgenze che arrivano in più dal PS
function casiLista(n, tipo = 'reparto', fonte = null, voce = null, altrUrg = 0) {
  const T = TIPI_LISTA[tipo] || TIPI_LISTA.reparto;
  const urgenti = new Set(fonte ? [] : [...A.PERCORSI_FISSI, ...A.PERCORSI].filter((p) => GUARDIA_PERCORSI.includes(p.id)).flatMap((p) => p.casi || []));
  const prioDi = (c) => (voce ? voce(c.id).prio : prioritaDi(c, urgenti));
  const pool = (fonte || A.elencoProfilo()).filter((c) => (!voce || voce(c.id)) && !A.eScreening(c) && c.distretto !== 'Informatica' && T.met.includes(A.metodicaDi(c)) && (c.visibile !== false && !/fantoccio/i.test(c.distretto || '') && !/SIMULATO/.test(c.titolo || '') || (c.visibile !== false && /SIMULATO/.test(c.titolo || '') && Math.random() < 0.3)));
  const per = {}; for (const c of pool.sort(() => Math.random() - 0.5)) (per[prioDi(c)] ||= []).push(c);
  // circa un terzo urgenti, poi prioritarie e ordinarie, a rotazione tra le metodiche
  const quote = { urgente: voce ? Math.min(n, Math.max(2, Math.round(n * 0.3) - altrUrg)) : Math.max(1, Math.round(n * 0.3)), prioritaria: Math.round(n * 0.4) }; quote.ordinaria = n - quote.urgente - quote.prioritaria;
  const scelti = [], usati = new Set(), metodiche = {};
  for (const [pr, q] of Object.entries(quote)) {
    const l = (per[pr] || []).sort((a, b) => (metodiche[A.metodicaDi(a)] || 0) - (metodiche[A.metodicaDi(b)] || 0));
    for (const c of l) { if (scelti.filter((x) => x.prio === pr).length >= q) break; if (usati.has(c.id)) continue; usati.add(c.id); metodiche[A.metodicaDi(c)] = (metodiche[A.metodicaDi(c)] || 0) + 1; scelti.push({ c, prio: pr }); }
  }
  for (const c of pool) { if (scelti.length >= n) break; if (!usati.has(c.id)) { usati.add(c.id); scelti.push({ c, prio: prioDi(c) }); } }
  const anno = new Date().getFullYear();
  // una o due urgenze arrivano durante la sessione (interruzione, come al lavoro)
  const urg = scelti.filter((x) => x.prio === 'urgente'), ritardate = new Set((urg.length > 1 ? urg.slice(1, 3) : scelti.filter((x) => x.prio === 'prioritaria').slice(-1)).map((x) => x.c.id));
  let ritardo = 0;
  return scelti.map(({ c, prio }, i) => {
    const met = A.metodicaDi(c), base = MIN_LETTURA[met] || 8, diff = c.difficolta === 'Avanzato' ? 1.3 : c.difficolta === 'Base' ? 0.8 : 1;
    const P = PRIORITA[prio];
    const lp = T.prov?.[prio] || P.prov;
    const prov = met === 'Mammografia' && prio === 'ordinaria' ? (Math.random() < 0.6 ? 'Screening mammografico' : 'Ambulatorio senologico') : lp[Math.floor(Math.random() * lp.length)];
    return { id: c.id, prio, ...(voce ? { prov: voce(c.id).prov, q: voce(c.id).q } : { prov }), atteso: Math.max(3, Math.round(base * diff)),
      arrivo: ritardate.has(c.id) ? (ritardo += 6 + Math.floor(Math.random() * 6)) : 0, acc: `RQ${anno}-${String(10000 + Math.floor(Math.random() * 89999))}`,
      quando: Date.now() - (30 + i * 7 + Math.floor(Math.random() * 20)) * 60e3 };
  });
}
// quesito della richiesta: quello proprio del turno, se c'è, altrimenti quello del caso
const quesitoDi = (x, c) => (x?.q ? T(...x.q) : c?.quesito || '');
// ---- lista di lavoro e gioco «Il turno» (29/12): stessa pagina, indirizzi e contenitori diversi
const LISTE = ['lista', 'turno'];
const rottaDi = (g) => (g?.livello === 'turno' ? rottaTurno(g) : '#/esame/lista');
// 30/12: «Il turno del TSRM» (turno-tsrm.js), stesso gioco con gli esami da controllare al posto dei referti. Si carica solo quando serve
let TSRM = null;
const caricaTsrm = async () => { TSRM ||= await import('./turno-tsrm.js'); TSRM.carica(); return TSRM; };
const eTsrm = (x) => x?.gioco === 'tsrm';
const paroleTsrm = () => ({ med: T('TSRM', 'Radiographer'), urgenti: (n) => T(`${n === 1 ? '1 urgente' : `${n} urgenti`} da controllare`, `${n} urgent to check`), stati: { da: T('Da controllare', 'To check'), lettura: T('In controllo', 'Being checked'), fatto: T('Inviati', 'Sent') } });
// 31/12: prova «Urgenze e richieste» del turno del medico: modulo a parte, caricato solo con quel tema
let URG = null;
const caricaUrgenze = async () => (URG ||= await import('./turno-urgenze.js'));
// 31/12: guasti di macchine, PACS, RIS, rete, stampante, CD, monitor e cryptolocker, nel turno del medico e del TSRM
let GUA = null;
const caricaGuasti = async () => { GUA ||= await import('./turno-guasti.js'); GUA.registraGuasti(titoloImprevisto); (await import('./turno-seguiti.js')).registraSeguiti(); return GUA; };
const fermiOra = (g) => (g?.livello === 'turno' && GUA ? GUA.inCorso(g, document.documentElement.lang === 'en' ? 1 : 0) : []);
const corpoDi = (g) => (g?.livello === 'turno' ? '#giochi-corpo' : '#esame-corpo');
const titoliDi = (g) => Object.fromEntries([...(A.ELENCO || []), ...(g?.elenco || [])].map((c) => [c.id, c]));
const chiaveCasi = (tsrm) => (tsrm ? 'rq-turno-tsrm-casi' : 'rq-turno-casi');
const casiGiocati = (tsrm = false) => { try { const l = JSON.parse(localStorage.getItem(chiaveCasi(tsrm)) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
function dividiLista(tutti, n) {
  const quanti = Math.min(n, tutti.length), primaUrg = tutti.find((x) => x.prio === 'urgente' && !x.arrivo), peso = new Map(tutti.map((x) => [x, x.arrivo || x === primaUrg ? -1 : Math.random()])), ordine = [...tutti].sort((a, b) => peso.get(a) - peso.get(b)), miei = new Set(ordine.slice(0, quanti).map((x) => x.id)), code = [2, 4, 6];
  ordine.slice(quanti).forEach((x, i) => { x.via = code[i % 3]; x.fine = x.via + x.atteso; code[i % 3] = x.fine + 1; });
  return miei;
}
// uscita dal turno: prima si avvisa; se si conferma, il turno si interrompe e si ricomincia da capo
const turnoAperto = () => { const g = A.leggiSessione('quiz-giro', null); return LISTE.includes(g?.livello) ? g : null; };
const nelTurno = (h, g) => h === rottaDi(g) || /\/esito$/.test(h) || (h.startsWith('#/caso/') && g.casi.includes(decodeURIComponent(h.split('/')[2] || '')));
let sorveglia = false, ultimaPagina = '';
function avvisaUscita(dove) {
  if (document.querySelector('.dlg-uscita')) return;
  tieniTelefono(true);
  const g = turnoAperto(), fatti = Object.keys(g.risultati).length, inCaso = (dove ? location.hash : ultimaPagina).startsWith('#/caso/'), d = document.createElement('dialog'); d.className = 'dlg-uscita';
  d.innerHTML = `<h2>Vuoi lasciare il turno?</h2><p>Se esci il turno si interrompe, e la prossima volta si ricomincia da capo.</p><p class="muted"><span>${eTsrm(g) ? T('Esami inviati', 'Exams sent') : 'Referti consegnati'}: ${fatti}${eTsrm(g) ? '/' : ' su '}${g.casi.length}</span></p><p class="riga"><button type="button" class="primary" data-resta>${inCaso ? 'Resto su questo caso' : 'Resto nel turno'}</button> ${inCaso ? '<button type="button" data-lista>← Torna alla lista di lavoro</button> ' : ''}<button type="button" class="ghost" data-esci>Esci e interrompi</button></p>`;
  document.body.append(d);
  const chiudi = () => { d.close(); d.remove(); }, resta = () => { chiudi(); if (!dove) location.hash = ultimaPagina || rottaDi(g); };
  d.querySelector('[data-resta]').onclick = resta; d.addEventListener('cancel', (e) => { e.preventDefault(); resta(); });
  zitto(); if (inCaso) d.querySelector('[data-lista]').onclick = () => { chiudi(); location.hash = rottaDi(g); };
  d.querySelector('[data-esci]').onclick = () => { clearInterval(cronoLista); cronoLista = null; clearInterval(A.cronoEsame); A.cronoEsame = null; A.scriviSessione('quiz-giro', null); chiudi(); if (dove) location.href = dove; };
  d.showModal(); d.querySelector('[data-resta]').focus();
}
function sorvegliaUscita() {
  ultimaPagina = location.hash; if (sorveglia) return; sorveglia = true;
  document.addEventListener('click', (e) => {
    const g = turnoAperto(), a = g && e.target.closest?.('a[href]'); if (!a || a.target === '_blank' || e.ctrlKey || e.metaKey || !nelTurno(location.hash, g)) return;
    const u = new URL(a.href, location.href); if (!/^https?:$/.test(u.protocol) || a.getAttribute('href') === '#' || (u.pathname === location.pathname && nelTurno(u.hash, g))) return;
    e.preventDefault(); e.stopImmediatePropagation(); avvisaUscita(a.href);
  }, true);
  window.addEventListener('hashchange', () => { const g = turnoAperto(); if (!g) return; if (nelTurno(location.hash, g)) ultimaPagina = location.hash; else avvisaUscita(''); });
  window.addEventListener('beforeunload', (e) => { const g = turnoAperto(); if (g && nelTurno(location.hash, g)) e.preventDefault(); });
}
// ---- gioco «Il turno» (#/giochi/turno): refertare a scelta multipla mentre arrivano gli imprevisti; aperto anche senza account
const RITMI = { calmo: { ico: '🙂', nome: 'Turno tranquillo', sotto: 'un imprevisto ogni 5 minuti', passo: 300e3 }, vero: { ico: '⚡', nome: 'Turno vero', sotto: 'un imprevisto ogni 2 minuti', passo: 120e3 }, folle: { ico: '🌪', nome: 'Tutti gli imprevisti', sotto: 'uno ogni 50 secondi, finché reggi', passo: 50e3 } };
const recordTurno = (p = 0, tsrm = false) => { const chiave = tsrm ? 'rq-turno-tsrm-record' : 'rq-turno-record'; let v = 0; try { v = +localStorage.getItem(chiave) || 0; if (p > v) localStorage.setItem(chiave, String(p)); } catch {} return v; };
async function apriTurno(parte = '', gioco = '') {
  const tsrm = gioco === 'tsrm', rotta = rottaTurno({ gioco }), g = turnoAperto(); if (tsrm || eTsrm(g)) await caricaTsrm(); await caricaGuasti();
  const sfida = leggiSfidaTurno(parte, gioco); if (g?.livello === 'turno' && parte !== 'esito') { if (eTsrm(g) !== tsrm) { location.replace(rottaDi(g)); return; } if (parte) { history.replaceState(null, '', rotta); } apriListaLavoro(); return; }
  { const u = parte === 'esito' ? A.leggiSessione('quiz-esame-ultimo', null) : null; if (u?.livello === 'turno') { if (eTsrm(u)) await caricaTsrm(); if (conUrgenze(u.turno)) await caricaUrgenze(); apriEsitoEsame(); return; } }
  const box = A.$('#giochi-corpo'), rec = recordTurno(0, tsrm), k = document.documentElement.lang === 'en' ? 1 : 0;
  const scelta = (nome, k2, ico, tit, sotto, si) => `<label><input type="radio" name="${nome}" value="${k2}"${si ? ' checked' : ''}><span><b>${ico} <span>${tit}</span></b><small>${sotto}</small></span></label>`;
  box.innerHTML = `<div class="ig"><p><a href="#/giochi">← <span>Giochi e sfide</span></a></p><section class="wl-testa"><div${tsrm ? ' class="no-tr"' : ''}><h1>${tsrm ? T('Il turno del TSRM', 'The radiographer\'s shift') : 'Il turno'}</h1><p>${tsrm ? T('Oggi le sale sono tue. Otto esami, e il monitor è vuoto: concordi le serie con il medico, prepari il paziente, scegli il protocollo e le immagini le fai tu, fino al PACS. Hai quarantacinque minuti, e intorno succede di tutto.', 'Today the rooms are yours. Eight exams, and an empty monitor: you agree on the series with the doctor, prepare the patient, choose the protocol and make the images yourself, all the way to the PACS. You have forty-five minutes, and everything happens around you.') : 'Hai una lista di esami da refertare e un reparto che non ti lascia in pace. Dieci referti in sessanta minuti, e ogni scelta può tornare indietro.'}</p></div>${rec ? `<span class="wl-turno"><small>Il tuo record</small><b>${rec}</b></span>` : ''}</section>
    ${sfida ? `<div class="tu-sfida no-tr"><b>⚔️ ${T('Sei stato sfidato!', 'You have been challenged!')}</b> <span>${T('Stessi casi e stessi imprevisti di chi ti ha mandato il link. Da battere:', 'Same cases and same events as whoever sent you the link. To beat:')} <b>${sfida.daBattere}</b> ${T('punti', 'points')} · ${TEMI[sfida.tema].ico} ${TEMI[sfida.tema].n[k]} · ${RITMI[sfida.ritmo].ico}</span></div>` : ''}
    <div class="esame-form tu-form">${sfida ? '' : `<fieldset class="li-clima tu-temi no-tr"><legend>${T('Che giornata è?', 'What day is it?')}</legend>${temiDi(gioco).map(([id, t], i) => scelta('tu-t', id, t.ico, t.n[k], t.d[k], !i)).join('')}</fieldset>
    <fieldset class="li-clima"><legend>Quanti imprevisti?</legend>${Object.entries(RITMI).map(([id, r]) => scelta('tu-r', id, r.ico, r.nome, r.sotto, id === 'vero')).join('')}</fieldset>`}
    <button type="button" class="primary ig-via" id="tu-via">▶ Comincia il turno</button> <span class="muted small" id="tu-msg" role="status"></span></div>${sfida ? '' : '<div id="tu-condividi"></div>'}
    <details class="tu-regole no-tr"><summary>${T('Come funziona', 'How it works')}</summary><ul><li>${T('Una scelta sbagliata può tornare dopo qualche minuto, più grossa di prima.', 'A wrong choice may come back a few minutes later, bigger than before.')}</li>${tsrm ? `<li>${T('Apri un esame e concorda le serie con il medico. Poi entri in sala: controlli chi hai davanti, lo prepari, scegli il protocollo e avvii. L\'immagine è il risultato delle tue scelte: la sistemi, la tieni o la rifai, passi alla serie dopo e alla fine mandi tutto al PACS. Il referto resta al medico.', 'Open an exam and agree on the series with the doctor. Then you enter the room: check who is in front of you, prepare the patient, choose the protocol and start. The image is the result of your choices: adjust it, keep it or repeat it, move on to the next series and finally send everything to the PACS. The report stays with the doctor.')}</li><li>${T('Le immagini sono di pazienti veri e anonimi. Quando una scelta è sbagliata il difetto è simulato su quelle immagini; in alcuni esami, invece, è vero.', 'The images come from real, anonymous patients. When a choice is wrong the defect is simulated on those images; in some exams, however, it is real.')}</li><li>${T('Chi telefona per una cosa seria poi richiama, e ti dice com\'è finita.', 'Whoever calls about something serious calls back later, and tells you how it ended.')}</li><li>${T('Il percorso segue il profilo professionale del TSRM', 'The steps follow the radiographer\'s professional profile in Italy')} (<a href="https://www.trmir.unifi.it/upload/sub/D.Ministeriale_746_26_settembre_1994_PROFILO_TSRM_2012.pdf" target="_blank" rel="noopener">DM 746/1994</a>). ${T('La cura nel posizionamento conta: in undici ospedali australiani è il motivo di tre radiografie scartate su quattro', 'Positioning matters: in eleven Australian hospitals it is the reason for three rejected X-rays out of four')} (<a href="https://doi.org/10.1002/jmrs.796" target="_blank" rel="noopener">Serra 2024</a>).${''}</li>` : ''}<li>${T('Dal Pronto soccorso arrivano altri esami: prenderli dà punti in più, ma il tempo resta quello.', 'More exams arrive from the emergency department: taking them earns extra points, but the time stays the same.')}</li><li>${T('Il telefono squilla. Quasi sempre non è niente. Quasi.', 'The phone rings. It is almost always nothing. Almost.')}</li><li>${T('Mentre uno parla può entrarne un altro: decidi tu chi ascoltare per primo.', 'While one is talking another may walk in: you decide who to listen to first.')}</li><li>${T('Anche il visualizzatore ha le sue giornate: immagini a scatti, monitor scuro, mouse impazzito. Dura poco, ed è solo il gioco.', 'The viewer has its bad days too: stuttering images, dark monitor, mad mouse. It does not last long, and it is only the game.')}</li><li>${T('Lo stress sale: hai tre pause caffè, da due minuti l\'una. Scegli bene il momento.', 'Stress builds up: you have three coffee breaks, two minutes each. Pick the right moment.')}</li><li>${T('Alla fine c\'è la pagella, con quello che conviene ripassare.', 'At the end you get a report card, with what is worth reviewing.')}</li></ul></details>
    <p class="muted small">Non serve iscriversi: puoi farlo dopo, se vuoi. Casi veri e anonimi. Imprevisti, urgenze, richieste, guasti e telefonate sono preparati con l'intelligenza artificiale e non ancora verificati da un medico: valgono sempre le procedure della tua azienda.</p>${tsrm ? `<p class="muted small no-tr">${T('Hai poco tempo? C\'è', 'Short of time? Try')} <a href="#/giochi/tsrm">${T('Imprevisti! TSRM', 'Unexpected! Radiographers')}</a>: ${T('otto imprevisti, sei minuti.', 'eight events, six minutes.')}</p>` : ''}</div>`;
  tastoAudio(box.querySelector('.wl-testa')); try { speechSynthesis.getVoices(); } catch {}
  tastoCondividi(A.$('#tu-condividi'), tsrm ? 'turno-tsrm' : 'turno');
  A.$('#tu-via').onclick = async (e) => {
    const tema = sfida?.tema || A.qs1('[name="tu-t"]:checked').value, ritmoId = sfida?.ritmo || A.qs1('[name="tu-r"]:checked').value, r = RITMI[ritmoId], b = e.currentTarget; b.disabled = true; A.$('#tu-msg').textContent = 'Preparo la lista…';
    try {
      if (conUrgenze({ tema })) await caricaUrgenze();
      const lista = sfida ? sfida.lista || 1 : VERSIONE_LISTA;   // una sfida ripete la sua versione, con i casi che c'erano allora
      const pool = (await fetch(`/api/prova?turno=${tsrm ? 'tsrm' : '1'}`, { credentials: 'same-origin' }).then((x) => { if (!x.ok) throw new Error('casi'); return x.json(); })).casi.filter((c) => (tsrm ? TSRM.casoSala(c.id) : !conUrgenze({ tema }) || URG.casoUrgenze(c.id)) && inVersione(c.id, tema, lista)), gia = casiGiocati(tsrm), min = tsrm ? TSRM.MINUTI_TSRM : 60;
      const dati = { tema, passo: r.passo, pool, casiLista, dividiLista, voce: sfida && !sfida.lista ? null : voceTurno, lista, durata: min, ...(tsrm ? { n: TSRM.N_TSRM } : {}) }, P = sfida ? { ...preparaPartita({ ...dati, seme: sfida.seme }), seme: sfida.seme } : partitaFresca(dati, gia), ora = Date.now(), ids = new Set(P.info.map((x) => x.id));
      try { localStorage.setItem(chiaveCasi(tsrm), JSON.stringify([...gia.filter((x) => !P.casi.includes(x)), ...P.casi].slice(tsrm ? -12 : -150))); } catch {}
      A.scriviSessione('quiz-casuale', null);
      A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'turno-' + ora, ...(tsrm ? { gioco } : {}), titolo: tsrm ? T('Il turno del TSRM', 'The radiographer\'s shift') : 'Il turno', casi: P.casi, info: P.info, elenco: pool.filter((c) => ids.has(c.id)), tempi: {}, visti: [], inizio: ora, scadenza: ora + min * 60e3, minuti: min, imprevisti: P.imprevisti, guasti: P.guasti,
        ambito: tsrm ? T(`${P.casi.length} esami assegnati a te · ${min} minuti`, `${P.casi.length} exams assigned to you · ${min} minutes`) : `${P.casi.length} referti assegnati a te · ${min} minuti`, tipoLista: 'tutti', passo: r.passo, ritmo: r.nome, ritmoId, tema, seme: P.seme, ...(P.lista ? { lista: P.lista } : {}), daBattere: sfida?.daBattere ?? null, stress: TEMI[tema].stress, risultati: {}, livello: 'turno' });
      if (parte) history.replaceState(null, '', rotta);
      suona('inizia'); apriListaLavoro();
    } catch (err) { console.error('turno', err); b.disabled = false; A.$('#tu-msg').textContent = 'Non riesco a preparare la lista: riprova tra poco.'; }
  };
  window.scrollTo({ top: 0, behavior: 'instant' });
}
// gioco «Il turno»: si legge la sessione, la si cambia e la si salva
const cambiaTurno = (f) => { const g = A.leggiSessione('quiz-giro', null); if (g?.livello !== 'turno') return null; const r = f(g); A.scriviSessione('quiz-giro', g); return r; };
function battitoTurno() {
  const g = A.leggiSessione('quiz-giro', null); if (g?.livello !== 'turno' || document.querySelector('dialog[open]')) return;
  const a = battito(g); if (!a) return; A.scriviSessione('quiz-giro', g); if (a.length) A.avvisoBreve(a.join(' '));
}
// tasto della pausa caffè, sulla lista e sul caso
function tastoPausa(dove) {
  if (!dove || dove.querySelector('.tu-pausa')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'tu-pausa no-tr'; dove.append(b);
  b.onclick = () => { const t = cambiaTurno((g) => faiPausa(g)); if (t) { suona('rispondi'); A.avvisoBreve(t); } aggiornaPausa(); };
}
function aggiornaPausa() {
  const g = A.leggiSessione('quiz-giro', null); if (g?.livello !== 'turno') return; const n = PAUSE - (g.pause || []).length, s = Math.round(g.stress || 0);
  document.querySelectorAll('.tu-pausa').forEach((b) => { b.disabled = !pausaPossibile(g); const t = `☕ ${T('Pausa', 'Break')} (${n})`; if (b.textContent !== t) { b.textContent = t; b.title = T('Due minuti in meno, stress in giù', 'Two minutes gone, stress goes down'); } });
  document.querySelectorAll('.tu-stress').forEach((x) => { x.textContent = `${facciaStress(s)} ${s}%`; x.title = 'Stress'; x.classList.toggle('alto', s >= 70); });
}
function testaTurno(e, media) {
  const tsrm = eTsrm(e), p = puntiTurno(e), prima = recordTurno(p, tsrm), fatti = e.casi.filter((c) => !c.nonSvolto).length, n = e.casi.length, imp = e.imprevisti || [], bene = imp.filter((y) => y.v === 1).length;
  const tit = fatti < n ? (tsrm ? T('Turno finito, ma restano esami', 'Shift over, but exams remain') : 'Turno finito, ma restano referti') : media >= 75 && bene >= imp.length * 0.7 ? 'Turno da manuale' : media >= 50 ? 'Turno portato a casa' : 'Che giornata!';
  suona('fine'); setTimeout(() => { const b = A.$('#tu-ancora'); if (b) b.onclick = () => { A.scriviSessione('quiz-esame-ultimo', null); location.hash = rottaTurno(e); }; const f = A.$('#tu-sfida'); if (f) { if (e.turno?.seme) f.onclick = () => condividiSfida(e, p, A.$('#tu-msg-sfida')); else f.remove(); } if (e.turno?.seme) tastoCondividi(A.$('#tu-condividi'), tsrm ? 'turno-tsrm' : 'turno', { sfida: codiceSfida(e, p), testo: testoSfida(e, p) }); }, 0);
  return `<div class="ig"><p><a href="#/giochi">← <span>Giochi e sfide</span></a></p><section class="wl-testa"><div><h1>${tit}</h1><p><span>${tsrm ? `${T('Esami inviati', 'Exams sent')}: ${fatti}/${n}` : `Referti consegnati: ${fatti} su ${n}`}</span> · <span>Imprevisti gestiti bene: ${bene} su ${imp.length}</span></p></div></section>
    ${e.turno?.daBattere != null ? `<p class="ig-duello no-tr ${p > e.turno.daBattere ? 'ok' : p === e.turno.daBattere ? 'mezza' : 'ko'}"><b>${p > e.turno.daBattere ? T('🏆 Hai vinto la sfida!', '🏆 You won the challenge!') : p === e.turno.daBattere ? T('🤝 Pareggio!', '🤝 A draw!') : T('Sfida persa: chiedi la rivincita', 'Challenge lost: ask for a rematch')}</b> ${p} – ${e.turno.daBattere}</p>` : ''}
    <p class="ig-punti"><b>${p}</b> <span>punti</span> · ${p > prima ? '🏅 <span>nuovo record</span>' : `<span>record</span> ${prima}`}</p>
    <div class="ig-azioni"><button type="button" class="primary" id="tu-sfida">⚔️ Sfida un collega</button><button type="button" class="ghost" id="tu-ancora">Un altro turno</button>${A.UTENTE ? '' : '<a class="btn" href="#/iscriviti">Iscriviti gratis, se vuoi salvare i progressi</a>'}</div><p class="ig-msg" id="tu-msg-sfida" role="status"></p><div id="tu-condividi"></div>${e.turno ? htmlPagella(e, A.esc) : ''}</div>`;
}
// tempo passato sul caso aperto: si somma quando si torna alla lista o si apre un altro caso
function accumulaTempoLista(g, nuovo) {
  if (g.corrente && g.corrente.id !== nuovo) { g.tempi[g.corrente.id] = (g.tempi[g.corrente.id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; }
  if (nuovo && !g.corrente) g.corrente = { id: nuovo, da: Date.now() };
  A.scriviSessione('quiz-giro', g);
}
function arrivatiLista(g) { const min = (Date.now() - g.inizio) / 60e3; return g.info.filter((x) => x.arrivo <= min); }
let cronoLista;   // valore in avvio()
// imprevisti: chi entra interrompe il medico sulla lista o mentre legge un caso. Se si cambia pagina senza rispondere, torna dopo.
let inScena = false, prossimoGatto = 0;
function provaImprevisto(g, stampa) {
  if (eTsrm(g) && !TSRM) { caricaTsrm().catch(() => {}); return; }   // pagina ricaricata a turno aperto
  if (conUrgenze(g) && !URG) { caricaUrgenze().catch(() => {}); return; }
  if (g.livello === 'turno' && !GUA) { caricaGuasti().catch(() => {}); return; }
  if (!g.imprevisti?.length) return;
  const suT = g.livello === 'turno', tel = suT ? { seguiti: SEGUITI_TELEFONO, richiamo: () => richiamoPronto(A.leggiSessione('quiz-giro', null)), richiamato: (id, si) => { cambiaTurno((x) => chiudiRichiamo(x, id, si)); aggiornaPausa(); }, esito: (id, v) => { cambiaTurno((x) => dopoTelefonata(x, id, v)); aggiornaPausa(); }, fretta: (TEMI[g.tema]?.tel || 1) * ((g.stress || 0) >= 70 ? 0.6 : 1), senza: TELEFONATE_NO[g.tema] || [], soloReparti: ['notte', 'tecniconotte'].includes(g.tema), ...((x) => (x ? { vere: x.telefonate, battute: x.battute } : {}))(giocoDi(g)) } : {}, visto = (id) => segnaVisto(id, ...(giocoDi(g)?.visti || []));
  if (document.hidden || document.querySelector('dialog[open]')) { tieniTelefono(true, tel); return; }
  tieniTelefono(inScena, tel);
  const ora = Date.now(); if (!prossimoGatto) prossimoGatto = ora + 60e3; else if (ora > prossimoGatto && !inScena) { prossimoGatto = ora + (90 + Math.random() * 130) * 1e3; passaGatto(); }
  const inSala = !!document.querySelector('#sala'), met = eTsrm(g) && location.hash.startsWith('#/caso/') && A.V?.caso ? A.metodicaDi(A.V.caso) : '', pronti = g.imprevisti.filter((y) => y.v == null && ora - g.inizio >= y.t && (!eTsrm(g) || GUA.adattoAlCaso(y.id, trova(y.id), met, inSala))), p = pronti.find((y) => y.prima) || pronti.find((y) => y.da) || pronti[0];
  if (suT && !inScena && !guastoAttivo() && location.hash.startsWith('#/caso/') && !document.querySelector('.tel-squilla.decidi') && A.$('#btn-conferma')?.dataset.stato !== 'fatto' && guastoVisibile() && (!eTsrm(g) || A.V.serie?.some((s) => !A.QZ.chiuse.has(s._i)))) { const t = cambiaTurno(prossimoGuasto); if (t) { avviaGuasto(t, null, { tsrm: eTsrm(g), scelta: (v) => { cambiaTurno((x) => GUA.dopoMonitor(x, v, annotaTelefonata)); } }); aggiornaPausa(); } }
  if (inScena || !p || guastoAttivo()) return;   // le conseguenze passano avanti
  const segna = (cosa) => { const g2 = A.leggiSessione('quiz-giro', null); if (!LISTE.includes(g2?.livello)) return; g2.imprevisti = (g2.imprevisti || []).map((y) => (y.id === p.id ? { ...y, ...cosa } : y)); A.scriviSessione('quiz-giro', g2); };
  const via = () => { inScena = false; window.removeEventListener('hashchange', cambio); };
  const cambio = () => { document.querySelectorAll('.imprevisto').forEach((x) => x.remove()); document.body.classList.remove('fx-scossa'); zitto(); via(); };
  const altro = suT ? compagno(eTsrm(g) ? { ...g, imprevisti: g.imprevisti.filter((y) => y.v != null || GUA.adattoAlCaso(y.id, trova(y.id), met, inSala)) } : g, p) : null, secondo = altro && { p: altro, scelto: (si) => { if (si) via(); visto(altro.id); const m = cambiaTurno((x) => dopoDoppio(x, p, altro, si)); aggiornaPausa(); if (m) A.avvisoBreve(m); } };
  inScena = true; visto(p.id); window.addEventListener('hashchange', cambio);
  const k = document.documentElement.lang === 'en' ? 1 : 0, filo = suT ? GUA.filoGuasto(g, p, k, titoloImprevisto) || (conUrgenze(g) ? URG.filo(g, p.id, k) : null) : null;
  mostraImprevisto(document.body, filo ? { ...p, filo } : p, { esc: A.esc, rispondi: (v, i) => { segna({ v }); if (suT) { cambiaTurno((x) => { dopoImprevisto(x, p, v, i); if (eTsrm(x)) { const m = Date.now() - x.inizio; for (const y of x.imprevisti) if (y.v == null && !y.da && y.t < m) y.t = m + 75e3; } }); aggiornaPausa(); } }, chiudi: via, rimanda: () => { via(); segna({ t: Date.now() - g.inizio + 60e3, prima: 0 }); }, stampa, secondo });
}
// «lista di lavoro (Pronto soccorso (RX, TC)) · 8 referti… · 85 minuti» → «Pronto soccorso · RX, TC · 8 referti… · 85 minuti» (sotto il titolo)
const ambitoLista = (t) => String(t || '').replace(/^lista di lavoro \((.+)\)(?= · |$)/, '$1').replace(/^([^·]+?) \(([^()]+)\)/, '$1 · $2').split(' · ').map((x) => `<span>${A.esc(x)}</span>`).join(' · ');
function apriListaLavoro() {
  const g = A.leggiSessione('quiz-giro', null), tsrm = eTsrm(g);
  if (!g || !LISTE.includes(g.livello)) { location.hash = '#/esame'; return; }
  sorvegliaUscita(); inScena = false;
  accumulaTempoLista(g, null);
  const titoli = titoliDi(g);
  // 29/12: pazienti inventati, uno per richiesta (anche per le sessioni cominciate prima)
  if (g.info.some((x) => !x.paz)) { const p = pazientiFittizi(g.info.map((x) => x.id), titoli, g.inizio); for (const x of g.info) x.paz ||= p[x.id]; A.scriviSessione('quiz-giro', g); }
  const io = String(A.UTENTE?.nome || '').trim() || (tsrm ? T('TSRM ospite', 'Guest radiographer') : T('Medico ospite', 'Guest physician'));
  if (g.info.some((x) => !x.med)) { const altri = g.info.filter((x) => !g.casi.includes(x.id)), m = TEMI[g.tema]?.colleghi === false ? Object.fromEntries(altri.map((x) => [x.id, T('Nessuno di turno', 'Nobody on duty')])) : tsrm ? Object.fromEntries(altri.map((x, i) => [x.id, ['Marco Bracco', 'Giulia Cuneo', 'Omar Lettino'][i % 3]])) : colleghiFittizi(altri.map((x) => x.id), g.info.map((x) => x.paz.cognome)); for (const x of g.info) { x.mio = g.casi.includes(x.id); x.med = x.mio ? io : m[x.id]; } A.scriviSessione('quiz-giro', g); }
  if (!g.imprevisti) { g.imprevisti = programmaImprevisti(g.nImprevisti ?? 4, g.scadenza - g.inizio, g.tipoLista, Math.random, { visti: impVisti(), passo: g.passo || 0 }); A.scriviSessione('quiz-giro', g); }
  const sessione = () => { const g2 = A.leggiSessione('quiz-giro', null); return LISTE.includes(g2?.livello) ? g2 : null; };
  const oraDi = (t) => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const righe = (g2) => arrivatiLista(g2).sort((a, b) => !!g2.risultati[a.id] - !!g2.risultati[b.id] || PRIORITA[a.prio].ord - PRIORITA[b.prio].ord || a.arrivo - b.arrivo).map((x) => {
    const c = titoli[x.id] || {}, r = g2.risultati[x.id], t = g2.tempi[x.id] || 0, dopo = (Date.now() - g2.inizio) / 60e3, stato = r || (!x.mio && dopo >= x.fine) ? 'fatto' : t || (!x.mio && dopo >= x.via) ? 'lettura' : 'da', met = A.metodicaDi(c), distretto = c.distretto || '', p = x.paz, eta = etaAl(p.nascita, g2.inizio);
    const tq = x.arrivo ? g2.inizio + x.arrivo * 60e3 : x.quando || 0, quando = tq ? `${new Date(tq).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })} ${oraDi(tq)}` : x.ora;
    return { ...x, met, distretto, quesito: quesitoDi(x, c), stato, quando, eta: testoEta(eta), statoHtml: tsrm ? (stato === 'fatto' ? (x.mio ? `✓ ${T('inviato in', 'sent in')} ${A.mmss(t)}` : T('✓ inviato', '✓ sent')) : stato === 'lettura' ? `${T('in controllo', 'being checked')}${x.mio ? ` · ${A.mmss(t)}` : ''}` : T('da controllare', 'to check')) : !x.mio ? { da: 'da refertare', lettura: 'in lettura', fatto: '✓ refertato' }[stato] : r ? `✓ refertato in ${A.mmss(t)}${t > x.atteso * 60e3 * 1.5 ? ' <span class="ko">(lento)</span>' : ''}` : t ? `in lettura · ${A.mmss(t)}` : 'da refertare',
      testo: `${p.cognome} ${p.nome} ${p.cod} ${x.acc} ${x.med} ${quesitoDi(x, c)} ${x.prov} ${met} ${distretto}`,
      chiavi: { prio: PRIORITA[x.prio].ord, ora: tq, med: `${x.mio ? 0 : 1}${x.med}`, paz: `${p.cognome} ${p.nome}`, nascita: p.nascita, eta: eta.mesi, sesso: p.sesso, prov: x.prov, esame: `${met} ${distretto}`, atteso: x.atteso, stato: ['da', 'lettura', 'fatto'].indexOf(stato) } };
  });
  let tabella = null;
  const stampa = () => { const g3 = sessione(), l = g3 ? righe(g3).filter((y) => y.mio) : [], r = l.find((y) => y.stato !== 'fatto') || l[0]; if (r) stampaModulo(r, io, A.esc); };
  const disegnaLista = () => {
    if (/^#\/giochi\/turno/.test(location.hash)) { battitoTurno(); aggiornaPausa(); }   // prima di leggere la sessione: la cambia
    const g2 = sessione(), box = A.$('#lista-lavoro'); if (!g2 || !box || location.hash !== rottaDi(g2)) { clearInterval(cronoLista); cronoLista = null; return; }
    const resta = g2.scadenza - Date.now();
    if (resta <= 0) { clearInterval(cronoLista); cronoLista = null; chiudiEsame(); return; }
    // tutte le richieste arrivate sono refertate: le urgenze ancora in arrivo arrivano subito (niente attese a vuoto)
    { const giunti = arrivatiLista(g2).filter((x) => x.mio); if (giunti.every((x) => g2.risultati[x.id]) && giunti.length < g2.casi.length) { const m = (Date.now() - g2.inizio) / 60e3; for (const x of g2.info) if (x.mio && x.arrivo > m) x.arrivo = m; A.scriviSessione('quiz-giro', g2); } }
    const arr = arrivatiLista(g2).filter((x) => x.mio), miei = g2.info.filter((x) => x.mio), fatti = Object.keys(g2.risultati).length, nuovi = arr.filter((x) => x.arrivo > 0 && !(g2.notificati || []).includes(x.id));
    if (nuovi.length) { g2.notificati = [...(g2.notificati || []), ...nuovi.map((x) => x.id)]; A.scriviSessione('quiz-giro', g2); if (g2.imprevisti?.length) suona('avviso'); A.avvisoBreve(`🔴 Nuova richiesta urgente: ${nuovi.map((x) => `${A.metodicaDi(titoli[x.id] || {})} da ${x.prov}`).join(', ')}`); }
    const tempoTot = Object.values(g2.tempi).reduce((a, b) => a + b, 0), attesoFatti = arr.filter((x) => g2.risultati[x.id]).reduce((t, x) => t + x.atteso, 0);
    const urg = arr.filter((x) => x.prio === 'urgente' && !g2.risultati[x.id]).length, imp = (g2.imprevisti || []).filter((y) => y.v != null), quota = Math.max(0, Math.min(100, 100 * resta / (g2.scadenza - g2.inizio)));
    A.$('#lista-sintesi').innerHTML = `<div class="wl-k k-tempo${resta < 5 * 60e3 ? ' poco' : ''}"><small>alla fine della sessione</small><b>${A.mmss(resta)}</b><i style="--q:${quota.toFixed(1)}%"></i></div>
        <div class="wl-k k-fatti"><small>${tsrm ? T('i tuoi esami', 'your exams') : 'i tuoi referti'}${miei.length > arr.length ? ` · ${miei.length - arr.length === 1 ? '1 richiesta in arrivo' : `${miei.length - arr.length} richieste in arrivo`}` : ''}</small><b>${fatti}/${miei.length}</b><i style="--q:${100 * fatti / miei.length}%"></i></div>
        <div class="wl-k k-urg${urg ? ' si' : ''}"><small>urgenze aperte</small><b>${urg}</b></div>
        <div class="wl-k"><small>${tsrm ? T('tempo medio per esame', 'average time per exam') : 'tempo medio per referto'}${fatti ? ` (atteso ${Math.round(attesoFatti / fatti)} min)` : ''}</small><b>${fatti ? A.mmss(tempoTot / Math.max(1, fatti)) : '—'}</b></div>
        ${fermiOra(g2).map((y) => `<div class="wl-k k-urg si k-fermo no-tr"><small>⛔ ${T('fermo adesso, ancora', 'down now, for another')} ${A.mmss(y.resta)}</small><b>${y.che}</b><small>${y.fai}</small></div>`).join('')}
        ${g2.imprevisti?.length ? `<div class="wl-k"><small>imprevisti gestiti bene</small><b>${imp.filter((y) => y.v === 1).length}/${imp.length}</b></div>` : ''}${g2.livello === 'turno' ? `<div class="wl-k k-stress no-tr${g2.stress >= 70 ? ' si' : ''}"><small>stress</small><b class="tu-stress">${facciaStress(g2.stress || 0)} ${Math.round(g2.stress || 0)}%</b><i style="--q:${Math.round(g2.stress || 0)}%"></i></div>` : ''}`;
    provaImprevisto(g2, stampa);
    tabella?.();   // si ridisegna solo se cambia qualcosa: menu e caselle aperte restano aperti
  };
  A.$(corpoDi(g)).innerHTML = `<div class="wl-pagina"><header class="wl-testa"><div><h1>${tsrm ? A.esc(T('Il turno del TSRM', 'The radiographer\'s shift')) : g.livello === 'turno' ? 'Il turno' : 'Lista di lavoro'}</h1><p>${ambitoLista(g.ambito)}${TEMI[g.tema] ? ` · <span class="no-tr">${TEMI[g.tema].ico} ${T(...TEMI[g.tema].n)}</span>` : ''}</p></div><span class="wl-turno"><small>${tsrm ? T('TSRM in turno', 'Radiographer on duty') : 'Medico in turno'}</small><b class="no-tr">${A.esc(io)}</b></span></header><div id="lista-sintesi" class="wl-kpi"></div><div id="lista-lavoro"></div>
      <p class="muted small">Pazienti e colleghi inventati: cognomi, nomi, date di nascita e codici sono di fantasia. Età e sesso sono quelli del caso quando la collezione li riporta; con * sono inventati, «n.d.» vuol dire non disponibile.</p>
      <p class="muted small">Ordine consigliato: prima le urgenze, poi le prioritarie. ${tsrm ? T('Per ogni esame: il confronto con il medico, il paziente, il protocollo, le immagini, il PACS. Se una scelta è sbagliata lo vedi subito.', 'For each exam: the doctor, the patient, the protocol, the images, the PACS. If a choice is wrong you see it straight away.') : g.livello === 'turno' ? 'Si referta a scelta multipla: le correzioni arrivano alla fine del turno.' : 'Si risponde solo con il referto scritto; per ogni caso il tempo atteso è quello di una lettura reale. Il docente rilegge i referti e segna le discrepanze.'}</p>
      <p class="muted small">${tsrm ? T('Il turno finisce quando hai inviato gli esami assegnati a te. Quelli in più dal Pronto soccorso li puoi prendere con «Prendi». Il confronto con il medico vale fino a 30 punti per esame.', 'The shift ends when you have sent the exams assigned to you. You can take the extra ones from the emergency department. Talking to the doctor is worth up to 30 points per exam.') : 'Il tuo turno finisce quando hai refertato gli esami assegnati a te. Quelli dei colleghi li refertano loro; se ne prendi uno con «Prendi», conta come tuo.'} ${g.imprevisti?.length ? (g.livello === 'turno' ? ' <span>Ogni imprevisto ben gestito vale 50 punti, ogni telefonata 25, ogni esame preso dal Pronto soccorso 30 in più, ogni precedenza giusta 20.</span>' : ' <span>Gli imprevisti non cambiano il punteggio.</span>') : ''} <span>Se esci dal turno si interrompe e si ricomincia da capo.</span></p>
      <p><button id="lista-chiudi" class="ghost">Chiudi la sessione e vedi l'esito</button></p></div>`;
  if (g.imprevisti.length) tastoAudio(A.$(corpoDi(g)).querySelector('.wl-testa'));
  if (g.livello === 'turno') { tastoPausa(A.$(corpoDi(g)).querySelector('.wl-testa')); aggiornaPausa(); }
  if (conUrgenze(g)) caricaUrgenze().then((m) => { const b = A.$(corpoDi(g)); if (b?.querySelector('#lista-lavoro')) m.pannelloRichieste(b, { A, leggi: () => sessione()?.richieste || {}, salva: (id, r) => { cambiaTurno((z) => { (z.richieste ||= {})[id] = r; }); suona(m.valutaRichiesta(id, r) === 100 ? 'giusto' : 'sbagliato'); } }); }).catch(() => {});
  A.$('#lista-chiudi').onclick = () => { const g2 = sessione(); if (!g2 || Object.keys(g2.risultati).length === g2.casi.length || confirm(tsrm ? T('Chiudere il turno? Gli esami non controllati valgono 0.', 'End the shift? Unchecked exams count 0.') : 'Chiudere la sessione? I casi non refertati valgono 0.')) chiudiEsame(); };
  tabella = creaWorklist(A.$('#lista-lavoro'), { esc: A.esc, prio: PRIORITA, ...(tsrm ? { parole: paroleTsrm() } : {}),
    leggi: () => { const g2 = sessione() || g; return { righe: righe(g2), filtri: g2.filtri || {}, ordine: g2.ordine }; },
    salva: (x) => { const g2 = sessione(); if (g2) A.scriviSessione('quiz-giro', { ...g2, ...x }); },
    apri: (id) => { const g2 = sessione(), x = g2?.info.find((y) => y.id === id); if (x && !x.mio) { x.mio = true; x.med = io; g2.casi = [...g2.casi, id]; A.scriviSessione('quiz-giro', g2); } if (tsrm) A.scriviSessione('quiz-livello', { id, l: 'tsrm' }); location.hash = `#/caso/${id}`; },
    notizie: async (id) => { if (tsrm) { const n = (await import('./turno-tsrm-sala-dati.js')).notizieSala(id); if (n) return T(...n); } const c = await A.getJSON(`/api/casi/${encodeURIComponent(id)}`); return c.notizie?.length === 2 ? T(...c.notizie) : c.anamnesi || ''; } });
  disegnaLista(); clearInterval(cronoLista); cronoLista = setInterval(disegnaLista, 1000);
  window.scrollTo({ top: 0, behavior: 'instant' });   // si arriva da un pulsante più in basso: la lista si apre dall'inizio
  // se nel frattempo tutti i casi arrivati sono refertati, la sessione si chiude da sola alla fine dell'ultimo
  if (g.casi.every((id) => g.risultati[id])) chiudiEsame();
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
// ---- reazione al mezzo di contrasto: scenari di emergenza a passi (web/protocolli.json, chiave «emergenze»), 14/12/2026
// Linee guida ESUR 2025 (van der Molen et al., Eur Radiol 2025, parte 1 e 2). Un passo alla volta, nell'ordine in cui si agisce:
// non si torna indietro. Ogni ruolo (medico, TSRM, infermiere) vede i passi comuni e i suoi («per»). Le scelte in «gravi»
// sono errori pericolosi: il passo vale 0 e la correzione lo dice. Scenari con «bozza»: solo autori, docenti, revisori e
// amministratore, finché un medico non li ha rivisti. Risultati solo nel browser (quiz-reazione).
const RUOLO_DI = { tsrm: 'tsrm', infermiere: 'infermiere' };
const staffReazione = () => !!(A.ADMIN || A.DOCENTE || A.AUTORE || A.UTENTE?.revisore);
const leggiReazione = () => { try { return JSON.parse(localStorage.getItem('quiz-reazione') || '{}'); } catch { return {}; } };
// punteggio di un passo: come puntiDomanda, ma una scelta pericolosa azzera il passo
function puntiPasso(p, scelte) {
  const g = new Set(p.giuste), a = new Set(p.accettabili || []), gravi = scelte.filter((x) => (p.gravi || []).includes(x));
  if (gravi.length) return { p: 0, gravi };
  if (p.multi) { let t = 0; for (const x of scelte) t += g.has(x) ? 1 : a.has(x) ? 0 : -0.5; return { p: Math.max(0, Math.min(1, t / g.size)), gravi }; }
  return { p: g.has(scelte[0]) ? 1 : a.has(scelte[0]) ? 0.5 : 0, gravi };
}
async function apriReazione() {
  try { PROTOCOLLI ||= await fetch('protocolli.json', { cache: 'no-cache' }).then((r) => r.json()); } catch { A.$('#esame-corpo').innerHTML = '<p class="stato ko">Scenari non disponibili.</p>'; return; }
  const E = PROTOCOLLI.emergenze, staff = staffReazione(), scenari = (E?.scenari || []).filter((s) => !s.bozza || staff);
  let ruolo = (() => { try { return localStorage.getItem('quiz-reazione-ruolo'); } catch { return null; } })() || RUOLO_DI[A.mioProfilo?.()] || 'medico';
  if (!E.ruoli.some(([v]) => v === ruolo)) ruolo = 'medico';
  const nomeRuolo = (v) => E.ruoli.find((x) => x[0] === v)?.[1] || v;
  const elenco = () => {
    const f = leggiReazione();
    A.$('#esame-corpo').innerHTML = `<h1>🚨 Reazione al mezzo di contrasto</h1>
      <p class="muted">${A.esc(E.nota)}</p>
      ${scenari.some((s) => s.bozza) ? `<div class="avviso rz-bozza"><p><b>Bozza.</b> <span>La vedono solo autori, docenti, revisori e amministratore, finché un medico non l'ha rivista.</span></p><details><summary>Che cosa controllare</summary><p class="small">${A.esc(scenari.find((s) => s.bozza).notaRevisore || '')}</p></details></div>` : ''}
      ${scenari.some((s) => s.revisione) ? `<div class="avviso rz-revisione"><p>${A.esc(scenari.find((s) => s.revisione).revisione)}</p>${staff ? `<details><summary>Che cosa controllare</summary><p class="small">${A.esc(scenari.find((s) => s.notaRevisore).notaRevisore || '')}</p></details>` : ''}</div>` : ''}
      ${scenari.length ? `<fieldset class="pr-domanda rz-ruolo"><legend>Il tuo ruolo nello scenario</legend>${E.ruoli.map(([v, t]) => `<label class="check"><input type="radio" name="rz-ruolo" value="${v}"${v === ruolo ? ' checked' : ''}> ${A.esc(t)}</label>`).join('')}</fieldset>
      <table class="tab-esame"><thead><tr><th>Scenario</th><th>Ultimo punteggio</th><th></th></tr></thead><tbody>${scenari.map((s) => `<tr><td>${A.esc(s.titolo)}${s.bozza ? ' <span class="badge">bozza</span>' : ''}</td><td>${f[`${s.id}:${ruolo}`] != null ? f[`${s.id}:${ruolo}`] + '%' : '—'}</td><td><button class="primary" data-rz="${A.esc(s.id)}">Inizia</button></td></tr>`).join('')}</tbody></table>`
        : '<p class="muted">Nessuno scenario disponibile per ora.</p>'}
      <p><a href="#/">Torna all'elenco</a></p>`;
    A.qsAll('[name="rz-ruolo"]').forEach((x) => x.onchange = () => { ruolo = x.value; try { localStorage.setItem('quiz-reazione-ruolo', ruolo); } catch {} elenco(); });
    A.qsAll('[data-rz]').forEach((b) => b.onclick = () => gioca(scenari.find((s) => s.id === b.dataset.rz)));
  };
  const gioca = (sc) => {
    const passi = sc.passi.filter((p) => !p.per || p.per.includes(ruolo)), esiti = [];
    A.$('#esame-corpo').innerHTML = `<h1>🚨 ${A.esc(sc.titolo)}</h1>
      <p class="muted">Ruolo: ${A.esc(nomeRuolo(ruolo))}</p>${sc.revisione ? `
      <p class="muted small">🤖 ${A.esc(sc.revisione)}</p>` : ''}
      <div class="impegnativa"><div class="imp-righe"><div><span>Paziente</span>${A.esc(sc.paziente)}</div><div><span>Che cosa succede</span>${A.esc(sc.evento)}</div></div></div>
      <div class="rz-monitor" role="status">${A.esc(sc.parametri)}</div>
      <div id="rz-passi"></div><div id="rz-fine" hidden></div>
      <p><button id="rz-conferma" class="primary">Conferma</button> <a href="#/esame/reazione" id="rz-esci">Torna agli scenari</a></p>`;
    A.$('#rz-esci').onclick = (e) => { e.preventDefault(); elenco(); };
    let i = 0;
    const mostra = () => {
      const p = passi[i];
      A.$('#rz-passi').insertAdjacentHTML('beforeend', `<div class="rz-passo" data-i="${i}">
        ${p.situazione ? `<div class="rz-monitor">${A.esc(p.situazione)}</div>` : ''}
        <fieldset class="pr-domanda"><legend>${A.esc(p.domanda)}</legend>${p.opzioni.map(([v, t]) => `<label class="check"><input type="${p.multi ? 'checkbox' : 'radio'}" name="rz-${i}" value="${A.esc(v)}"> ${A.esc(t)}</label>`).join('')}<div class="pr-esito"></div></fieldset></div>`);
      A.qs1(`.rz-passo[data-i="${i}"]`).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      A.$('#rz-conferma').textContent = 'Conferma';
      A.$('#rz-conferma').onclick = conferma;
    };
    const conferma = () => {
      const p = passi[i], scelte = [...A.qsAll(`[name="rz-${i}"]:checked`)].map((x) => x.value);
      if (!scelte.length) { A.avvisoBreve('Scegli almeno una risposta'); return; }
      const r = puntiPasso(p, scelte), fs = A.qs1(`.rz-passo[data-i="${i}"] fieldset`), nome = (v) => p.opzioni.find((x) => x[0] === v)?.[1] || v;
      esiti.push({ domanda: p.domanda, ...r });
      fs.classList.add(r.p >= 1 ? 'ok' : r.p > 0 ? 'parz' : 'ko');
      fs.querySelectorAll('input').forEach((x) => { x.disabled = true; const l = x.closest('label');
        if (p.giuste.includes(x.value)) l.classList.add('giusta'); else if ((p.accettabili || []).includes(x.value)) l.classList.add('accettabile'); else if (x.checked) l.classList.add('sbagliata');
        if (x.checked && (p.gravi || []).includes(x.value)) l.classList.add('rz-grave'); });
      fs.querySelector('.pr-esito').innerHTML = (r.gravi.length ? `<p class="rz-grave-msg"><b>⚠ Errore pericoloso</b>: ${r.gravi.map(nome).map(A.esc).join('; ')}</p>` : '')
        + `<p>${r.p >= 1 ? '✓ Corretto' : `${r.p > 0 ? '≈ In parte' : '✗ No'}: ${p.giuste.map(nome).map(A.esc).join('; ')}`}</p>${p.accettabili?.length ? `<p class="muted small">(accettabile anche: ${p.accettabili.map(nome).map(A.esc).join('; ')})</p>` : ''}
        <div class="spiegazione">${A.esc(p.spiegazione)}</div>`;
      if (++i < passi.length) { A.$('#rz-conferma').textContent = 'Avanti →'; A.$('#rz-conferma').onclick = mostra; }
      else { A.$('#rz-conferma').textContent = 'Vedi il riepilogo'; A.$('#rz-conferma').onclick = fine; }
    };
    const fine = () => {
      const pc = Math.round(100 * esiti.reduce((a, e) => a + e.p, 0) / esiti.length), nGravi = esiti.filter((e) => e.gravi.length).length, f = leggiReazione();
      f[`${sc.id}:${ruolo}`] = pc; try { localStorage.setItem('quiz-reazione', JSON.stringify(f)); } catch {}
      A.$('#rz-conferma').hidden = true;
      A.$('#rz-fine').hidden = false;
      A.$('#rz-fine').innerHTML = `<div class="esame-sintesi"><div><div class="grande" style="color:${pc >= 75 && !nGravi ? 'var(--ok)' : pc >= 50 && !nGravi ? 'var(--warn)' : 'var(--ko)'}">${pc}%</div><small>questo scenario</small></div><div><div class="grande">${nGravi}</div><small>errori pericolosi</small></div></div>
        <table class="tab-esame"><thead><tr><th>Passo</th><th>Punti</th></tr></thead><tbody>${esiti.map((e) => `<tr><td>${A.esc(e.domanda)}</td><td>${e.gravi.length ? '⚠ 0' : Math.round(100 * e.p) + '%'}</td></tr>`).join('')}</tbody></table>
        <p class="muted small">Fonte: ${A.esc(sc.fonte)}</p>
        <p><button id="rz-altro" class="primary">Altri scenari</button></p>`;
      A.$('#rz-altro').onclick = elenco;
      A.$('#rz-fine').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    mostra();
  };
  elenco();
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
  const pool = (d) => A.elencoProfilo().filter((c) => c.visibile !== false && !A.eScreening(c) && A.origineDi(c) === A.origineBase() && (c.difficolta || 'Intermedio') === d);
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
// ---------------- esami di specializzazione (6/12/2026): per anno (gli argomenti del programma di quell'anno) e finale
// (tutto il programma, con alcuni casi a referto scritto). I casi vengono da web/programma.json, a rotazione tra gli
// argomenti, così una prova copre più argomenti possibile; l'esito si legge per argomento (e per anno nel finale).
const ANNO_N = 20, ANNO_MIN = 60, FINALE_N = 30, FINALE_MIN = 90, FINALE_REFERTI = 5;
const QUOTE_FINALE = { 1: 8, 2: 8, 3: 8, 4: 6 };
let PROG = null;
async function programma() { if (!PROG) PROG = await (await fetch('programma.json', { cache: 'no-store' })).json(); return PROG; }
const mescola = (l) => [...l].sort(() => Math.random() - 0.5);
function temiDisponibili(prog, anno) {
  const vis = new Set(A.elencoProfilo().filter((c) => c.visibile !== false && !A.eVetrini(c) && !A.eScreening(c)).map((c) => c.id)), out = [];
  for (const a of prog.aree || []) for (const t of a.temi || []) {
    if (anno && t.anno !== anno) continue;
    const casi = (t.casi || []).filter((id) => vis.has(id));
    if (casi.length) out.push({ id: t.id, nome: t.nome, area: a.nome, anno: t.anno, casi });
  }
  return out;
}
// un caso per argomento, poi il secondo e così via (un caso che sta in più argomenti esce una volta sola)
function scegliPerTemi(temi, n, gia = new Set()) {
  const code = mescola(temi).map((t) => ({ t, q: mescola(t.casi) })), scelti = [];
  while (scelti.length < n && code.some((x) => x.q.some((id) => !gia.has(id)))) {
    for (const x of code) {
      while (x.q.length && gia.has(x.q[0])) x.q.shift();
      if (x.q.length && scelti.length < n) { const id = x.q.shift(); gia.add(id); scelti.push({ id, tema: x.t }); }
    }
  }
  return scelti;
}
function casiFinale(prog) {
  const gia = new Set(), scelti = [];
  for (const [anno, q] of Object.entries(QUOTE_FINALE)) scelti.push(...scegliPerTemi(temiDisponibili(prog, +anno), q, gia));
  if (scelti.length < FINALE_N) scelti.push(...scegliPerTemi(temiDisponibili(prog, 0), FINALE_N - scelti.length, gia));
  return mescola(scelti);
}
// casi a referto scritto nel finale: TC e RM (dove il referto ha più da dire), altrimenti qualunque metodica
function casiReferto(scelti) {
  const per = Object.fromEntries(A.ELENCO.map((c) => [c.id, c]));
  const buoni = mescola(scelti.filter((x) => /^(TC|RM)/.test(per[x.id]?.modalita || ''))), altri = mescola(scelti.filter((x) => !buoni.includes(x)));
  return [...buoni, ...altri].slice(0, FINALE_REFERTI).map((x) => x.id);
}
function avviaSpec(livello, anno, scelti, minuti, referto = []) {
  const ora = Date.now(), n = scelti.length;
  const titolo = livello === 'anno' ? `Esame del ${anno}° anno di specializzazione` : 'Esame finale di specializzazione';
  A.scriviSessione('quiz-casuale', null);
  A.scriviSessione('quiz-giro', { tipo: 'esame', id: `${livello}-${ora}`, titolo, casi: scelti.map((x) => x.id), visti: [], inizio: ora, scadenza: ora + minuti * 60e3,
    minuti: Math.max(1, Math.round(minuti / n)), ambito: titolo.toLowerCase(), risultati: {}, livello, ...(anno ? { anno } : {}), referto,
    temi: Object.fromEntries(scelti.map((x) => [x.id, { t: x.tema.nome, a: x.tema.area, y: x.tema.anno }])) });
  location.hash = `#/caso/${scelti[0].id}`;
}
const nomeSpec = (e) => (e.livello === 'anno' ? `${e.anno || '?'}° anno` : e.livello === 'finale' ? 'Esame finale' : e.livello);
// esito per argomento (anno) o per anno e argomento (finale)
function htmlPerTema(e) {
  if (!e.temi) return '';
  const col = (p) => (p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const gruppi = (chiave) => { const g = {}; for (const c of e.casi) { const t = e.temi[c.id]; if (!t) continue; const k = chiave(t); (g[k] ||= []).push(c); } return Object.entries(g).map(([k, v]) => ({ k, n: v.length, m: Math.round(v.reduce((x, c) => x + c.punteggio, 0) / v.length), ko: v.filter((c) => c.punteggio < 50).length })).sort((a, b) => a.m - b.m); };
  const tab = (titolo, righe, et) => `<h2>${titolo}</h2><table class="tab-esame es-temi"><thead><tr><th>${et}</th><th>Casi</th><th>Punteggio medio</th></tr></thead><tbody>${righe.map((r) => `<tr><td>${A.esc(r.k)}</td><td>${r.n}</td><td style="color:${col(r.m)};font-weight:600">${r.m}%</td></tr>`).join('')}</tbody></table>`;
  const temi = gruppi((t) => t.t), deboli = temi.filter((r) => r.m < 50);
  return `${e.livello === 'finale' ? tab('Per anno di specializzazione', gruppi((t) => `${t.y}° anno`).sort((a, b) => a.k.localeCompare(b.k)), 'Anno') : ''}
    ${tab('Per argomento del programma', temi, 'Argomento')}
    ${deboli.length ? `<p class="avviso">Da ripassare: ${deboli.map((r) => `<b>${A.esc(r.k)}</b>`).join(', ')}. Li trovi in «Programma», con tutti i casi di ogni argomento.</p>` : '<p>👍 Nessun argomento sotto il 50%.</p>'}`;
}
// esami preparati dal docente: per gli specializzandi quelli dei loro docenti di riferimento, per i docenti i propri
async function htmlEsamiDocente() {
  if (!A.CLOUD) return '<p class="muted small">Gli esami del docente si usano nella piattaforma con l\'accesso.</p>';
  if (A.ADMIN) return '<p class="muted small">Gli esami del docente si preparano e si svolgono con un account personale, non con quello dell\'amministratore.</p>';
  const doc = ['docente', 'referente'].includes(A.UTENTE?.ruolo);
  const dataIt = (o16) => { const d = new Date(String(o16).replace(' ', 'T') + ':00Z'); return isNaN(d) ? '' : d.toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
  const adesso = new Date().toISOString().slice(0, 16).replace('T', ' ');
  let h = '';
  if (doc) {
    const mie = (await A.getJSON('/api/sfide').catch(() => [])).filter((x) => x.esame && x.creatore);
    h += `<div class="esame-form"><a class="btn primary" href="#/sfide/esame">＋ Prepara un esame</a></div>
      <h3>I tuoi esami</h3>${mie.length ? `<ul class="sf-elenco">${mie.map((x) => `<li><a href="#/sfida/${A.esc(x.codice)}"><b>${A.esc(x.titolo)}</b></a>
        <span class="muted small"><span>${x.n} casi · ${x.esame.minuti} min</span> · <span>${x.partecipanti} ${x.partecipanti === 1 ? 'specializzando' : 'specializzandi'}</span> · <span>${x.aperta ? 'aperto fino al ' + dataIt(x.fine) : x.apre && x.apre > adesso ? 'apre il ' + dataIt(x.apre) : 'chiuso'}</span></span></li>`).join('')}</ul>` : '<p class="muted small">Nessun esame preparato finora.</p>'}`;
  }
  const loro = await A.getJSON('/api/sfide/DOCENTI').catch(() => []);
  if (!doc || loro.length) h += `<h3>Esami dei tuoi docenti</h3>${loro.length ? `<ul class="sf-elenco">${loro.map((x) => `<li><a href="#/sfida/${A.esc(x.codice)}"><b>${A.esc(x.titolo)}</b></a>
      <span class="muted small">${x.docente ? `<span class="no-tr">${A.esc(x.docente)}</span> · ` : ''}<span>${x.n} casi · ${x.minuti} min</span> · <span>${x.aperta ? 'aperto fino al ' + dataIt(x.fine) : 'apre il ' + dataIt(x.apre)}</span>${x.mio ? ` · <span>svolti ${x.mio.fatti}/${x.n}</span>` : ''}</span></li>`).join('')}</ul>`
    : '<p class="muted small">Nessun esame aperto dai tuoi docenti di riferimento. Il docente può anche mandarti il link dell\'esame.</p>'}`;
  return h;
}
function htmlStoricoEsami(lista, spec = false) {
  const liv = spec ? lista.filter((e) => ['anno', 'finale'].includes(e.livello)).map((e) => ({ ...e, livello: nomeSpec(e) }))
    : lista.filter((e) => !['libero', 'pre', 'post', 'guardia', 'lista', 'anno', 'finale'].includes(e.livello));
  if (!liv.length) return spec ? '<p class="muted small">Nessun esame di specializzazione ancora.</p>' : '<p class="muted small">Nessun esame di livello ancora: il primo diventa il tuo punto di partenza.</p>';
  const col = (p) => (p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const per = {}; for (const e of liv) (per[e.livello] ||= []).push(e);
  return `<table class="tab-esame es-storico"><thead><tr><th>${spec ? 'Esame' : 'Livello'}</th><th>Esami</th><th>Primo</th><th>Ultimo</th><th>Migliore</th><th>Andamento</th></tr></thead><tbody>${Object.entries(per).map(([l, v]) => {
    const pts = v.map((e) => e.punteggio), w = 120, h = 26, x = (i) => (v.length === 1 ? w / 2 : 4 + i * (w - 8) / (v.length - 1)), y = (p) => h - 3 - p / 100 * (h - 6);
    const d = Math.round(pts[pts.length - 1] - pts[0]);
    return `<tr><td><b>${A.esc(l)}</b></td><td>${v.length}</td><td>${pts[0]}% <small class="muted">${A.esc(v[0].data.slice(0, 10).split('-').reverse().join('/'))}</small></td>
      <td style="color:${col(pts[pts.length - 1])};font-weight:600">${pts[pts.length - 1]}%</td><td>${Math.max(...pts)}%</td>
      <td><svg width="${w}" height="${h}" class="spark" aria-label="andamento"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="${pts.map((p, i) => `${x(i)},${y(p)}`).join(' ')}"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="2"/>`).join('')}</svg>
      ${v.length > 1 ? `<small>${d > 0 ? '+' : ''}${d} punti</small>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
}
// disegno della testata: un esame sul visore, il cronometro e le risposte
const figEsame = () => `<svg class="hs-fig es-fig" viewBox="0 0 260 190" aria-hidden="true"><rect x="14" y="20" width="150" height="112" rx="12" fill="#0b0e14" stroke="#ffffff40" stroke-width="2"/><rect x="74" y="132" width="30" height="16" fill="#ffffff30"/><rect x="50" y="147" width="78" height="8" rx="4" fill="#ffffff45"/>
  <g fill="none" stroke="#cfe6ea" stroke-linecap="round"><path d="M89 36v78" stroke-width="7" stroke-opacity=".5"/><g stroke-width="4" stroke-opacity=".75"><path d="M82 48c-20-4-34 4-38 18M82 62c-22-4-38 6-42 22M82 77c-20-3-36 6-39 21M96 48c20-4 34 4 38 18M96 62c22-4 38 6 42 22M96 77c20-3 36 6 39 21"/></g></g><circle cx="121" cy="72" r="13" fill="none" stroke="#ffc66b" stroke-width="3" stroke-dasharray="5 4"/>
  <rect x="136" y="92" width="110" height="88" rx="12" fill="#f4faf8"/><g fill="none" stroke="#9fb8b4" stroke-width="2.5"><circle cx="154" cy="112" r="6.5"/><circle cx="154" cy="158" r="6.5"/></g><circle cx="154" cy="135" r="8" fill="#0b7f58"/><path d="m150 135 3 3 5.5-6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><g stroke="#9fb8b4" stroke-width="6" stroke-linecap="round"><path d="M172 112h56M172 158h42"/><path d="M172 135h60" stroke="#0b7f58"/></g>
  <circle cx="206" cy="48" r="36" fill="#ffc66b"/><path d="M200 4h12M206 4v9M234 17l6 6" stroke="#ffc66b" stroke-width="6" stroke-linecap="round"/><circle cx="206" cy="48" r="28" fill="#fff"/><path d="M206 48V20A28 28 0 0 1 230.2 62Z" fill="#ffc66b" fill-opacity=".55"/><path d="M206 48V29M206 48l13 8" stroke="#12343a" stroke-width="4" stroke-linecap="round"/><circle cx="206" cy="48" r="3.5" fill="#12343a"/></svg>`;
async function apriImpostaEsame() {
  if (!A.PERCORSI_FISSI.length) await A.caricaPercorsi();
  if (!A.ELENCO.length) A.ELENCO = await A.getJSON('/api/casi');
  const casi = casiFiltrati();
  const nLiv = (l) => Object.entries(A.LIVELLI_ESAME[l]).reduce((t, [d]) => t + A.elencoProfilo().filter((c) => c.visibile !== false && !A.eScreening(c) && A.origineDi(c) === A.origineBase() && (c.difficolta || 'Intermedio') === d).length, 0);
  const ambito = [A.filtroArea !== 'Tutte' ? A.filtroArea : '', A.filtroMetodica !== 'Tutte' ? A.filtroMetodica : '', A.filtroDistretto || A.nomeParte(A.filtroCorpo), A.filtroDiff, A.cercaTesto.trim() ? `«${A.cercaTesto.trim()}»` : ''].filter(Boolean).join(' · ') || 'tutti i casi';
  const ultimo = A.leggiSessione('quiz-esame-ultimo', null);
  const livelli = Object.keys(A.LIVELLI_ESAME).map((l) => ({ l, n: nLiv(l) }));
  A.$('#esame-corpo').innerHTML = `<header class="es-hero hero-scura"><div><h1>Esame simulato</h1>
    <p>Mettiti alla prova come al lavoro: a tempo, senza correzione fino alla fine. Scegli il formato.</p>
    <ul class="es-regole"><li><span aria-hidden="true">🩻</span><span>Casi veri e anonimi</span></li><li><span aria-hidden="true">🔒</span><span>Senza aiuti durante la prova</span></li><li><span aria-hidden="true">✅</span><span>Correzione completa alla fine</span></li></ul></div>${figEsame()}</header>
    <nav class="es-indice" aria-label="Formati di esame"><button type="button" data-sez="es-sez-spec" style="--h:262"><span class="es-ind-ico" aria-hidden="true">🎓</span><span><b>Specializzazione</b><small>Per anno o finale</small></span></button><button type="button" data-sez="es-sez-docente" style="--h:188"><span class="es-ind-ico" aria-hidden="true">👩‍🏫</span><span><b>Esame del docente</b><small>Con i casi del docente</small></span></button><button type="button" data-sez="es-sez-livello" style="--h:212"><span class="es-ind-ico" aria-hidden="true">🎯</span><span><b>Esame di livello</b><small>Confronti i risultati</small></span></button><button type="button" data-sez="es-sez-guardia" style="--h:4"><span class="es-ind-ico" aria-hidden="true">🚑</span><span><b>Turno di guardia</b><small>Solo casi urgenti</small></span></button><button type="button" data-sez="es-sez-lista" style="--h:152"><span class="es-ind-ico" aria-hidden="true">📋</span><span><b>Lista di lavoro</b><small>Priorità e tempi</small></span></button><button type="button" data-sez="es-sez-libero" style="--h:38"><span class="es-ind-ico" aria-hidden="true">🎲</span><span><b>Esame libero</b><small>Decidi tutto tu</small></span></button></nav>
    <div class="es-griglia"><section class="esame-livello es-card es-c5" id="es-sez-spec"><div class="es-testa"><img class="es-foto" src="img/galleria/rm.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">🎓</span><div><h2>Esami di specializzazione</h2>
    <div class="es-chip"><i>argomenti del programma</i><i>a tempo</i><i>esito per argomento</i><i>attestato</i></div></div></div>
    <p><b>Esame per anno</b>: ${ANNO_N} casi in <b>${ANNO_MIN} minuti</b>, scelti tra gli argomenti del programma di quell'anno (uno per argomento, a rotazione).
    <b>Esame finale</b>: ${FINALE_N} casi in <b>${FINALE_MIN} minuti</b> su tutto il programma dei quattro anni; in ${FINALE_REFERTI} casi scrivi il <b>referto</b> invece di scegliere le risposte.
    Correzione alla fine, con il punteggio per argomento: così vedi cosa ripassare. Soglia di superamento ${A.SOGLIA_SUPERATO}%.</p>
    <div class="esame-form es-livelli" id="es-spec-bottoni"><span class="muted small">Carico il programma…</span></div>
    <p class="muted small">La divisione degli argomenti per anno è una proposta da rivedere con i docenti della propria scuola; gli obiettivi formativi della specializzazione in radiodiagnostica sono quelli del D.I. 68/2015 (riordino delle scuole di specializzazione di area sanitaria).</p>
    <div id="es-storico-spec"></div></section>
    <section class="esame-livello es-card es-c6" id="es-sez-docente"><div class="es-testa"><img class="es-foto" src="img/galleria/eco.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">👩‍🏫</span><div><h2>Esame preparato dal docente</h2>
    <div class="es-chip"><i>casi scelti dal docente</i><i>date di apertura e chiusura</i><i>tempo per la prova</i><i>risultati al docente</i></div></div></div>
    <p>Il docente sceglie i casi, il giorno di apertura e di chiusura e il tempo della prova; gli specializzandi lo trovano qui (se lo hanno come docente di riferimento) o aprono il link.
    Il tempo parte quando si inizia; correzioni alla fine. Il docente vede nome, casi svolti, punteggio e tempo di ognuno.</p>
    <div id="es-docente"><p class="muted small">Carico gli esami…</p></div></section>
    <section class="esame-livello es-card es-c1" id="es-sez-livello"><div class="es-testa"><img class="es-foto" src="img/galleria/rx.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">🎯</span><div><h2>Esame di livello</h2>
    <div class="es-chip"><i>${A.ESAME_N} casi</i><i>${A.ESAME_MIN} min a caso</i><i>correzione alla fine</i><i>storico dei risultati</i></div></div></div>
    <p>Regole sempre uguali, così puoi confrontare i risultati nel tempo: <b>${A.ESAME_N} casi</b> di tutte le metodiche, <b>${A.ESAME_MIN} minuti</b> a caso, correzione alla fine. Il risultato resta nel tuo storico${A.CLOUD && !A.ADMIN ? ' e lo vede il tuo docente di riferimento' : ''}.</p>
    <div class="esame-form es-livelli">${livelli.map(({ l, n }) => `<button class="${l === 'Misto' ? 'primary' : 'ghost'} es-liv es-liv-${l.toLowerCase()}" data-l="${l}" ${n >= 5 ? '' : 'disabled title="Servono almeno 5 casi di questo livello"'}><span class="es-liv-nome">${l === 'Misto' ? 'Misto' : l}</span><span class="es-liv-sotto">${l === 'Misto' ? 'come all\'esame · ' : ''}${n} casi</span></button>`).join('')}</div>
    <div id="es-storico"><p class="muted small">Carico lo storico…</p></div></section>
    <section class="esame-livello es-card es-c2" id="es-sez-guardia"><div class="es-testa"><img class="es-foto" src="img/galleria/tc.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">🚑</span><div><h2>Turno di guardia simulato</h2>
    <div class="es-chip"><i>casi urgenti</i><i>tempo unico</i><i>solo referto</i><i>discrepanze riviste dal docente</i></div></div></div>
    <p>Come una notte di guardia: <b>casi urgenti misti</b> (urgenze, pronto soccorso, trauma) in ordine casuale, <b>un tempo unico</b> per tutto il turno e
    <b>solo referto scritto</b>. Il docente rilegge i referti e segna per ogni caso la <b>discrepanza</b>: nessuna, minore o maggiore (cambia la gestione del paziente).</p>
    <div class="esame-form"><label>Ambito <select id="gu-amb"><option value="ps" selected>Solo pronto soccorso (TC, RX, ecografia)</option><option value="reparto">Pronto soccorso e reparto (anche RM)</option></select></label>
      <label>Casi <select id="gu-n"><option>8</option><option selected>10</option></select></label>
      <label>Tempo del turno <select id="gu-min"><option value="45">45 minuti</option><option value="60" selected>60 minuti</option><option value="90">90 minuti</option></select></label>
      <button id="gu-via" class="primary">Inizia il turno</button> <span class="muted small" id="gu-disp"></span></div>
    <div id="gu-storico"></div></section>
    <section class="esame-livello es-card es-c3" id="es-sez-lista"><div class="es-testa"><img class="es-foto" src="img/galleria/pet.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">📋</span><div><h2>Lista di lavoro simulata</h2>
    <div class="es-chip"><i>richieste con priorità</i><i>urgenze in arrivo</i><i>tempi di lettura</i><i>modelli e dettatura</i></div></div></div>
    <p>Scegli lo scenario: <b>pronto soccorso</b> (RX, TC, ecografia), <b>reparto</b> (anche RM) o <b>medicina nucleare</b>, che ha una lista sua. Come una sessione di refertazione vera: i casi arrivano con <b>richiesta, provenienza e priorità</b> (urgente, prioritaria, ordinaria) e un <b>tempo di lettura atteso</b> per metodica.
    Scegli tu l'ordine dalla lista; qualche urgenza arriva mentre lavori. Solo referto scritto, con le misure, i modelli e la dettatura; il docente rilegge i referti e segna le discrepanze.</p>
    <div class="esame-form"><label>Sessione <select id="li-tipo">${Object.entries(TIPI_LISTA).filter(([, t]) => !t.gioco).map(([k, t]) => `<option value="${k}" ${k === 'ps' ? 'selected' : ''}>${t.nome}</option>`).join('')}</select></label>
      <label>Referti assegnati a te <select id="li-n"><option>6</option><option selected>8</option><option>10</option><option>12</option></select></label>
      <fieldset class="li-clima"><legend>Come vuoi refertare?</legend>
        <label><input type="radio" name="li-clima" value="0"><span><b>☕ In santa pace</b><small>solo i referti, nessuna interruzione</small></span></label>
        <label><input type="radio" name="li-clima" value="4"><span><b>⚡ Con imprevisti</b><small>TSRM, colleghi, parenti, operai: 4 interruzioni</small></span></label>
        <label><input type="radio" name="li-clima" value="7"><span><b>🌪 Giornata nera</b><small>7 interruzioni, può capitare di tutto</small></span></label></fieldset>
      <button id="li-via" class="primary">Apri la lista di lavoro</button> <span class="muted small" id="li-disp"></span></div></section>
    <section class="esame-livello es-card es-c4" id="es-sez-libero"><div class="es-testa"><img class="es-foto" src="img/galleria/angio.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="es-ico">🎲</span><div><h2>Esame libero</h2>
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
    ${ultimo ? `<p><a href="#/esame/esito">Rivedi l'ultimo esame (${A.esc(ultimo.data || '')})</a></p>` : ''}</section></div>`;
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
  { let v = '4'; try { v = localStorage.getItem('rq-lista-clima') || '4'; } catch {} (A.qs1(`[name="li-clima"][value="${/^[047]$/.test(v) ? v : 4}"]`)).checked = true; }
  A.$('#li-via').onclick = () => {
    const clima = A.qs1('[name="li-clima"]:checked')?.value || '0'; try { localStorage.setItem('rq-lista-clima', clima); } catch {}
    const tipo = A.$('#li-tipo').value, n = +A.$('#li-n').value || 8, tutti = casiLista(n + Math.round(n * 0.6), tipo), ora = Date.now();
    if (tutti.length < 4) { A.$('#li-disp').textContent = 'Servono almeno 4 casi disponibili.'; return; }
    // 29/12: n esami sono tuoi (comprese le urgenze che arrivano dopo), gli altri dei colleghi, che li refertano da soli uno dopo l'altro
    const miei = dividiLista(tutti, n);
    const info = tutti, mie = tutti.filter((x) => miei.has(x.id)), min = Math.min(240, Math.ceil((mie.reduce((t, x) => t + x.atteso, 0) * 1.25 + 1.5 * +clima) / 5) * 5);
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', id: 'lista-' + ora, titolo: 'Lista di lavoro', casi: mie.map((x) => x.id), info, tempi: {}, visti: [], inizio: ora, scadenza: ora + min * 60e3, minuti: min,
      ambito: `lista di lavoro (${TIPI_LISTA[tipo].nome}) · ${mie.length} referti assegnati a te · ${min} minuti`, tipoLista: tipo, nImprevisti: +clima, risultati: {}, livello: 'lista' });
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
  programma().then((prog) => {
    const box = A.$('#es-spec-bottoni'); if (!box) return;
    const anni = [1, 2, 3, 4].map((a) => ({ a, n: new Set(temiDisponibili(prog, a).flatMap((t) => t.casi)).size })), tot = new Set(temiDisponibili(prog, 0).flatMap((t) => t.casi)).size;
    box.innerHTML = anni.map(({ a, n }) => `<button class="ghost es-liv es-anno" data-a="${a}" ${n >= 10 ? '' : 'disabled title="Servono almeno 10 casi negli argomenti di questo anno"'}><span class="es-num" aria-hidden="true">${a}</span><span class="es-liv-nome">${a}° anno</span><span class="es-liv-sotto"><span>${Math.min(ANNO_N, n)} casi · ${ANNO_MIN} min</span><br><span>${n} nel programma</span></span></button>`).join('')
      + `<button class="primary es-liv es-finale" ${tot >= FINALE_N ? '' : 'disabled'}><span class="es-num" aria-hidden="true">🎓</span><span class="es-liv-nome">Esame finale</span><span class="es-liv-sotto"><span>${FINALE_N} casi · ${FINALE_MIN} min</span><br><span>${FINALE_REFERTI} referti scritti</span></span></button>`;
    A.qsAll('.es-anno').forEach((b) => b.onclick = () => { const a = +b.dataset.a, sc = scegliPerTemi(temiDisponibili(prog, a), ANNO_N); if (sc.length >= 10) avviaSpec('anno', a, sc, Math.round(ANNO_MIN * sc.length / ANNO_N)); });
    A.$('.es-finale').onclick = () => { const sc = casiFinale(prog); if (sc.length >= 10) avviaSpec('finale', 0, sc, Math.round(FINALE_MIN * sc.length / FINALE_N), casiReferto(sc)); };
  }).catch(() => { const box = A.$('#es-spec-bottoni'); if (box) box.innerHTML = '<p class="stato errore">Programma non disponibile: riprova.</p>'; });
  htmlEsamiDocente().then((h) => { if (A.$('#es-docente')) A.$('#es-docente').innerHTML = h; }).catch(() => { if (A.$('#es-docente')) A.$('#es-docente').innerHTML = '<p class="stato errore">Esami del docente non disponibili: riprova.</p>'; });
  const st = await A.storicoEsami(); const box = A.$('#es-storico'); if (box) box.innerHTML = A.CLOUD && !A.ADMIN ? htmlStoricoEsami(st) : '<p class="muted small">Lo storico si salva per gli iscritti (non per l\'amministratore).</p>';
  if (A.$('#es-storico-spec') && A.CLOUD && !A.ADMIN) A.$('#es-storico-spec').innerHTML = `<h3>I tuoi esami di specializzazione</h3>${htmlStoricoEsami(st, true)}`;
  if (A.$('#gu-storico') && A.CLOUD && !A.ADMIN) A.$('#gu-storico').innerHTML = `<h3>I tuoi turni</h3>${htmlStoricoGuardia(st)}`;
}
function mostraEsame(g, pos) {
  if (g.risultati[A.V.caso.id]) { prossimoEsame(g); return; }        // caso già consegnato: si va avanti
  A.$('#btn-reperto').hidden = true;
  if (LISTE.includes(g.livello)) { mostraCasoLista(g); return; }
  if (g.livello === 'sfida' && g.esameDoc) {                        // esame del docente: tempo della prova che scade
    const tot = g.totale || g.casi.length, n = (g.giaFatti || 0) + pos;
    const aggiorna = () => {
      const resta = g.scadenza - Date.now(), el = A.$('#q-casuale');
      if (!el || !A.esameDelCaso()) { clearInterval(A.cronoEsame); A.cronoEsame = null; return; }
      el.innerHTML = `<b>👩‍🏫 Esame «${A.esc(g.titolo)}»</b>: caso ${n} di ${tot} · <span class="crono${resta < 60e3 ? ' poco' : ''}">⏱ ${A.mmss(resta)}</span> · <span class="senza-aiuti" title="Durante la prova scale, calcolatori, analisi IA e schede sono spenti">🔒 senza aiuti</span> · <a href="#/sfida/${A.esc(g.sfida)}" id="esci-giro">consegna</a>`;
      A.$('#esci-giro').onclick = (e) => { e.preventDefault(); if (confirm('Consegnare l\'esame? Il tempo continua a scorrere: puoi riprendere dalla pagina dell\'esame finché non scade.')) chiudiEsame(); };
      if (resta <= 0) { clearInterval(A.cronoEsame); A.cronoEsame = null; tempoScaduto(); }
    };
    clearInterval(A.cronoEsame); A.cronoEsame = setInterval(aggiorna, 1000); aggiorna();
    A.$('#btn-prossimo').textContent = 'Consegna e vai al prossimo →';
    return;
  }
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
    el.innerHTML = `<b>${g.livello === 'guardia' ? '🚑 Turno di guardia' : g.livello === 'screening' ? '◐ Screening mammografico' : ['anno', 'finale'].includes(g.livello) ? '🎓 ' + A.esc(g.titolo) : 'Esame simulato'}</b>: caso ${pos} di ${g.casi.length}${(g.referto || []).includes(A.V.caso.id) ? ' · ✍ <b>in questo caso scrivi il referto</b>' : ''} · <span class="crono${resta < 60e3 ? ' poco' : ''}">⏱ ${A.mmss(resta)}</span> · <span class="senza-aiuti" title="Durante la prova scale, calcolatori, analisi IA e schede sono spenti">🔒 senza aiuti</span> · <a href="#/esame/esito" id="esci-giro">termina e correggi</a>`;
    A.$('#esci-giro').onclick = (e) => { e.preventDefault(); if (confirm('Terminare l\'esame? I casi non svolti valgono 0.')) chiudiEsame(); };
    if (resta <= 0) { clearInterval(A.cronoEsame); A.cronoEsame = null; tempoScaduto(); }
  };
  clearInterval(A.cronoEsame); A.cronoEsame = setInterval(aggiorna, 1000); aggiorna();
  A.$('#btn-prossimo').textContent = 'Consegna e vai al prossimo →';
}
// 29/12: barra sopra il caso aperto dalla lista: si torna alla lista senza lasciare il turno (prima c'erano «Primi casi» e «Iscriviti», che lo chiudono)
function barraTurno(g, resta) {
  const b = A.$('#guida-barra'); if (!b) return;
  if (!b.querySelector('.gb-turno')) { b.hidden = false; b.className = 'guida-barra turno';
    b.innerHTML = `<a class="btn primario gb-turno" href="${rottaDi(g)}">← Torna alla lista di lavoro</a><span class="gb-dati"><b>${eTsrm(g) ? `🎮 ${T('Il turno del TSRM', 'The radiographer\'s shift')}` : g.livello === 'turno' ? '🎮 Il turno' : '📋 Lista di lavoro'}</b><span data-gb-ref></span><span class="crono" data-gb-tempo></span></span>`; }
  const r = eTsrm(g) ? `${T('Esami inviati', 'Exams sent')}: ${Object.keys(g.risultati).length}/${g.casi.length}` : `Referti consegnati: ${Object.keys(g.risultati).length} su ${g.casi.length}`, t = b.querySelector('[data-gb-ref]'); if (t.dataset.r !== r) { t.dataset.r = r; t.textContent = r; }
  if (g.livello === 'turno') { if (!b.querySelector('.tu-stress')) { const x = document.createElement('span'); x.className = 'tu-stress no-tr'; b.querySelector('.gb-dati').append(x); } tastoPausa(b.querySelector('.gb-dati')); }
  if (g.imprevisti?.length) { tastoAudio(b.querySelector('.gb-dati')); if (resta > 0 && resta < 60e3) suona('tic'); }
  { let x = b.querySelector('.tu-fermo'); const f = fermiOra(g); if (f.length && !x) { x = document.createElement('span'); x.className = 'tu-fermo no-tr'; b.querySelector('.gb-dati').prepend(x); } if (x) { x.hidden = !f.length; x.textContent = f.map((y) => `⛔ ${y.che} ${A.mmss(y.resta)}`).join(' · '); x.title = f.map((y) => `${y.che}: ${y.fai}`).join('; '); } }   // che cosa è fermo adesso, sempre in vista
  b.querySelector('[data-gb-tempo]').textContent = '⏱ ' + A.mmss(Math.max(0, resta));
}
// 30/12: nel turno del TSRM, prima delle domande, il confronto con il medico su paziente e serie (turno-tsrm-medico.js)
function confrontoMedico(g, id) {
  if (!TSRM) { caricaTsrm().catch(() => {}); return; }
  TSRM.mostraConfronto(A.$('#q-domanda').parentElement, id, { T, esc: A.esc, avatar: avatarDi('radiologo', id.charCodeAt(id.length - 1) % 2), fatto: g.medico?.[id] || null, finito: (r) => {
    const g2 = cambiaTurno((z) => { dopoConfronto(z, id, r); return z; }); if (!g2) return;
    suona(r.v >= 75 ? 'giusto' : 'sbagliato'); confrontoMedico(g2, id); aggiornaPausa(); A.$('#tm-medico')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } });
  if (g.medico?.[id]) TSRM.mostraSala(A.$('#q-domanda').parentElement, id, { A, T, esc: A.esc, suona, nome: g.info.find((x) => x.id === id)?.paz?.cognome || '',
    leggi: () => A.leggiSessione('quiz-giro', null)?.sala?.[id] || null, salva: (st) => { cambiaTurno((z) => { (z.sala ||= {})[id] = st; }); },
    finito: (r) => { const g2 = A.leggiSessione('quiz-giro', null); if (!g2 || g2.risultati[id]) return; g2.risultati[id] = { punteggio: r.punteggio, perfetta: r.perfetta, sezioni: null, spiegazione: T('Con un account gratuito riapri il caso con le immagini: le sue domande spiegano che cosa si vede e perché.', 'With a free account you can reopen the case with the images: its questions explain what can be seen and why.'), opzioni: r.voci }; consegna(g2, id); } });
}
// 31/12: segno sul reperto e comunicazione (turno-urgenze.js); ciò che si sceglie resta nella sessione anche tornando alla lista
function urgenzeNelCaso(id) {
  if (!URG) { caricaUrgenze().catch(() => {}); return; }
  URG.passi(id, { A, leggi: () => { const z = A.leggiSessione('quiz-giro', null); return z?.livello === 'turno' ? { x: z.urg?.[id] || {}, scaduto: !!z.scaduto } : null; }, salva: (y) => cambiaTurno((z) => { (z.urg ||= {})[id] = { ...z.urg[id], ...y }; }) });
}
function mostraCasoLista(g) {
  sorvegliaUscita(); inScena = false;
  accumulaTempoLista(g, A.V.caso.id);
  const x = g.info.find((y) => y.id === A.V.caso.id) || {}, P = PRIORITA[x.prio] || PRIORITA.ordinaria;
  const aggiorna = () => {
    const g2 = A.leggiSessione('quiz-giro', null), el = A.$('#q-casuale');
    if (!el || !g2 || !A.esameDelCaso() || !location.hash.startsWith('#/caso/')) { clearInterval(A.cronoEsame); A.cronoEsame = null; return; }
    const resta = g2.scadenza - Date.now(), suCaso = (g2.tempi[x.id] || 0) + (g2.corrente?.id === x.id ? Date.now() - g2.corrente.da : 0);
    const nuovi = arrivatiLista(g2).filter((y) => y.mio !== false && y.arrivo > 0 && !(g2.notificati || []).includes(y.id));
    if (nuovi.length) { g2.notificati = [...(g2.notificati || []), ...nuovi.map((y) => y.id)]; A.scriviSessione('quiz-giro', g2); if (g2.imprevisti?.length) suona('avviso'); A.avvisoBreve(`🔴 Nuova richiesta urgente in lista (${nuovi.map((y) => y.prov).join(', ')}): torna alla lista quando hai finito ${eTsrm(g2) ? 'questo esame' : 'questo referto'}, o subito se è più grave.`); }
    if (eTsrm(g2)) { const l = A.$('#q-livello'); if (l) l.hidden = true; confrontoMedico(g2, x.id); }   // nel turno del TSRM le domande sono sempre quelle da tecnico
    if (conUrgenze(g2)) urgenzeNelCaso(x.id);
    el.innerHTML = `<b>${eTsrm(g2) ? `🎮 ${T('Il turno del TSRM', 'The radiographer\'s shift')}` : g2.livello === 'turno' ? '🎮 Il turno' : '📋 Lista di lavoro'}</b> · ${P.ico} ${P.nome} · ${A.esc(x.prov || '')} · ${A.esc(x.acc || '')}<br>${x.paz ? pazienteBreve(x.paz, g2.inizio, A.esc) + '<br>' : ''}
      ⏱ caso <span class="crono${suCaso > (x.atteso || 10) * 60e3 ? ' poco' : ''}">${A.mmss(suCaso)}</span> (atteso ${x.atteso} min) · sessione <span class="crono${resta < 5 * 60e3 ? ' poco' : ''}">${A.mmss(resta)}</span> · <a href="${rottaDi(g2)}">← lista</a>${fermiOra(g2).map((y) => `<br><span class="no-tr tu-fermo">⛔ ${y.che}: ${T('fermo per', 'down for')} ${A.mmss(y.resta)}, ${y.fai}</span>`).join('')}`;
    if (resta <= 0) { clearInterval(A.cronoEsame); A.cronoEsame = null; tempoScaduto(); return; }
    if (g2.livello === 'turno') battitoTurno();
    barraTurno(g2, resta); if (g2.livello === 'turno') aggiornaPausa();
    if (suCaso > 8e3) provaImprevisto(g2, () => stampaModulo({ ...x, met: A.metodicaDi(A.V.caso), distretto: A.V.caso.distretto || '', quesito: quesitoDi(x, A.V.caso) }, x.med || '', A.esc));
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
    opzioni: r.esito.filter((e) => e.stato !== 'neutra').map((e) => ({ t: opz[e.indice]?.testo || '', s: e.stato })),
    ...(g.livello === 'screening' ? { scr: datiScreening(r, opz) } : {}) };
  if (conUrgenze(g) && URG) { URG.correggi(g, A.V.caso.id, r); URG.seguitoUrgenza(g, A.V.caso.id); }
  consegna(g, A.V.caso.id, r);
}
function consegna(g, id, r = null) {   // tempi, suono e poi la lista (o la fine)
  if (LISTE.includes(g.livello)) { g.tempi ||= {}; if (g.corrente?.id === id) { g.tempi[id] = (g.tempi[id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; } }
  if (g.livello === 'turno') dopoReferto(g, id);
  A.scriviSessione('quiz-giro', g); if (LISTE.includes(g.livello) && g.imprevisti?.length) suona('consegna');
  if (r && A.GIOCO) { if (A.GIOCO.casi[A.V.caso.id] == null && !A.GIOCO.storico?.some((x) => x.caso === A.V.caso.id)) A.GIOCO.casiRisolti = (A.GIOCO.casiRisolti || 0) + 1; A.GIOCO.casi = { ...A.GIOCO.casi, [A.V.caso.id]: Math.max(A.GIOCO.casi[A.V.caso.id] ?? 0, r.punteggio) }; }
  if (g.scaduto || Date.now() >= g.scadenza) chiudiEsame(); else prossimoEsame(g);
}
function prossimoEsame(g) {
  if (LISTE.includes(g.livello)) { if (Date.now() >= g.scadenza) chiudiEsame(); else location.hash = rottaDi(g); return; }
  const dopo = g.casi.find((id) => !g.risultati[id] && id !== A.V.caso?.id) ?? g.casi.find((id) => !g.risultati[id]);
  if (!dopo || Date.now() >= g.scadenza) { chiudiEsame(); return; }
  location.hash = `#/caso/${dopo}`;
}
function chiudiEsame() {
  const g = A.leggiSessione('quiz-giro', null); if (!g && A.leggiSessione('quiz-esame-ultimo', null)?.livello === 'turno') return;   // turno già chiuso
  clearInterval(A.cronoEsame); A.cronoEsame = null;
  if (g?.tipo === 'esame' && g.doppia) {                       // doppia lettura: le letture sono già salvate, si torna alla sessione
    A.scriviSessione('quiz-giro', null); location.hash = '#/screening/' + g.doppia; return;
  }
  if (g?.tipo === 'esame' && g.livello === 'sfida') {          // sfida: correzioni salvate qui, poi la pagina della sfida
    A.scriviSessione('quiz-giro', null);
    A.caricaSfide().then((m) => m.fineGiro(g, Object.fromEntries(A.ELENCO.map((c) => [c.id, c])))).catch(() => { location.hash = '#/sfida/' + g.sfida; });
    return;
  }
  if (g?.tipo === 'esame') {
    const titoli = titoliDi(g);
    if (LISTE.includes(g.livello)) { g.tempi ||= {}; if (g.corrente) { g.tempi[g.corrente.id] = (g.tempi[g.corrente.id] || 0) + (Date.now() - g.corrente.da); g.corrente = null; } }
    const inf = Object.fromEntries((g.info || []).map((x) => [x.id, x]));
    const casi = g.casi.map((id) => ({ id, titolo: titoli[id]?.titolo || id, difficolta: titoli[id]?.difficolta || '', media: titoli[id]?.media ?? null, risposte: titoli[id]?.risposte ?? 0, ...(g.risultati[id] || { punteggio: 0, nonSvolto: true }),
      ...(inf[id] ? { prio: inf[id].prio, atteso: inf[id].atteso, tempo: g.tempi?.[id] || 0 } : {}) }));
    const d = new Date(g.inizio);
    const durata = Math.min(Date.now(), g.scadenza) - g.inizio;
    A.scriviSessione('quiz-esame-ultimo', { data: `${d.toLocaleDateString('it-IT')} ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`, durata, tempo: g.scadenza - g.inizio, ambito: g.ambito, casi, livello: g.livello || 'libero', ...(eTsrm(g) ? { gioco: 'tsrm' } : {}), ...(g.livello === 'turno' ? { turno: riassunto(g) } : {}), ...(g.imprevisti ? { imprevisti: g.imprevisti.filter((y) => y.v != null).map((y) => ({ id: y.id, v: y.v })) } : {}), ...(g.temi ? { titolo: g.titolo, temi: g.temi, anno: g.anno || 0, referto: g.referto || [], minutiTot: Math.round((g.scadenza - g.inizio) / 60e3) } : {}) });
    // storico sul server (il punteggio lo ricalcola il server dalle risposte salvate)
    if (A.CLOUD && !A.ADMIN && g.livello !== 'turno') A.postJSON('/api/esami', { livello: g.livello || 'libero', ...(g.livello === 'lista' ? { tempi: Object.fromEntries(Object.entries(g.tempi || {}).map(([k, v]) => [k, Math.round(v / 1000)])), priorita: Object.fromEntries((g.info || []).filter((x) => g.casi.includes(x.id)).map((x) => [x.id, x.prio])) } : {}), ...(g.percorso ? { percorso: g.percorso } : {}), ...(g.anno ? { anno: g.anno } : {}), ...(g.livello === 'finale' ? { referto: g.referto || [] } : {}), ambito: g.ambito, minuti: g.minuti, durata_s: Math.round(durata / 1000), casi: g.casi,
      inizio: new Date(g.inizio - 60e3).toISOString().slice(0, 16).replace('T', ' ') }).then((e) => { if (e) A.ESAMI_MIEI = [...(A.ESAMI_MIEI || []), e]; }).catch((e) => console.error('esame', e));
    A.scriviSessione('quiz-giro', null);
  }
  location.hash = g?.livello === 'turno' ? `${rottaTurno(g)}/esito` : '#/esame/esito';
}
function apriEsitoEsame() {
  const e = A.leggiSessione('quiz-esame-ultimo', null);
  if (!e) { location.hash = '#/esame'; return; }
  if (e.livello === 'screening') { esitoScreening(e); return; }
  const n = e.casi.length, tuo = Math.round(e.casi.reduce((t, c) => t + c.punteggio, 0) / n);
  const conf = e.casi.filter((c) => c.media != null), mediaAltri = conf.length ? Math.round(conf.reduce((t, c) => t + c.media, 0) / conf.length) : null;
  const tuoConf = conf.length ? Math.round(conf.reduce((t, c) => t + c.punteggio, 0) / conf.length) : null;
  const col = (p) => (p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const nomi = { corretta: '✓', errata: '✗', mancata: '!' };
  const lista = LISTE.includes(e.livello), spec = ['anno', 'finale'].includes(e.livello);
  A.$(corpoDi(e)).innerHTML = `${e.livello === 'turno' ? testaTurno(e, tuo) : ''}<h1>${e.livello === 'turno' ? 'Com\'è andata, caso per caso' : e.livello === 'guardia' ? 'Fine del turno di guardia' : lista ? 'Fine della lista di lavoro' : spec ? 'Esito: ' + A.esc(e.titolo || '') : 'Esito dell\'esame simulato'}</h1>
    <p class="muted">${A.esc(e.data)} · ${A.esc(e.ambito || '')}${A.LIVELLI_ESAME[e.livello] ? ' · esame di livello' : ''} · ${n} casi · tempo usato ${A.mmss(e.durata)} su ${A.mmss(e.tempo)}</p>
    <div class="esame-sintesi">
      <div><div class="grande" style="color:${col(tuo)}">${tuo}%</div><small>il tuo punteggio medio</small></div>
      <div><div class="grande">${e.casi.filter((c) => c.perfetta).length}/${n}</div><small>casi perfetti</small></div>
      <div><div class="grande">${mediaAltri != null ? mediaAltri + '%' : '—'}</div><small>${mediaAltri != null ? `media degli iscritti sugli stessi ${conf.length} ${conf.length === 1 ? 'caso' : 'casi'} (tu: ${tuoConf}%)` : 'media degli iscritti: non ancora disponibile (servono almeno 5 risposte per caso)'}</small></div>
    </div>
    ${mediaAltri != null ? `<p>${tuoConf > mediaAltri + 5 ? '👍 Sei sopra la media degli iscritti.' : tuoConf < mediaAltri - 5 ? 'Sei sotto la media degli iscritti: rivedi le correzioni qui sotto e i casi nel ripasso degli errori.' : 'Sei in linea con la media degli iscritti.'}</p>` : ''}
    ${lista ? (() => { const f = e.casi.filter((c) => !c.nonSvolto), t = f.reduce((a, c) => a + (c.tempo || 0), 0), at = f.reduce((a, c) => a + (c.atteso || 0), 0);
      const urg = e.casi.filter((c) => c.prio === 'urgente'), urgF = urg.filter((c) => !c.nonSvolto);
      return `<p>Tempo di lettura: <b>${A.mmss(t)}</b> per ${f.length} ${eTsrm(e) ? 'esami' : 'referti'} (atteso ${at} min${t > at * 60e3 * 1.3 ? ', <span class="ko">più lento del previsto</span>' : t < at * 60e3 * 0.5 && !eTsrm(e) ? ', molto veloce: controlla di non aver perso reperti' : ''}). ${urg.length ? `${eTsrm(e) ? T('Urgenze controllate', 'Emergencies checked') : 'Urgenze refertate'}: <b>${urgF.length}/${urg.length}</b>.` : ''}</p>`; })() : ''}
    ${spec ? `<p class="${tuo >= A.SOGLIA_SUPERATO ? 'ok' : 'ko'}"><b>${tuo >= A.SOGLIA_SUPERATO ? '✓ Esame superato' : '✗ Esame non superato'}</b> <span>(soglia ${A.SOGLIA_SUPERATO}%)</span>${(e.referto || []).length ? ` · <span>${e.referto.length} casi a referto scritto (✍): il punteggio confronta il tuo referto con quello atteso; il tuo docente può rileggerli.</span>` : ''}</p>${htmlPerTema(e)}<h2>Caso per caso</h2>` : ''}
    ${e.imprevisti?.length ? `<h2>Imprevisti</h2><ul class="imp-riepilogo">${e.imprevisti.map((y) => `<li class="${y.v === 1 ? 'ok' : y.v ? 'mezza' : 'ko'}"><span>${y.v === 1 ? '✓ ben gestito' : y.v ? '◐ accettabile' : '✗ da rivedere'}</span> <b class="no-tr">${A.esc(titoloImprevisto(y.id))}</b></li>`).join('')}</ul>` : ''}
    <table class="tab-esame es-casi"><thead><tr><th>Caso</th>${lista ? '<th>Priorità</th><th>Tempo / atteso</th>' : '<th>Difficoltà</th>'}<th>Tu</th><th>Media iscritti</th><th></th></tr></thead><tbody>
    ${e.casi.map((c, i) => `<tr><td>${(e.referto || []).includes(c.id) ? '✍ ' : ''}${A.esc(c.titolo)}${e.temi?.[c.id] ? `<br><small class="muted">${A.esc(e.temi[c.id].t)}</small>` : ''}</td>${lista ? `<td><small class="es-et">Priorità</small>${PRIORITA[c.prio] ? PRIORITA[c.prio].ico + ' ' + PRIORITA[c.prio].nome : ''}</td><td><small class="es-et">Tempo / atteso</small>${c.nonSvolto ? '—' : `${A.mmss(c.tempo || 0)} / ${c.atteso} min`}</td>` : `<td><small class="es-et">Difficoltà</small>${A.esc(c.difficolta)}</td>`}
      <td style="color:${col(c.punteggio)};font-weight:600"><small class="es-et">Tu</small>${c.nonSvolto ? 'non svolto' : c.punteggio + '%'}${c.loc ? ` <span title="Localizzazione del reperto">${c.loc === 'centrato' ? '📍✓' : '📍✗'}</span>` : ''}</td>
      <td><small class="es-et">Media iscritti</small>${c.media != null ? c.media + '%' : '—'}</td>
      <td>${c.nonSvolto ? `<a href="#/caso/${A.esc(c.id)}">apri</a>` : `<button class="ghost" data-i="${i}">Correzione</button>`}</td></tr>
      <tr class="corr" data-i="${i}" hidden><td colspan="${lista ? 6 : 5}">${c.opzioni ? `<ul class="corr-opz">${c.opzioni.map((o) => `<li class="${o.s}">${nomi[o.s] || ''} ${A.esc(o.t)}${o.s === 'mancata' ? ' <small>(era corretta, non scelta)</small>' : o.s === 'errata' ? ' <small>(non corretta)</small>' : ''}</li>`).join('')}</ul>` : ''}
        ${c.spiegazione ? `<div class="spiegazione">${A.esc(c.spiegazione)}</div>` : ''}<p><a href="#/caso/${A.esc(c.id)}">Riapri il caso con le immagini</a></p></td></tr>`).join('')}
    </tbody></table>
    ${A.LIVELLI_ESAME[e.livello] && A.CLOUD && !A.ADMIN ? '<h2>I tuoi esami di livello</h2><div id="es-storico"><p class="muted small">Carico lo storico…</p></div>' : ''}
    ${e.livello === 'lista' ? '<p class="avviso">Sessione salvata. Il docente di riferimento rilegge i referti e segna le discrepanze (nessuna, minore, maggiore): le trovi in «Esame simulato» → «I tuoi turni».</p>' : ''}
    ${e.livello === 'guardia' ? '<p class="avviso">Turno salvato. Il tuo docente di riferimento rilegge i referti e segna le discrepanze: le trovi in «Esame simulato» → «I tuoi turni» e, con il commento, in ogni caso.</p>' : ''}
    ${e.livello === 'pre' ? '<p class="avviso">Test d\'ingresso salvato: ora svolgi il percorso; quando lo completi si apre il test finale con gli stessi casi.</p>' : ''}
    <p>${e.livello === 'turno' ? '' : '<button id="es-nuovo" class="primary">Nuovo esame</button>'}${(A.LIVELLI_ESAME[e.livello] || spec) && tuo >= A.SOGLIA_SUPERATO && !A.ADMIN ? ' <button id="es-attestato" class="ghost">Attestato</button>' + (A.CLOUD ? ' <button id="es-condividi" class="btn li">Condividi su LinkedIn</button>' : '') : ''} <a href="#/">Torna all'elenco</a></p>`;
  if (eTsrm(e)) A.$(corpoDi(e)).querySelectorAll('a[href^="#/caso/"]').forEach((a) => a.addEventListener('click', () => A.scriviSessione('quiz-livello', { id: decodeURIComponent(a.getAttribute('href').split('/')[2]), l: 'tsrm' })));   // si riapre con le domande da tecnico
  A.$('#es-attestato')?.addEventListener('click', () => A.apriAttestatoEsame(spec ? { livello: e.titolo, spec: true, minuti: e.minutiTot, punteggio: tuo, data: e.data, n } : { livello: e.livello, punteggio: tuo, data: e.data, n }));
  // 11/12: invito a scegliere paese e università per le classifiche (una volta, a chi non l'ha ancora fatto)
  if (A.CLOUD && !A.ADMIN) A.invitoSede(A.$('#vista-esame .es-esito') || A.$(corpoDi(e)));
  // 11/12: condivisione con il link di verifica: serve l'esame salvato sul server (l'ultimo dello stesso livello)
  A.$('#es-condividi')?.addEventListener('click', () => { const s = (A.ESAMI_MIEI || []).filter((x) => x.livello === e.livello).pop();
    if (s?.data) A.condividiAttestato('esame', s.data); else A.avvisoBreve('L\'esame non è ancora salvato sul server: riprova tra qualche secondo.'); });
  if (A.$('#es-storico')) setTimeout(async () => { const st = await A.storicoEsami(); if (A.$('#es-storico')) A.$('#es-storico').innerHTML = htmlStoricoEsami(st); }, 1500);
  A.qsAll('.tab-esame button[data-i]').forEach((b) => b.onclick = () => { const r = A.qs1(`tr.corr[data-i="${b.dataset.i}"]`); r.hidden = !r.hidden; });
  if (A.$('#es-nuovo')) A.$('#es-nuovo').onclick = () => { location.hash = '#/esame'; };   // 1/1/2027: nei giochi c'è già «Un altro turno»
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
    tsrm: { nome: 'Turno del TSRM', gioco: true, met: ['RX', 'TC', 'RM', 'Mammografia'], prov: { urgente: ['Pronto soccorso', 'Pronto soccorso', 'Medicina d\'urgenza'], prioritaria: ['Medicina interna', 'Chirurgia generale', 'Oncologia', 'Pneumologia'], ordinaria: ['Ambulatorio', 'Medicina interna', 'Ambulatorio specialistico'] } },
    nm: { nome: 'Medicina nucleare', met: ['Medicina nucleare'],
      prov: { urgente: ['Ematologia'], prioritaria: ['Oncologia', 'Ematologia', 'Pneumologia', 'Urologia'], ordinaria: ['Ambulatorio di medicina nucleare', 'Oncologia'] } },
  };
  MIN_LETTURA = { RX: 4, Angiografia: 8, Mammografia: 6, Ecografia: 6, Ecocardio: 8, TC: 12, RM: 15, 'Medicina nucleare': 15 };
  RE_URGENTE = /trauma|frattur|emorrag|ematoma|ictus|stroke|embolia|occlusion|perforaz|pneumotorace|appendic|urgen|acut[oa]|dissezion|ischemi|pronto soccorso|occlusiv|torsion|colica|ostruzion/i;
  RE_PRIORITARIA = /stadiazion|oncolog|metasta|neoplas|linfom|tumor|carcinom|massa|sospett|lesion|nodul|recidiv|ristadiaz|biopsi/i;
  cronoLista = null;
  PROTOCOLLI = null;
}
export { apriTurno, apriListaLavoro, apriProtocollo, apriReazione, apriImpostaEsame, mostraEsame, registraEsame, prossimoEsame, apriEsitoEsame, apriScreening };

// ---------------------------------------------------------------- screening mammografico di primo livello (6/12/2026)
// Sessione di lettura come al primo livello di un programma di screening: per ogni esame si decide «negativo» o «richiamo»
// (e, se si richiama, la sede del reperto), senza correzione fino alla fine. È un «giro» d'esame con livello «screening»:
// tempo, consegna e salvataggio sono quelli dell'esame simulato. Alla fine: sensibilità, specificità, tasso di richiamo, VPP
// mammella e tipo di reperto. Esami bilaterali in 4 proiezioni: normali da EA1141, tumori da CMMD (TCIA, CC BY 4.0).
// Dal server: c.screening nell'elenco è solo un segno; classe e lesioni arrivano con la correzione (r.screening).
// 6/12/2026: icona dello screening, la stessa del menu (le due mammelle viste di fronte)
const ICONA_MAMMELLA = '<svg class="ico-mammella" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 9.5c0 5 2.2 8.5 5 8.5s4.5-2.6 4.5-5.5c0 2.9 1.7 5.5 4.5 5.5s5-3.5 5-8.5"/><circle cx="7.5" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="14" r="1" fill="currentColor" stroke="none"/></svg>';
const SCR_RIF = [
  'Giordano L, Giorgi D, Frigerio A, et al. Indicatori e standard per la valutazione di processo dei programmi di screening del cancro della mammella. Manuale operativo GISMa. Epidemiol Prev 2012;36(6 Suppl 1):1-48.',
  'Perry N, Broeders M, de Wolf C, et al. European guidelines for quality assurance in breast cancer screening and diagnosis, 4th ed. Luxembourg: European Commission, 2006.',
  'Comstock CE, Gatsonis C, Newstead GM, et al. Comparison of abbreviated breast MRI vs digital breast tomosynthesis for breast cancer detection among women with dense breasts undergoing screening. JAMA 2020;323(8):746-756. Dati: ECOG-ACRIN EA1141, The Cancer Imaging Archive, doi:10.7937/2BAS-HR33 (licenza CC BY 4.0).',
  'Cui C, Li L, Cai H, et al. The Chinese Mammography Database (CMMD): an online mammography database with biopsy confirmed types for machine diagnosis of breast. The Cancer Imaging Archive, 2021. doi:10.7937/tcia.eqde-4b16 (licenza CC BY 4.0).',
  'American College of Radiology. ACR BI-RADS® v2025 Manual, Breast Imaging Reporting and Data System (sezioni Mammografia e Auditing and Outcomes Monitoring). Reston, VA: American College of Radiology, 2025.',
  'Chen Y, James JJ, Cornford EJ, Jenkins J. The relationship between mammography readers\' real-life performance and performance in a test set-based assessment scheme in a national breast screening program. Radiol Imaging Cancer 2020;2(5):e200016. doi:10.1148/rycan.2020200016',
  'Minichetti P, Cereser L, Versienti E, et al. BI-RADS v2025: key updates and implications for breast imaging practice. AJR Am J Roentgenol 2026. doi:10.2214/AJR.26.35051',
  'Istituto Superiore di Sanità, Sistema Nazionale Linee Guida. Screening e diagnosi del tumore della mammella (adolopment delle linee guida europee ECIBC): raccomandazioni su fasce di età e intervalli. Roma, 2022 (nel Comitato tecnico-scientifico la SIRM).',
  'European Commission Initiative on Breast Cancer (ECIBC). European guidelines on breast cancer screening and diagnosis. Luxembourg: Publications Office of the European Union (aggiornamenti online).',
  'Chersevani R, Ciatto S, Del Favero C, et al. CADe in mammography: consensus document of the GISMa-SIRM. Radiol Med 2010;115(4):563-574.',
  'Osservatorio Nazionale Screening, GISMa e società scientifiche. Linee guida italiane sull\'uso dell\'intelligenza artificiale nello screening e nella diagnosi del tumore della mammella. Gennaio 2026.',
  'Ministero della Salute. Screening oncologici: raccomandazioni per la pianificazione e l\'esecuzione degli screening di popolazione per la prevenzione del cancro della mammella, del cancro della cervice uterina e del cancro del colon retto. Roma, 2006.',
];
// 7/12/2026 secondo livello (richiesta dell'utente: «il secondo livello sono i casi positivi o incerti: tomosintesi, RM
// mammella con mdc, ecografia e biopsia»). Stesse donne del primo livello (EA1141: mammografia, tomosintesi e RM abbreviata
// con l'esito); l'ecografia non ha immagini nei dati aperti: si decide se farla, con quello che è stato fatto nello studio.
const htmlSecondoLivello = (D) => { const l = casiSecondo(); return l.length ? D.secondo(l, A.GIOCO?.casi || {}, A.esc) : ''; };   // 25/12: tappe e schede con immagini (screening-disegni.js)
function datiScreening(r, opz) {
  const scelte = (r.esito || []).filter((e) => e.stato === 'corretta' || e.stato === 'errata').map((e) => ({ t: opz[e.indice]?.testo || '', z: opz[e.indice]?.sezione, ok: e.stato === 'corretta' }));
  // positivo e incerto mandano entrambi al richiamo (l'incerto, in un programma, va a consenso o terzo lettore)
  const incerto = scelte.some((x) => /^Incerto/.test(x.t)), richiamo = incerto || scelte.some((x) => /^(Positivo|Richiamo)/.test(x.t));
  const tipo = scelte.filter((x) => x.z >= 1);   // mammella e tipo di reperto
  const classe = r.screening?.classe || '';
  return { classe, richiamo, incerto, sede: tipo.map((x) => x.t).join('; '),
    sedeOk: classe && classe !== 'normale' && richiamo ? tipo.length > 0 && tipo.every((x) => x.ok) : null,
    attesa: (r.screening?.lesioni || []).map((l) => [l.sede, l.tipo].filter(Boolean).join(': ')).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join('; '),
    ...(r.screening?.secondo ? { secondo: r.screening.secondo } : {}) };
}
const casiScreening = () => A.ELENCO.filter((c) => A.eScreening(c) && c.screening !== 2 && (c.visibile !== false || A.ADMIN));   // 7/12: senza il secondo livello
const casiSecondo = () => A.ELENCO.filter((c) => c.screening === 2 && (c.visibile !== false || A.ADMIN));   // l'amministratore vede anche le bozze
const pct = (a, b) => (b ? `${Math.round(a / b * 1000) / 10}`.replace('.', ',') + '%' : '—');
function storicoScreening() { try { return JSON.parse(localStorage.getItem('quiz-screening-storico') || '[]'); } catch { return []; } }
function avviaScreening(n, min) {
  const tutti = casiScreening().map((c) => c.id).sort(() => Math.random() - 0.5), casi = tutti.slice(0, Math.max(1, Math.min(n, tutti.length, 80)));
  if (!casi.length) return;
  const ora = Date.now();
  A.scriviSessione('quiz-casuale', null);
  A.scriviSessione('quiz-giro', { tipo: 'esame', livello: 'screening', id: `screening-${ora}`, titolo: 'Screening mammografico', casi, visti: [], inizio: ora,
    scadenza: ora + casi.length * min * 60e3, minuti: min, ambito: 'screening mammografico di primo livello', risultati: {} });
  location.hash = `#/caso/${casi[0]}`;
}
async function apriScreening(id = '') {
  const box = A.$('#screening-corpo'); if (!box) return;
  const cod = String(id || '').split('?')[0].toUpperCase();
  if (/^[A-HJ-NP-Z2-9]{8}$/.test(cod)) { await apriDoppia(cod, /[?&]arbitro=1/.test(String(id)) || /[?&]arbitro=1/.test(location.hash)); return; }
  const tutti = casiScreening(), N = tutti.length, svolto = (c) => A.GIOCO?.casi?.[c.id] != null, st = storicoScreening();
  const opzN = [10, 20, N].filter((x, i, a) => x <= N && a.indexOf(x) === i);
  // 25/12: testata, avvio e «Come si legge» con immagini e disegni (screening-disegni.js, italiano e inglese)
  const opzioni = opzN.map((x) => `<option value="${x}"${x === Math.min(20, N) ? ' selected' : ''}>${x === N ? `tutti (${N})` : x}</option>`).join('');
  const D = await import('./screening-disegni.js');
  box.innerHTML = `${D.testata({ N, svolti: A.GIOCO ? tutti.filter(svolto).length : null, opzioni })}
  ${N && A.CLOUD && !A.ADMIN ? htmlDoppiaAvvio(N) : ''}
  ${htmlSecondoLivello(D)}
  ${st.length ? `<h2>Le tue sessioni</h2><table class="tab-esame"><thead><tr><th>Data</th><th>Esami</th><th>Sensibilità</th><th>Specificità</th><th>Tasso di richiamo</th><th>VPP</th></tr></thead><tbody>
    ${st.slice(-10).reverse().map((x) => `<tr><td>${A.esc(x.data)}</td><td>${x.n}</td><td>${A.esc(x.sens)}</td><td>${A.esc(x.spec)}</td><td>${A.esc(x.rr)}</td><td>${A.esc(x.vpp)}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">Salvate solo in questo browser.</p>` : ''}
  <details class="sezione-home"><summary><h2>Il primo livello dello screening in Italia</h2></summary>
    <p>Il programma organizzato invita ogni due anni le donne tra 50 e 69 anni (in alcune regioni l'invito è esteso da 45 a 74 anni) a una mammografia bilaterale in due proiezioni. Ogni esame è letto in modo indipendente da due radiologi (doppia lettura); in caso di disaccordo decide un terzo lettore o una lettura in consenso. L'esito del primo livello è uno solo: <b>negativo</b>, con lettera e nuovo invito al round successivo, oppure <b>richiamo</b> al secondo livello (proiezioni aggiuntive, ingrandimenti, ecografia, tomosintesi e, se serve, agobiopsia). La categoria BI-RADS e la diagnosi appartengono al secondo livello.</p>
    <p>Il Gruppo Italiano per lo Screening Mammografico (GISMa) fissa gli standard di qualità. Per il <b>tasso di richiamo</b> (donne richiamate su donne esaminate) lo standard accettabile è sotto il 7% ai primi esami e sotto il 5% agli esami successivi; quello desiderabile sotto il 5% e sotto il 3%. Il tasso di identificazione dei tumori nello screening reale è di pochi casi ogni mille donne esaminate.</p>
    <p><b>Attenzione:</b> questi esami sono arricchiti di tumori (una parte molto maggiore che nello screening reale), come nei test di lettura per i radiologi dello screening. Il tasso di richiamo della tua sessione quindi non si confronta direttamente con lo standard GISMa: guarda soprattutto la specificità sulle mammelle sane e la sensibilità sui tumori.</p></details>
  <details class="sezione-home"><summary><h2>Linee guida: SIRM e documenti italiani</h2></summary>
    <ul class="small" style="padding-left:18px">
      <li><b>Chi invitare e ogni quanto</b> (linea guida dell'Istituto Superiore di Sanità del 2022, adattamento delle linee guida europee ECIBC, con la SIRM nel comitato tecnico-scientifico): tra 50 e 69 anni screening ogni due anni (raccomandazione forte); tra 45 e 49 anni screening condizionale, annuale o biennale; tra 70 e 74 anni screening condizionale, ogni tre anni.</li>
      <li><b>Doppia lettura indipendente</b> di ogni esame, con terzo lettore o consenso in caso di disaccordo. Il documento di consenso GISMa-SIRM sul CAD conclude che le prove non bastano per sostituire la doppia lettura con un lettore singolo aiutato dal computer.</li>
      <li><b>Intelligenza artificiale</b>: le linee guida italiane del gennaio 2026 (Osservatorio Nazionale Screening, GISMa e nove società scientifiche) propongono l'IA come triage, per scegliere gli esami da leggere in doppio e quelli per cui basta un lettore. Qui, durante la sessione, l'IA è spenta: si allena l'occhio del lettore.</li>
      <li><b>Qualità tecnica</b> (linee guida europee): nella MLO il muscolo pettorale arriva all'altezza del capezzolo e il solco sottomammario è aperto; nella CC si vede la parte posteriore della mammella; il capezzolo è di profilo. Un esame tecnicamente inadeguato si ripete, non si richiama per un dubbio diagnostico.</li>
      <li><b>Densità</b>: va indicata (categorie ACR A-D, BI-RADS v2025). Registrarla serve anche al round successivo, per esempio per scegliere la tomosintesi nelle mammelle C-D dove il programma lo prevede. Nelle mammelle dense la sensibilità della mammografia scende; la Sezione di Senologia della SIRM sostiene il passaggio a uno screening personalizzato sul rischio individuale («da tutte a ciascuna»), che oggi non è ancora la regola nei programmi.</li>
      <li><b>Esito del primo livello</b>: negativo o richiamo. La categoria BI-RADS, l'ecografia, la tomosintesi e l'agobiopsia appartengono al secondo livello, nel percorso dell'unità di senologia.</li>
    </ul></details>
  <details class="sezione-home"><summary><h2>Da dove vengono questi esami</h2></summary>
    <p>Non esiste una raccolta pubblica con licenza aperta che abbia, nella stessa fonte, abbastanza esami di screening completi sia normali sia con tumore. Gli esami vengono quindi da due collezioni di The Cancer Imaging Archive, entrambe con licenza CC BY 4.0:</p>
    <ul><li><b>esami negativi</b>: studio ECOG-ACRIN <b>EA1141</b> (Stati Uniti), screening di donne con mammelle dense; la tomosintesi di screening è stata classificata BI-RADS 1 o 2 e nei 12 mesi successivi non è stato diagnosticato alcun tumore. Si usa la mammografia 2D dello stesso esame;</li>
    <li><b>tumori</b>: <b>Chinese Mammography Database (CMMD)</b>, donne con mammografia bilaterale e carcinoma confermato con la biopsia in una mammella (lato e tipo di lesione dalla tabella clinica, non la sede precisa).</li></ul>
    <p>Le due fonti hanno apparecchi e popolazioni diversi: per non far riconoscere l'esito dall'aspetto delle immagini sono stati uniformati pixel (0,094 mm), contrasto (8 bit, stesso stiramento) ed è stato annerito tutto ciò che sta fuori dalla mammella (marcatori, etichette). Qualche differenza resta: gli esami EA1141 sono tutti di mammelle dense. Sono scelte donne tra 45 e 74 anni dove l'età è nota.</p></details>
  ${N ? `<details class="sezione-home"><summary><h2>Studia esame per esame <small class="muted">correzione subito</small></h2></summary><div class="lista">${tutti.map((c, i) => `<div class="card caso-c" data-id="${A.esc(c.id)}"><h3>Esame ${i + 1}${svolto(c) ? ` <span class="badge fatto">${A.GIOCO.casi[c.id]}%</span>` : ''}</h3><div class="tag">${A.esc(c.titolo || '')}</div></div>`).join('')}</div></details>` : ''}
  <details class="sezione-home"><summary><h2>Riferimenti bibliografici</h2></summary><ol class="small">${SCR_RIF.map((r) => `<li>${A.esc(r)}</li>`).join('')}</ol></details>`;
  A.$('#scr-inizia')?.addEventListener('click', () => avviaScreening(+A.$('#scr-n').value, +A.$('#scr-min').value));
  collegaDoppiaAvvio();
  box.querySelectorAll('.card[data-id]').forEach((c) => c.onclick = () => { A.scriviSessione('quiz-casuale', null); A.scriviSessione('quiz-giro', null); location.hash = `#/caso/${c.dataset.id}`; });
}
// 6/12/2026 confronto con tutti i lettori (idea di un radiologo di screening, come nei test di lettura dei corsi olandesi):
// la media di tutti gli altri iscritti SUGLI STESSI ESAMI della sessione (primo tentativo; un esame entra se letto da
// almeno 3 persone), perché esami diversi hanno difficoltà diverse; più il percentile tra i lettori con almeno 10 esami.
// Metodo: per ogni esame la frazione di lettori che ha richiamato; sensibilità attesa = media sui tumori, specificità
// attesa = 1 − media sulle mammelle sane, tasso di richiamo atteso = media su tutti (stile PERFORMS / audit BI-RADS v2025).
const MIN_LETTURE_CASO = 3;
async function confrontoLettori(e, R) {
  if (!A.CLOUD) return;
  const d = await A.getJSON('/api/screening/confronto'), box = A.$('#scr-confronto'); if (!box) return;
  const fatti = e.casi.filter((c) => !c.nonSvolto && c.scr && d.casi?.[c.id]?.n >= MIN_LETTURE_CASO);
  const media = (l, f) => (l.length ? l.reduce((t, c) => t + f(d.casi[c.id]), 0) / l.length : null);
  const ca = fatti.filter((c) => c.scr.classe === 'cancro'), no = fatti.filter((c) => c.scr.classe === 'normale');
  const M = { sens: media(ca, (x) => x.r / x.n), spec: media(no, (x) => 1 - x.r / x.n), rr: media(fatti, (x) => x.r / x.n) };
  const f = (v) => (v == null ? '—' : `${Math.round(v * 1000) / 10}`.replace('.', ',') + '%');
  const num = (t) => parseFloat(String(t).replace(',', '.'));
  const perc = (k) => { const l = (d.lettori || []).map((x) => x[k]), mio = num(R[k]); if (l.length < 5 || !Number.isFinite(mio)) return '';
    const sotto = l.filter((v) => v < mio).length + l.filter((v) => v === mio).length / 2; return ` · meglio del ${Math.round(100 * sotto / l.length)}% dei ${l.length} lettori`; };
  const percRr = () => { const l = (d.lettori || []).map((x) => x.rr), mio = num(R.rr); if (l.length < 5 || !Number.isFinite(mio)) return '';
    return ` · più basso del ${Math.round(100 * l.filter((v) => v > mio).length / l.length)}% dei ${l.length} lettori`; };
  const nLett = Math.max(0, ...fatti.map((c) => d.casi[c.id].n));
  box.innerHTML = fatti.length < 3
    ? `<p class="muted small">Confronto con gli altri lettori: questi esami sono stati letti ancora da poche persone (servono almeno ${MIN_LETTURE_CASO} letture per esame). Riprova più avanti.</p>`
    : `<div class="nota-confronto"><h3>Tu e gli altri lettori, sugli stessi esami</h3>
      <table class="tab-esame"><thead><tr><th></th><th>Tu</th><th>Media dei lettori</th></tr></thead><tbody>
      <tr><td>Sensibilità</td><td><b>${R.sens}</b></td><td>${f(M.sens)}<small class="muted">${perc('sens')}</small></td></tr>
      <tr><td>Specificità</td><td><b>${R.spec}</b></td><td>${f(M.spec)}<small class="muted">${perc('spec')}</small></td></tr>
      <tr><td>Tasso di richiamo</td><td><b>${R.rr}</b></td><td>${f(M.rr)}<small class="muted">${percRr()}</small></td></tr></tbody></table>
      <p class="muted small">Media calcolata su ${fatti.length} dei ${e.casi.length} esami (quelli letti da almeno ${MIN_LETTURE_CASO} persone, fino a ${nLett}), con la prima lettura di ogni iscritto, te escluso. Il percentile è tra i lettori con almeno ${d.minimo || 10} esami di screening. Metodo come nei test di lettura per lo screening (PERFORMS, Regno Unito) e negli indicatori di audit del BI-RADS v2025 e del GISMa.</p></div>`;
}
// ---- 6/12/2026 doppia lettura con un collega (lettura indipendente alla cieca, poi consenso o arbitrato di un terzo lettore)
// Come nei programmi italiani: ogni esame letto da due radiologi in modo indipendente; sulle discordanze consenso tra i due
// o terzo lettore (GISMa; linee guida europee ECIBC). Gli indicatori finali confrontano i due lettori con la decisione finale.
const ESITO_TXT = { positivo: 'Positivo', negativo: 'Negativo', incerto: 'Incerto' };
function htmlDoppiaAvvio(N) {
  const opz = [5, 10, 20, 40].filter((x) => x <= N);
  return `<details class="sezione-home" open id="dl-sez"><summary><h2>Doppia lettura con un collega</h2></summary>
    <p>Come nei programmi di screening: tu e un collega iscritto leggete gli <b>stessi esami</b>, ognuno per conto suo e senza vedere le risposte dell'altro. Alla fine confrontate le letture: sugli esami <b>discordanti</b> trovate il <b>consenso</b> oppure chiedete l'<b>arbitrato</b> di un terzo lettore. Poi vedete l'esito confermato e gli indicatori di ognuno e della decisione finale.</p>
    <p><label>Esami <select id="dl-n" class="compatto">${opz.map((x) => `<option${x === Math.min(10, N) ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label style="margin-left:10px">Minuti per esame <select id="dl-min" class="compatto"><option>2</option><option selected>3</option><option>5</option></select></label>
      <button id="dl-crea" class="primary" style="margin-left:10px">Crea e invita un collega</button> <span id="dl-msg" class="small"></span></p>
    <div id="dl-mie"></div></details>`;
}
async function collegaDoppiaAvvio() {
  A.$('#dl-crea')?.addEventListener('click', async () => {
    try { const r = await A.postJSON('/api/doppia', { n: +A.$('#dl-n').value, minuti: +A.$('#dl-min').value }); location.hash = '#/screening/' + r.codice; }
    catch (e) { A.$('#dl-msg').textContent = e.message; }
  });
  const box = A.$('#dl-mie'); if (!box) return;
  const l = await A.getJSON('/api/doppia').catch(() => []);
  if (!l.length) return;
  const stato = (x) => (x.consensoFatto ? 'conclusa' : x.finiti ? 'confronto delle letture' : x.lettori.length < 2 ? 'in attesa del collega' : 'lettura in corso');
  box.innerHTML = `<table class="tab-esame"><thead><tr><th>Creata</th><th>Esami</th><th>Lettori</th><th>Stato</th><th></th></tr></thead><tbody>${l.map((x) => `<tr><td>${A.esc(x.creata)}</td><td>${x.n}</td>
    <td>${x.lettori.map((p) => `${A.esc(p.nome)} <small class="muted">${p.fatti}/${x.n}</small>`).join('<br>')}</td><td>${stato(x)}</td><td><a href="#/screening/${A.esc(x.codice)}">Apri</a></td></tr>`).join('')}</tbody></table>`;
}
const lettTxt = (l) => (l ? `<b>${ESITO_TXT[l.esito] || '—'}</b>${l.mammella ? `<br><small>${A.esc(l.mammella)}</small>` : ''}${l.reperto ? `<br><small class="muted">${A.esc(l.reperto)}</small>` : ''}` : '<span class="muted">—</span>');
let DL_TIMER = null;
async function apriDoppia(cod, comeArbitro) {
  clearTimeout(DL_TIMER); A.scriviSessione('quiz-doppia-vista', null);
  const box = A.$('#screening-corpo'), url = '/api/doppia/' + cod;
  let st; try { st = await A.getJSON(url); } catch (e) { box.innerHTML = `<h1>Doppia lettura</h1><p class="ko">${A.esc(e.message)}</p><p><a href="#/screening">Pagina dello screening</a></p>`; return; }
  const ridisegna = () => apriDoppia(cod, comeArbitro);
  const aggiornaPoi = () => { DL_TIMER = setTimeout(() => { if (location.hash.startsWith('#/screening/' + cod)) ridisegna(); }, 20000); };
  const testa = `<p><a href="#/screening">← Screening</a></p><h1>Doppia lettura · ${st.n} esami</h1>`;
  const sono = st.io >= 0 || st.sonoArbitro;
  // chi apre il link e non partecipa ancora
  if (!sono) {
    // il link è lo stesso: con i due lettori già presenti, chi lo apre entra come terzo lettore (il router toglie «?arbitro=1»)
    const arb = st.postoArbitro && (comeArbitro || !st.posto);
    box.innerHTML = `${testa}<p>${st.invitoDa ? `<b>${A.esc(st.invitoDa)}</b> ti invita ` : 'Sei invitato '}${arb ? 'a fare da <b>terzo lettore</b>: due lettori hanno letto gli stessi esami e su alcuni non sono d\'accordo; vedi le due letture e le immagini e decidi tu.' : `a una doppia lettura di ${st.n} mammografie di screening: leggete gli stessi esami ognuno per conto suo, poi confrontate le letture.`}</p>
      ${arb || st.posto ? `<p><button id="dl-entra" class="primary">${arb ? 'Partecipa come terzo lettore' : 'Partecipa come secondo lettore'}</button> <span id="dl-msg" class="small"></span></p>` : '<p class="muted">La sessione è già al completo.</p>'}`;
    A.$('#dl-entra')?.addEventListener('click', async () => { try { await A.postJSON(url + '/partecipa', arb ? { ruolo: 'arbitro' } : {}); ridisegna(); } catch (e) { A.$('#dl-msg').textContent = e.message; } });
    return;
  }
  const lettori = `<div class="esame-sintesi">${[0, 1].map((i) => { const p = st.lettori[i]; return `<div><small>Lettore ${i + 1}</small><div class="grande" style="font-size:1.2rem">${p ? A.esc(p.nome) + (p.io ? ' (tu)' : '') : '—'}</div><small>${p ? `${p.fatti}/${st.n} esami letti` : 'in attesa del collega'}</small></div>`; }).join('')}
    ${st.arbitro ? `<div><small>Terzo lettore</small><div class="grande" style="font-size:1.2rem">${A.esc(st.arbitro.nome)}${st.sonoArbitro ? ' (tu)' : ''}</div><small>arbitrato</small></div>` : ''}</div>`;
  const invito = (ruolo) => `<div class="nota-confronto"><h3>${ruolo === 'arbitro' ? 'Invita il terzo lettore' : 'Invita il collega'}</h3>
    <p class="small">${ruolo === 'arbitro' ? 'Il terzo lettore vede le due letture degli esami mandati all\'arbitrato e decide.' : 'Il collega deve essere iscritto alla piattaforma. Se non lo è, mandagli il link: si iscrive e poi lo apre.'}</p>
    <p><input id="dl-email-${ruolo}" type="email" placeholder="email del collega iscritto" style="min-width:240px"> <button class="ghost" data-invita="${ruolo}">Invia l'invito</button>
      <button class="ghost" data-copia="${ruolo}">Copia il link</button> <span id="dl-imsg-${ruolo}" class="small"></span></p></div>`;
  const collegaInviti = () => {
    A.qsAll('[data-invita]').forEach((b) => b.onclick = async () => { const ruolo = b.dataset.invita, m = A.$('#dl-imsg-' + ruolo);
      try { await A.postJSON(url + '/invita', { email: A.$('#dl-email-' + ruolo).value, ...(ruolo === 'arbitro' ? { ruolo } : {}) }); m.textContent = 'Invito inviato ✓'; } catch (e) { m.textContent = e.message; } });
    A.qsAll('[data-copia]').forEach((b) => b.onclick = async () => { const l = b.dataset.copia === 'arbitro' ? st.linkArbitro : st.link, m = A.$('#dl-imsg-' + b.dataset.copia);
      try { await navigator.clipboard.writeText(l); m.textContent = 'Link copiato ✓'; } catch { m.textContent = l; } });
  };
  // lettura in corso (alla cieca)
  if (!st.finiti) {
    const mancano = st.sonoArbitro ? [] : st.casi.filter((c) => !c.mia).map((c) => c.id);
    box.innerHTML = `${testa}${lettori}
      ${st.sonoArbitro ? '<p>I due lettori non hanno ancora finito: quando avranno letto tutti gli esami vedrai quelli mandati all\'arbitrato.</p>'
        : mancano.length ? `<p><button id="dl-leggi" class="primary">${mancano.length === st.n ? 'Inizia la lettura' : 'Continua la lettura'} (${mancano.length} esami)</button></p>
          <p class="muted small">Leggi ogni esame e rispondi positivo, negativo o incerto (conta come richiamo), con mammella e reperto. Non vedi la correzione né le risposte del collega fino alla fine: è una lettura indipendente. Tempo: ${st.minuti} minuti per esame.</p>`
        : '<p class="ok">Hai letto tutti gli esami. Quando anche il collega avrà finito vedrai il confronto: la pagina si aggiorna da sola.</p>'}
      ${st.lettori.length < 2 && !st.sonoArbitro ? invito('lettore') : ''}`;
    A.$('#dl-leggi')?.addEventListener('click', () => {
      const ora = Date.now(); A.scriviSessione('quiz-casuale', null);
      A.scriviSessione('quiz-giro', { tipo: 'esame', livello: 'screening', doppia: cod, id: `doppia-${cod}`, titolo: 'Doppia lettura', casi: mancano, visti: [], inizio: ora,
        scadenza: ora + mancano.length * st.minuti * 60e3, minuti: st.minuti, ambito: 'doppia lettura dello screening', risultati: {} });
      location.hash = `#/caso/${mancano[0]}`;
    });
    collegaInviti(); if (!mancano.length || st.sonoArbitro) aggiornaPoi(); return;
  }
  // confronto, consenso e arbitrato
  const tu = st.io, altro = tu === 0 ? 1 : 0, nomi = st.lettori.map((p) => A.esc(p.nome));
  const decisione = (c) => {
    if (c.consenso) { const t = c.consenso.auto ? 'concordi' : c.consenso.tipo === 'arbitrato' ? `arbitrato (${A.esc(c.consenso.da || '')})` : `consenso (${A.esc(c.consenso.da || '')})`;
      return `<b>${ESITO_TXT[c.consenso.esito]}</b><br><small class="muted">${t}</small>${c.consenso.nota ? `<br><small>${A.esc(c.consenso.nota)}</small>` : ''}`
        + (!c.concordi && !st.consensoFatto && !st.sonoArbitro && c.consenso.tipo !== 'arbitrato' ? `<br><button class="ghost piccolo" data-cambia="${A.esc(c.id)}">Cambia</button>` : ''); }
    if (c.inArbitrato) return st.sonoArbitro ? `<button class="primary piccolo" data-dec="${A.esc(c.id)}" data-esito="positivo">Positivo</button> <button class="ghost piccolo" data-dec="${A.esc(c.id)}" data-esito="negativo">Negativo</button>` : '<span class="muted">all\'arbitrato</span>';
    if (st.sonoArbitro) return '<span class="muted">i lettori cercano il consenso</span>';
    return `<input class="dl-nota" data-nota="${A.esc(c.id)}" placeholder="nota (facoltativa)" style="width:150px"><br><button class="primary piccolo" data-dec="${A.esc(c.id)}" data-esito="positivo">Positivo</button> <button class="ghost piccolo" data-dec="${A.esc(c.id)}" data-esito="negativo">Negativo</button>
      <button class="ghost piccolo" data-arb="${A.esc(c.id)}" title="Lo decide un terzo lettore">Arbitrato</button>`;
  };
  const vero = (c) => (!c.classe ? '' : c.classe === 'cancro' ? `Tumore${c.lati?.length ? ` (${c.lati.map((x) => (x === 'dx' ? 'destra' : 'sinistra')).join(', ')})` : ''}` : c.classe === 'benigno' ? 'Lesione benigna' : 'Normale');
  const giusto = (c, ric) => (!c.classe ? '' : (c.classe === 'cancro') === ric ? ' <span class="ok">✓</span>' : c.classe === 'benigno' ? '' : ' <span class="ko">✗</span>');
  const righe = (st.sonoArbitro ? st.casi.filter((c) => !c.concordi) : st.casi).map((c) => `<tr class="${c.concordi ? '' : 'dl-disc'}"><td>${c.n}</td>
    <td>${lettTxt(st.sonoArbitro ? c.a : c[tu === 0 ? 'a' : 'b'])}${c.classe ? giusto(c, (st.sonoArbitro ? c.a : c[tu === 0 ? 'a' : 'b']).richiamo) : ''}</td>
    <td>${lettTxt(st.sonoArbitro ? c.b : c[altro === 0 ? 'a' : 'b'])}${c.classe ? giusto(c, (st.sonoArbitro ? c.b : c[altro === 0 ? 'a' : 'b']).richiamo) : ''}</td>
    <td>${c.concordi ? `<span class="ok">concordi</span>${c.latoDiverso ? '<br><small class="ko">richiamo, ma mammella diversa</small>' : ''}` : '<span class="ko">discordanti</span>'}</td>
    <td>${decisione(c)}${c.classe && c.consenso ? giusto(c, c.consenso.esito === 'positivo') : ''}</td>
    ${st.consensoFatto ? `<td>${vero(c)}</td>` : ''}<td><a href="#/caso/${A.esc(c.id)}" data-vista="${st.consensoFatto ? '' : A.esc(c.id)}">${st.consensoFatto ? 'Correzione' : 'Immagini'}</a></td></tr>`).join('');
  const pc = (v) => (v == null ? '—' : String(v).replace('.', ',') + '%');
  const met = st.metriche ? `<h2>Indicatori</h2><table class="tab-esame"><thead><tr><th></th><th>Sensibilità</th><th>Specificità</th><th>Tasso di richiamo</th><th>VPP</th></tr></thead><tbody>
    ${[['a', `Lettore 1: ${nomi[0]}`], ['b', `Lettore 2: ${nomi[1]}`], ['consenso', 'Decisione finale (concordanza, consenso o arbitrato)']].map(([k, t]) => `<tr><td>${t}</td><td>${pc(st.metriche[k].sens)}</td><td>${pc(st.metriche[k].spec)}</td><td>${pc(st.metriche[k].rr)}</td><td>${pc(st.metriche[k].vpp)}</td></tr>`).join('')}</tbody></table>
    ${st.audit ? `<p><span>Discordanze: ${pc(st.audit.discordanza)} degli esami</span> · <span>mandati all'arbitrato: ${st.audit.arbitrati}</span>${st.audit.tumoriUnoSolo != null ? ` · <span>tumori richiamati da un solo lettore: ${st.audit.tumoriUnoSolo}, di cui recuperati dalla decisione finale: ${st.audit.recuperati}</span>` : ''}</p>` : ''}
    <p class="muted small">${st.metriche.consenso.tumori} tumori e ${st.metriche.consenso.sani} esami normali (le lesioni benigne biopsiate non contano nella specificità). Nella doppia lettura il consenso o l'arbitrato servono a non perdere i tumori visti da uno solo dei lettori senza far salire troppo i richiami.</p>` : '';
  const pendenti = st.casi.filter((c) => !c.concordi && !c.consenso).length;
  box.innerHTML = `${testa}${lettori}
    <p>${st.discordi ? `<b>${st.discordi}</b> esami discordanti su ${st.n}.` : 'Tutte le letture sono concordi.'} ${st.consensoFatto ? 'Decisione finale presa: ecco l\'esito confermato.' : st.sonoArbitro ? `Esami all'arbitrato da decidere: <b>${st.inArbitrato}</b>.` : pendenti ? `Per ognuno: decidete insieme (consenso) oppure mandatelo all'arbitrato di un terzo lettore. Da decidere: ${pendenti}.` : ''}</p>
    <table class="tab-esame"><thead><tr><th>#</th><th>${st.sonoArbitro ? nomi[0] : 'Tu'}</th><th>${st.sonoArbitro ? nomi[1] : nomi[altro] || 'Collega'}</th><th>Concordanza</th><th>Decisione</th>${st.consensoFatto ? '<th>Esito confermato</th>' : ''}<th></th></tr></thead><tbody>${righe}</tbody></table>
    <p id="dl-msg" class="small"></p>
    ${!st.consensoFatto && !st.sonoArbitro && st.inArbitrato && !st.arbitro ? invito('arbitro') : ''}
    ${met}<p class="muted small">Doppia lettura indipendente con consenso o arbitrato: Perry N. et al., European guidelines for quality assurance in breast cancer screening and diagnosis, 4ª ed., 2006; indicatori GISMa; ACR BI-RADS® v2025 (Auditing and Outcomes Monitoring).</p>`;
  const manda = async (b, corpo) => { b.disabled = true; try { await A.postJSON(url + '/consenso', corpo); ridisegna(); } catch (e) { A.$('#dl-msg').textContent = e.message; b.disabled = false; } };
  A.qsAll('[data-dec]').forEach((b) => b.onclick = () => manda(b, { caso: b.dataset.dec, esito: b.dataset.esito, nota: A.qs1(`[data-nota="${b.dataset.dec}"]`)?.value || '' }));
  A.qsAll('[data-arb]').forEach((b) => b.onclick = () => manda(b, { caso: b.dataset.arb, arbitrato: true }));
  A.qsAll('[data-cambia]').forEach((b) => b.onclick = () => { const td = b.closest('td'); td.innerHTML = decisione({ ...st.casi.find((c) => c.id === b.dataset.cambia), consenso: null }); apriDoppiaRicollega(); });
  function apriDoppiaRicollega() { A.qsAll('[data-dec]').forEach((b) => b.onclick = () => manda(b, { caso: b.dataset.dec, esito: b.dataset.esito, nota: A.qs1(`[data-nota="${b.dataset.dec}"]`)?.value || '' }));
    A.qsAll('[data-arb]').forEach((b) => b.onclick = () => manda(b, { caso: b.dataset.arb, arbitrato: true })); }
  // prima della decisione finale «Immagini» apre il caso in sola visione (senza risposte né correzione)
  A.qsAll('a[data-vista]').forEach((a) => a.addEventListener('click', () => A.scriviSessione('quiz-doppia-vista', a.dataset.vista ? { caso: a.dataset.vista, codice: cod } : null)));
  collegaInviti();
  if (!st.consensoFatto) aggiornaPoi();
}
function esitoScreening(e) {
  const fatti = e.casi.filter((c) => !c.nonSvolto && c.scr), m = { tp: 0, fn: 0, fp: 0, tn: 0, fpBen: 0, tnBen: 0, loc: 0 }, nInc = fatti.filter((c) => c.scr.incerto).length;
  for (const c of fatti) {
    const k = c.scr.classe;
    if (k === 'cancro') { if (c.scr.richiamo) { m.tp++; if (c.scr.sedeOk) m.loc++; } else m.fn++; }
    else if (k === 'benigno') { if (c.scr.richiamo) m.fpBen++; else m.tnBen++; }
    else if (c.scr.richiamo) m.fp++; else m.tn++;
  }
  const ric = m.tp + m.fp + m.fpBen, nCa = m.tp + m.fn, nNo = m.tn + m.fp, nBen = m.fpBen + m.tnBen, n = fatti.length;
  const R = { sens: pct(m.tp, nCa), spec: pct(m.tn, nNo), rr: pct(ric, n), vpp: pct(m.tp, ric) };
  const st = storicoScreening(); if (!st.some((x) => x.data === e.data)) { st.push({ data: e.data, n, ...R }); try { localStorage.setItem('quiz-screening-storico', JSON.stringify(st.slice(-50))); } catch {} }
  const nomeCl = { cancro: 'Tumore (biopsia)', benigno: 'Lesione benigna (biopsia)', normale: 'Normale' };
  const esitoRiga = (c) => { const s = c.scr; if (!s) return '—';
    if (s.classe === 'cancro') return s.richiamo ? `<span class="ok">✓ richiamo giusto</span>${s.sedeOk === false ? ' <small class="ko">(mammella o reperto sbagliati)</small>' : ''}` : '<span class="ko">✗ tumore non richiamato (falso negativo)</span>';
    if (s.classe === 'benigno') return s.richiamo ? '<span class="ok">richiamo: la lesione fu biopsiata (benigna)</span>' : '<span class="muted">non richiamata: lesione poi risultata benigna</span>';
    return s.richiamo ? '<span class="ko">✗ richiamo di una mammella sana (falso positivo)</span>' : '<span class="ok">✓ negativo</span>'; };
  const nomi = { corretta: '✓', errata: '✗', mancata: '!' };
  confrontoLettori(e, R).catch(() => {});
  A.$('#esame-corpo').innerHTML = `<h1>Esito della sessione di screening</h1>
    <p class="muted">${A.esc(e.data)} · esami letti: ${n} su ${e.casi.length} · tempo usato ${A.mmss(e.durata)} su ${A.mmss(e.tempo)}</p>
    <div class="esame-sintesi">
      <div><div class="grande">${R.sens}</div><small>sensibilità: tumori richiamati ${m.tp}/${nCa}</small></div>
      <div><div class="grande">${R.spec}</div><small>specificità: mammelle sane non richiamate ${m.tn}/${nNo}</small></div>
      <div><div class="grande">${R.rr}</div><small>tasso di richiamo: ${ric}/${n} esami</small></div>
      <div><div class="grande">${R.vpp}</div><small>valore predittivo positivo: tumori tra i richiami ${m.tp}/${ric}</small></div>
    </div>
    <div id="scr-confronto"></div>
    <p>${m.tp ? `<span>Mammella e tipo di reperto giusti in ${m.loc} dei ${m.tp} tumori richiamati.</span> ` : ''}${nBen ? `<span>Lesioni benigne biopsiate: ${m.fpBen} richiamate su ${nBen} (sono richiami appropriati al primo livello, ma abbassano il valore predittivo positivo).</span> ` : ''}${nInc ? `<span>Risposte «incerto»: ${nInc} su ${n} (contano come richiamo; in un programma andrebbero al terzo lettore o al consenso: se sono molte, prova a decidere).</span> ` : ''}${m.fn ? `<b>${m.fn} ${m.fn === 1 ? 'tumore non richiamato' : 'tumori non richiamati'}</b><span>: rivedili qui sotto, sono gli errori più importanti.</span>` : nCa ? '<span>Nessun tumore perso.</span>' : ''}</p>
    <p class="muted small">Gli esami sono arricchiti di tumori rispetto allo screening reale, dove ne trova pochi ogni mille donne: il tasso di richiamo non si confronta direttamente con lo standard GISMa (accettabile sotto il 7% ai primi esami e sotto il 5% ai successivi). Con pochi esami le percentuali cambiano molto da una sessione all'altra.</p>
    <table class="tab-esame"><thead><tr><th>#</th><th>Esito di riferimento</th><th>La tua lettura</th><th>Reperto atteso</th><th></th></tr></thead><tbody>
    ${e.casi.map((c, i) => `<tr><td>${i + 1}</td><td>${c.nonSvolto ? '—' : A.esc(nomeCl[c.scr?.classe] || '')}</td><td>${c.nonSvolto ? 'non letto' : `${c.scr?.incerto ? 'Incerto' : c.scr?.richiamo ? 'Positivo' : 'Negativo'}${c.scr?.sede && c.scr.richiamo ? `<br><small>${c.scr.sede.split('; ').map((x) => `<span>${A.esc(x)}</span>`).join('; ')}</small>` : ''}<br>${esitoRiga(c)}`}</td>
      <td><small>${(c.scr?.attesa || '').split('; ').map((x) => x.split(': ').map((y) => `<span>${A.esc(y)}</span>`).join(': ')).join('; ')}</small></td><td>${c.nonSvolto ? `<a href="#/caso/${A.esc(c.id)}">apri</a>` : `<button class="ghost" data-i="${i}">Correzione</button>${c.scr?.secondo && c.scr.richiamo ? ` <a class="btn primary piccolo" href="#/caso/${A.esc(c.scr.secondo)}" title="Tomosintesi, RM con mdc, ecografia mirata e biopsia della stessa donna">2° livello →</a>` : ''}`}</td></tr>
      <tr class="corr" data-i="${i}" hidden><td colspan="5">${c.opzioni ? `<ul class="corr-opz">${c.opzioni.map((o) => `<li class="${o.s}">${nomi[o.s] || ''} ${A.esc(o.t)}${o.s === 'mancata' ? ' <small>(era corretta, non scelta)</small>' : o.s === 'errata' ? ' <small>(non corretta)</small>' : ''}</li>`).join('')}</ul>` : ''}
        ${c.spiegazione ? `<div class="spiegazione">${A.esc(c.spiegazione)}</div>` : ''}<p><a href="#/caso/${A.esc(c.id)}">Riapri l'esame con il reperto segnato</a>${c.scr?.secondo ? ` · <a href="#/caso/${A.esc(c.scr.secondo)}">${c.scr.richiamo ? 'Prosegui al secondo livello →' : 'È stata richiamata nello studio: vedi il secondo livello →'}</a>` : ''}</p></td></tr>`).join('')}
    </tbody></table>
    <p><button id="scr-nuova" class="primary">Nuova sessione</button> <a href="#/screening">Pagina dello screening</a></p>`;
  A.qsAll('.tab-esame button[data-i]').forEach((b) => b.onclick = () => { const r = A.qs1(`tr.corr[data-i="${b.dataset.i}"]`); r.hidden = !r.hidden; });
  A.$('#scr-nuova').onclick = () => { location.hash = '#/screening'; };
}
