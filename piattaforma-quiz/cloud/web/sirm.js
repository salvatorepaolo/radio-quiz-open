// Casi SIRM (17/12/2026) — PROTOTIPO, solo per l'amministratore, sezione non pubblica: nessun caso esce davvero.
// Calendario del «caso della settimana SIRM»: casi scelti, sezione SIRM che li fornisce, data e ora di uscita (ora di Roma;
// soluzione: no, si vede subito dopo la risposta come in tutti i casi), note. Esportazione in una cartella (radio-quiz-sirm.json + i pacchetti dei casi degli autori,
// con pacchetti.js) e reimportazione, anche in un'altra installazione. Regole e controlli sul server: api/sirm.mjs.
// Niente import './app.js': le funzioni della pagina arrivano con collega().
import { EN } from './i18n.js';
let A = null, P = null;
export const collega = (ponte, pacchetti) => { A = ponte; P = pacchetti; };
const L = (it, en) => (EN ? en : it);
const esc = (s) => A.esc(s);
export const CALENDARIO = 'radio-quiz-sirm.json';
let S = null;   // { dati: risposta del server, voci: copia di lavoro, mod: modifiche non salvate, corpo }

// ---- date «ingenue» YYYY-MM-DDTHH:MM in ora di Roma (come i campi datetime-local): conti fatti in UTC, senza fusi
export const piuGiorni = (s, g) => { const [a, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + g)).toISOString().slice(0, 10) + s.slice(10); };
const giornoSett = (s) => new Date(s.slice(0, 10) + 'T00:00:00Z').getUTCDay();
const GIORNI = () => (EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab']);
const leggibile = (s) => (s ? `${GIORNI()[giornoSett(s)]} ${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}` : '');
export function statoVoce(v, adesso) {
  if (!v.uscita) return 'da-programmare';
  return adesso < v.uscita ? 'programmato' : 'uscito';
}
const STATI = () => ({ 'da-programmare': ['⏳', L('Da programmare', 'To schedule')], programmato: ['🗓', L('Programmato', 'Scheduled')],
  uscito: ['📣', L('Uscito (simulato)', 'Released (simulated)')] });
// date proposte: ai casi senza uscita, una settimana dopo l'altra, nel giorno e all'ora scelti
export function proponiDate(voci, adesso, { giorno = 1, ora = '09:00' } = {}) {
  const fissate = voci.filter((v) => v.uscita).map((v) => v.uscita).sort();
  const base = fissate.length ? fissate.at(-1).slice(0, 10) : adesso.slice(0, 10);
  let d = piuGiorni(base + 'T00:00', ((giorno - giornoSett(base) + 7) % 7) || 7).slice(0, 10);
  return voci.map((v) => {
    if (v.uscita) return v;
    const uscita = `${d}T${ora}`; d = piuGiorni(uscita, 7).slice(0, 10);
    return { ...v, uscita };
  });
}
const pulisci = (v) => ({ id: v.id, sezione: v.sezione || '', uscita: v.uscita || '', note: v.note || '' });
const ordina = (l) => [...l].sort((a, b) => (a.uscita || '9999').localeCompare(b.uscita || '9999') || a.id.localeCompare(b.id));

async function carica(dati) {
  S.dati = dati || await A.getJSON('/api/sirm');
  S.voci = S.dati.voci.map(pulisci); S.mod = false;
  S.cat = new Map(S.dati.catalogo.map((c) => [c.id, c]));
}
async function salva() {
  const r = await A.postJSON('/api/sirm', { voci: S.voci.map(pulisci) });
  await carica(r); disegna(); stato(`✓ ${L('Calendario salvato', 'Calendar saved')} (${S.voci.length} ${L('casi', 'cases')}).`, 'ok');
}
function stato(t, cl = '') { const el = S.corpo.querySelector('#sirm-stato'); if (el) { el.innerHTML = t; el.className = 'small ' + cl; } }

export async function apri(corpo) {
  S = { corpo };
  corpo.innerHTML = `<p class="muted">${L('Caricamento…', 'Loading…')}</p>`;
  await carica();
  disegna();
}

function riga(v, i) {
  const c = S.cat.get(v.id), st = statoVoce(v, S.dati.adesso), [ic, nome] = STATI()[st];
  const etichette = [!c ? `<span class="sirm-tag sirm-ko">${L('manca in questa installazione', 'missing in this installation')}</span>` : '',
    c?.bozza ? `<span class="sirm-tag">${L('bozza o nascosto', 'draft or hidden')}</span>` : '',
    c?.archivio ? `<span class="sirm-tag">${L('archivio pubblico', 'public archive')}: ${esc(c.archivio)}</span>` : '',
    c?.sirm ? `<span class="sirm-tag sirm-ok">${L('caso SIRM: solo in questa sezione', 'SIRM case: only in this section')}</span>` : '',
    c?.esportabile ? `<span class="sirm-tag sirm-ok">${L('caso di un autore: si esporta', 'author case: exported')}</span>` : ''].join(' ');
  return `<tr data-i="${i}" class="sirm-${st}">
    <td class="sirm-n">${i + 1}</td>
    <td><input type="datetime-local" data-k="uscita" value="${esc(v.uscita)}" aria-label="${L('Uscita', 'Release')}"><div class="small muted">${esc(leggibile(v.uscita))}</div></td>
    <td><b>${esc(c?.titolo || v.id)}</b><div class="small muted">${esc(v.id)}${c ? ` · ${esc([c.modalita, c.distretto].filter(Boolean).join(' · '))}` : ''}</div><div>${etichette}</div></td>
    <td><input type="text" list="sirm-sezioni" data-k="sezione" value="${esc(v.sezione)}" title="${esc(v.sezione)}" maxlength="80" placeholder="${L('Sezione di studio', 'Study section')}">${String(v.sezione || '').length > 22 ? `<div class="small muted">${esc(v.sezione)}</div>` : ''}</td>
    <td><textarea data-k="note" rows="${Math.min(9, Math.max(3, Math.ceil(String(v.note || '').length / 34) + 1))}" maxlength="500" placeholder="${L('Note (referente, revisore…)', 'Notes (contact, reviewer…)')}">${esc(v.note)}</textarea></td>
    <td class="sirm-st"><div title="${L('Solo informativo: il prototipo non pubblica nulla', 'For information only: the prototype publishes nothing')}">${ic} ${nome}</div>
    <div class="sirm-az">${c ? `<a href="#/anteprima/${encodeURIComponent(v.id)}" title="${L('Anteprima: il caso come lo vede uno studente online', 'Preview: the case as a student sees it online')}">▶ ${L('Anteprima', 'Preview')}</a> <a href="#/caso/${encodeURIComponent(v.id)}" title="${L('Apri il caso', 'Open the case')}">👁</a> <a href="#/editor/${encodeURIComponent(v.id)}" title="${L('Modifica il caso', 'Edit the case')}">✏️</a>` : ''}
      <button type="button" class="link" data-togli="${i}" title="${L('Togli dal calendario', 'Remove from the calendar')}">🗑</button></div></td></tr>`;
}

function disegna() {
  const d = S.dati, v = S.voci, presenti = new Set(v.map((x) => x.id));
  const date = v.filter((x) => x.uscita).map((x) => x.uscita).sort();
  const riepilogo = v.length ? L(`${v.length} casi · ${v.filter((x) => !x.uscita).length} da programmare${date.length ? ` · dal ${leggibile(date[0]).slice(4, 14)} al ${leggibile(date.at(-1)).slice(4, 14)}` : ''}`,
    `${v.length} cases · ${v.filter((x) => !x.uscita).length} to schedule${date.length ? ` · from ${leggibile(date[0]).slice(4, 14)} to ${leggibile(date.at(-1)).slice(4, 14)}` : ''}`) : L('Nessun caso nel calendario.', 'No cases in the calendar.');
  S.corpo.innerHTML = `<div class="sirm">
    <h2>🩻 ${L('Casi SIRM', 'SIRM cases')} <span class="sirm-proto">${L('Prototipo · non pubblico', 'Prototype · not public')}</span></h2>
    <p class="muted">${L('Calendario del «caso della settimana SIRM». Questa sezione la vedono solo l\'amministratore e chi ha il profilo SIRM: gli altri iscritti non vedono nulla e nessun caso esce davvero alla data indicata. Date e ore sono in ora di Roma. La soluzione si vede subito dopo la risposta, come in tutti i casi.',
      'Calendar of the «SIRM case of the week». Only the administrator and SIRM profiles see this section: other users see nothing and no case is actually released on the given date. Dates and times are Rome time. The solution shows right after the answer, as in every case.')}</p>
    <datalist id="sirm-sezioni">${d.sezioni.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
    <datalist id="sirm-cat">${d.catalogo.filter((c) => !presenti.has(c.id)).map((c) => `<option value="${esc(c.id)}">${esc(c.titolo)}${c.modalita ? ' · ' + esc(c.modalita) : ''}${c.distretto ? ' · ' + esc(c.distretto) : ''}</option>`).join('')}</datalist>
    <fieldset class="sirm-box"><legend>${L('Aggiungi un caso', 'Add a case')}</legend>
      <input type="text" id="sirm-nuovo" list="sirm-cat" placeholder="${L('Cerca il caso per titolo o codice', 'Search the case by title or code')}" size="40">
      <input type="text" id="sirm-nuovo-sez" list="sirm-sezioni" placeholder="${L('Sezione SIRM', 'SIRM section')}" size="24">
      <input type="datetime-local" id="sirm-nuovo-usc" aria-label="${L('Uscita', 'Release')}" title="${L('Data e ora di uscita (facoltative)', 'Release date and time (optional)')}">
      <button type="button" id="sirm-aggiungi">＋ ${L('Aggiungi', 'Add')}</button></fieldset>
    <fieldset class="sirm-box"><legend>${L('Date automatiche', 'Automatic dates')}</legend>
      ${L('Ai casi senza data: uno alla settimana, ogni', 'To cases with no date: one a week, every')}
      <select id="sirm-g">${GIORNI().map((g, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${g}</option>`).join('')}</select>
      ${L('alle', 'at')} <input type="time" id="sirm-ora" value="09:00">
      <button type="button" id="sirm-proponi">📅 ${L('Proponi le date', 'Suggest dates')}</button></fieldset>
    <p class="sirm-barra">
      <button type="button" class="primary" id="sirm-salva" ${S.mod ? '' : 'disabled'}>💾 ${L('Salva', 'Save')}${S.mod ? ' *' : ''}</button>
      <button type="button" id="sirm-annulla" ${S.mod ? '' : 'disabled'}>↺ ${L('Annulla le modifiche', 'Discard changes')}</button>
      <button type="button" id="sirm-esporta" ${v.length ? '' : 'disabled'}>💾 ${L('Esporta su disco', 'Export to disk')}</button>
      <button type="button" id="sirm-importa">📥 ${L('Importa da disco', 'Import from disk')}</button>
      <span class="small muted">${esc(riepilogo)}${d.aggiornato ? ` · ${L('salvato il', 'saved on')} ${esc(leggibile(d.aggiornato))}` : ''}</span></p>
    <p id="sirm-stato" class="small" aria-live="polite"></p>
    <div id="sirm-import"></div>
    ${!S.mod && d.avvisi.length ? `<ul class="sirm-avvisi">${d.avvisi.map((a) => `<li>⚠️ ${esc(a)}</li>`).join('')}</ul>` : ''}
    ${v.length ? `<div class="sirm-scorri"><table class="tab sirm-tab"><thead><tr><th>#</th><th>${L('Uscita', 'Release')}</th><th>${L('Caso', 'Case')}</th><th>${L('Sezione SIRM', 'SIRM section')}</th><th>${L('Note', 'Notes')}</th><th>${L('Stato', 'Status')}</th></tr></thead>
      <tbody>${v.map(riga).join('')}</tbody></table></div>` : ''}
  </div>`;
  const q = (s) => S.corpo.querySelector(s), cambiato = () => { S.mod = true; disegna(); };
  S.corpo.querySelectorAll('tr[data-i] [data-k]').forEach((el) => el.addEventListener('change', () => {
    const i = +el.closest('tr').dataset.i; S.voci[i][el.dataset.k] = el.value;
    if (el.dataset.k === 'uscita') S.voci = ordina(S.voci);
    cambiato();
  }));
  S.corpo.querySelectorAll('[data-togli]').forEach((b) => (b.onclick = () => { S.voci.splice(+b.dataset.togli, 1); cambiato(); }));
  q('#sirm-aggiungi').onclick = () => {
    const id = q('#sirm-nuovo').value.trim();
    if (!S.cat.has(id)) { stato(L('Scegli un caso dall\'elenco.', 'Choose a case from the list.'), 'errore'); return; }
    if (S.voci.some((x) => x.id === id)) { stato(L('Il caso è già nel calendario.', 'The case is already in the calendar.'), 'errore'); return; }
    const uscita = q('#sirm-nuovo-usc').value;
    S.voci = ordina([...S.voci, { id, sezione: q('#sirm-nuovo-sez').value.trim(), uscita, note: '' }]);
    cambiato();
  };
  q('#sirm-proponi').onclick = () => {
    if (!S.voci.some((x) => !x.uscita)) { stato(L('Tutti i casi hanno già una data.', 'All cases already have a date.')); return; }
    S.voci = ordina(proponiDate(S.voci, d.adesso, { giorno: +q('#sirm-g').value, ora: q('#sirm-ora').value || '09:00' }));
    cambiato();
  };
  q('#sirm-salva').onclick = () => salva().catch(errore);
  q('#sirm-annulla').onclick = async () => { await carica(); disegna(); };
  q('#sirm-esporta').onclick = () => esporta().catch(errore);
  q('#sirm-importa').onclick = () => importa().catch(errore);
}
function errore(e) { if (e?.name === 'AbortError' || e instanceof A.NonAutorizzato) return; stato(esc(e?.message || String(e)), 'errore'); }

// ---- esportazione: una cartella «casi-sirm-AAAA-MM-GG» con il calendario e i pacchetti dei casi degli autori
async function esporta() {
  if (S.mod) await salva();
  const doc = await A.getJSON('/api/sirm/esporta'), testo = JSON.stringify(doc, null, 1);
  const daEsportare = doc.voci.filter((v) => v.esportabile);
  if (!P.cartelleSupportate()) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' })); a.download = CALENDARIO; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
    stato(L(`Scaricato il calendario (${CALENDARIO}).${daEsportare.length ? ` I ${daEsportare.length} casi degli autori vanno esportati uno per uno dall'editor: Chrome ed Edge li mettono tutti nella stessa cartella in un colpo.` : ''}`,
      `Calendar downloaded (${CALENDARIO}).${daEsportare.length ? ` The ${daEsportare.length} author cases must be exported one by one from the editor: Chrome and Edge put them all in one folder at once.` : ''}`), 'ok');
    return;
  }
  const radice = await window.showDirectoryPicker({ id: 'rq-sirm', mode: 'readwrite' });
  const oggi = S.dati.adesso.slice(0, 10); let nome = `casi-sirm-${oggi}`;
  for (let n = 2; ; n++) { try { await radice.getDirectoryHandle(nome); nome = `casi-sirm-${oggi}-${n}`; } catch { break; } }
  const dir = await radice.getDirectoryHandle(nome, { create: true });
  const scrivi = async (f, t) => { const w = await (await dir.getFileHandle(f, { create: true })).createWritable(); await w.write(t); await w.close(); };
  await scrivi(CALENDARIO, testo);
  await scrivi('LEGGIMI.txt', L(`Calendario dei casi SIRM (prototipo) esportato da ${location.host} il ${doc.esportato}.\nSi reimporta da Gestione → Casi SIRM → Importa da disco, scegliendo questa cartella.\n${CALENDARIO}: casi, sezioni, date e ore (ora di Roma), note.\nLe sottocartelle sono i casi degli autori (radio-quiz-caso.json con le soluzioni): custodiscile.\nI casi degli archivi pubblici non sono copiati: si ritrovano con il loro codice.\n`,
    `SIRM case calendar (prototype) exported from ${location.host} on ${doc.esportato}.\nRe-import it from Management → SIRM cases → Import from disk, choosing this folder.\n${CALENDARIO}: cases, sections, dates and times (Rome time), notes.\nThe subfolders are the author cases (radio-quiz-caso.json with the answers): keep them safe.\nPublic-archive cases are not copied: they are found again by their code.\n`));
  const ko = [];
  for (const [i, v] of daEsportare.entries()) {
    try { await P.esportaCaso(v.id, (t) => stato(`${i + 1}/${daEsportare.length} · ${esc(t)}`), { radice: dir }); }
    catch (e) { ko.push(`${v.id}: ${e.message}`); }
  }
  stato(`✓ ${L('Esportato nella cartella', 'Exported to the folder')} <b>${esc(nome)}</b>: ${L('calendario', 'calendar')} (${doc.voci.length} ${L('casi', 'cases')}) + ${daEsportare.length - ko.length} ${L('pacchetti dei casi degli autori', 'author case packages')}.${ko.length ? ` ${L('Non esportati', 'Not exported')}: ${esc(ko.join('; '))}` : ''}`, ko.length ? 'errore' : 'ok');
}

// ---- importazione: cartella esportata (calendario + pacchetti) oppure il solo file radio-quiz-sirm.json
async function scegliFileJson() {
  return new Promise((ok, ko) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = () => (i.files[0] ? ok(i.files[0]) : ko(new Error(L('nessun file scelto', 'no file chosen')))); i.click();
  });
}
export function leggiCalendario(testo) {
  let doc; try { doc = JSON.parse(testo); } catch { throw new Error(L('file del calendario illeggibile', 'unreadable calendar file')); }
  if (doc?.formato !== 'radio-quiz-sirm' || !Array.isArray(doc.voci)) throw new Error(L('non è un calendario dei casi SIRM di radio-quiz', 'not a radio-quiz SIRM case calendar'));
  return doc;
}
// unione: «sostituisci» tiene solo i casi importati; «unisci» aggiorna quelli con lo stesso codice e tiene gli altri
export function unisci(attuali, importate, modo) {
  const nuove = importate.map(pulisci), ids = new Set(nuove.map((v) => v.id));
  return ordina(modo === 'sostituisci' ? nuove : [...attuali.filter((v) => !ids.has(v.id)), ...nuove]);
}
async function importa() {
  if (S.mod && !confirm(L('Ci sono modifiche non salvate: l\'importazione le perde. Continuare?', 'There are unsaved changes: the import discards them. Continue?'))) return;
  let doc, voci = null, pk = [];
  if (P.cartelleSupportate()) {
    voci = await P.scegliOrigine();
    const cal = [...voci.keys()].filter((k) => k.split('/').pop() === CALENDARIO).sort((a, b) => a.split('/').length - b.split('/').length)[0];
    if (!cal) throw new Error(L(`Nella cartella non c'è ${CALENDARIO}.`, `${CALENDARIO} is not in the folder.`));
    doc = leggiCalendario(await (await voci.get(cal).apri()).text());
    const servono = new Set(doc.voci.map((v) => v.id));
    pk = (await P.trovaPacchetti(voci)).filter((p) => !p.errore && servono.has(p.m.id));
  } else doc = leggiCalendario(await (await scegliFileJson()).text());
  const giaQui = pk.filter((p) => S.cat.has(p.m.id)), daImportare = pk.filter((p) => !S.cat.has(p.m.id));
  const mancanti = doc.voci.filter((v) => !S.cat.has(v.id) && !pk.some((p) => p.m.id === v.id));
  const box = S.corpo.querySelector('#sirm-import');
  box.innerHTML = `<fieldset class="sirm-box"><legend>${L('Importazione', 'Import')}</legend>
    <p>${L(`Calendario con <b>${doc.voci.length}</b> casi`, `Calendar with <b>${doc.voci.length}</b> cases`)}${doc.esportato ? ` (${L('esportato il', 'exported on')} ${esc(doc.esportato.slice(0, 10))})` : ''}.
      ${daImportare.length ? L(`${daImportare.length} casi degli autori da importare (restano in bozza, «da controllare»).`, `${daImportare.length} author cases to import (they stay in draft, «to be checked»).`) : ''}
      ${giaQui.length ? L(`${giaQui.length} già presenti qui: non vengono reimportati.`, `${giaQui.length} already here: not re-imported.`) : ''}
      ${mancanti.length ? `<br>⚠️ ${L('Non trovati qui né nella cartella', 'Not found here nor in the folder')}: ${esc(mancanti.map((v) => v.id).join(', '))}.` : ''}</p>
    <label><input type="radio" name="sirm-modo" value="unisci" checked> ${L('Unisci al calendario attuale (stesso caso: vince quello importato)', 'Merge with the current calendar (same case: the imported one wins)')}</label><br>
    <label><input type="radio" name="sirm-modo" value="sostituisci"> ${L('Sostituisci il calendario attuale', 'Replace the current calendar')}</label>
    <p><button type="button" class="primary" id="sirm-vai">${L('Importa', 'Import')}</button> <button type="button" id="sirm-no">${L('Annulla', 'Cancel')}</button></p></fieldset>`;
  box.querySelector('#sirm-no').onclick = () => { box.innerHTML = ''; };
  box.querySelector('#sirm-vai').onclick = async (ev) => {
    ev.target.disabled = true; const nuovoId = new Map(), fatti = [];
    try {
      for (const p of daImportare) {
        await P.controllaPacchetto(p, voci, (t) => stato(esc(t)));
        const r = await P.importaPacchetto(p, voci, {}, (t) => stato(esc(t)));
        nuovoId.set(p.m.id, r.id); fatti.push(r.id);
      }
      const modo = box.querySelector('input[name="sirm-modo"]:checked').value;
      const importate = doc.voci.map((v) => ({ ...v, id: nuovoId.get(v.id) || v.id }));
      const r = await A.postJSON('/api/sirm', { voci: unisci(S.voci, importate, modo) });
      await carica(r); disegna();
      stato(`✓ ${L('Calendario importato', 'Calendar imported')}: ${doc.voci.length} ${L('casi', 'cases')}${fatti.length ? `, ${fatti.length} ${L('casi degli autori importati in bozza', 'author cases imported as drafts')}` : ''}.`, 'ok');
    } catch (e) { ev.target.disabled = false; errore(e); if (fatti.length) stato(`${S.corpo.querySelector('#sirm-stato').innerHTML} · ${L('già importati', 'already imported')}: ${esc(fatti.join(', '))}`, 'errore'); }
  };
}

// 17/12/2026 sera: «Casi SIRM» nel menu in alto per chi ha il profilo SIRM (e l'amministratore): i casi da risolvere,
// nell'ordine del calendario, con sezione e data di uscita; un tocco apre il caso. Il calendario si gestisce da Gestione.
export async function apriElenco(corpo) {
  corpo.innerHTML = `<p class="muted">${L('Caricamento…', 'Loading…')}</p>`;
  const d = await A.getJSON('/api/sirm');
  const cal = new Map(d.voci.map((v) => [v.id, v]));
  const casi = d.catalogo.filter((c) => c.sirm || cal.has(c.id))
    .sort((a, b) => ((cal.get(a.id)?.uscita || '9999').localeCompare(cal.get(b.id)?.uscita || '9999')) || a.id.localeCompare(b.id));
  const carta = (c) => { const v = cal.get(c.id) || {};
    return `<a class="sirm-carta" href="#/caso/${encodeURIComponent(c.id)}">
      <span class="sirm-carta-ic" aria-hidden="true">🩻</span>
      <span class="sirm-carta-t"><b>${esc(c.titolo || c.id)}</b>
      <small>${esc([c.modalita, c.distretto].filter(Boolean).join(' · '))}${v.sezione ? ` · ${esc(v.sezione)}` : ''}</small>
      ${v.uscita ? `<small class="muted">${L('Uscita', 'Release')}: ${esc(leggibile(v.uscita))}</small>` : ''}
      ${c.sirm ? (c.revisioneSirm ? `<span class="sirm-bollino ok">✓ ${L('Revisionato dal revisore SIRM', 'Reviewed by the SIRM reviewer')}</span>` : `<span class="sirm-bollino">⚠ ${L('Non ancora revisionato dal revisore SIRM', 'Not yet reviewed by the SIRM reviewer')}</span>`) : ''}
      ${A.puoModificareSirm?.() ? `<span class="sirm-modifica" data-href="#/editor/${encodeURIComponent(c.id)}">✏️ ${L('Modifica', 'Edit')}</span>` : ''}</span>
      <span class="sirm-carta-vai" aria-hidden="true">›</span></a>`; };
  corpo.innerHTML = `<div class="sirm sirm-elenco">
    <h2>🩻 ${L('Casi SIRM', 'SIRM cases')} <span class="sirm-proto">${L('Prototipo · non pubblico', 'Prototype · not public')}</span></h2>
    <p class="muted">${L('Casi preparati per la SIRM: ognuno segue un modello di referto strutturato pubblicato dalla SIRM (schemi di referto condivisi da gruppi di esperti). Li vedono solo l\'amministratore e chi ha il profilo SIRM; non compaiono nelle altre sezioni.',
      'Cases prepared for SIRM: each follows a structured report template published by SIRM (report schemes agreed by expert panels). Only the administrator and SIRM profiles see them; they do not appear in other sections.')}</p>
    ${casi.length ? `<div class="sirm-carte">${casi.map(carta).join('')}</div>` : `<p class="muted">${L('Nessun caso SIRM per ora.', 'No SIRM cases yet.')}</p>`}
    <p class="small"><a href="#/sirm">🗓 ${L('Calendario delle uscite', 'Release calendar')}</a></p></div>`;
  corpo.querySelectorAll('.sirm-modifica').forEach((x) => { x.onclick = (e) => { e.preventDefault(); e.stopPropagation(); location.hash = x.dataset.href; }; });
}
