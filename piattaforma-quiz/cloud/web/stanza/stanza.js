// SPDX-License-Identifier: EUPL-1.2
// «Il referto perduto» (24/12/2026): a sinistra il visualizzatore del sito (stessa pagina dei casi, ?incorpora=vista), a destra gli enigmi.
import { ENIGMI, CODICE, controlla } from './enigmi.js';
const EN = document.documentElement.lang === 'en', L = (it, en) => (EN ? en : it), $ = (q) => document.querySelector(q), N = ENIGMI.length;
const el = (tag, attr = {}, ...f) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } e.append(...f.filter((x) => x != null)); return e; };
const leggi = () => { try { return JSON.parse(localStorage.getItem('stanza-1') || '{}'); } catch { return {}; } }, salva = () => { try { localStorage.setItem('stanza-1', JSON.stringify(S)); } catch { /* resta in memoria */ } };
let S = { fatti: [], aiuti: [], ...leggi() }, ora = -1;
const pagina = (id) => { for (const x of ['inizio', 'gioco', 'fine']) $('#' + x).hidden = x !== id; document.body.classList.toggle('gioca', id === 'gioco'); scrollTo(0, 0); };
const visore = () => $('#visore');
function apriCaso(i) {
  const u = `/?incorpora=vista${EN ? '&lang=en' : ''}#/caso/${ENIGMI[i].caso}`, v = visore();
  if (!v.src) { v.src = u; return; }
  try { v.contentWindow.location.hash = `#/caso/${ENIGMI[i].caso}`; } catch { v.src = u; }
}
// numero dell'immagine mostrata nel riquadro attivo, letto dal cursore del visualizzatore (stessa origine)
function immagine() { try { const c = visore().contentDocument.querySelector('#slider'); return { n: +c.value + 1, totale: +c.max + 1 }; } catch { return { n: NaN, totale: 0 }; } }
function serratura() { $('#cifre').replaceChildren(...ENIGMI.map((e, i) => { const t = e[EN ? 'en' : 'it'], ok = S.fatti.includes(i); return el('button', { class: 'cifra' + (ok ? ' ok' : '') + (i === ora ? ' ora' : ''), onclick: () => mostra(i), 'aria-label': `${t.zona}: ${ok ? e.cifra : L('chiuso', 'locked')}` }, el('b', {}, ok ? String(e.cifra) : '?'), t.zona); }), el('button', { class: 'cifra referto' + (ora === N ? ' ora' : ''), onclick: () => mostra(N), disabled: S.fatti.length < N ? '' : null }, el('b', {}, '🔒'), L('Referto', 'Report'))); const p = $('.referto'); if (S.fatti.length >= N) p.disabled = false; }
function mostra(i) {
  ora = i; serratura(); scrollTo(0, 0); const box = $('#enigma'); if (i === N) { porta(box); return; }
  const e = ENIGMI[i], t = e[EN ? 'en' : 'it'], esito = el('p', { id: 'esito', role: 'status' }), fatto = S.fatti.includes(i); apriCaso(i);
  const prova = (r) => { const k = controlla(e, r); if (k === 'ok') { S.fatti = [...new Set([...S.fatti, i])]; salva(); mostra(i); return; } esito.textContent = k === 'vuoto' ? L('Scrivi il numero che leggi nel visualizzatore.', 'Type the number you read in the viewer.') : t[k]; };
  let risposta;
  if (fatto) risposta = el('div', { class: 'vinto' }, el('p', {}, el('b', {}, L(`Aperto. La cifra è ${e.cifra}.`, `Open. The digit is ${e.cifra}.`))), el('p', {}, t.perla), el('button', { class: 'si', id: 'avanti', onclick: () => { const q = ENIGMI.findIndex((_, j) => !S.fatti.includes(j)); mostra(q < 0 ? N : q); } }, S.fatti.length < N ? L('Prossimo enigma', 'Next puzzle') : L('Apri il referto', 'Open the report')));
  else if (e.tipo === 'scelta') risposta = el('div', { class: 'azioni' }, ...t.opzioni.map((o, j) => el('button', { onclick: () => prova(j) }, o)));
  else if (e.tipo === 'immagine') risposta = el('div', { class: 'azioni' }, el('button', { class: 'si', id: 'questa', onclick: () => prova(immagine()) }, L('È questa immagine', 'It is this image')));
  else { const inp = el('input', { id: 'numero', inputmode: 'decimal', autocomplete: 'off', 'aria-label': t.chiede }); risposta = el('form', { class: 'riga', onsubmit: (ev) => { ev.preventDefault(); prova(inp.value); } }, inp, el('span', {}, e.unita), el('button', { class: 'si', id: 'prova' }, L('Prova', 'Try'))); }
  const aiuto = el('p', { class: 'aiuto', hidden: '' }, t.aiuto), bA = el('button', { class: 'piano', id: 'aiuto', onclick: () => { aiuto.hidden = false; bA.hidden = true; if (!S.aiuti.includes(i)) { S.aiuti.push(i); salva(); } } }, L('Mi serve un indizio', 'I need a hint')); if (S.aiuti.includes(i)) { aiuto.hidden = false; bA.hidden = true; }
  box.replaceChildren(el('p', { class: 'stru' }, t.strumento), el('h2', {}, t.tit), el('p', {}, t.storia), ...(fatto ? [] : [el('ol', {}, ...t.fai.map((x) => el('li', {}, x))), el('p', { class: 'dito' }, L('Dal telefono: fai scorrere di lato la barra sopra le immagini per trovare tutti gli strumenti.', 'On a phone: swipe the bar above the images sideways to find all the tools.')), el('p', { class: 'chiede' }, t.chiede)]), risposta, esito, ...(fatto ? [] : [bA, aiuto]));
  if (fatto) $('#avanti').focus({ preventScroll: true });
}
function porta(box) {
  const inp = el('input', { id: 'codice', inputmode: 'numeric', maxlength: '4', autocomplete: 'off', 'aria-label': L('Codice di 4 cifre', '4-digit code') }), esito = el('p', { id: 'esito', role: 'status' });
  box.replaceChildren(el('p', { class: 'stru' }, L('Ultimo enigma', 'Last puzzle')), el('h2', {}, L('Il codice del referto', 'The report code')), el('p', {}, L('Hai quattro cifre, ma sono in disordine. Accanto al codice c’è scritto: «Si legge come il paziente, dalla testa ai piedi».', 'You have four digits, but out of order. A note by the code says: “Read it like the patient, from head to foot”.')),
    el('form', { class: 'riga', onsubmit: (ev) => { ev.preventDefault(); if (inp.value.replace(/\D/g, '') === CODICE) { S.fine = 1; salva(); fine(); } else esito.textContent = L('Il referto resta bloccato. Metti in ordine i quattro distretti.', 'The report stays locked. Put the four body regions in order.'); } }, inp, el('button', { class: 'si', id: 'apri' }, L('Apri', 'Open'))), esito); inp.focus({ preventScroll: true });
}
function fine() {
  const senza = N - S.aiuti.length, testo = L(`Ho risolto «Il referto perduto», il gioco di radiologia di radio-quiz.it: ${senza} enigmi su ${N} senza indizi, su esami veri. Provaci:`, `I solved “The lost report”, the radiology game on radio-quiz.it: ${senza} of ${N} puzzles without hints, on real exams. Try it:`), url = 'https://radio-quiz.it/referto-perduto' + (EN ? '.en' : '') + '.html';
  $('#fine-testo').textContent = L(`Quattro pazienti, quattro strumenti del visualizzatore. Enigmi risolti senza indizi: ${senza} su ${N}.`, `Four patients, four viewer tools. Puzzles solved without hints: ${senza} of ${N}.`);
  $('#referto').replaceChildren(...[...ENIGMI].sort((a, b) => CODICE.indexOf(a.cifra) - CODICE.indexOf(b.cifra)).flatMap((e) => { const t = e[EN ? 'en' : 'it']; return [el('dt', {}, t.zona), el('dd', {}, t.riga)]; }));
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(testo + ' ' + url); pagina('fine');
}
$('#entra').onclick = () => { pagina('gioco'); const q = ENIGMI.findIndex((_, j) => !S.fatti.includes(j)); mostra(q < 0 ? N : q); };
$('#ancora').onclick = () => { S = { fatti: [], aiuti: [] }; salva(); pagina('gioco'); mostra(0); };
$('#entra').disabled = false; if (S.fatti.length) $('#entra').textContent = L('Riprendi da dove eri', 'Pick up where you left off');
