// turno-urgenze.js (31/12/2026): prova «Urgenze e richieste» del gioco «Il turno» (solo medico; il TSRM non referta e non comunica l'esito).
// Nel caso: 1) si segna il reperto sull'immagine, 2) si risponde, 3) si decide se comunicare, a chi e con quali parole. Nella lista: sei richieste
// da valutare prima dell'esame. Si carica a richiesta (esami.js). Testi e riferimenti in turno-urgenze-dati.js.
import { URGENZE, RICHIESTE, RIF_COMUNICA } from './turno-urgenze-dati.js';
import { NUOVI, SEGUITI_NUOVI, RICHIAMI, RIF_NUOVI } from './turno-urgenze-imprevisti.js';
import { aggiungiImprevisti, titoloImprevisto } from './imprevisti.js';
import { SEGUITI } from './turno-dati.js';
import { SEGUITI_TELEFONO, annotaTelefonata } from './turno-telefono.js';
import { FINALI, FINALI_URGENZE, chiaveStoria, esitoStoria, filo, intreccia, racconto } from './turno-urgenze-storia.js';
import { T, PROVA_URGENZE } from './turno.js';
aggiungiImprevisti([...NUOVI, ...SEGUITI_NUOVI], RIF_NUOVI);
PROVA_URGENZE.imprevisti = NUOVI.map((x) => x.id);
PROVA_URGENZE.seguiti = [...SEGUITI_NUOVI, ...SEGUITI.map((x) => { const piu = Object.keys(RICHIAMI).filter((y) => RICHIAMI[y] === x.id); return piu.length ? { ...x, da: [...x.da, ...piu] } : x; })];
// i finali della storia e delle urgenze arrivano per telefono, come i richiami di sempre
for (const [id, x] of Object.entries(FINALI)) SEGUITI_TELEFONO[chiaveStoria(id)] = { ...x, no: x.no || x.si, nota: () => titoloImprevisto(id).replace(/[«»"]/g, '') };
for (const [id, x] of Object.entries(FINALI_URGENZE)) SEGUITI_TELEFONO[chiaveStoria(id)] = { ...x, nota: (i) => ['l\'urgenza che hai refertato', 'the emergency you reported'][i] };
Object.assign(PROVA_URGENZE, { calmo: (id) => URGENZE[id]?.liv === 'nessuna', intreccia, esitoStoria, chiaveStoria, racconto });
export { filo };
// referto consegnato: se era un'urgenza, chi cura il paziente richiama e dice com'è andata
export function seguitoUrgenza(g, id) { const x = g.urg?.[id]; if (FINALI_URGENZE[id] && x && !x.seguito) { x.seguito = 1; annotaTelefonata(g, chiaveStoria(id), x.v >= 75 ? 1 : 0); } }
const k = () => (document.documentElement.lang === 'en' ? 1 : 0);
export const casoUrgenze = (id) => !!URGENZE[id];
const LIV = { nessuna: ['Basta il referto', 'The report is enough'], urgente: ['Entro poche ore', 'Within a few hours'], immediata: ['Subito, in pochi minuti', 'Now, within minutes'] }, ORD = ['nessuna', 'urgente', 'immediata'];
// ordine mescolato ma stabile: stesso caso, stesso ordine anche se si torna indietro
export function mescola(l, seme) {
  let a = 2166136261; for (const c of seme) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const r = l.map((_, i) => i); for (let i = r.length - 1; i > 0; i--) { a = Math.imul(a ^ (a >>> 13), 1540483477); const j = (a >>> 0) % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r;
}
// ---- punteggi. Il punto: stessa regola di valutaPunto in api/logica.mjs (un test le confronta); la posizione vera arriva solo con la correzione
export function valutaSegno(vista, punto) {
  const s = vista?.segno; if (!s) return null; if (!punto) return 'assente';
  const cx = (s.a.x + s.b.x) / 2, cy = (s.a.y + s.b.y) / 2, rx = Math.abs(s.b.x - s.a.x) / 2, ry = Math.abs(s.b.y - s.a.y) / 2, d = (q, m) => ((punto.x - cx) / (rx * q + m)) ** 2 + ((punto.y - cy) / (ry * q + m)) ** 2;
  const st = punto.serie === vista.serie, dz = Math.abs((punto.idx || 0) - (vista.idx || 0)); return st && dz <= 3 && d(1.3, 10) <= 1 ? 'centrato' : st && dz <= 6 && d(2.5, 20) <= 1 ? 'vicino' : 'mancato';
}
// comunicazione: urgenza 40, persona 30, parole 30. Se basta il referto: 100, oppure 40 per una telefonata di troppo
export function valutaComunica(id, c) {
  const u = URGENZE[id]; if (!u) return 0; if (u.liv === 'nessuna') return c?.liv === 'nessuna' ? 100 : 40; if (!c || c.liv === 'nessuna') return 0;
  const l = c.liv === u.liv ? 40 : u.acc.includes(c.liv) ? 30 : Math.abs(ORD.indexOf(c.liv) - ORD.indexOf(u.liv)) === 1 ? 15 : 0; return Math.round(l + 30 * (u.chi[c.chi]?.[0] || 0) + 30 * (u.dire[c.dire]?.[0] || 0));
}
export function valutaRichiesta(id, r) { const x = RICHIESTE.find((y) => y.id === id); return !x || !r || r.d !== x.d ? 0 : x.det ? 50 + 50 * x.det[r.det]?.[0] || 0 : 100; }
export function correggi(g, id, r) {   // dopo la risposta: g cambia
  const x = ((g.urg ||= {})[id] ||= {}), u = URGENZE[id]; if (!u) return; x.com = x.com || null; x.v = valutaComunica(id, x.com); const s = u.liv === 'nessuna' ? null : valutaSegno(r?.vista, x.punto); if (s) { x.segno = s; x.vs = s === 'centrato' ? 100 : s === 'vicino' ? 50 : 0; }
}
const completa = (c) => !!c && (c.liv === 'nessuna' || (c.chi != null && c.dire != null));
// ---- nel caso aperto
let S = null;   // caso aperto: { id, A, leggi, salva }
const mio = () => S && location.hash.startsWith('#/caso/') && S.A.V.caso?.id === S.id;
export function smonta() { S?.oss?.disconnect(); S = null; document.querySelectorAll('#ur-segno,#ur-chiama').forEach((x) => x.remove()); }
if (typeof document !== 'undefined') {
  window.addEventListener('hashchange', () => { if (S && !location.hash.startsWith(`#/caso/${S.id}`)) smonta(); });
  // prima di «Conferma»: senza la decisione sulla comunicazione non si consegna (a tempo scaduto sì)
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('#btn-conferma') || !mio()) return; const c = S.leggi(); if (!c || c.scaduto) return;
    if (completa(c.x.com)) { versoReferto(c.x.com); return; }
    e.stopPropagation(); e.preventDefault(); const el = document.querySelector('#ur-chiama'); el?.classList.add('manca'); el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const m = el?.querySelector('[role=status]'); if (m) m.textContent = T('Prima di consegnare decidi se basta il referto o se devi avvisare qualcuno.', 'Before handing in, decide whether the report is enough or someone must be told.');
  }, true);
}
// il riquadro generale «Comunichi l'esito?» resta nascosto ma si compila: così la risposta segue la strada di sempre
function versoReferto(c) {
  const q = (s) => document.querySelector(s), r = q(`input[name="com-liv"][value="${c.liv}"]`); if (!r) return; r.checked = true;
  if (c.liv !== 'nessuna') { q('#com-a').value = 'richiedente'; q('#com-come').value = 'telefono'; q('#com-testo').value = URGENZE[S.id].dire[c.dire][1]; }
  r.dispatchEvent(new Event('change', { bubbles: true }));
}
export function passi(id, dip) {   // chiamata una volta al secondo: disegna solo se cambia qualcosa
  if (!URGENZE[id]) return; const { A } = dip;
  if (S?.id !== id || !document.querySelector('#ur-segno')) {
    smonta(); S = { id, ...dip }; const s = document.createElement('section'), c = document.createElement('section'); s.id = 'ur-segno'; c.id = 'ur-chiama'; s.className = c.className = 'ur no-tr';
    A.$('#q-domanda').before(s); A.$('#q-com-blocco').before(c); disegnaSegno(); disegnaChiama();
    S.oss = new MutationObserver(nuovoPunto); S.oss.observe(A.$('#q-loc-testo'), { childList: true, characterData: true, subtree: true });
  }
  nuovoPunto();
}
function nuovoPunto() {   // il punto lo mette il visualizzatore (V.punto): qui si salva e si va avanti
  if (!mio()) return; const p = S.A.V.punto, x = S.leggi()?.x; if (!x) return;
  if (p && (x.punto?.x !== p.x || x.punto?.y !== p.y || x.punto?.idx !== p.idx)) { S.salva({ punto: { serie: p.serie, idx: p.idx, x: p.x, y: p.y }, nulla: false }); S.cerca = false; disegnaSegno(); return; }
  const m = document.querySelector('#ur-segno [role=status]'); if (m && S.cerca) { const t = S.A.$('#q-loc-testo').textContent; if (m.textContent !== t) m.textContent = t; }
}
function disegnaSegno() {
  const el = document.querySelector('#ur-segno'), x = S.leggi()?.x || {}, fatto = !!x.punto || !!x.nulla; el.dataset.fatto = fatto ? '1' : '';
  el.innerHTML = `<h3>📍 ${T('1. Segna il reperto principale', '1. Mark the main finding')}</h3>${fatto ? `<p>${x.nulla ? T('Hai detto: nessun reperto da segnare.', 'You said: no finding to mark.') : T(`✓ Segnato sull'immagine ${x.punto.idx + 1}.`, `✓ Marked on image ${x.punto.idx + 1}.`)}</p><p class="riga"><button type="button" class="ghost" data-segna>${T('Cambia', 'Change')}</button></p>`
    : `<p>${T('Prima guarda le immagini, poi leggi le domande. Le domande compaiono dopo il segno.', 'Look at the images first, then read the questions. The questions appear after you mark.')}</p><p class="riga"><button type="button" class="primary" data-segna>${T('Segna sull\'immagine', 'Mark on the image')}</button> <button type="button" class="ghost" data-nulla>${T('Non vedo reperti da segnare', 'I see no finding to mark')}</button></p>`}<p class="muted small" role="status"></p>`;
  el.querySelector('[data-segna]').onclick = () => { S.cerca = true; S.A.$('#btn-punta').click(); setTimeout(nuovoPunto, 50); };
  const n = el.querySelector('[data-nulla]'); if (n) n.onclick = () => { S.salva({ nulla: true, punto: null }); S.cerca = false; S.A.V.puntaAttivo = false; disegnaSegno(); };
}
function disegnaChiama() {
  const el = document.querySelector('#ur-chiama'), u = URGENZE[S.id], c = S.leggi()?.x.com || {}, e = S.A.esc, i = k(), voce = (nome, v, t, si) => `<label class="ur-voce"><input type="radio" name="${nome}" value="${v}"${si ? ' checked' : ''}><span>${e(t)}</span></label>`;
  const lista = (campo, tit) => `<fieldset><legend>${tit}</legend>${mescola(u[campo], S.id + campo).map((n) => voce(`ur-${campo}`, n, campo === 'dire' ? `«${u.dire[n][1 + i]}»` : u.chi[n][1 + i], c[campo] === n)).join('')}</fieldset>`;
  el.innerHTML = `<h3>📞 ${T('2. Devi avvisare qualcuno?', '2. Do you need to tell anyone?')}</h3><fieldset><legend>${T('Quanto può aspettare questo esito?', 'How long can this result wait?')}</legend>${ORD.map((x) => voce('ur-liv', x, LIV[x][i], c.liv === x)).join('')}</fieldset>${c.liv && c.liv !== 'nessuna' ? lista('chi', T('Chi chiami per primo?', 'Who do you call first?')) + lista('dire', T('Che cosa dici?', 'What do you say?')) : ''}<p class="muted small" role="status"></p>`;
  el.onchange = (ev) => { const n = ev.target.name?.slice(3); if (!['liv', 'chi', 'dire'].includes(n)) return; const x = { ...(S.leggi()?.x.com || {}) }; x[n] = n === 'liv' ? ev.target.value : +ev.target.value; if (x.liv === 'nessuna') { delete x.chi; delete x.dire; } S.salva({ com: x }); if (completa(x)) el.classList.remove('manca');
    if (n === 'liv') { disegnaChiama(); document.querySelector(`#ur-chiama [name="ur-liv"][value="${x.liv}"]`)?.focus({ preventScroll: true }); } };
}
// ---- nella lista: richieste da valutare prima dell'esame
const DEC = { approva: ['✓ Approva', '✓ Approve'], cambia: ['⇄ Cambia esame', '⇄ Change exam'], chiama: ['☎ Chiama il collega', '☎ Call the colleague'] };
export function pannelloRichieste(box, { A, leggi, salva }) {
  let el = box.querySelector('#ur-richieste'); if (!el) { el = document.createElement('section'); el.id = 'ur-richieste'; el.className = 'ur no-tr'; box.querySelector('#lista-lavoro').before(el); }
  const f = leggi(), i = k(), fatte = RICHIESTE.filter((x) => f[x.id]).length, e = A.esc;
  el.innerHTML = `<h2>📨 ${T('Richieste da valutare', 'Requests to assess')} <small>${fatte}/${RICHIESTE.length}</small></h2><p class="muted small">${T('Questi esami non sono ancora stati fatti: decidi tu se sono quelli giusti. Quelle che lasci indietro valgono zero.', 'These exams have not been done yet: you decide whether they are the right ones. Any you leave behind count zero.')}</p>
    <ul>${RICHIESTE.map((x) => { const v = f[x.id] ? valutaRichiesta(x.id, f[x.id]) : null; return `<li><span><b>${e(x.esame[i])}</b><small>${e(x.chi[i])}</small></span>${v == null ? `<button type="button" class="ghost" data-ric="${x.id}">${T('Valuta', 'Assess')}</button>` : `<span class="${v === 100 ? 'ok' : v ? 'mezza' : 'ko'}">${v === 100 ? T('✓ giusta', '✓ right') : v ? T('in parte', 'partly') : T('✗ da rivedere', '✗ to review')}</span>`}</li>`; }).join('')}</ul>`;
  el.querySelectorAll('[data-ric]').forEach((b) => { b.onclick = () => apriRichiesta(RICHIESTE.find((x) => x.id === b.dataset.ric), { A, salva: (id, r) => { salva(id, r); pannelloRichieste(box, { A, leggi, salva }); } }); });
}
const fonti = (l, e) => l.map((r) => `<a href="${e(r.u)}" target="_blank" rel="noopener">${e(r.t)}</a>`).join(' · ');
function apriRichiesta(x, { A, salva }) {
  const d = document.createElement('dialog'), i = k(), e = A.esc; d.className = 'ur-dlg no-tr'; document.body.append(d);
  const testa = `<p class="muted small">${T('Richiesta di esame', 'Exam request')} · ${e(x.chi[i])}</p><h2>${e(x.esame[i])}</h2><p>${e(x.notizie[i])}</p>`, chiudi = `<button type="button" class="ghost" data-via>${T('Ci penso dopo', 'Later')}</button>`;
  const via = () => { d.close(); d.remove(); }, lega = () => { d.querySelectorAll('[data-via]').forEach((b) => { b.onclick = via; }); }; d.addEventListener('cancel', (ev) => { ev.preventDefault(); via(); });
  const fine = (r) => { const v = valutaRichiesta(x.id, r), o = r.det != null ? x.det[r.det] : null; salva(x.id, r);
    d.innerHTML = `${testa}<p class="ur-esito ${v === 100 ? 'ok' : v ? 'mezza' : 'ko'}"><b>${v === 100 ? T('✓ Decisione giusta', '✓ Right decision') : v ? T('La strada è giusta, il passo dopo no', 'Right path, wrong next step') : `${T('Era meglio:', 'Better:')} ${DEC[x.d][i].slice(2)}`}</b></p>${o && !o[0] ? `<p>${e(o[3 + i])}</p>` : ''}${v < 100 && x.det ? `<p><b>${T('La scelta migliore:', 'The best choice:')}</b> ${e(x.det.find((y) => y[0] === 1)[1 + i])}.</p>` : ''}<p>${e(x.perche[i])}</p><p class="muted small">${fonti(x.rif, e)}</p><p class="riga"><button type="button" class="primary" data-via>${T('Torna alla lista', 'Back to the list')}</button></p>`; lega(); };
  const passo2 = (dec) => { if (dec !== x.d || !x.det) { fine({ d: dec }); return; }
    d.innerHTML = `${testa}<h3>${dec === 'cambia' ? T('Quale esame proponi?', 'Which exam do you suggest?') : T('Che cosa dici al collega?', 'What do you tell the colleague?')}</h3><div class="ur-scelte">${mescola(x.det, x.id).map((n) => `<button type="button" class="ghost" data-det="${n}">${e(dec === 'chiama' ? `«${x.det[n][1 + i]}»` : x.det[n][1 + i])}</button>`).join('')}</div>`; d.querySelectorAll('[data-det]').forEach((b) => { b.onclick = () => fine({ d: dec, det: +b.dataset.det }); }); };
  d.innerHTML = `${testa}<h3>${T('È l\'esame giusto?', 'Is it the right exam?')}</h3><div class="ur-scelte">${Object.entries(DEC).map(([id, t]) => `<button type="button" class="ghost" data-dec="${id}">${t[i]}</button>`).join('')}</div><p class="riga">${chiudi}</p>`; lega();
  d.querySelectorAll('[data-dec]').forEach((b) => { b.onclick = () => passo2(b.dataset.dec); }); d.showModal();
}
// ---- fine turno: punti, voti e «da ripassare» (turno.js li legge da qui, solo se il modulo è caricato)
const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
Object.assign(PROVA_URGENZE, {
  // solo i casi consegnati: quelli non svolti pesano già sui referti
  voti: (t) => { const l = Object.values(t.urgenze?.casi || {}); return { segno: media(l.filter((x) => x.vs != null).map((x) => x.vs)), comunica: media(l.map((x) => x.v)), richieste: media(RICHIESTE.map((x) => valutaRichiesta(x.id, t.urgenze?.richieste?.[x.id]))) }; },
  ripassa: (t, i, titolo) => [
    ...Object.entries(t.urgenze?.casi || {}).filter(([id, x]) => URGENZE[id] && x.v < 100).map(([id, x]) => { const u = URGENZE[id], c = x.com || {}, male = ['chi', 'dire'].map((y) => u[y][c[y]]).filter((y) => y && y[0] < 1).map((y) => y[3 + i]);
      return { t: `📞 ${titolo(id)}`, g: u.liv === 'nessuna' ? LIV.nessuna[i] : `${LIV[u.liv][i]}. ${u.chi.find((y) => y[0] === 1)[1 + i]}. «${u.dire.find((y) => y[0] === 1)[1 + i]}»`, p: u.liv === 'nessuna' ? u.perche[i] : [!c.liv || c.liv === 'nessuna' ? T('Il solo referto non basta: chi cura potrebbe leggerlo tardi.', 'The report alone is not enough: the treating team may read it late.') : c.liv !== u.liv ? T('L\'urgenza era diversa da quella che hai scelto.', 'The urgency was different from the one you chose.') : '', ...male].filter(Boolean).join(' '), h: RIF_COMUNICA }; }),
    ...Object.entries(t.urgenze?.casi || {}).filter(([, x]) => x.vs != null && x.vs < 100).map(([id, x]) => ({ t: `📍 ${titolo(id)}`, g: T('Riapri il caso e guarda dove si trova il reperto', 'Reopen the case and see where the finding is'), p: { vicino: T('Ci eri vicino, ma il segno non era centrato.', 'You were close, but the mark was not centred.'), mancato: T('Il segno era lontano dal reperto.', 'The mark was far from the finding.'), assente: T('Un reperto c\'era, e non l\'hai segnato.', 'There was a finding, and you did not mark it.') }[x.segno] })),
    ...RICHIESTE.filter((x) => valutaRichiesta(x.id, t.urgenze?.richieste?.[x.id]) < 100).map((x) => ({ t: `📨 ${x.esame[i]} (${x.chi[i]})`, g: `${DEC[x.d][i].slice(2)}${x.det ? `: ${x.det.find((y) => y[0] === 1)[1 + i]}` : ''}`, p: x.perche[i], h: x.rif }))],
  punti: (t) => Math.round(Object.values(t.urgenze?.casi || {}).reduce((s, x) => s + 0.3 * x.v + 0.2 * (x.vs || 0), 0) + RICHIESTE.reduce((s, x) => s + 0.2 * valutaRichiesta(x.id, t.urgenze?.richieste?.[x.id]), 0)),
});
