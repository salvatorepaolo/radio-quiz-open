// SPDX-License-Identifier: EUPL-1.2
// Pannello della segmentazione automatica nell'MPR (2/1/2027): misure, correzione a mano nelle tre viste (pennello, gomma,
// togli o tieni un pezzo, annulla), e i passi successivi: diametri e CPR per aorta e vasi, tratto misurato per il grasso.
// I calcoli stanno in mpr3d.src.js, maschera-griglia.js, vasi-tc.js e grasso-tc.js. Uso didattico.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it);
const n0 = (x) => String(Math.round(x)), n1 = (x) => { const s = x.toFixed(1); return EN ? s : s.replace('.', ','); };
const NOMI = () => ({ polmoni: L('Polmoni', 'Lungs'), fegato: L('Fegato', 'Liver'), vasi: L('Vasi', 'Vessels'), aorta: 'Aorta', reni: L('Reni', 'Kidneys'), vescica: L('Vescica', 'Bladder'), intestino: L('Gas intestinale', 'Bowel gas'),
  encefalo: L('Encefalo', 'Brain'), 'vaso-mirino': L('Vaso seguito dal mirino', 'Vessel followed from the crosshair'), grasso: L('Grasso', 'Fat') });
const VOCI_GRASSO = () => [[1, L('viscerale', 'visceral')], [2, L('sottocutaneo', 'subcutaneous')], [3, L('interno, dove c\'è polmone', 'internal, where there is lung')]];
let A = null, S = null;
const O = { modo: 'pennello', r: 5, sfera: true };   // restano da una segmentazione all'altra

/** ponte: { $, MPR, esc, avvisoBreve, statoMPR, pausa, CPRS, esciCPR, calcolaDiametri, analisiVaso(), togli(), nomeIA } ; ris: risultato di segmenta */
export function mostra(ponte, ris) {
  chiudi(); A = ponte; const c = A.MPR.modulo.segCorreggibile?.(); if (!c) return;
  const p = document.createElement('div'); p.id = 'seg3-pannello'; p.className = 'seg3-pannello'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', L('Segmentazione', 'Segmentation'));
  S = { p, c, ris, attivo: false, tratto: 'tutto', vincola: c.tipo === 'vasi' || c.tipo === 'grasso', voce: c.voci[0][0], sporco3d: false };
  A.$('#mpr').append(p); sposta(p); document.addEventListener('keydown', tasti, true); disegna();
}
export function chiudi() { if (!S) return; A.MPR.modulo?.fineCorrezione?.(); document.removeEventListener('keydown', tasti, true); S.p.remove(); S = null; }

// il riquadro si trascina dalla riga delle misure, per scoprire l'anatomia che copre; il posto scelto resta per la segmentazione dopo
let posto = null;
function sposta(p) {
  const metti = (x, y) => { const c = p.parentElement; posto = [Math.max(0, Math.min(c.clientWidth - 80, x)), Math.max(0, Math.min(c.clientHeight - 40, y))]; p.style.left = posto[0] + 'px'; p.style.top = posto[1] + 'px'; p.style.transform = 'none'; };
  if (posto) metti(...posto);
  p.addEventListener('pointerdown', (e) => { if (!e.target.closest('.seg3-mis') || e.target.closest('button')) return; e.preventDefault();
    const a = p.getBoundingClientRect(), c = p.parentElement.getBoundingClientRect(), dx = e.clientX - a.left + c.left, dy = e.clientY - a.top + c.top, w = a.width; p.style.width = w + 'px';
    const via = new AbortController(), fine = () => { via.abort(); p.style.width = ''; }; p.setPointerCapture(e.pointerId);
    p.addEventListener('pointermove', (m) => metti(m.clientX - dx, m.clientY - dy), { signal: via.signal }); for (const t of ['pointerup', 'pointercancel']) p.addEventListener(t, fine, { signal: via.signal }); });
}

function tasti(e) {
  if (!S?.attivo || S.p.offsetParent === null || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') && e.target.type !== 'range' && e.target.type !== 'radio' && e.target.type !== 'checkbox') return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { annulla(); } else if (e.key === '[' || e.key === ']') raggio(O.r * (e.key === ']' ? 1.25 : 0.8)); else if (e.key === 'Escape') fine(); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}
const opzioni = () => ({ modo: O.modo, r: O.r, sfera: O.sfera, vincola: S.vincola && S.c.vincolo, voce: S.voce });
function raggio(r) { O.r = Math.max(1, Math.min(40, +r.toFixed(1))); A.MPR.modulo.impostaCorrezione(opzioni()); const s = S.p.querySelector('#seg3-r'); if (s) { s.value = O.r; S.p.querySelector('#seg3-rt').textContent = `${n1(O.r)} mm`; } }
function annulla() { if (!A.MPR.modulo.annullaCorrezione()) A.avvisoBreve(L('Niente da annullare', 'Nothing to undo')); }

function misure() {
  const m = A.MPR.modulo.misureSeg(); if (!m) return ''; const cm = (x) => `${n0(x)} cm³`, r = S.ris || {}, nota = m.modificata ? ` <i>${L('(corretta a mano)', '(edited by hand)')}</i>` : '';
  const vaso = m.tipo === 'aorta' || m.tipo === 'vaso-mirino' || (m.tipo === 'ia' && m.diametro);
  if (m.tipo === 'grasso') {
    const g = A.MPR.modulo.grassoTratto(S.tratto); S.g = g;
    return `<b>${L('Grasso', 'Fat')}</b>${nota}: ${L('viscerale', 'visceral')} <b>${n0(g.viscerale)} cm³</b> · ${L('sottocutaneo', 'subcutaneous')} <b>${n0(g.sottocutaneo)} cm³</b>${g.rapporto != null ? ` · ${L('rapporto', 'ratio')} ${g.rapporto.toFixed(2).replace('.', EN ? '.' : ',')}` : ''} ${L('in', 'over')} ${n0(g.lunghezza / 10)} cm`
      + `${g.toracico >= 1 ? ` · ${L('interno dove c\'è polmone', 'internal where there is lung')} ${cm(g.toracico)}` : ''}${g.l3 ? `<br>${L('Area a L3', 'Area at L3')}: ${L('viscerale', 'visceral')} ${n0(g.l3.viscerale)} cm², ${L('sottocutaneo', 'subcutaneous')} ${n0(g.l3.sottocutaneo)} cm²` : ''}`
      + (r.grave > 0.1 ? `<br><b>${L('Attenzione: il paziente esce dal campo di vista', 'Warning: the patient extends beyond the field of view')}</b> ${L('in gran parte degli strati: il sottocutaneo è sottostimato e la divisione tra i due può essere sbagliata', 'in many slices: subcutaneous fat is underestimated and the split between the two may be wrong')}` : r.tagliato > 0.1 ? `<br><span class="muted">${L('Il paziente è tagliato ai lati: il sottocutaneo è sottostimato', 'The patient is cut off at the sides: subcutaneous fat is underestimated')}</span>` : '');
  }
  S.diam = m;
  const nome = m.tipo === 'ia' ? (S.c.voci.length === 1 ? A.nomeIA(S.c.voci[0][1]) : L('Segmentazione IA', 'AI segmentation')) : NOMI()[m.tipo] || m.tipo;
  return `<b>${A.esc(nome[0].toUpperCase() + nome.slice(1))}</b>${nota}: <b>${cm(m.volume)}</b>${m.destro != null ? ` (${L('destro', 'right')} ${cm(m.destro)}, ${L('sinistro', 'left')} ${cm(m.sinistro)})` : ''}`
    + (vaso && m.diametro ? ` · ${L('diametro massimo ≈', 'largest diameter ≈')} <b>${m.diametro} mm</b> <button type="button" class="ghost piccolo" id="seg3-vai" title="${L('Porta le viste nel punto di diametro massimo', 'Move the views to the largest diameter')}">${L('Vai', 'Go')}</button>` : '')
    + (m.tipo === 'vasi' && r.guidata ? `<br><span class="muted">${L(`Sangue ${r.sangue} HU, soglia ${r.soglia} HU; organi, cuore, intestino e ossa esclusi con le etichette IA`, `Blood ${r.sangue} HU, threshold ${r.soglia} HU; organs, heart, bowel and bones removed using the AI labels`)}</span>` : '')
    + (m.tipo === 'vaso-mirino' ? `<br><span class="muted">${L(`Seguito per ${n0((r.lunghezza || 0) / 10)} cm dal mirino; con il contrasto è il solo lume, senza il trombo. Nell'arco e nei tratti orizzontali è incompleto: usa «Aorta» o il pennello`, `Followed for ${n0((r.lunghezza || 0) / 10)} cm from the crosshair; with contrast it is the lumen only, without thrombus. In the arch and horizontal segments it is incomplete: use “Aorta” or the brush`)}</span>` : '');
}
function metodo() {
  const t = S.c.tipo, voci = [];
  if (t === 'grasso') voci.push(L('Grasso: voxel tra −190 e −30 HU. Viscerale = dentro la parete muscolare (retroperitoneo e sottili strisce tra i muscoli compresi), sottocutaneo = fuori; dove c\'è polmone il grasso interno è contato a parte (mediastino e, alle basi, anche quello sotto il diaframma); nel bacino il limite sono le ossa; il collo non si conta. Kvist 1988, Am J Clin Nutr 48:1351; Mitsiopoulos 1998, J Appl Physiol 85:115; Mourtzakis 2008, Appl Physiol Nutr Metab 33:997. Confronto su 41 TC a L3 con la stima già presente nei casi: differenza mediana 6 cm² per il viscerale (sopra 28 cm² in una TC su dieci) e 6 cm² per il sottocutaneo. Non c\'è un limite di normalità unico per il volume: dipende dal tratto misurato.',
    'Fat: voxels between −190 and −30 HU. Visceral = inside the muscular wall (retroperitoneum and thin strips between muscles included), subcutaneous = outside; where there is lung, internal fat is counted separately (mediastinum and, at the bases, also fat below the diaphragm); in the pelvis the bones are the limit; the neck is not counted. Kvist 1988, Am J Clin Nutr 48:1351; Mitsiopoulos 1998, J Appl Physiol 85:115; Mourtzakis 2008, Appl Physiol Nutr Metab 33:997. Compared at L3 in 41 CTs with the estimate already stored in the cases: median difference 6 cm² for visceral (above 28 cm² in one CT out of ten) and 6 cm² for subcutaneous fat. There is no single normal limit for the volume: it depends on the range measured.'));
  if (t === 'vasi') voci.push(S.ris?.guidata ? L('Vasi: soglia al 60% della densità del sangue misurata nell\'aorta, parti collegate ai vasi riconosciuti. Etichette: TotalSegmentator, Wasserthal 2023, Radiol Artif Intell 5:e230024.', 'Vessels: threshold at 60% of the blood density measured in the aorta, parts connected to the recognised vessels. Labels: TotalSegmentator, Wasserthal 2023, Radiol Artif Intell 5:e230024.')
    : L('Vasi: soglia al 60% della densità del sangue e scarto dell\'osso. Senza le etichette IA si parte dall\'aorta e si scartano le parti spesse e l\'intestino con il contrasto; possono restare pezzi di cuore o di milza: toglili con «Togli un pezzo».', 'Vessels: threshold at 60% of the blood density, bone removed. Without AI labels it starts from the aorta and discards thick parts and opacified bowel; pieces of heart or spleen may remain: remove them with “Remove a piece”.'));
  if (t === 'aorta' && S.ris?.tipo !== 'ia') voci.push(L('Aorta: sezione rotonda di sangue davanti alla colonna, seguita strato per strato (crescita di regione, Adams e Bischof 1994, IEEE TPAMI 16:641); ascendente e arco aggiunti se riconosciuti. Con il contrasto è il solo lume, senza il trombo.', 'Aorta: round section of blood in front of the spine, followed slice by slice (region growing, Adams and Bischof 1994, IEEE TPAMI 16:641); ascending aorta and arch added when recognised. With contrast it is the lumen only, without thrombus.'));
  if (t === 'vaso-mirino') voci.push(L('Vaso: crescita di regione strato per strato dalla densità al mirino (Adams e Bischof 1994, IEEE TPAMI 16:641).', 'Vessel: slice-by-slice region growing from the density at the crosshair (Adams and Bischof 1994, IEEE TPAMI 16:641).'));
  if (t === 'ia' || t === 'aorta' && S.ris?.tipo === 'ia') voci.push(L('Etichette: TotalSegmentator, Wasserthal 2023, Radiol Artif Intell 5:e230024.', 'Labels: TotalSegmentator, Wasserthal 2023, Radiol Artif Intell 5:e230024.'));
  voci.push(L('«Togli un pezzo» stacca i ponti sottili con un\'apertura morfologica di 3 mm (Serra 1982). Uso didattico: misure da verificare.', '“Remove a piece” breaks thin bridges with a 3 mm morphological opening (Serra 1982). For teaching: check the measurements.'));
  return voci.join(' ');
}
function disegna() {
  if (!S) return; const { p, c } = S, vaso = !!A.MPR.modulo.vasoCorretto?.(), b = (id, testo, titolo, cl = 'ghost') => `<button type="button" id="seg3-${id}" class="${cl} piccolo" title="${titolo}">${testo}</button>`;
  const modi = [['pennello', L('Pennello', 'Brush'), L('Trascina per aggiungere (Alt: cancella)', 'Drag to add (Alt: erase)')], ['gomma', L('Gomma', 'Eraser'), L('Trascina per cancellare (Alt: aggiunge)', 'Drag to erase (Alt: add)')],
    ['togli', L('Togli un pezzo', 'Remove a piece'), L('Clic su un organo o un ramo colorato per errore: sparisce, il resto rimane', 'Click an organ or branch coloured by mistake: it goes, the rest stays')],
    ['tieni', L('Tieni solo un pezzo', 'Keep one piece'), L('Clic sulla parte giusta: resta solo quella e ciò che le è collegato', 'Click the correct part: only that and what is connected to it stays')]];
  p.innerHTML = `<div class="seg3-mis" title="${L('Trascina per spostare il riquadro', 'Drag to move the panel')}"></div><div class="seg3-riga">`
    + (S.attivo ? b('fine', L('✓ Fine', '✓ Done'), L('Chiudi la correzione e rifai il 3D (Esc)', 'Close editing and rebuild the 3D (Esc)'), 'primary') : b('correggi', L('✎ Correggi', '✎ Edit'), L('Pennello, gomma e pezzi nelle tre viste MPR', 'Brush, eraser and pieces in the three MPR views'), 'primary'))
    + (vaso ? b('cpr', L('⌀ Diametri e CPR', '⌀ Diameters and CPR'), L('Linea centrale della segmentazione (anche corretta), ricostruzione curva e diametri perpendicolari in tutto il tratto', 'Centreline of the segmentation (edited or not), curved reconstruction and perpendicular diameters along its length')) : '')
    + (c.tipo === 'vasi' ? b('vaso', L('Misura un vaso', 'Measure a vessel'), L('Clicca l\'inizio e la fine di un vaso: linea centrale, CPR, diametri e stenosi', 'Click the start and end of a vessel: centreline, CPR, diameters and stenosis')) : '')
    + (c.tipo === 'grasso' ? `<label>${L('Tratto', 'Range')} <select id="seg3-tratto" class="compatto"><option value="tutto">${L('tutta la serie', 'whole series')}</option>${A.MPR.modulo.grassoTratto()?.haL1L5 ? '<option value="l1l5">L1-L5</option>' : ''}<option value="mirino">${L('10 cm attorno al mirino', '10 cm around the crosshair')}</option></select></label>` : '')
    + b('referto', L('Copia nel referto', 'Copy to report'), L('Aggiunge le misure al testo del referto', 'Adds the measurements to the report text')) + b('togli', L('✕ Togli', '✕ Remove'), L('Togli la segmentazione', 'Remove the segmentation')) + '</div>'
    + (S.attivo ? `<div class="seg3-riga" role="radiogroup" aria-label="${L('Strumento', 'Tool')}">${modi.map(([k, n, t]) => `<label title="${t}"><input type="radio" name="seg3-modo" value="${k}"${O.modo === k ? ' checked' : ''}> ${n}</label>`).join('')}</div>
      <div class="seg3-riga"><label title="${L('Tasti [ e ]', 'Keys [ and ]')}">${L('Raggio', 'Radius')} <input type="range" id="seg3-r" min="1" max="40" step="0.5" value="${O.r}"> <span id="seg3-rt">${n1(O.r)} mm</span></label>
      <label title="${L('Agisce anche sugli strati vicini; senza, solo sul piano che vedi', 'Also works on nearby slices; off: only on the plane you see')}"><input type="checkbox" id="seg3-sfera"${O.sfera ? ' checked' : ''}> ${L('Sfera 3D', '3D sphere')}</label>
      ${c.vincolo ? `<label title="${L('Il pennello colora solo i punti con la densità del vaso o del grasso', 'The brush only colours points with the density of the vessel or fat')}"><input type="checkbox" id="seg3-vincola"${S.vincola ? ' checked' : ''}> ${L('Solo densità giusta', 'Matching density only')}</label>` : ''}
      ${c.voci.length > 1 ? `<select id="seg3-voce" class="compatto" title="${L('Struttura che il pennello colora', 'Structure the brush paints')}">${(c.tipo === 'grasso' ? VOCI_GRASSO() : c.voci.map(([k, n]) => [k, A.nomeIA(n)])).map(([k, n]) => `<option value="${k}"${k === S.voce ? ' selected' : ''}>${A.esc(n)}</option>`).join('')}</select>` : ''}
      ${b('annulla', L('↶ Annulla', '↶ Undo'), 'Ctrl+Z')}</div>` : '')
    + `<details class="seg3-metodo"><summary>${L('Metodo e riferimenti', 'Method and references')}</summary><p>${metodo()} <a href="/riferimenti${EN ? '.en' : ''}.html#segmentazioni" target="_blank" rel="noopener">${L('Tutte le fonti', 'All sources')}</a></p></details>`;
  aggiornaMisure();
  const q = (id) => p.querySelector('#seg3-' + id), su = (id, f, ev = 'onclick') => { const e = q(id); if (e) e[ev] = f; };
  su('correggi', inizia); su('fine', fine); su('annulla', annulla); su('togli', () => A.togli()); su('referto', referto);
  su('cpr', async () => { const v = A.MPR.modulo.vasoCorretto(); if (S.attivo) await fine(); cprDaSegmentazione(v); });
  su('vaso', async () => { if (S.attivo) await fine(); A.analisiVaso(); });
  su('tratto', (e) => { S.tratto = e.target.value; aggiornaMisure(); }, 'onchange'); if (q('tratto')) q('tratto').value = S.tratto;
  su('r', (e) => raggio(+e.target.value), 'oninput');
  su('sfera', (e) => { O.sfera = e.target.checked; A.MPR.modulo.impostaCorrezione(opzioni()); }, 'onchange');
  su('vincola', (e) => { S.vincola = e.target.checked; A.MPR.modulo.impostaCorrezione(opzioni()); }, 'onchange');
  su('voce', (e) => { S.voce = +e.target.value; A.MPR.modulo.impostaCorrezione(opzioni()); }, 'onchange');
  p.querySelectorAll('[name="seg3-modo"]').forEach((r) => { r.onchange = () => { O.modo = r.value; A.MPR.modulo.impostaCorrezione(opzioni()); }; });
}
function aggiornaMisure() {
  if (!S) return; S.p.querySelector('.seg3-mis').innerHTML = misure();
  const v = S.p.querySelector('#seg3-vai'); if (v) v.onclick = () => A.MPR.modulo.vaiAlDiametro(S.diam?.kmax);
}
function inizia() {
  S.attivo = A.MPR.modulo.correggiSeg(opzioni(), (e) => { if (e?.vuoto) { A.avvisoBreve(L('Clicca su una parte colorata', 'Click a coloured part')); return; } S.sporco3d = true; A.$('#mpr-info').textContent = ''; aggiornaMisure(); });
  disegna();
}
async function fine() {
  A.MPR.modulo.fineCorrezione(); S.attivo = false; disegna(); if (!S.sporco3d) return;
  S.sporco3d = false; A.statoMPR(L('Rifaccio il 3D…', 'Rebuilding the 3D…')); await A.pausa(30);
  try { await A.MPR.modulo.aggiorna3dCorretto(); } catch (e) { console.error(e); A.avvisoBreve(L('3D non riuscito: ', '3D failed: ') + e.message); } finally { A.statoMPR(''); }
}
function referto() {
  const t = A.$('#q-referto'); if (!t) return; const d = document.createElement('div'); d.innerHTML = misure().replace(/<button[\s\S]*?<\/button>/g, '').replace(/<br>/g, '. ');
  t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + d.textContent.replace(/\s+/g, ' ').trim() + '.'; t.closest('details')?.setAttribute('open', ''); A.avvisoBreve(L('Misure copiate nel referto', 'Measurements copied to the report'));
}
// 2/1/2027: linea centrale, CPR e diametri dalla segmentazione mostrata nell'MPR, anche corretta a mano. v = { geo, lab, nome }
async function cprDaSegmentazione(v) {
  if (!v) return; if (A.CPRS.attivo) A.esciCPR(); A.$('#btn-cpr').click(); if (!A.CPRS.attivo) return;
  try {
    A.statoMPR('Linea centrale…'); await A.pausa(30);
    const et = { ...v.geo, etichette: { 1: 'aorta' } }, r = A.MPR.modulo.lineaAortaIA({ geo: et, lab: v.lab }); A.statoMPR('');
    if (!r.ok) { A.avvisoBreve('Linea centrale non riuscita: la segmentazione è troppo corta o interrotta. Correggila o clicca i punti a mano.', 7000); return; }
    A.CPRS.maschera = { geo: et, lab: v.lab, nome: v.nome }; A.$('#cpr-crea').click(); await A.calcolaDiametri();
  } catch (e) { A.statoMPR(''); A.avvisoBreve('Linea centrale non riuscita: ' + e.message); }
}
