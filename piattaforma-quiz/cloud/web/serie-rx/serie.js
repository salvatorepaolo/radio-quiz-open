// SPDX-License-Identifier: EUPL-1.2
// «Radiografie in serie» (24/12/2026): 1) serie rapida «frattura sì o no» con correzione subito; 2) «Prima tu, poi l'IA».
// Radiografie e riquadri: GRAZPEDWRI-DX (CC BY 4.0), solo immagini mai usate per addestrare la rete. Le risposte dell'IA sono quelle
// vere della rete «fratture-v1» alla soglia alta. Con l'accesso i risultati si salvano nell'account (/api/io/serie), altrimenti
// restano in questo browser.
import { serieRapida, serieIA, giudica, riassumi, riassumiIA, spiegaAO } from './calcoli.js';
import { risultati, leggiMie } from './mie.js';
const EN = document.documentElement.lang === 'en', L = (it, en) => (EN ? en : it), $ = (q) => document.querySelector(q);
const D = await (await fetch('/serie-rx/dati.json')).json();
let ACC = null;   // risultati dell'account, se c'è un accesso
let S = null, vista = { z: 1, x: 0, y: 0, k: 1 };
const leggi = () => { try { return JSON.parse(localStorage.getItem('serie-rx') || '{}'); } catch { return {}; } };
const salva = (d) => { try { localStorage.setItem('serie-rx', JSON.stringify(d)); } catch { /* spazio non disponibile */ } };
const pagina = (id) => { for (const x of ['inizio', 'lettura', 'fine']) $('#' + x).hidden = x !== id; scrollTo(0, 0); };
const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '—');
const el = (tag, attr = {}, ...figli) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } e.append(...figli.filter((f) => f != null)); return e; };
const chi = (x) => { const n = Math.floor(x.e); return [EN ? `${x.s === 'F' ? 'Girl' : 'Boy'}, ${n < 1 ? 'under 1 year' : n + (n === 1 ? ' year' : ' years')}` : `${x.s === 'F' ? 'Femmina' : 'Maschio'}, ${n < 1 ? 'meno di 1 anno' : n + (n === 1 ? ' anno' : ' anni')}`, x.l === 'L' ? L('polso sinistro', 'left wrist') : L('polso destro', 'right wrist'), { 1: L('proiezione frontale', 'frontal view'), 2: L('proiezione laterale', 'lateral view'), 3: L('proiezione obliqua', 'oblique view') }[x.p]].filter(Boolean).join(' · '); };

function storico() {
  const d = leggi(), r = []; if (d.a?.n) r.push(L(`Serie rapida: ${d.a.serie} ${d.a.serie === 1 ? 'serie' : 'serie'}, ${d.a.n} radiografie. Fratture trovate ${pct(d.a.vp, d.a.f)}, normali riconosciute ${pct(d.a.vn, d.a.n - d.a.f)}.`, `Quick series: ${d.a.serie} series, ${d.a.n} radiographs. Fractures found ${pct(d.a.vp, d.a.f)}, normals recognised ${pct(d.a.vn, d.a.n - d.a.f)}.`));
  if (d.b?.n) r.push(L(`Prima tu, poi l'IA: ${d.b.n} radiografie. L'IA ti ha aiutato ${d.b.aiuti} volte e ingannato ${d.b.inganni}.`, `You first, then the AI: ${d.b.n} radiographs. The AI helped you ${d.b.aiuti} times and misled you ${d.b.inganni}.`));
  const out = [];
  if (ACC) out.push(el('h2', {}, L('I tuoi risultati', 'Your results')), ...(ACC.a || ACC.b ? [...risultati(ACC, EN), el('p', { class: 'dim' }, L('Salvati nel tuo account: li vedi solo tu, anche in ', 'Saved in your account: only you see them, also in '), el('a', { href: EN ? '/?lang=en#/mie-statistiche' : '/#/mie-statistiche' }, L('«Le mie statistiche»', '“My statistics”')), '.'), el('button', { id: 'svuota', onclick: svuota }, L('Cancella i risultati', 'Clear results'))] : [el('p', { class: 'dim' }, L('Sei nel tuo account: alla fine di ogni serie il risultato si salva lì, e lo vedi solo tu.', 'You are signed in: at the end of each series the result is saved in your account, and only you see it.'))]));
  if (r.length) out.push(el('h2', { style: 'margin-top:18px' }, ACC ? L('Prima, in questo browser', 'Earlier, in this browser') : L('I tuoi risultati in questo browser', 'Your results in this browser')), ...r.map((t) => el('p', {}, t)), el('button', { onclick: () => { salva({}); storico(); } }, L('Cancella i risultati', 'Clear results')));
  if (!ACC) out.push(el('p', { class: 'dim', style: 'margin-top:12px' }, el('a', { href: EN ? '/?lang=en' : '/' }, L('Entra nel tuo account', 'Sign in')), L(' prima di cominciare per conservare i risultati e vedere come migliori.', ' before you start to keep your results and see how you improve.')));
  $('#storico').replaceChildren(...out);
}
const manda = async (corpo) => { const r = await fetch('/api/io/serie', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error(r.status); return r.json(); };
// due tocchi: la cancellazione non si può annullare
async function svuota(e) {
  const b = e.currentTarget; if (!b.dataset.sicuro) { b.dataset.sicuro = 1; b.textContent = L('Tocca ancora: cancella tutto dall’account', 'Tap again: delete everything from the account'); return; }
  try { ACC = await manda({ azione: 'cancella' }); storico(); } catch { b.textContent = L('Non riuscito: riprova', 'Failed: try again'); delete b.dataset.sicuro; }
}
function comincia(modo) {
  const v = [...new Set([...(leggi().visti || []), ...(ACC?.visti || [])])]; S = { modo, i: 0, lista: modo === 'a' ? serieRapida(D.A, v) : serieIA(D.B, v), dati: [] }; pagina('lettura'); mostra();
}
function mostra() {
  const x = S.lista[S.i]; S.seg = null; S.fase = 'prima'; S.prima = null;
  $('#conta').textContent = L(`Radiografia ${S.i + 1} di ${S.lista.length}`, `Radiograph ${S.i + 1} of ${S.lista.length}`); $('#avanza').style.width = 100 * S.i / S.lista.length + '%'; $('#chi').textContent = chi(x);
  carica(x); domanda(); if (S.i) $('#conta').scrollIntoView({ block: 'nearest' }); const y = S.lista[S.i + 1]; if (y) new Image().src = `/serie-rx/img/${y.f}.webp`;
}
function carica(x) {
  const p = $('#piano'); p.replaceChildren(el('img', { src: `/serie-rx/img/${x.f}.webp`, alt: L('Radiografia del polso', 'Wrist radiograph'), draggable: 'false' })); p.style.width = x.w + 'px'; p.style.height = x.h + 'px'; S.x = x; adatta();
}
function adatta() { const r = $('#lastra').getBoundingClientRect(), x = S.x; vista.k = Math.min(r.width / x.w, r.height / x.h); vista.z = 1; vista.x = (r.width - x.w * vista.k) / 2; vista.y = (r.height - x.h * vista.k) / 2; applica(); }
function applica() {
  const r = $('#lastra').getBoundingClientRect(), w = S.x.w * vista.k * vista.z, h = S.x.h * vista.k * vista.z, lim = (v, a, b) => (b <= a ? (a - b) / 2 : Math.min(0, Math.max(a - b, v)));
  vista.x = lim(vista.x, r.width, w); vista.y = lim(vista.y, r.height, h); $('#piano').style.transform = `translate(${vista.x}px,${vista.y}px) scale(${vista.k * vista.z})`;
  for (const s of document.querySelectorAll('.seg')) s.style.transform = `scale(${1 / (vista.k * vista.z)})`; for (const s of document.querySelectorAll('.riq')) s.style.borderWidth = 2 / (vista.k * vista.z) + 'px';
}
function zoom(f, cx, cy) { const r = $('#lastra').getBoundingClientRect(); cx ??= r.width / 2; cy ??= r.height / 2; const z = Math.min(6, Math.max(1, vista.z * f)), q = z / vista.z; vista.x = cx - (cx - vista.x) * q; vista.y = cy - (cy - vista.y) * q; vista.z = z; applica(); }
const riquadro = (b, cl = '') => { const e = el('div', { class: 'riq ' + cl }); e.style.cssText = `left:${b[0] * 100}%;top:${b[1] * 100}%;width:${(b[2] - b[0]) * 100}%;height:${(b[3] - b[1]) * 100}%`; $('#piano').append(e); applica(); };
function segna(p) { S.seg = p; document.querySelector('.seg')?.remove(); if (p) { const e = el('div', { class: 'seg' }); e.style.left = p[0] * 100 + '%'; e.style.top = p[1] * 100 + '%'; $('#piano').append(e); applica(); } const b = $('#qui'); if (b) { b.disabled = !p; b.textContent = p ? L('Conferma: frattura qui', 'Confirm: fracture here') : L('Frattura: tocca il punto', 'Fracture: tap the spot'); b.classList.toggle('si', !!p); } }
const pannello = (...f) => $('#pannello').replaceChildren(...f);
function domanda() {
  pannello(el('h2', {}, L('C’è una frattura?', 'Is there a fracture?')), el('div', { class: 'azioni' }, el('button', { id: 'qui', disabled: '', onclick: () => rispondi(S.seg) }, L('Frattura: tocca il punto', 'Fracture: tap the spot')), el('button', { id: 'niente', onclick: () => rispondi(null) }, L('Nessuna frattura', 'No fracture'))),
    el('p', { class: 'dim', style: 'margin-top:12px' }, L('Se ce n’è più di una, basta segnarne una.', 'If there is more than one, marking one is enough.')));
}
function rispondi(p) {
  if (S.modo === 'a') { correggi(p); return; }
  if (S.fase === 'prima') { S.prima = p; S.fase = 'ia'; for (const b of S.x.ia) riquadro(b, 'ia');
    const n = S.x.ia.length; pannello(el('h2', {}, n ? L(`L’IA segna ${n === 1 ? 'una zona sospetta' : n + ' zone sospette'}`, `The AI marks ${n === 1 ? 'one suspicious area' : n + ' suspicious areas'}`) : L('L’IA non segna nulla', 'The AI marks nothing')), el('p', {}, L('Tu avevi detto: ', 'You said: ') + (p ? L('frattura, nel punto giallo.', 'fracture, at the yellow spot.') : L('nessuna frattura.', 'no fracture.'))),
      el('div', { class: 'azioni' }, el('button', { class: 'si', id: 'tengo', onclick: () => correggi(S.prima) }, L('Tengo la mia risposta', 'Keep my answer')), p ? el('button', { id: 'niente', onclick: () => correggi(null) }, L('Cambio: nessuna frattura', 'Change: no fracture')) : null, el('button', { id: 'cambia', onclick: () => { S.fase = 'cambio'; segna(null); pannello(el('h2', {}, L('Tocca il punto della frattura', 'Tap the fracture')), el('div', { class: 'azioni' }, el('button', { id: 'qui', disabled: '', onclick: () => correggi(S.seg) }, ''), el('button', { onclick: () => correggi(S.prima) }, L('Torno alla prima risposta', 'Back to my first answer')))); segna(null); } }, p ? L('Cambio: frattura in un altro punto', 'Change: fracture elsewhere') : L('Cambio: c’è una frattura', 'Change: there is a fracture')))); return; }
}
function correggi(p) {
  const x = S.x, g = giudica(x, p), r = { x, p, g }; if (S.modo === 'b') { r.g0 = giudica(x, S.prima); r.p0 = S.prima; } S.dati.push(r); S.fase = 'esito'; segna(p); for (const b of x.b) riquadro(b);
  const testi = { vp: [1, L('Giusto: la frattura è lì.', 'Correct: the fracture is there.')], vn: [1, L('Giusto: nessuna frattura annotata.', 'Correct: no fracture annotated.')], fp: [0, L('Qui non c’è una frattura annotata.', 'No fracture is annotated here.')], fn: [0, L('C’era una frattura: guarda il riquadro verde.', 'There was a fracture: see the green box.')], altrove: [0, L('La frattura c’è, ma in un altro punto.', 'There is a fracture, but elsewhere.')] }[g];
  const out = [el('p', { class: 'esito', role: 'status' }, el('b', { class: testi[0] ? 'ok' : 'ko', style: 'font-size:20px' }, testi[1]))];
  if (x.b.length) out.push(el('p', {}, L('Nell’esame: ', 'In this exam: ') + x.ao.map((a) => spiegaAO(a, EN)).join('; ') + '.')); else out.push(el('p', {}, g === 'fp' ? L('Confronta con la fisi: è una linea scura regolare tra due margini netti, presente in ogni osso che cresce. Una frattura interrompe o piega la corticale.', 'Compare with the growth plate: a regular dark line between two sharp margins, present in every growing bone. A fracture breaks or bends the cortex.') : L('Corticale continua e fisi regolare.', 'Continuous cortex and regular growth plate.')));
  if (S.modo === 'b') { const ok = x.k === 'VP' || x.k === 'VN', a = giudica.giusto(r.g0), b = giudica.giusto(g);
    out.push(el('p', {}, L(ok ? 'L’IA aveva ragione.' : x.k === 'FP' ? 'L’IA ha sbagliato: ha segnato un osso normale.' : 'L’IA ha sbagliato: non ha visto la frattura.', ok ? 'The AI was right.' : x.k === 'FP' ? 'The AI was wrong: it marked a normal bone.' : 'The AI was wrong: it missed the fracture.') + ' ' + (!a && b ? L('Cambiare idea ti ha aiutato.', 'Changing your mind helped.') : a && !b ? L('Cambiare idea ti ha ingannato.', 'Changing your mind misled you.') : a && !ok ? L('Hai fatto bene a non seguirla.', 'You were right not to follow it.') : ''))); }
  out.push(el('p', { class: 'leg' }, x.b.length ? el('span', {}, L('frattura', 'fracture')) : null, S.modo === 'b' && x.ia.length ? el('span', { class: 'i' }, L('IA', 'AI')) : null, p ? el('span', { class: 't' }, L('tu', 'you')) : null));
  const ultima = S.i === S.lista.length - 1, a = el('button', { class: 'si', id: 'avanti', onclick: () => { if (ultima) fine(); else { S.i++; mostra(); } } }, ultima ? L('Vedi il risultato', 'See the result') : L('Avanti', 'Next')); out.push(el('div', { class: 'azioni' }, a)); pannello(...out); a.focus({ preventScroll: true }); $('#avanza').style.width = 100 * (S.i + 1) / S.lista.length + '%';
}
function fine() {
  const d = leggi(), r = riassumi(S.dati), n = el('div', { class: 'num' }), num = (v, t) => n.append(el('div', {}, el('b', {}, v), t)), f = []; d.visti = [...new Set([...(d.visti || []), ...S.dati.map((q) => q.x.f)])].slice(-150);
  if (S.modo === 'a') {
    const a = d.a || { serie: 0, n: 0, f: 0, vp: 0, vn: 0 }; d.a = { serie: a.serie + 1, n: a.n + r.n, f: a.f + r.f, vp: a.vp + r.vp, vn: a.vn + r.vn };
    num(`${r.vp} / ${r.f}`, L('fratture trovate nel punto giusto (sensibilità)', 'fractures found in the right place (sensitivity)')); num(`${r.vn} / ${r.n - r.f}`, L('radiografie normali riconosciute (specificità)', 'normal radiographs recognised (specificity)')); num(String(r.altrove), L('fratture viste, ma indicate in un altro punto', 'fractures seen but marked elsewhere'));
    f.push(el('h1', {}, L(`${r.vp + r.vn} giuste su ${r.n}`, `${r.vp + r.vn} correct out of ${r.n}`)), n, el('p', {}, r.f - r.vp > r.n - r.f - r.vn ? L('Ti sfuggono più fratture di quante ne vedi in più: rallenta e segui tutta la corticale.', 'You miss more fractures than you over-call: slow down and trace the whole cortex.') : r.n - r.f - r.vn > r.f - r.vp ? L('Vedi più fratture di quante ce ne siano: confronta con la fisi e con l’altro osso.', 'You over-call more than you miss: compare with the growth plate and the other bone.') : L('Errori in equilibrio tra fratture mancate e viste in più.', 'Your errors are balanced between missed and over-called fractures.')));
  } else {
    const q = riassumiIA(S.dati), b = d.b || { n: 0, aiuti: 0, inganni: 0 }; d.b = { n: b.n + q.n, aiuti: b.aiuti + q.aiuti, inganni: b.inganni + q.inganni };
    num(String(q.aiuti), L('volte in cui l’IA ti ha aiutato: da sbagliata a giusta', 'times the AI helped: from wrong to right')); num(String(q.inganni), L('volte in cui l’IA ti ha ingannato: da giusta a sbagliata', 'times the AI misled you: from right to wrong')); num(`${q.prima} → ${q.dopo}`, L(`risposte giuste su ${q.n}, prima e dopo l’IA`, `correct answers out of ${q.n}, before and after the AI`)); num(`${q.resisti} / ${q.iaSbaglia}`, L('errori dell’IA che non ti hanno trascinato', 'AI errors that did not drag you along'));
    f.push(el('h1', {}, q.inganni ? L('L’IA ti ha ingannato almeno una volta', 'The AI misled you at least once') : q.aiuti ? L('L’IA ti ha aiutato senza ingannarti', 'The AI helped without misleading you') : L('L’IA non ha cambiato il tuo risultato', 'The AI did not change your result')), n, el('p', {}, L(`In questa serie l’IA ha sbagliato ${q.iaSbaglia} volte su ${q.n}: molto più del normale, apposta.`, `In this series the AI was wrong ${q.iaSbaglia} times out of ${q.n}: far more than usual, on purpose.`)));
  }
  // con l'accesso il risultato va nell'account; se non ci riesce resta qui, e lo si dice
  const dove = el('p', { id: 'dove', role: 'status' }), qui = () => salva(d); f.push(dove);
  if (ACC) { dove.textContent = L('Salvo nel tuo account…', 'Saving to your account…');
    manda({ modo: S.modo, risposte: S.dati.map((q) => (S.modo === 'a' ? { f: q.x.f, g: q.g } : { f: q.x.f, g: q.g, g0: q.g0, ia: q.x.k })) }).then((x) => { ACC = x; dove.textContent = L('Salvato nel tuo account: lo vedi solo tu.', 'Saved in your account: only you see it.'); })
      .catch(() => { qui(); dove.textContent = L('Non è stato possibile salvare nel tuo account: il risultato resta in questo browser.', 'It could not be saved in your account: the result stays in this browser.'); });
  } else { qui(); dove.textContent = L('Il risultato resta solo in questo browser: non hai fatto l’accesso.', 'The result stays only in this browser: you are not signed in.'); }
  f.push(el('p', { class: 'dim' }, L(`Con ${r.n} radiografie questi numeri oscillano molto: contano di più dopo parecchie serie.`, `With ${r.n} radiographs these figures vary a lot: they mean more after many series.`)));
  const e = S.dati.filter((q) => !giudica.giusto(q.g)); if (e.length) f.push(el('h2', {}, L('Rivedi gli errori', 'Review your errors')), el('div', { class: 'err' }, ...e.map((q, i) => el('button', { onclick: () => rivedi(q), 'aria-label': L(`Rivedi l’errore ${i + 1}`, `Review error ${i + 1}`) }, el('img', { src: `/serie-rx/img/${q.x.f}.webp`, alt: '' })))));
  f.push(el('div', { class: 'strum' }, el('button', { class: 'si', onclick: () => comincia(S.modo) }, L('Un’altra serie', 'Another series')), el('button', { onclick: torna }, L('Torna all’inizio', 'Back to start')))); $('#fine').replaceChildren(...f); pagina('fine');
}
function rivedi(q) {
  pagina('lettura'); $('#conta').textContent = L('Rivedi l’errore', 'Review the error'); $('#chi').textContent = chi(q.x); carica(q.x); segna(q.p); for (const b of q.x.b) riquadro(b); if (S.modo === 'b') for (const b of q.x.ia) riquadro(b, 'ia');
  pannello(el('p', {}, q.x.b.length ? L('Nell’esame: ', 'In this exam: ') + q.x.ao.map((a) => spiegaAO(a, EN)).join('; ') + '.' : L('Nessuna frattura annotata.', 'No fracture annotated.')), el('p', { class: 'leg' }, q.x.b.length ? el('span', {}, L('frattura', 'fracture')) : null, S.modo === 'b' && q.x.ia.length ? el('span', { class: 'i' }, L('IA', 'AI')) : null, q.p ? el('span', { class: 't' }, L('tu', 'you')) : null), el('div', { class: 'azioni' }, el('button', { class: 'si', onclick: () => pagina('fine') }, L('Torna al risultato', 'Back to the result')))); S.fase = 'rivedi';
}
function torna() { storico(); pagina('inizio'); }
// tocco = segna; trascinamento = sposta (se ingrandita); due dita o rotella = ingrandisci
{ const l = $('#lastra'), dita = new Map(); let mosso = 0, dist = 0;
  const qui = (e) => { const r = l.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  l.onpointerdown = (e) => { l.setPointerCapture(e.pointerId); dita.set(e.pointerId, qui(e)); if (dita.size === 1) mosso = 0; else { const [a, b] = [...dita.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); mosso = 99; } };
  l.onpointermove = (e) => { const a = dita.get(e.pointerId); if (!a) return; const b = qui(e); if (dita.size === 1) { mosso += Math.hypot(b[0] - a[0], b[1] - a[1]); if (mosso > 6) { vista.x += b[0] - a[0]; vista.y += b[1] - a[1]; applica(); } } dita.set(e.pointerId, b); if (dita.size === 2) { const [p, q] = [...dita.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist) zoom(d / dist, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); dist = d; } };
  l.onpointerup = (e) => { const a = qui(e), solo = dita.size === 1; dita.delete(e.pointerId); if (!solo || mosso > 6 || !(S.fase === 'prima' || S.fase === 'cambio')) return; const k = vista.k * vista.z, p = [(a[0] - vista.x) / k / S.x.w, (a[1] - vista.y) / k / S.x.h]; if (p.every((v) => v >= 0 && v <= 1)) segna(p); }; l.onpointercancel = (e) => dita.delete(e.pointerId);
  l.addEventListener('wheel', (e) => { e.preventDefault(); const p = qui(e); zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, ...p); }, { passive: false }); }
$('#piu').onclick = () => zoom(1.5); $('#meno').onclick = () => zoom(1 / 1.5); $('#inverti').onclick = (e) => { const s = $('#lastra').classList.toggle('inv'); e.currentTarget.setAttribute('aria-pressed', s); }; $('#esci').onclick = torna; addEventListener('resize', () => { if (S?.x && !$('#lettura').hidden) adatta(); });
$('#via-a').onclick = () => comincia('a'); $('#via-b').onclick = () => comincia('b'); for (const b of ['#via-a', '#via-b']) $(b).disabled = false; storico(); leggiMie().then((x) => { ACC = x; if (x) storico(); });
export const _stato = () => S;   // prove automatiche
