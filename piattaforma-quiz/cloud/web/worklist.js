// worklist.js (29/12/2026): lista di lavoro come in un RIS. Pazienti inventati, filtri, ordinamento, quesito che si ingrandisce.
// Lo usa esami.js (sezione «Lista di lavoro»). Le funzioni in alto sono pure: test/worklist.test.mjs.
// Cognome, nome, data di nascita e codice sono sempre di fantasia. Età e sesso sono quelli del caso (c.paz, dal server)
// quando la collezione li riporta; altrimenti sono inventati e segnati con «*». Il sesso non si inventa dove si potrebbe
// vedere nelle immagini (tronco): resta «n.d.», così la lista non contraddice l'esame.
const COGNOMI = 'Abate Amato Barone Basile Bellini Benedetti Bernardi Bianchi Caputo Carbone Caruso Cattaneo Colombo Conti Coppola Costa D\'Amico De Luca De Santis Esposito Fabbri Farina Ferrara Ferrari Fontana Galli Gatti Gentile Giordano Grasso Greco Guerra Leone Lombardi Longo Mancini Marchetti Mariani Marini Martinelli Mazza Monti Morelli Moretti Negri Neri Orlando Pagano Palmieri Parisi Pellegrini Piras Ricci Rinaldi Riva Rizzi Romano Rossetti Ruggiero Russo Sala Sanna Santoro Serra Silvestri Testa Valentini Villa Vitale'
  .replace(/\b(De) /g, '$1_').split(' ').map((x) => x.replace('_', ' '));
const NOMI = {
  M: 'Alberto Alessio Antonio Bruno Carlo Claudio Daniele Davide Emanuele Enrico Fabio Federico Filippo Franco Giacomo Giorgio Giovanni Giulio Lorenzo Luca Marco Mario Matteo Michele Nicola Paolo Pietro Riccardo Roberto Sergio Stefano Tommaso Vincenzo'.split(' '),
  F: 'Alessandra Alice Anna Beatrice Bianca Carla Caterina Chiara Cristina Daniela Elena Elisa Emma Federica Francesca Giada Giovanna Giulia Ilaria Laura Lucia Marta Martina Michela Monica Paola Roberta Rosa Sara Silvia Sofia Teresa Valentina'.split(' '),
  X: ['Andrea', 'Celeste', 'Alex', 'Noa', 'Fiore'],
};
const GIORNO = 86400e3;
const FASCE = { bambino: [6, 11], prescolare: [3, 5], giovane: [20, 35], gravidanza: [24, 38], mezza: [45, 60], anziano: [74, 88], adulto: [35, 72] };
const SESSO_NON_VISIBILE = /encefalo|collo|muscolo|arti|rachide|massiccio|cranio/i;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function etaAl(nascita, quando) {
  const [a, m, g] = nascita.split('-').map(Number), q = new Date(quando);
  let mesi = (q.getFullYear() - a) * 12 + q.getMonth() + 1 - m; if (q.getDate() < g) mesi--;
  return { anni: Math.floor(mesi / 12), mesi };
}
export const testoEta = (x) => (x.mesi < 24 ? `${x.mesi} mesi` : `${x.anni} anni`);
// un paziente per ogni richiesta; casi = { id: caso dell'elenco }
export function pazientiFittizi(ids, casi, quando = Date.now(), caso = Math.random) {
  const usati = new Set(), tra = (a, b) => a + Math.floor(caso() * (b - a + 1)), uno = (l) => l[tra(0, l.length - 1)], out = {};
  for (const id of ids) {
    const c = casi[id] || {}, p = c.paz || {}, d = c.distretto || '', fem = /ostetric|mammella|ginecolog/i.test(d);
    let sesso = p.s || (fem ? 'F' : ''), sessoInv = false;
    if (!sesso && SESSO_NON_VISIBILE.test(d) && !/bacino|anca/i.test(`${c.titolo || ''} ${c.quesito || ''}`)) { sesso = caso() < 0.5 ? 'F' : 'M'; sessoInv = true; }
    const etaInv = p.m == null && p.e == null, f = FASCE[/ostetric/i.test(d) ? 'gravidanza' : p.f] || FASCE.adulto;
    // data di nascita: l'età torna sia oggi sia nei prossimi giorni
    const n = new Date(quando); n.setHours(12, 0, 0, 0);
    const mesi = p.m != null ? p.m : (p.e != null ? p.e : tra(...f)) * 12;
    n.setDate(Math.min(28, n.getDate())); n.setMonth(n.getMonth() - mesi); n.setTime(n.getTime() - (p.m != null ? tra(2, 12) : tra(5, 325)) * GIORNO);
    let cognome, nome; do { cognome = uno(COGNOMI); nome = uno(NOMI[sesso || 'X']); } while (usati.has(cognome));
    usati.add(cognome);
    out[id] = { cognome, nome, sesso: sesso || 'n.d.', nascita: iso(n), cod: `PZ${tra(100000, 999999)}`, ...(etaInv ? { etaInv } : {}), ...(sessoInv ? { sessoInv } : {}) };
  }
  return out;
}
// colleghi di fantasia a cui sono assegnati gli altri esami della lista (tre per sessione)
export function colleghiFittizi(ids, evita = [], caso = Math.random) {
  const mescola = (l) => l.map((x) => [caso(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const l = mescola(COGNOMI.filter((c) => !evita.includes(c))).slice(0, 3).map((c, i) => (i % 2 ? `Dott. ${mescola(NOMI.M)[0]} ${c}` : `Dott.ssa ${mescola(NOMI.F)[0]} ${c}`));
  return Object.fromEntries(ids.map((id, i) => [id, l[i % l.length]]));
}
// righe = [{ id, prio, prov, met, distretto, stato, testo, ... }]; f = { prov, esame, prio, stato, cerca }
const piatto = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function filtraRighe(righe, f = {}) {
  const parole = piatto(f.cerca).split(/\s+/).filter(Boolean);
  return righe.filter((r) => (!f.prov || r.prov === f.prov) && (!f.med || r.med === f.med) && (!f.prio || r.prio === f.prio) && (!f.stato || r.stato === f.stato)
    && (!f.esame || r.met === f.esame || `${r.met}|${r.distretto}` === f.esame) && parole.every((p) => piatto(r.testo).includes(p)));
}
export function ordinaRighe(righe, ord) {
  if (!ord?.c) return righe;                       // ordine consigliato: da refertare, urgenza, arrivo
  const v = (r) => r.chiavi[ord.c], s = ord.giu ? -1 : 1;
  return [...righe].sort((a, b) => s * (typeof v(a) === 'number' ? v(a) - v(b) : String(v(a)).localeCompare(String(v(b)), 'it')));
}
const COLONNE_MEDICO = [['prio', 'Urgenza'], ['ora', 'Richiesta'], ['paz', 'Paziente'], ['nascita', 'Data di nascita'], ['eta', 'Età'], ['sesso', 'Sesso'], ['prov', 'Provenienza'], ['esame', 'Esame'], ['', 'Quesito clinico'], ['med', 'Medico refertatore'], ['stato', 'Stato'], ['', '']];
const STATI_MEDICO = { da: 'Da refertare', lettura: 'In lettura', fatto: 'Refertati' };
const data = (s) => s.split('-').reverse().join('/');
// riga del paziente nella pagina del caso (i nomi non si traducono)
export const pazienteBreve = (p, quando, esc) => (p ? `<span class="wl-paz"><b class="no-tr">${esc(p.cognome.toUpperCase())} ${esc(p.nome)}</b> · <span>${p.sesso}</span>${p.sessoInv ? '*' : ''} · <span>${testoEta(etaAl(p.nascita, quando))}</span>${p.etaInv ? '*' : ''} · <span class="no-tr">${data(p.nascita)}</span></span>` : '');

// disegna la lista in «el». leggi() → { righe, filtri, ordine } aggiornati; salva({ filtri, ordine }); apri(id); notizie(id) → testo
export function creaWorklist(el, { esc, prio, leggi, salva, apri, notizie, parole = {} }) {
  const MED = parole.med || 'Medico refertatore', STATI = parole.stati || STATI_MEDICO, COLONNE = COLONNE_MEDICO.map(([k, t]) => [k, k === 'med' ? MED : t]);
  const aperti = new Set(), note = new Map(); let firma = '';
  el.innerHTML = `<div class="wl-filtri" role="search">
      <label class="wl-cerca"><span>Cerca</span><input type="search" data-f="cerca" placeholder="Cognome, nome, accettazione o quesito" autocomplete="off"></label>
      <label><span>Provenienza</span><select data-f="prov"></select></label>
      <label><span>Esame</span><select data-f="esame"></select></label>
      <label><span>Urgenza</span><select data-f="prio"></select></label>
      <label><span>${MED}</span><select data-f="med"></select></label>
      <label><span>Stato</span><select data-f="stato"></select></label>
      <button type="button" class="ghost" data-azzera>Azzera i filtri</button></div>
    <p class="wl-conta small" role="status"></p><div class="wl-tab"></div>`;
  const tab = el.querySelector('.wl-tab'), campo = (k) => el.querySelector(`[data-f="${k}"]`);
  const riempi = (k, tutte, voci, val) => { const s = campo(k), h = `<option value="">${tutte}</option>` + voci.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); if (s._h !== h) { s._h = h; s.innerHTML = h; } s.value = val || ''; };
  const quesito = (r) => `<button type="button" class="wl-q" data-q="${esc(r.id)}" aria-expanded="${aperti.has(r.id)}" title="Ingrandisci il quesito clinico"><span>${esc(r.quesito || 'Quesito non indicato')}</span><i aria-hidden="true">${aperti.has(r.id) ? '✕' : '⤢'}</i></button>`;
  const cella = (l, h, k = '') => `<td${k ? ` class="${k}"` : ''}><span class="wl-l">${l}</span><div>${h}</div></td>`;
  const riga = (r) => { const p = r.paz, P = prio[r.prio];
    return `<tr class="prio-${r.prio}${r.stato === 'fatto' ? ' fatto' : ''}">${cella('Urgenza', `<span class="wl-pill p-${r.prio}">${P.nome}</span>`, 'wl-prio')}${cella('Richiesta', `<b class="no-tr">${esc(r.quando)}</b><small class="no-tr">${esc(r.acc)}</small>`, 'wl-ric')}
      ${cella('Paziente', `<b class="no-tr">${esc(p.cognome.toUpperCase())} ${esc(p.nome)}</b><small class="no-tr">${esc(p.cod)}</small>`, 'wl-nome')}${cella('Data di nascita', `<span class="no-tr">${data(p.nascita)}</span>`)}${cella('Età', `<span>${r.eta}</span>${p.etaInv ? '<sup>*</sup>' : ''}`, 'wl-eta')}${cella('Sesso', `<span class="wl-sesso">${p.sesso}</span>${p.sessoInv ? '<sup>*</sup>' : ''}`)}
      ${cella('Provenienza', esc(r.prov))}${cella('Esame', `<span class="wl-met" data-m="${esc(r.met)}">${esc(r.met)}</span> <span>${esc(r.distretto)}</span>`)}${cella('Quesito clinico', quesito(r), 'wl-cq')}
      ${cella(MED, r.mio ? `<span class="wl-io"><b class="no-tr">${esc(r.med)}</b> <em>tu</em></span>` : `<span class="no-tr">${esc(r.med)}</span>`)}${cella('Stato', `<span class="wl-stato s-${r.stato}">${r.statoHtml}</span><small>${r.stato === 'fatto' ? '' : `atteso ${r.atteso} min`}</small>`)}
      <td class="wl-az">${r.stato === 'fatto' ? '' : `<button type="button" class="${r.prio === 'urgente' ? 'primary' : 'ghost'}" data-apri="${esc(r.id)}"${r.mio ? '' : ' title="Esame di un collega: aprendolo passa a te"'}>${r.stato === 'lettura' ? 'Riprendi' : r.mio ? 'Apri' : 'Prendi'}</button>`}</td></tr>
      ${aperti.has(r.id) ? `<tr class="wl-grande"><td colspan="${COLONNE.length}"><div class="wl-box"><h3>Quesito clinico</h3><p class="wl-testo">${esc(r.quesito || 'Quesito non indicato')}</p><h3>Notizie cliniche</h3><p class="wl-note">${note.has(r.id) ? esc(note.get(r.id) || 'Nessuna notizia clinica.') : 'Carico…'}</p></div></td></tr>` : ''}`; };
  function disegna(forza) {
    const { righe, filtri: f = {}, ordine } = leggi(), viste = ordinaRighe(filtraRighe(righe, f), ordine);
    const nuova = JSON.stringify([righe.map((r) => [r.id, r.stato, r.statoHtml, r.med]), f, ordine]);
    if (!forza && nuova === firma) return; firma = nuova;
    const unici = (k) => [...new Set(righe.map(k))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'it'));
    riempi('prov', 'Tutte', unici((r) => r.prov).map((x) => [x, x]), f.prov);
    riempi('esame', 'Tutti', unici((r) => r.met).flatMap((m) => [[m, m], ...unici((r) => (r.met === m ? r.distretto : '')).map((d) => [`${m}|${d}`, `${m} · ${d}`])]), f.esame);
    riempi('prio', 'Tutte', Object.entries(prio).map(([k, P]) => [k, P.nome]), f.prio);
    riempi('med', 'Tutti', [...righe.filter((r) => r.mio).slice(0, 1).map((r) => r.med), ...unici((r) => (r.mio ? '' : r.med))].map((x) => [x, x]), f.med);
    riempi('stato', 'Tutti', Object.entries(STATI), f.stato);
    if (document.activeElement !== campo('cerca')) campo('cerca').value = f.cerca || '';
    el.querySelector('[data-azzera]').disabled = !Object.values(f).some(Boolean);
    const urg = righe.filter((r) => r.mio && r.prio === 'urgente' && r.stato !== 'fatto'), nasc = urg.filter((r) => !viste.includes(r)).length;
    el.querySelector('.wl-conta').innerHTML = `<span>Richieste: ${viste.length} su ${righe.length}</span> · <span>${parole.urgenti ? parole.urgenti(urg.length) : `${urg.length === 1 ? '1 urgente' : `${urg.length} urgenti`} da refertare`}</span>${nasc ? ` · <b class="ko">urgenze nascoste dai filtri: ${nasc}</b>` : ''}`;
    const fuoco = tab.contains(document.activeElement) ? ['q', 'apri', 'ord'].map((k) => [k, document.activeElement.dataset[k]]).find(([, v]) => v) : null;
    tab.innerHTML = viste.length ? `<table class="lista-lavoro wl"><thead><tr>${COLONNE.map(([k, t]) => { const q = k && ordine?.c === k; return `<th${q ? ` aria-sort="${ordine.giu ? 'descending' : 'ascending'}"` : ''}>${k ? `<button type="button" data-ord="${k}"><span>${t}</span><i aria-hidden="true">${q ? (ordine.giu ? '▼' : '▲') : '↕'}</i></button>` : t}</th>`; }).join('')}</tr></thead><tbody>${viste.map(riga).join('')}</tbody></table>`
      : '<p class="wl-vuoto">Nessuna richiesta con questi filtri.</p>';
    if (fuoco) [...tab.querySelectorAll(`[data-${fuoco[0]}]`)].find((x) => x.dataset[fuoco[0]] === fuoco[1])?.focus({ preventScroll: true });
  }
  const cambia = (e) => { const k = e.target.dataset?.f; if (!k) return; salva({ filtri: { ...leggi().filtri, [k]: e.target.value } }); disegna(); };
  el.querySelector('.wl-filtri').addEventListener('input', cambia);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.apri) apri(d.apri);
    else if (d.azzera != null) { salva({ filtri: {} }); campo('cerca').value = ''; disegna(); }
    else if (d.ord) { const o = leggi().ordine; salva({ ordine: o?.c !== d.ord ? { c: d.ord } : o.giu ? null : { c: d.ord, giu: true } }); disegna(); }
    else if (d.q) {
      if (aperti.has(d.q)) aperti.delete(d.q); else aperti.add(d.q);
      disegna(true);
      if (aperti.has(d.q) && !note.has(d.q)) { let t; try { t = await notizie(d.q); } catch { t = null; } if (t != null) note.set(d.q, t); if (el.isConnected) { disegna(true); if (t == null) tab.querySelectorAll('.wl-note').forEach((x) => { if (x.textContent === 'Carico…') x.textContent = 'Notizie cliniche non disponibili: chiudi e riapri la casella.'; }); } }
    }
  });
  disegna(true);
  return disegna;
}
